import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import type {
  GlobalRecord,
  PastRoomSummary,
  RoomStatus,
  RoundResultEntry,
} from '../shared/types.js';

export interface DbRoomRow {
  id: number;
  code: string;
  title: string;
  teacher_name: string;
  host_token: string;
  total_rounds: number;
  round_duration_sec: number;
  current_round: number;
  status: RoomStatus;
  round_started_at: number | null;
  created_at: string;
  updated_at: string;
}

export interface DbPlayerRow {
  id: number;
  room_id: number;
  player_token: string;
  name: string;
  school_origin: string;
  total_score: number;
  total_time_ms: number;
  total_mistakes: number;
  total_correct_first: number;
  total_attempts: number;
  joined_at: string;
}

export interface DbRoundResultRow {
  id: number;
  room_id: number;
  round_number: number;
  player_id: number;
  score: number;
  speed_bonus: number;
  accuracy_score: number;
  elapsed_ms: number;
  mistakes: number;
  correct_first: number;
  attempts: number;
  total_steps: number;
  accuracy_pct: number;
  completed: number;
  finish_rank: number | null;
  installed_parts_json: string;
  finished_at: string | null;
}

const DEFAULT_DB_PATH = path.resolve(process.cwd(), 'data', 'game-tkj.db');

export function initDatabase(dbPath = process.env.DATABASE_PATH || DEFAULT_DB_PATH): Database.Database {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  // WAL mode handles concurrent Socket.IO room reads and writes without lock contention.
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      teacher_name TEXT NOT NULL,
      host_token TEXT NOT NULL,
      total_rounds INTEGER NOT NULL DEFAULT 2,
      round_duration_sec INTEGER NOT NULL DEFAULT 180,
      current_round INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'lobby',
      round_started_at INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      player_token TEXT NOT NULL,
      name TEXT NOT NULL,
      school_origin TEXT NOT NULL DEFAULT '',
      total_score INTEGER NOT NULL DEFAULT 0,
      total_time_ms INTEGER NOT NULL DEFAULT 0,
      total_mistakes INTEGER NOT NULL DEFAULT 0,
      total_correct_first INTEGER NOT NULL DEFAULT 0,
      total_attempts INTEGER NOT NULL DEFAULT 0,
      joined_at TEXT NOT NULL,
      UNIQUE(room_id, player_token)
    );

    CREATE TABLE IF NOT EXISTS round_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      round_number INTEGER NOT NULL,
      player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      score INTEGER NOT NULL DEFAULT 0,
      speed_bonus INTEGER NOT NULL DEFAULT 0,
      accuracy_score INTEGER NOT NULL DEFAULT 0,
      elapsed_ms INTEGER NOT NULL DEFAULT 0,
      mistakes INTEGER NOT NULL DEFAULT 0,
      correct_first INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 0,
      total_steps INTEGER NOT NULL DEFAULT 0,
      accuracy_pct INTEGER NOT NULL DEFAULT 100,
      completed INTEGER NOT NULL DEFAULT 0,
      finish_rank INTEGER,
      installed_parts_json TEXT NOT NULL DEFAULT '[]',
      finished_at TEXT,
      UNIQUE(room_id, round_number, player_id)
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      teacher_name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_rooms_code ON rooms(code);
    CREATE INDEX IF NOT EXISTS idx_players_room ON players(room_id);
    CREATE INDEX IF NOT EXISTS idx_round_results_room_round ON round_results(room_id, round_number);
  `);

  return db;
}

export class GameRepository {
  constructor(private readonly db: Database.Database) {}

  createRoom(params: {
    code: string;
    title: string;
    teacherName: string;
    hostToken: string;
    totalRounds: number;
    roundDurationSec: number;
  }): DbRoomRow {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO rooms (code, title, teacher_name, host_token, total_rounds, round_duration_sec, current_round, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, 'lobby', ?, ?)
    `);
    const info = stmt.run(
      params.code,
      params.title,
      params.teacherName,
      params.hostToken,
      params.totalRounds,
      params.roundDurationSec,
      now,
      now
    );
    return this.getRoomById(Number(info.lastInsertRowid))!;
  }

  getRoomByCode(code: string): DbRoomRow | undefined {
    return this.db
      .prepare('SELECT * FROM rooms WHERE code = ?')
      .get(code.toUpperCase()) as DbRoomRow | undefined;
  }

  getRoomById(id: number): DbRoomRow | undefined {
    return this.db.prepare('SELECT * FROM rooms WHERE id = ?').get(id) as DbRoomRow | undefined;
  }

  updateRoomState(params: {
    roomId: number;
    status: RoomStatus;
    currentRound: number;
    roundStartedAt: number | null;
  }): void {
    this.db
      .prepare(
        'UPDATE rooms SET status = ?, current_round = ?, round_started_at = ?, updated_at = ? WHERE id = ?'
      )
      .run(params.status, params.currentRound, params.roundStartedAt, new Date().toISOString(), params.roomId);
  }

  upsertPlayer(params: {
    roomId: number;
    playerToken: string;
    name: string;
    schoolOrigin: string;
  }): DbPlayerRow {
    const existing = this.db
      .prepare('SELECT * FROM players WHERE room_id = ? AND player_token = ?')
      .get(params.roomId, params.playerToken) as DbPlayerRow | undefined;

    if (existing) {
      this.db
        .prepare('UPDATE players SET name = ?, school_origin = ? WHERE id = ?')
        .run(params.name, params.schoolOrigin, existing.id);
      return this.db.prepare('SELECT * FROM players WHERE id = ?').get(existing.id) as DbPlayerRow;
    }

    const info = this.db
      .prepare(
        'INSERT INTO players (room_id, player_token, name, school_origin, joined_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(params.roomId, params.playerToken, params.name, params.schoolOrigin, new Date().toISOString());

    return this.db
      .prepare('SELECT * FROM players WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as DbPlayerRow;
  }

  removePlayer(roomId: number, playerId: number): void {
    this.db.prepare('DELETE FROM players WHERE room_id = ? AND id = ?').run(roomId, playerId);
  }

  getPlayersForRoom(roomId: number): DbPlayerRow[] {
    return this.db
      .prepare('SELECT * FROM players WHERE room_id = ? ORDER BY id ASC')
      .all(roomId) as DbPlayerRow[];
  }

  upsertRoundResult(params: {
    roomId: number;
    roundNumber: number;
    playerId: number;
    score: number;
    speedBonus: number;
    accuracyScore: number;
    elapsedMs: number;
    mistakes: number;
    correctFirst: number;
    attempts: number;
    totalSteps: number;
    accuracyPct: number;
    completed: boolean;
    finishRank: number | null;
    installedParts: string[];
    finishedAt: string | null;
  }): void {
    const stmt = this.db.prepare(`
      INSERT INTO round_results (
        room_id, round_number, player_id, score, speed_bonus, accuracy_score,
        elapsed_ms, mistakes, correct_first, attempts, total_steps, accuracy_pct,
        completed, finish_rank, installed_parts_json, finished_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(room_id, round_number, player_id) DO UPDATE SET
        score = excluded.score,
        speed_bonus = excluded.speed_bonus,
        accuracy_score = excluded.accuracy_score,
        elapsed_ms = excluded.elapsed_ms,
        mistakes = excluded.mistakes,
        correct_first = excluded.correct_first,
        attempts = excluded.attempts,
        total_steps = excluded.total_steps,
        accuracy_pct = excluded.accuracy_pct,
        completed = excluded.completed,
        finish_rank = excluded.finish_rank,
        installed_parts_json = excluded.installed_parts_json,
        finished_at = excluded.finished_at
    `);
    stmt.run(
      params.roomId,
      params.roundNumber,
      params.playerId,
      params.score,
      params.speedBonus,
      params.accuracyScore,
      params.elapsedMs,
      params.mistakes,
      params.correctFirst,
      params.attempts,
      params.totalSteps,
      params.accuracyPct,
      params.completed ? 1 : 0,
      params.finishRank,
      JSON.stringify(params.installedParts),
      params.finishedAt
    );

    this.recalculatePlayerTotals(params.roomId, params.playerId);
  }

  recalculatePlayerTotals(roomId: number, playerId: number): void {
    const agg = this.db
      .prepare(`
        SELECT
          COALESCE(SUM(score), 0) AS total_score,
          COALESCE(SUM(elapsed_ms), 0) AS total_time_ms,
          COALESCE(SUM(mistakes), 0) AS total_mistakes,
          COALESCE(SUM(correct_first), 0) AS total_correct_first,
          COALESCE(SUM(attempts), 0) AS total_attempts
        FROM round_results
        WHERE room_id = ? AND player_id = ?
      `)
      .get(roomId, playerId) as {
      total_score: number;
      total_time_ms: number;
      total_mistakes: number;
      total_correct_first: number;
      total_attempts: number;
    };

    this.db
      .prepare(`
        UPDATE players
        SET total_score = ?, total_time_ms = ?, total_mistakes = ?, total_correct_first = ?, total_attempts = ?
        WHERE id = ?
      `)
      .run(
        agg.total_score,
        agg.total_time_ms,
        agg.total_mistakes,
        agg.total_correct_first,
        agg.total_attempts,
        playerId
      );
  }

  getRoundResultsForRoom(roomId: number): RoundResultEntry[] {
    const rows = this.db
      .prepare(`
        SELECT rr.*, p.name, p.school_origin
        FROM round_results rr
        JOIN players p ON p.id = rr.player_id
        WHERE rr.room_id = ?
        ORDER BY rr.round_number ASC, rr.score DESC, rr.elapsed_ms ASC
      `)
      .all(roomId) as Array<DbRoundResultRow & { name: string; school_origin: string }>;

    return rows.map((r) => ({
      playerId: r.player_id,
      name: r.name,
      schoolOrigin: r.school_origin,
      roundNumber: r.round_number,
      score: r.score,
      speedBonus: r.speed_bonus,
      accuracyScore: r.accuracy_score,
      elapsedMs: r.elapsed_ms,
      mistakes: r.mistakes,
      correctFirst: r.correct_first,
      totalSteps: r.total_steps,
      accuracyPct: r.accuracy_pct,
      completed: r.completed === 1,
      finishRank: r.finish_rank,
    }));
  }

  getRawRoundResultsForRound(roomId: number, roundNumber: number): DbRoundResultRow[] {
    return this.db
      .prepare('SELECT * FROM round_results WHERE room_id = ? AND round_number = ?')
      .all(roomId, roundNumber) as DbRoundResultRow[];
  }

  getGlobalLeaderboard(limit = 50): GlobalRecord[] {
    const rows = this.db
      .prepare(`
        SELECT
          p.id,
          p.name AS player_name,
          p.school_origin,
          r.code AS room_code,
          r.title AS room_title,
          p.total_score,
          p.total_time_ms,
          r.total_rounds,
          r.updated_at AS finished_at,
          COALESCE((SELECT SUM(total_steps) FROM round_results WHERE player_id = p.id), 0) AS total_steps_sum,
          p.total_attempts
        FROM players p
        JOIN rooms r ON r.id = p.room_id
        WHERE r.status IN ('round_ended', 'finished') AND p.total_score > 0
        ORDER BY p.total_score DESC, p.total_time_ms ASC
        LIMIT ?
      `)
      .all(limit) as Array<{
      id: number;
      player_name: string;
      school_origin: string;
      room_code: string;
      room_title: string;
      total_score: number;
      total_time_ms: number;
      total_rounds: number;
      finished_at: string;
      total_steps_sum: number;
      total_attempts: number;
    }>;

    return rows.map((row) => ({
      id: row.id,
      playerName: row.player_name,
      schoolOrigin: row.school_origin,
      roomCode: row.room_code,
      roomTitle: row.room_title,
      totalScore: row.total_score,
      totalTimeMs: row.total_time_ms,
      accuracyPct:
        row.total_attempts > 0
          ? Math.min(100, Math.round((row.total_steps_sum / row.total_attempts) * 100))
          : 100,
      totalRounds: row.total_rounds,
      finishedAt: row.finished_at,
    }));
  }

  createAdminSession(token: string, teacherName: string, ttlMs = 12 * 60 * 60 * 1000): number {
    const now = Date.now();
    const expiresAt = now + ttlMs;
    this.db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(now);
    this.db
      .prepare('INSERT INTO admin_sessions (token, teacher_name, created_at, expires_at) VALUES (?, ?, ?, ?)')
      .run(token, teacherName, new Date(now).toISOString(), expiresAt);
    return expiresAt;
  }

  getAdminSession(token: string): { token: string; teacherName: string; expiresAt: number } | undefined {
    const row = this.db
      .prepare('SELECT token, teacher_name, expires_at FROM admin_sessions WHERE token = ?')
      .get(token) as { token: string; teacher_name: string; expires_at: number } | undefined;
    if (!row) return undefined;
    if (row.expires_at <= Date.now()) {
      this.db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
      return undefined;
    }
    return { token: row.token, teacherName: row.teacher_name, expiresAt: row.expires_at };
  }

  deleteAdminSession(token: string): void {
    this.db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
  }

  getAdminRoomList(limit = 20): Array<PastRoomSummary & { hostToken: string; currentRound: number; roundDurationSec: number }> {
    const rows = this.db
      .prepare(`
        SELECT
          r.code,
          r.title,
          r.teacher_name,
          r.host_token,
          r.status,
          r.total_rounds,
          r.current_round,
          r.round_duration_sec,
          r.created_at,
          (SELECT COUNT(*) FROM players p WHERE p.room_id = r.id) AS player_count,
          (SELECT p.name FROM players p WHERE p.room_id = r.id ORDER BY p.total_score DESC, p.total_time_ms ASC LIMIT 1) AS winner_name,
          (SELECT p.total_score FROM players p WHERE p.room_id = r.id ORDER BY p.total_score DESC, p.total_time_ms ASC LIMIT 1) AS winner_score
        FROM rooms r
        ORDER BY r.id DESC
        LIMIT ?
      `)
      .all(limit) as Array<{
      code: string;
      title: string;
      teacher_name: string;
      host_token: string;
      status: RoomStatus;
      total_rounds: number;
      current_round: number;
      round_duration_sec: number;
      created_at: string;
      player_count: number;
      winner_name: string | null;
      winner_score: number | null;
    }>;

    return rows.map((r) => ({
      code: r.code,
      title: r.title,
      teacherName: r.teacher_name,
      hostToken: r.host_token,
      status: r.status,
      totalRounds: r.total_rounds,
      currentRound: r.current_round,
      roundDurationSec: r.round_duration_sec,
      playerCount: r.player_count,
      winnerName: r.winner_name,
      winnerScore: r.winner_score,
      createdAt: r.created_at,
    }));
  }

  getRecentRooms(limit = 20): PastRoomSummary[] {
    const rows = this.db
      .prepare(`
        SELECT
          r.code,
          r.title,
          r.teacher_name,
          r.status,
          r.total_rounds,
          r.created_at,
          (SELECT COUNT(*) FROM players p WHERE p.room_id = r.id) AS player_count,
          (SELECT p.name FROM players p WHERE p.room_id = r.id ORDER BY p.total_score DESC, p.total_time_ms ASC LIMIT 1) AS winner_name,
          (SELECT p.total_score FROM players p WHERE p.room_id = r.id ORDER BY p.total_score DESC, p.total_time_ms ASC LIMIT 1) AS winner_score
        FROM rooms r
        ORDER BY r.id DESC
        LIMIT ?
      `)
      .all(limit) as Array<{
      code: string;
      title: string;
      teacher_name: string;
      status: RoomStatus;
      total_rounds: number;
      created_at: string;
      player_count: number;
      winner_name: string | null;
      winner_score: number | null;
    }>;

    return rows.map((r) => ({
      code: r.code,
      title: r.title,
      teacherName: r.teacher_name,
      status: r.status,
      totalRounds: r.total_rounds,
      playerCount: r.player_count,
      winnerName: r.winner_name,
      winnerScore: r.winner_score,
      createdAt: r.created_at,
    }));
  }
}
