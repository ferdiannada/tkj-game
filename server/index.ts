import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { Server } from 'socket.io';
import { GameRepository, initDatabase } from './db.js';
import { GameEngine } from './gameEngine.js';
import type { SlotId } from '../shared/types.js';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const DEFAULT_ADMIN_PIN = 'TJKT2026';

function verifyPinConstantTime(inputPin: string, expectedPin: string): boolean {
  const hashA = crypto.createHash('sha256').update(inputPin).digest();
  const hashB = crypto.createHash('sha256').update(expectedPin).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function extractBearerToken(req: Request): string {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

export function createAppServer(options?: { dbPath?: string; adminPin?: string }) {
  const db = initDatabase(options?.dbPath);
  const repo = new GameRepository(db);
  const adminPin = (options?.adminPin || process.env.ADMIN_PIN || DEFAULT_ADMIN_PIN).trim();

  const loginAttempts = new Map<string, { count: number; resetAt: number }>();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Sesi admin diperlukan. Silakan login menggunakan PIN guru.' });
      return;
    }
    const session = repo.getAdminSession(token);
    if (!session) {
      res.status(401).json({ error: 'Sesi admin telah berakhir. Silakan login ulang dengan PIN.' });
      return;
    }
    (req as Request & { adminSession?: typeof session }).adminSession = session;
    next();
  };

  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  const engine = new GameEngine(repo, io);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  app.post('/api/admin/login', (req, res) => {
    const cfIp = typeof req.headers['cf-connecting-ip'] === 'string' ? req.headers['cf-connecting-ip'].trim() : '';
    const clientIp = cfIp || req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = loginAttempts.get(clientIp);
    if (record && record.resetAt > now && record.count >= 8) {
      res.status(429).json({
        error: 'Terlalu banyak percobaan PIN salah. Tunggu beberapa menit sebelum mencoba lagi.',
      });
      return;
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    const teacherName = typeof req.body?.teacherName === 'string' ? req.body.teacherName.trim().slice(0, 50) : '';

    if (!pin || !verifyPinConstantTime(pin, adminPin)) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      loginAttempts.set(clientIp, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + 5 * 60 * 1000,
      });
      res.status(401).json({ error: 'PIN Admin salah. Periksa kembali PIN khusus guru/admin.' });
      return;
    }

    loginAttempts.delete(clientIp);
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = repo.createAdminSession(token, teacherName);
    res.json({ ok: true, adminToken: token, expiresAt, teacherName });
  });

  app.get('/api/admin/session', (req, res) => {
    const token = extractBearerToken(req);
    const session = token ? repo.getAdminSession(token) : undefined;
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, teacherName: session.teacherName, expiresAt: session.expiresAt });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) repo.deleteAdminSession(token);
    res.json({ ok: true });
  });

  app.get('/api/admin/rooms', requireAdmin, (_req, res) => {
    res.json({ rooms: repo.getAdminRoomList(20) });
  });

  app.post('/api/rooms', requireAdmin, (req, res) => {
    try {
      const { title, teacherName, totalRounds, roundDurationSec } = req.body ?? {};
      const created = engine.createRoom({
        title: typeof title === 'string' ? title : 'Simulasi Rakit PC TJKT',
        teacherName: typeof teacherName === 'string' ? teacherName : 'Guru TJKT',
        totalRounds: Number(totalRounds) || 2,
        roundDurationSec: Number(roundDurationSec) || 180,
      });
      res.status(201).json(created);
    } catch (err) {
      res.status(500).json({ error: 'Gagal membuat room.', detail: (err as Error).message });
    }
  });

  app.get('/api/rooms/:code', (req, res) => {
    const room = engine.getOrLoadRoom(req.params.code);
    if (!room) {
      res.status(404).json({ error: 'Room dengan kode tersebut tidak ditemukan.' });
      return;
    }
    res.json(engine.buildSnapshot(room));
  });

  app.post('/api/rooms/:code/join', (req, res) => {
    const { name, schoolOrigin, playerToken } = req.body ?? {};
    const result = engine.joinAsPlayer({
      code: req.params.code,
      name: typeof name === 'string' ? name : '',
      schoolOrigin: typeof schoolOrigin === 'string' ? schoolOrigin : '',
      playerToken: typeof playerToken === 'string' ? playerToken : undefined,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.get('/api/rooms/:code/export.csv', (req, res) => {
    const room = engine.getOrLoadRoom(req.params.code);
    if (!room) {
      res.status(404).json({ error: 'Room tidak ditemukan.' });
      return;
    }
    const snapshot = engine.buildSnapshot(room);
    const header = [
      'Peringkat',
      'Nama Siswa',
      'Asal SMP',
      'Total Poin Akumulasi',
      'Akurasi (%)',
      'Total Salah',
      'Total Waktu (detik)',
      'Babak Selesai',
    ];
    const escapeCsv = (val: string | number) => {
      const s = String(val ?? '');
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const rows = snapshot.leaderboard.map((row) => [
      row.rank,
      row.name,
      row.schoolOrigin || '-',
      row.totalScore,
      row.accuracyPct,
      row.totalMistakes,
      (row.totalTimeMs / 1000).toFixed(1),
      `${row.roundsCompleted}/${snapshot.totalRounds}`,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((line) => line.map(escapeCsv).join(',')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="hasil-rakit-pc-${snapshot.code}.csv"`
    );
    res.send(csv);
  });

  app.get('/api/leaderboard/global', (_req, res) => {
    res.json({
      records: repo.getGlobalLeaderboard(50),
      rooms: repo.getRecentRooms(20),
    });
  });

  io.on('connection', (socket) => {
    socket.on(
      'host:subscribe',
      (
        payload: { code: string; hostToken: string },
        ack?: (res: { ok: boolean; error?: string; snapshot?: unknown }) => void
      ) => {
        const res = engine.joinAsHost({
          code: payload?.code || '',
          hostToken: payload?.hostToken || '',
          socketId: socket.id,
        });
        if (res.ok && res.snapshot) {
          socket.join(`room:${res.snapshot.code}`);
        }
        ack?.(res);
      }
    );

    socket.on(
      'player:subscribe',
      (
        payload: { code: string; name?: string; schoolOrigin?: string; playerToken?: string },
        ack?: (res: unknown) => void
      ) => {
        const res = engine.joinAsPlayer({
          code: payload?.code || '',
          name: payload?.name || '',
          schoolOrigin: payload?.schoolOrigin || '',
          playerToken: payload?.playerToken,
          socketId: socket.id,
        });
        if (res.ok && res.snapshot) {
          socket.join(`room:${res.snapshot.code}`);
        }
        ack?.(res);
      }
    );

    socket.on(
      'host:start_round',
      (
        payload: { code: string; hostToken: string; roundNumber?: number },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const res = engine.startRound(payload);
        ack?.(res);
      }
    );

    socket.on(
      'host:kick_player',
      (
        payload: { code: string; hostToken: string; playerId: number },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const res = engine.kickPlayer(payload);
        ack?.(res);
      }
    );

    socket.on(
      'host:end_round',
      (
        payload: { code: string; hostToken: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const res = engine.forceEndRound(payload);
        ack?.(res);
      }
    );

    socket.on(
      'host:finish_session',
      (
        payload: { code: string; hostToken: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const res = engine.finishSession(payload);
        ack?.(res);
      }
    );

    socket.on(
      'player:attempt_install',
      (
        payload: { code: string; playerToken: string; partId: string; targetSlot: SlotId },
        ack?: (res: unknown) => void
      ) => {
        const res = engine.attemptInstall(payload);
        ack?.(res);
      }
    );

    socket.on(
      'player:power_on',
      (payload: { code: string; playerToken: string }, ack?: (res: unknown) => void) => {
        const res = engine.powerOnPC(payload);
        ack?.(res);
      }
    );

    socket.on('disconnect', () => {
      engine.handleDisconnect(socket.id);
    });
  });

  // Serve built Vite SPA in production when dist exists
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return { app, httpServer, io, db, repo, engine };
}

const normalizedArg = (process.argv[1] || '').replace(/\\/g, '/');
const isEntryPoint =
  normalizedArg.endsWith('server/index.ts') || normalizedArg.endsWith('server/index.js');

if (isEntryPoint) {
  const { httpServer } = createAppServer();
  httpServer.listen(PORT, HOST, () => {
    console.log(`Server Simulasi Rakit PC TJKT berjalan di http://${HOST}:${PORT}`);
  });
}
