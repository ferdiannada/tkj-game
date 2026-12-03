import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { io as createClient, type Socket } from 'socket.io-client';
import { createAppServer } from '../server/index.js';
import { getRoundBlueprint } from '../shared/pcCatalog.js';
import type { InstallAttemptResult, RoomSnapshot } from '../shared/types.js';

function emit<T>(socket: Socket, event: string, payload: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timeout on ${event}`)), 6000);
    socket.emit(event, payload, (res: T) => {
      clearTimeout(t);
      resolve(res);
    });
  });
}

function waitForStatus(socket: Socket, targetStatus: string, timeoutMs = 8000): Promise<RoomSnapshot> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('room:state', handler);
      reject(new Error(`Timed out waiting for status=${targetStatus}`));
    }, timeoutMs);
    const handler = (snap: RoomSnapshot) => {
      if (snap.status === targetStatus) {
        clearTimeout(timer);
        socket.off('room:state', handler);
        resolve(snap);
      }
    };
    socket.on('room:state', handler);
  });
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'game-tkj-e2e-'));
  const dbPath = path.join(tmpDir, 'test.db');

  let srv = createAppServer({ dbPath, adminPin: 'TESTPIN99' });
  await new Promise<void>((resolve) => srv.httpServer.listen(0, '127.0.0.1', resolve));
  const addr = srv.httpServer.address();
  assert(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 0. Verify room creation is blocked without admin auth & wrong PIN fails
    const unauthCreate = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unauthorized', teacherName: 'Hacker' }),
    });
    assert.equal(unauthCreate.status, 401);

    const badLogin = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: 'SALAH123' }),
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: 'TESTPIN99', teacherName: 'Pak Ahmad' }),
    });
    assert.equal(goodLogin.status, 200);
    const { adminToken } = (await goodLogin.json()) as { adminToken: string };
    assert(adminToken.length > 16);

    // 1. Create Room via REST API using Admin Bearer token
    const createRes = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Lomba Rakit PC SMPN 1 Sempu',
        teacherName: 'Pak Ahmad',
        totalRounds: 2,
        roundDurationSec: 120,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { code: string; hostToken: string; snapshot: RoomSnapshot };
    assert.equal(created.code.length, 6);

    // 2. Connect Host + 3 Students + 1 Kick-test Student
    const hostSocket = createClient(baseUrl, { transports: ['websocket'] });
    const andiSocket = createClient(baseUrl, { transports: ['websocket'] });
    const bimaSocket = createClient(baseUrl, { transports: ['websocket'] });
    const citraSocket = createClient(baseUrl, { transports: ['websocket'] });
    const intruderSocket = createClient(baseUrl, { transports: ['websocket'] });

    await Promise.all([
      new Promise<void>((r) => hostSocket.on('connect', r)),
      new Promise<void>((r) => andiSocket.on('connect', r)),
      new Promise<void>((r) => bimaSocket.on('connect', r)),
      new Promise<void>((r) => citraSocket.on('connect', r)),
      new Promise<void>((r) => intruderSocket.on('connect', r)),
    ]);

    const hostSub = await emit<{ ok: boolean; snapshot: RoomSnapshot }>(hostSocket, 'host:subscribe', {
      code: created.code,
      hostToken: created.hostToken,
    });
    assert.equal(hostSub.ok, true);

    const andiJoin = await emit<{ ok: boolean; playerToken: string; playerId: number }>(
      andiSocket,
      'player:subscribe',
      { code: created.code, name: 'Andi Pratama', schoolOrigin: 'SMPN 1 Sempu' }
    );
    assert.equal(andiJoin.ok, true);

    // Duplicate name rejected
    const dupJoin = await emit<{ ok: boolean; error?: string }>(bimaSocket, 'player:subscribe', {
      code: created.code,
      name: 'andi pratama',
      schoolOrigin: 'SMPN 2 Sempu',
    });
    assert.equal(dupJoin.ok, false);

    const bimaJoin = await emit<{ ok: boolean; playerToken: string; playerId: number }>(
      bimaSocket,
      'player:subscribe',
      { code: created.code, name: 'Bima Wijaya', schoolOrigin: 'SMPN 2 Sempu' }
    );
    assert.equal(bimaJoin.ok, true);

    const citraJoin = await emit<{ ok: boolean; playerToken: string; playerId: number }>(
      citraSocket,
      'player:subscribe',
      { code: created.code, name: 'Citra Lestari', schoolOrigin: 'MTs Al Azhar' }
    );
    assert.equal(citraJoin.ok, true);

    const intruderJoin = await emit<{ ok: boolean; playerId: number }>(intruderSocket, 'player:subscribe', {
      code: created.code,
      name: 'Iseng',
      schoolOrigin: 'Unknown',
    });
    assert.equal(intruderJoin.ok, true);

    const kickedPromise = new Promise<{ message: string }>((resolve) => {
      intruderSocket.once('room:kicked', resolve);
    });
    const kickRes = await emit<{ ok: boolean }>(hostSocket, 'host:kick_player', {
      code: created.code,
      hostToken: created.hostToken,
      playerId: intruderJoin.playerId,
    });
    assert.equal(kickRes.ok, true);
    const kickedPayload = await kickedPromise;
    assert.match(kickedPayload.message, /mengeluarkan/i);
    intruderSocket.disconnect();

    // 3. Start Round 1 simultaneously
    const r1PlayingPromise = waitForStatus(hostSocket, 'playing', 6000);
    const startR1 = await emit<{ ok: boolean }>(hostSocket, 'host:start_round', {
      code: created.code,
      hostToken: created.hostToken,
    });
    assert.equal(startR1.ok, true);
    await r1PlayingPromise;

    // 4. Test accuracy validations on Bima (distractor, wrong slot, wrong order)
    const distractorAttempt = await emit<InstallAttemptResult>(bimaSocket, 'player:attempt_install', {
      code: created.code,
      playerToken: bimaJoin.playerToken,
      partId: 'ram_ddr3_distractor',
      targetSlot: 'slot-ram',
    });
    assert.equal(distractorAttempt.ok, false);
    assert.equal(distractorAttempt.mistakesInRound, 1);

    const wrongSlotAttempt = await emit<InstallAttemptResult>(bimaSocket, 'player:attempt_install', {
      code: created.code,
      playerToken: bimaJoin.playerToken,
      partId: 'mobo_b760',
      targetSlot: 'slot-psu',
    });
    assert.equal(wrongSlotAttempt.ok, false);

    const wrongOrderAttempt = await emit<InstallAttemptResult>(bimaSocket, 'player:attempt_install', {
      code: created.code,
      playerToken: bimaJoin.playerToken,
      partId: 'cpu_i5',
      targetSlot: 'slot-cpu',
    });
    assert.equal(wrongOrderAttempt.ok, false);

    // Complete Round 1 for all 3 players (Andi fastest & 100% accurate -> Bima -> Citra)
    const r1 = getRoundBlueprint(1);
    const installAll = async (sock: Socket, token: string, bp: typeof r1) => {
      const slotById: Record<string, string> = {
        mobo_b760: 'slot-motherboard',
        cpu_i5: 'slot-cpu',
        thermal_paste: 'slot-cpu',
        cooler_tower: 'slot-cpu',
        ram_ddr5_16: 'slot-ram',
        ssd_nvme_1tb: 'slot-m2',
        psu_550: 'slot-psu',
        cables_basic: 'slot-cables',
        mobo_creator: 'slot-motherboard',
        cpu_i7: 'slot-cpu',
        cooler_dual: 'slot-cpu',
        ram_ddr5_32: 'slot-ram',
        psu_750: 'slot-psu',
        gpu_rtx4070: 'slot-gpu',
        cables_gpu: 'slot-cables',
      };
      for (const pid of bp.requiredPartIds) {
        const res = await emit<InstallAttemptResult>(sock, 'player:attempt_install', {
          code: created.code,
          playerToken: token,
          partId: pid,
          targetSlot: slotById[pid],
        });
        assert.equal(res.ok, true, `Expected ${pid} to install cleanly, got: ${res.message}`);
      }
      const boot = await emit<{ ok: boolean; finishRank: number }>(sock, 'player:power_on', {
        code: created.code,
        playerToken: token,
      });
      assert.equal(boot.ok, true);
      return boot.finishRank;
    };

    const r1EndedPromise = waitForStatus(hostSocket, 'round_ended', 7000);
    const andiRank1 = await installAll(andiSocket, andiJoin.playerToken, r1);
    const bimaRank1 = await installAll(bimaSocket, bimaJoin.playerToken, r1);
    const citraRank1 = await installAll(citraSocket, citraJoin.playerToken, r1);
    assert.equal(andiRank1, 1);
    assert.equal(bimaRank1, 2);
    assert.equal(citraRank1, 3);
    const r1EndedSnap = await r1EndedPromise;
    assert.equal(r1EndedSnap.leaderboard.length, 3);
    assert.equal(r1EndedSnap.leaderboard[0].name, 'Andi Pratama');

    // 5. Start & complete Round 2 (cumulative points -> finished)
    const r2PlayingPromise = waitForStatus(hostSocket, 'playing', 6000);
    const startR2 = await emit<{ ok: boolean }>(hostSocket, 'host:start_round', {
      code: created.code,
      hostToken: created.hostToken,
    });
    assert.equal(startR2.ok, true);
    await r2PlayingPromise;

    const r2 = getRoundBlueprint(2);
    const finalFinishedPromise = waitForStatus(hostSocket, 'finished', 7000);
    await installAll(andiSocket, andiJoin.playerToken, r2);
    await installAll(bimaSocket, bimaJoin.playerToken, r2);
    await installAll(citraSocket, citraJoin.playerToken, r2);
    const finalSnap = await finalFinishedPromise;

    assert.equal(finalSnap.leaderboard.length, 3);
    assert.equal(finalSnap.leaderboard[0].rank, 1);
    assert.equal(finalSnap.leaderboard[0].name, 'Andi Pratama');
    assert.equal(finalSnap.leaderboard[0].accuracyPct, 100);
    assert.equal(finalSnap.leaderboard[0].roundsCompleted, 2);
    assert.equal(finalSnap.leaderboard[2].rank, 3);
    assert(finalSnap.leaderboard[0].totalScore > finalSnap.leaderboard[1].totalScore);
    assert(finalSnap.leaderboard[1].totalScore > finalSnap.leaderboard[2].totalScore);

    // 6. Verify CSV export and Global Leaderboard endpoint
    const csvRes = await fetch(`${baseUrl}/api/rooms/${created.code}/export.csv`);
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert(csvText.includes('Andi Pratama'));
    assert(csvText.includes('Citra Lestari'));

    hostSocket.disconnect();
    andiSocket.disconnect();
    bimaSocket.disconnect();
    citraSocket.disconnect();

    // 7. Simulate server restart & verify SQLite persistence
    await new Promise<void>((resolve) => srv.httpServer.close(() => resolve()));
    srv.db.close();

    srv = createAppServer({ dbPath });
    await new Promise<void>((resolve) => srv.httpServer.listen(0, '127.0.0.1', resolve));
    const addr2 = srv.httpServer.address();
    assert(addr2 && typeof addr2 === 'object');
    const baseUrl2 = `http://127.0.0.1:${addr2.port}`;

    const reloadedRoomRes = await fetch(`${baseUrl2}/api/rooms/${created.code}`);
    assert.equal(reloadedRoomRes.status, 200);
    const reloadedRoom = (await reloadedRoomRes.json()) as RoomSnapshot;
    assert.equal(reloadedRoom.status, 'finished');
    assert.equal(reloadedRoom.leaderboard[0].name, 'Andi Pratama');
    assert.equal(reloadedRoom.leaderboard[0].totalScore, finalSnap.leaderboard[0].totalScore);

    const globalRes = await fetch(`${baseUrl2}/api/leaderboard/global`);
    assert.equal(globalRes.status, 200);
    const globalData = (await globalRes.json()) as { records: Array<{ playerName: string }>; rooms: Array<{ code: string }> };
    assert(globalData.records.some((r) => r.playerName === 'Andi Pratama'));
    assert(globalData.rooms.some((r) => r.code === created.code));

    // Verify persisted admin session works after restart, lists room, and logout invalidates it
    const adminRoomsRes = await fetch(`${baseUrl2}/api/admin/rooms`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminRoomsRes.status, 200);
    const adminRoomsData = (await adminRoomsRes.json()) as { rooms: Array<{ code: string; hostToken: string }> };
    assert(adminRoomsData.rooms.some((r) => r.code === created.code && r.hostToken === created.hostToken));

    await fetch(`${baseUrl2}/api/admin/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const sessionAfterLogout = await fetch(`${baseUrl2}/api/admin/session`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(sessionAfterLogout.status, 401);

    console.log('E2E_ALL_PASSED', {
      roomCode: created.code,
      winner: reloadedRoom.leaderboard[0].name,
      winnerScore: reloadedRoom.leaderboard[0].totalScore,
      thirdPlace: reloadedRoom.leaderboard[2].name,
      thirdScore: reloadedRoom.leaderboard[2].totalScore,
    });
  } finally {
    await new Promise<void>((resolve) => srv.httpServer.close(() => resolve()));
    srv.db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
