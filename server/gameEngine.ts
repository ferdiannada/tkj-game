import crypto from 'node:crypto';
import type { Server } from 'socket.io';
import {
  PARTS_CATALOG,
  SLOT_LABELS,
  getPrerequisiteHint,
  getRoundBlueprint,
} from '../shared/pcCatalog.js';
import type {
  InstallAttemptResult,
  LeaderboardEntry,
  PlayerProgressState,
  RoomSnapshot,
  RoomStatus,
  SlotId,
} from '../shared/types.js';
import type { DbRoomRow, GameRepository } from './db.js';

interface RuntimePlayer {
  playerId: number;
  playerToken: string;
  name: string;
  schoolOrigin: string;
  socketIds: Set<string>;
  totalScore: number;
  totalTimeMs: number;
  totalMistakes: number;
  totalCorrectFirst: number;
  totalAttempts: number;
  currentRoundScore: number;
  installedPartIds: string[];
  failedPartIdsInRound: Set<string>;
  streak: number;
  mistakesInRound: number;
  attemptsInRound: number;
  correctFirstInRound: number;
  completedRound: boolean;
  finishRank: number | null;
  roundElapsedMs: number | null;
  poweredOn: boolean;
}

interface RuntimeRoom {
  roomId: number;
  code: string;
  title: string;
  teacherName: string;
  hostToken: string;
  hostSocketIds: Set<string>;
  status: RoomStatus;
  totalRounds: number;
  currentRound: number;
  roundDurationSec: number;
  countdownEndsAt: number | null;
  roundStartedAt: number | null;
  roundEndsAt: number | null;
  players: Map<number, RuntimePlayer>;
  countdownTimer?: NodeJS.Timeout;
  roundTimer?: NodeJS.Timeout;
  autoEndTimer?: NodeJS.Timeout;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
  }
  return code;
}

function generateToken(): string {
  return crypto.randomBytes(18).toString('hex');
}

export class GameEngine {
  private readonly rooms = new Map<string, RuntimeRoom>();

  constructor(
    private readonly repo: GameRepository,
    private readonly io: Server
  ) {}

  createRoom(params: {
    title: string;
    teacherName: string;
    totalRounds: number;
    roundDurationSec: number;
  }): { code: string; hostToken: string; snapshot: RoomSnapshot } {
    const cleanTitle = params.title.trim().slice(0, 80) || 'Simulasi Rakit PC TJKT';
    const cleanTeacher = params.teacherName.trim().slice(0, 50) || 'Guru TJKT';
    const totalRounds = Math.min(3, Math.max(1, Math.round(params.totalRounds || 2)));
    const roundDurationSec = Math.min(420, Math.max(60, Math.round(params.roundDurationSec || 180)));

    let code = generateRoomCode();
    while (this.repo.getRoomByCode(code)) {
      code = generateRoomCode();
    }
    const hostToken = generateToken();
    const row = this.repo.createRoom({
      code,
      title: cleanTitle,
      teacherName: cleanTeacher,
      hostToken,
      totalRounds,
      roundDurationSec,
    });

    const runtime = this.hydrateRuntimeRoom(row);
    this.rooms.set(code, runtime);
    return { code, hostToken, snapshot: this.buildSnapshot(runtime) };
  }

  getOrLoadRoom(rawCode: string): RuntimeRoom | null {
    const code = rawCode.trim().toUpperCase();
    const existing = this.rooms.get(code);
    if (existing) return existing;

    const row = this.repo.getRoomByCode(code);
    if (!row) return null;

    const hydrated = this.hydrateRuntimeRoom(row);
    this.rooms.set(code, hydrated);
    return hydrated;
  }

  private hydrateRuntimeRoom(row: DbRoomRow): RuntimeRoom {
    const dbPlayers = this.repo.getPlayersForRoom(row.id);
    const currentResults = this.repo.getRawRoundResultsForRound(row.id, row.current_round);
    const resultByPlayer = new Map(currentResults.map((r) => [r.player_id, r]));

    const players = new Map<number, RuntimePlayer>();
    for (const p of dbPlayers) {
      const rr = resultByPlayer.get(p.id);
      let installed: string[] = [];
      if (rr?.installed_parts_json) {
        try {
          installed = JSON.parse(rr.installed_parts_json) as string[];
        } catch {
          installed = [];
        }
      }
      players.set(p.id, {
        playerId: p.id,
        playerToken: p.player_token,
        name: p.name,
        schoolOrigin: p.school_origin,
        socketIds: new Set(),
        totalScore: p.total_score,
        totalTimeMs: p.total_time_ms,
        totalMistakes: p.total_mistakes,
        totalCorrectFirst: p.total_correct_first,
        totalAttempts: p.total_attempts,
        currentRoundScore: rr?.score ?? 0,
        installedPartIds: installed,
        failedPartIdsInRound: new Set(),
        streak: 0,
        mistakesInRound: rr?.mistakes ?? 0,
        attemptsInRound: rr?.attempts ?? 0,
        correctFirstInRound: rr?.correct_first ?? 0,
        completedRound: rr?.completed === 1,
        finishRank: rr?.finish_rank ?? null,
        roundElapsedMs: rr?.elapsed_ms ?? null,
        poweredOn: rr?.completed === 1,
      });
    }

    // If the server restarted mid-round, recover timers or conclude an expired round cleanly.
    const roundStartedAt = row.round_started_at;
    const roundEndsAt =
      row.status === 'playing' && roundStartedAt
        ? roundStartedAt + row.round_duration_sec * 1000
        : null;

    const runtime: RuntimeRoom = {
      roomId: row.id,
      code: row.code,
      title: row.title,
      teacherName: row.teacher_name,
      hostToken: row.host_token,
      hostSocketIds: new Set(),
      status: row.status === 'countdown' ? 'lobby' : row.status,
      totalRounds: row.total_rounds,
      currentRound: row.current_round,
      roundDurationSec: row.round_duration_sec,
      countdownEndsAt: null,
      roundStartedAt,
      roundEndsAt,
      players,
    };

    if (runtime.status === 'playing' && roundEndsAt) {
      const remaining = roundEndsAt - Date.now();
      if (remaining <= 0) {
        this.concludeRound(runtime);
      } else {
        runtime.roundTimer = setTimeout(() => {
          this.concludeRound(runtime);
        }, remaining);
      }
    }

    return runtime;
  }

  joinAsHost(params: { code: string; hostToken: string; socketId: string }): {
    ok: boolean;
    error?: string;
    snapshot?: RoomSnapshot;
  } {
    const room = this.getOrLoadRoom(params.code);
    if (!room) return { ok: false, error: 'Kode room tidak ditemukan.' };
    if (room.hostToken !== params.hostToken) {
      return { ok: false, error: 'Token guru tidak valid untuk room ini.' };
    }
    room.hostSocketIds.add(params.socketId);
    return { ok: true, snapshot: this.buildSnapshot(room) };
  }

  joinAsPlayer(params: {
    code: string;
    name: string;
    schoolOrigin: string;
    playerToken?: string;
    socketId?: string;
  }): {
    ok: boolean;
    error?: string;
    playerToken?: string;
    playerId?: number;
    snapshot?: RoomSnapshot;
  } {
    const room = this.getOrLoadRoom(params.code);
    if (!room) {
      return { ok: false, error: 'Kode room tidak ditemukan. Periksa kembali kode dari guru.' };
    }

    const cleanName = params.name.trim().slice(0, 32);
    const cleanSchool = params.schoolOrigin.trim().slice(0, 48);

    // Check if returning with an existing playerToken first
    const existingByToken = params.playerToken
      ? Array.from(room.players.values()).find((p) => p.playerToken === params.playerToken)
      : undefined;

    if (!existingByToken) {
      if (room.status === 'finished') {
        return { ok: false, error: 'Sesi permainan di room ini sudah selesai.' };
      }
      if (!cleanName || cleanName.length < 2) {
        return { ok: false, error: 'Masukkan nama lengkap atau panggilan minimal 2 huruf.' };
      }
      const duplicateName = Array.from(room.players.values()).some(
        (p) => p.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicateName) {
        return {
          ok: false,
          error: `Nama "${cleanName}" sudah dipakai siswa lain di room ini. Tambahkan inisial atau nama belakang.`,
        };
      }
    }

    const token = existingByToken?.playerToken || params.playerToken || generateToken();
    const dbPlayer = this.repo.upsertPlayer({
      roomId: room.roomId,
      playerToken: token,
      name: cleanName || existingByToken?.name || 'Siswa',
      schoolOrigin: cleanSchool || existingByToken?.schoolOrigin || '',
    });

    let runtimePlayer = room.players.get(dbPlayer.id);
    if (!runtimePlayer) {
      runtimePlayer = {
        playerId: dbPlayer.id,
        playerToken: token,
        name: dbPlayer.name,
        schoolOrigin: dbPlayer.school_origin,
        socketIds: new Set(),
        totalScore: dbPlayer.total_score,
        totalTimeMs: dbPlayer.total_time_ms,
        totalMistakes: dbPlayer.total_mistakes,
        totalCorrectFirst: dbPlayer.total_correct_first,
        totalAttempts: dbPlayer.total_attempts,
        currentRoundScore: 0,
        installedPartIds: [],
        failedPartIdsInRound: new Set(),
        streak: 0,
        mistakesInRound: 0,
        attemptsInRound: 0,
        correctFirstInRound: 0,
        completedRound: false,
        finishRank: null,
        roundElapsedMs: null,
        poweredOn: false,
      };
      room.players.set(dbPlayer.id, runtimePlayer);
    } else {
      runtimePlayer.name = dbPlayer.name;
      runtimePlayer.schoolOrigin = dbPlayer.school_origin;
    }

    if (params.socketId) {
      runtimePlayer.socketIds.add(params.socketId);
    }

    this.broadcastRoomState(room);
    return {
      ok: true,
      playerToken: token,
      playerId: dbPlayer.id,
      snapshot: this.buildSnapshot(room),
    };
  }

  kickPlayer(params: { code: string; hostToken: string; playerId: number }): {
    ok: boolean;
    error?: string;
  } {
    const room = this.getOrLoadRoom(params.code);
    if (!room) return { ok: false, error: 'Room tidak ditemukan.' };
    if (room.hostToken !== params.hostToken) return { ok: false, error: 'Akses ditolak.' };
    if (room.status !== 'lobby') {
      return { ok: false, error: 'Peserta hanya bisa dikeluarkan saat masih di lobi.' };
    }

    const target = room.players.get(params.playerId);
    if (!target) return { ok: false, error: 'Peserta tidak ditemukan.' };

    for (const sid of target.socketIds) {
      this.io.to(sid).emit('room:kicked', {
        message: 'Guru mengeluarkan Anda dari lobi room.',
      });
    }
    room.players.delete(params.playerId);
    this.repo.removePlayer(room.roomId, params.playerId);
    this.broadcastRoomState(room);
    return { ok: true };
  }

  startRound(params: { code: string; hostToken: string; roundNumber?: number }): {
    ok: boolean;
    error?: string;
  } {
    const room = this.getOrLoadRoom(params.code);
    if (!room) return { ok: false, error: 'Room tidak ditemukan.' };
    if (room.hostToken !== params.hostToken) return { ok: false, error: 'Akses ditolak.' };

    if (room.players.size === 0) {
      return { ok: false, error: 'Minimal 1 siswa harus masuk lobi sebelum memulai lomba.' };
    }
    if (room.status === 'countdown' || room.status === 'playing') {
      return { ok: false, error: 'Babak sedang berlangsung.' };
    }

    let nextRound = room.currentRound;
    if (room.status === 'round_ended') {
      if (room.currentRound >= room.totalRounds) {
        return { ok: false, error: 'Semua babak sudah selesai.' };
      }
      nextRound = room.currentRound + 1;
    } else if (params.roundNumber) {
      nextRound = Math.min(room.totalRounds, Math.max(1, params.roundNumber));
    }

    if (room.countdownTimer) clearTimeout(room.countdownTimer);
    if (room.roundTimer) clearTimeout(room.roundTimer);
    if (room.autoEndTimer) clearTimeout(room.autoEndTimer);

    room.currentRound = nextRound;
    room.status = 'countdown';
    room.countdownEndsAt = Date.now() + 3400;
    room.roundStartedAt = null;
    room.roundEndsAt = null;

    for (const p of room.players.values()) {
      p.currentRoundScore = 0;
      p.installedPartIds = [];
      p.failedPartIdsInRound.clear();
      p.streak = 0;
      p.mistakesInRound = 0;
      p.attemptsInRound = 0;
      p.correctFirstInRound = 0;
      p.completedRound = false;
      p.finishRank = null;
      p.roundElapsedMs = null;
      p.poweredOn = false;
    }

    this.repo.updateRoomState({
      roomId: room.roomId,
      status: 'countdown',
      currentRound: nextRound,
      roundStartedAt: null,
    });

    this.broadcastRoomState(room);

    room.countdownTimer = setTimeout(() => {
      this.beginPlayingPhase(room);
    }, 3400);

    return { ok: true };
  }

  private beginPlayingPhase(room: RuntimeRoom): void {
    const now = Date.now();
    room.status = 'playing';
    room.countdownEndsAt = null;
    room.roundStartedAt = now;
    room.roundEndsAt = now + room.roundDurationSec * 1000;

    this.repo.updateRoomState({
      roomId: room.roomId,
      status: 'playing',
      currentRound: room.currentRound,
      roundStartedAt: now,
    });

    this.broadcastRoomState(room);

    room.roundTimer = setTimeout(() => {
      this.concludeRound(room);
    }, room.roundDurationSec * 1000);
  }

  attemptInstall(params: {
    code: string;
    playerToken: string;
    partId: string;
    targetSlot: SlotId;
  }): InstallAttemptResult {
    const room = this.getOrLoadRoom(params.code);
    if (!room) {
      return {
        ok: false,
        partId: params.partId,
        targetSlot: params.targetSlot,
        message: 'Room tidak ditemukan.',
        pointsDelta: 0,
        currentRoundScore: 0,
        totalScore: 0,
        streak: 0,
        mistakesInRound: 0,
        installedPartIds: [],
        canPowerOn: false,
      };
    }

    const player = Array.from(room.players.values()).find(
      (p) => p.playerToken === params.playerToken
    );
    if (!player) {
      return {
        ok: false,
        partId: params.partId,
        targetSlot: params.targetSlot,
        message: 'Data peserta tidak valid.',
        pointsDelta: 0,
        currentRoundScore: 0,
        totalScore: 0,
        streak: 0,
        mistakesInRound: 0,
        installedPartIds: [],
        canPowerOn: false,
      };
    }

    const blueprint = getRoundBlueprint(room.currentRound);
    const makeReply = (ok: boolean, message: string, pointsDelta: number): InstallAttemptResult => ({
      ok,
      partId: params.partId,
      targetSlot: params.targetSlot,
      message,
      pointsDelta,
      currentRoundScore: player.currentRoundScore,
      totalScore: this.computeLivePlayerTotal(room, player),
      streak: player.streak,
      mistakesInRound: player.mistakesInRound,
      installedPartIds: [...player.installedPartIds],
      canPowerOn: player.installedPartIds.length >= blueprint.requiredPartIds.length,
    });

    if (room.status !== 'playing') {
      return makeReply(false, 'Babak belum aktif atau sudah berakhir.', 0);
    }
    if (player.completedRound) {
      return makeReply(false, 'Anda sudah menyelesaikan perakitan babak ini.', 0);
    }

    const part = PARTS_CATALOG[params.partId];
    if (!part || !blueprint.trayPartIds.includes(params.partId)) {
      return makeReply(false, 'Komponen tidak tersedia pada babak ini.', 0);
    }

    if (player.installedPartIds.includes(params.partId)) {
      return makeReply(false, `${part.shortName} sudah terpasang di slotnya.`, 0);
    }

    player.attemptsInRound += 1;

    const recordMistake = (reason: string): InstallAttemptResult => {
      player.mistakesInRound += 1;
      player.streak = 0;
      player.failedPartIdsInRound.add(params.partId);
      const before = player.currentRoundScore;
      player.currentRoundScore = Math.max(0, player.currentRoundScore - 20);
      const delta = player.currentRoundScore - before;
      this.persistPlayerPartialProgress(room, player);
      this.broadcastRoomState(room);
      return makeReply(false, reason, delta);
    };

    if (part.isDistractor) {
      return recordMistake(
        part.distractorReason || 'Komponen ini tidak kompatibel dengan PC yang dirakit.'
      );
    }

    if (part.targetSlot !== params.targetSlot) {
      return recordMistake(
        `Slot kurang tepat! ${part.shortName} tidak dipasang di ${SLOT_LABELS[params.targetSlot]}.`
      );
    }

    const prereqError = getPrerequisiteHint(part, player.installedPartIds);
    if (prereqError) {
      return recordMistake(prereqError);
    }

    // Valid installation
    player.installedPartIds.push(part.id);
    const isFirstTry = !player.failedPartIdsInRound.has(part.id);
    if (isFirstTry) {
      player.correctFirstInRound += 1;
      player.streak += 1;
    } else {
      player.streak = 0;
    }

    const firstTryBonus = isFirstTry ? 50 : 0;
    const streakBonus = isFirstTry ? Math.min(5, player.streak) * 10 : 0;
    const delta = 100 + firstTryBonus + streakBonus;
    player.currentRoundScore += delta;

    this.persistPlayerPartialProgress(room, player);
    this.broadcastRoomState(room);

    const remaining = blueprint.requiredPartIds.length - player.installedPartIds.length;
    const message =
      remaining > 0
        ? `${part.shortName} terpasang rapi (+${delta} poin). Sisa ${remaining} komponen.`
        : `${part.shortName} terpasang! Klik tombol Nyalakan PC (Uji POST) untuk mengunci waktu!`;

    return makeReply(true, message, delta);
  }

  powerOnPC(params: { code: string; playerToken: string }): {
    ok: boolean;
    message: string;
    roundScore?: number;
    speedBonus?: number;
    finishRank?: number;
    elapsedMs?: number;
    snapshot?: RoomSnapshot;
  } {
    const room = this.getOrLoadRoom(params.code);
    if (!room) return { ok: false, message: 'Room tidak ditemukan.' };
    if (room.status !== 'playing' || !room.roundStartedAt) {
      return { ok: false, message: 'Babak sudah selesai.' };
    }

    const player = Array.from(room.players.values()).find(
      (p) => p.playerToken === params.playerToken
    );
    if (!player) return { ok: false, message: 'Peserta tidak ditemukan.' };
    if (player.completedRound) {
      return { ok: false, message: 'PC Anda sudah dinyalakan dan waktu telah dicatat.' };
    }

    const blueprint = getRoundBlueprint(room.currentRound);
    if (player.installedPartIds.length < blueprint.requiredPartIds.length) {
      return {
        ok: false,
        message: 'Lengkapi semua komponen wajib terlebih dahulu sebelum menyalakan PC.',
      };
    }

    const now = Date.now();
    const elapsedMs = Math.max(1000, Math.min(room.roundDurationSec * 1000, now - room.roundStartedAt));
    const totalMs = room.roundDurationSec * 1000;
    const remainingRatio = Math.max(0, (totalMs - elapsedMs) / totalMs);
    const speedBonus = Math.round(remainingRatio * 400);

    const finishedCount = Array.from(room.players.values()).filter((p) => p.completedRound).length;
    const finishRank = finishedCount + 1;
    const rankBonus =
      finishRank === 1 ? 150 : finishRank === 2 ? 100 : finishRank === 3 ? 60 : 30;
    const perfectBonus = player.mistakesInRound === 0 ? 100 : 0;

    const accuracyScore = player.currentRoundScore + perfectBonus;
    const totalRoundScore = accuracyScore + speedBonus + rankBonus;
    const accuracyPct =
      player.attemptsInRound > 0
        ? Math.min(100, Math.round((player.installedPartIds.length / player.attemptsInRound) * 100))
        : 100;

    player.currentRoundScore = totalRoundScore;
    player.completedRound = true;
    player.poweredOn = true;
    player.finishRank = finishRank;
    player.roundElapsedMs = elapsedMs;

    this.repo.upsertRoundResult({
      roomId: room.roomId,
      roundNumber: room.currentRound,
      playerId: player.playerId,
      score: totalRoundScore,
      speedBonus: speedBonus + rankBonus,
      accuracyScore,
      elapsedMs,
      mistakes: player.mistakesInRound,
      correctFirst: player.correctFirstInRound,
      attempts: player.attemptsInRound,
      totalSteps: blueprint.requiredPartIds.length,
      accuracyPct,
      completed: true,
      finishRank,
      installedParts: player.installedPartIds,
      finishedAt: new Date().toISOString(),
    });

    this.syncPlayerAggregateFromDb(room, player);
    this.broadcastRoomState(room);

    // Auto-end the round shortly after every connected player finishes so the class keeps moving.
    const connectedPlayers = Array.from(room.players.values()).filter((p) => p.socketIds.size > 0);
    const allConnectedDone =
      connectedPlayers.length > 0 && connectedPlayers.every((p) => p.completedRound);
    if (allConnectedDone && !room.autoEndTimer) {
      room.autoEndTimer = setTimeout(() => {
        this.concludeRound(room);
      }, 2200);
    }

    return {
      ok: true,
      message: `BOOT POST BERHASIL! Urutan ke-${finishRank}, bonus kecepatan +${speedBonus + rankBonus} poin!`,
      roundScore: totalRoundScore,
      speedBonus: speedBonus + rankBonus,
      finishRank,
      elapsedMs,
      snapshot: this.buildSnapshot(room),
    };
  }

  forceEndRound(params: { code: string; hostToken: string }): { ok: boolean; error?: string } {
    const room = this.getOrLoadRoom(params.code);
    if (!room) return { ok: false, error: 'Room tidak ditemukan.' };
    if (room.hostToken !== params.hostToken) return { ok: false, error: 'Akses ditolak.' };
    if (room.status !== 'playing' && room.status !== 'countdown') {
      return { ok: false, error: 'Tidak ada babak aktif yang perlu diakhiri.' };
    }
    this.concludeRound(room);
    return { ok: true };
  }

  finishSession(params: { code: string; hostToken: string }): { ok: boolean; error?: string } {
    const room = this.getOrLoadRoom(params.code);
    if (!room) return { ok: false, error: 'Room tidak ditemukan.' };
    if (room.hostToken !== params.hostToken) return { ok: false, error: 'Akses ditolak.' };

    if (room.status === 'playing' || room.status === 'countdown') {
      this.concludeRound(room, true);
      return { ok: true };
    }

    room.status = 'finished';
    this.repo.updateRoomState({
      roomId: room.roomId,
      status: 'finished',
      currentRound: room.currentRound,
      roundStartedAt: null,
    });
    this.broadcastRoomState(room);
    return { ok: true };
  }

  private concludeRound(room: RuntimeRoom, forceFinal = false): void {
    if (room.countdownTimer) clearTimeout(room.countdownTimer);
    if (room.roundTimer) clearTimeout(room.roundTimer);
    if (room.autoEndTimer) clearTimeout(room.autoEndTimer);
    room.countdownTimer = undefined;
    room.roundTimer = undefined;
    room.autoEndTimer = undefined;

    if (room.status === 'round_ended' || room.status === 'finished') return;

    const blueprint = getRoundBlueprint(room.currentRound);
    const maxMs = room.roundDurationSec * 1000;

    for (const player of room.players.values()) {
      if (!player.completedRound) {
        const accuracyPct =
          player.attemptsInRound > 0
            ? Math.min(100, Math.round((player.installedPartIds.length / player.attemptsInRound) * 100))
            : 100;
        const elapsedMs = room.roundStartedAt ? Math.min(maxMs, Date.now() - room.roundStartedAt) : maxMs;
        this.repo.upsertRoundResult({
          roomId: room.roomId,
          roundNumber: room.currentRound,
          playerId: player.playerId,
          score: player.currentRoundScore,
          speedBonus: 0,
          accuracyScore: player.currentRoundScore,
          elapsedMs,
          mistakes: player.mistakesInRound,
          correctFirst: player.correctFirstInRound,
          attempts: player.attemptsInRound,
          totalSteps: blueprint.requiredPartIds.length,
          accuracyPct,
          completed: false,
          finishRank: null,
          installedParts: player.installedPartIds,
          finishedAt: new Date().toISOString(),
        });
        this.syncPlayerAggregateFromDb(room, player);
      }
    }

    const isLastRound = forceFinal || room.currentRound >= room.totalRounds;
    room.status = isLastRound ? 'finished' : 'round_ended';
    room.countdownEndsAt = null;
    room.roundStartedAt = null;
    room.roundEndsAt = null;

    this.repo.updateRoomState({
      roomId: room.roomId,
      status: room.status,
      currentRound: room.currentRound,
      roundStartedAt: null,
    });

    this.broadcastRoomState(room);
  }

  private persistPlayerPartialProgress(room: RuntimeRoom, player: RuntimePlayer): void {
    const blueprint = getRoundBlueprint(room.currentRound);
    const accuracyPct =
      player.attemptsInRound > 0
        ? Math.min(100, Math.round((player.installedPartIds.length / player.attemptsInRound) * 100))
        : 100;

    this.repo.upsertRoundResult({
      roomId: room.roomId,
      roundNumber: room.currentRound,
      playerId: player.playerId,
      score: player.currentRoundScore,
      speedBonus: 0,
      accuracyScore: player.currentRoundScore,
      elapsedMs: room.roundStartedAt ? Math.max(0, Date.now() - room.roundStartedAt) : 0,
      mistakes: player.mistakesInRound,
      correctFirst: player.correctFirstInRound,
      attempts: player.attemptsInRound,
      totalSteps: blueprint.requiredPartIds.length,
      accuracyPct,
      completed: false,
      finishRank: null,
      installedParts: player.installedPartIds,
      finishedAt: null,
    });
    this.syncPlayerAggregateFromDb(room, player);
  }

  private syncPlayerAggregateFromDb(room: RuntimeRoom, player: RuntimePlayer): void {
    const rows = this.repo.getPlayersForRoom(room.roomId);
    const fresh = rows.find((r) => r.id === player.playerId);
    if (!fresh) return;
    player.totalScore = fresh.total_score;
    player.totalTimeMs = fresh.total_time_ms;
    player.totalMistakes = fresh.total_mistakes;
    player.totalCorrectFirst = fresh.total_correct_first;
    player.totalAttempts = fresh.total_attempts;
  }

  private computeLivePlayerTotal(_room: RuntimeRoom, player: RuntimePlayer): number {
    return player.totalScore;
  }

  handleDisconnect(socketId: string): void {
    for (const room of this.rooms.values()) {
      let changed = false;
      if (room.hostSocketIds.has(socketId)) {
        room.hostSocketIds.delete(socketId);
      }
      for (const player of room.players.values()) {
        if (player.socketIds.has(socketId)) {
          player.socketIds.delete(socketId);
          changed = true;
        }
      }
      if (changed) {
        this.broadcastRoomState(room);
      }
    }
  }

  broadcastRoomState(room: RuntimeRoom): void {
    const snapshot = this.buildSnapshot(room);
    this.io.to(`room:${room.code}`).emit('room:state', snapshot);
  }

  buildSnapshot(room: RuntimeRoom): RoomSnapshot {
    const roundResults = this.repo.getRoundResultsForRoom(room.roomId);

    const players: PlayerProgressState[] = Array.from(room.players.values()).map((p) => ({
      playerId: p.playerId,
      name: p.name,
      schoolOrigin: p.schoolOrigin,
      isConnected: p.socketIds.size > 0,
      totalScore: p.totalScore,
      totalTimeMs: p.totalTimeMs,
      totalMistakes: p.totalMistakes,
      totalCorrectFirst: p.totalCorrectFirst,
      totalAttempts: p.totalAttempts,
      currentRoundScore: p.currentRoundScore,
      installedPartIds: [...p.installedPartIds],
      streak: p.streak,
      mistakesInRound: p.mistakesInRound,
      attemptsInRound: p.attemptsInRound,
      correctFirstInRound: p.correctFirstInRound,
      completedRound: p.completedRound,
      finishRank: p.finishRank,
      roundElapsedMs: p.roundElapsedMs,
      poweredOn: p.poweredOn,
    }));

    // Build complete leaderboard from rank 1 to last place
    const resultsByPlayer = new Map<number, typeof roundResults>();
    for (const rr of roundResults) {
      const list = resultsByPlayer.get(rr.playerId) ?? [];
      list.push(rr);
      resultsByPlayer.set(rr.playerId, list);
    }

    const rawBoard = players.map((p) => {
      const pResults = resultsByPlayer.get(p.playerId) ?? [];
      const roundsCompleted = pResults.filter((r) => r.completed).length;
      const totalInstalledSteps = pResults.reduce((acc, r) => acc + (r.completed ? r.totalSteps : 0), 0);
      const totalAttempts = p.totalAttempts;
      // Use average accuracy across rounds if attempts exist; default 100 before first action
      const avgAccuracy =
        pResults.length > 0
          ? Math.round(pResults.reduce((acc, r) => acc + r.accuracyPct, 0) / pResults.length)
          : totalAttempts > 0
            ? Math.min(100, Math.round((totalInstalledSteps / totalAttempts) * 100))
            : 100;

      return {
        playerId: p.playerId,
        name: p.name,
        schoolOrigin: p.schoolOrigin,
        totalScore: p.totalScore,
        totalTimeMs: p.totalTimeMs,
        accuracyPct: avgAccuracy,
        totalMistakes: p.totalMistakes,
        roundsCompleted,
        roundScores: pResults.map((r) => ({
          roundNumber: r.roundNumber,
          score: r.score,
          elapsedMs: r.elapsedMs,
          accuracyPct: r.accuracyPct,
          completed: r.completed,
        })),
      };
    });

    rawBoard.sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.roundsCompleted !== a.roundsCompleted) return b.roundsCompleted - a.roundsCompleted;
      if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct;
      if (a.totalTimeMs !== b.totalTimeMs) return a.totalTimeMs - b.totalTimeMs;
      return a.name.localeCompare(b.name);
    });

    const leaderboard: LeaderboardEntry[] = rawBoard.map((entry, idx) => ({
      rank: idx + 1,
      ...entry,
    }));

    return {
      roomId: room.roomId,
      code: room.code,
      title: room.title,
      teacherName: room.teacherName,
      status: room.status,
      totalRounds: room.totalRounds,
      currentRound: room.currentRound,
      roundDurationSec: room.roundDurationSec,
      countdownEndsAt: room.countdownEndsAt,
      roundStartedAt: room.roundStartedAt,
      roundEndsAt: room.roundEndsAt,
      serverNow: Date.now(),
      players,
      leaderboard,
      roundResults,
    };
  }
}
