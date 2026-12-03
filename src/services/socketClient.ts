import { io, type Socket } from 'socket.io-client';
import type {
  GlobalRecord,
  InstallAttemptResult,
  PastRoomSummary,
  RoomSnapshot,
  SlotId,
} from '../../shared/types.js';

export interface StoredSession {
  role: 'host' | 'player';
  code: string;
  hostToken?: string;
  playerToken?: string;
  playerName?: string;
  schoolOrigin?: string;
}

const TAB_SESSION_KEY = 'tkj_pc_active_tab_session';
const ADMIN_TOKEN_KEY = 'tkj_pc_admin_token';

export function saveAdminToken(token: string): void {
  try {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    // Ignore storage errors
  }
}

export function loadAdminToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearAdminToken(): void {
  try {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function saveSession(session: StoredSession): void {
  try {
    sessionStorage.setItem(TAB_SESSION_KEY, JSON.stringify(session));
    const roleKey = `tkj_pc_${session.role}_${session.code.toUpperCase()}`;
    localStorage.setItem(roleKey, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function loadActiveSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(TAB_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

export function loadRoleSession(code: string, role: 'host' | 'player'): StoredSession | null {
  try {
    const raw = localStorage.getItem(`tkj_pc_${role}_${code.toUpperCase()}`);
    if (!raw) return null;
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

export function clearActiveSession(): void {
  try {
    sessionStorage.removeItem(TAB_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

let sharedSocket: Socket | null = null;

export function getSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io({
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 20,
      reconnectionDelay: 800,
    });
  }
  return sharedSocket;
}

export function emitAck<TRes>(event: string, payload: unknown): Promise<TRes> {
  const socket = getSocket();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Waktu tunggu koneksi habis. Periksa jaringan Anda.'));
    }, 8000);
    socket.emit(event, payload, (res: TRes) => {
      clearTimeout(timer);
      resolve(res);
    });
  });
}

export interface AdminRoomListItem extends PastRoomSummary {
  hostToken: string;
  currentRound: number;
  roundDurationSec: number;
}

export async function apiAdminLogin(params: {
  pin: string;
  teacherName?: string;
}): Promise<{ ok: boolean; adminToken: string; teacherName: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'PIN Admin salah.');
  return data;
}

export async function apiAdminSession(adminToken: string): Promise<{ authenticated: boolean; teacherName: string }> {
  const res = await fetch('/api/admin/session', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (!res.ok) return { authenticated: false, teacherName: '' };
  return res.json();
}

export async function apiAdminLogout(adminToken: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  }).catch(() => {});
}

export async function apiAdminRooms(adminToken: string): Promise<AdminRoomListItem[]> {
  const res = await fetch('/api/admin/rooms', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar room admin.');
  return data.rooms || [];
}

export async function apiCreateRoom(
  adminToken: string,
  body: {
    title: string;
    teacherName: string;
    totalRounds: number;
    roundDurationSec: number;
  }
): Promise<{ code: string; hostToken: string; snapshot: RoomSnapshot }> {
  const res = await fetch('/api/rooms', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Gagal membuat room.');
  return data;
}

export async function apiGetRoom(code: string): Promise<RoomSnapshot> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(code.trim().toUpperCase())}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Room tidak ditemukan.');
  return data;
}

export async function apiGetGlobalLeaderboard(): Promise<{
  records: GlobalRecord[];
  rooms: PastRoomSummary[];
}> {
  const res = await fetch('/api/leaderboard/global');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Gagal memuat papan peringkat.');
  return data;
}

export async function socketHostSubscribe(code: string, hostToken: string) {
  return emitAck<{ ok: boolean; error?: string; snapshot?: RoomSnapshot }>('host:subscribe', {
    code,
    hostToken,
  });
}

export async function socketPlayerSubscribe(params: {
  code: string;
  name?: string;
  schoolOrigin?: string;
  playerToken?: string;
}) {
  return emitAck<{
    ok: boolean;
    error?: string;
    playerToken?: string;
    playerId?: number;
    snapshot?: RoomSnapshot;
  }>('player:subscribe', params);
}

export async function socketAttemptInstall(params: {
  code: string;
  playerToken: string;
  partId: string;
  targetSlot: SlotId;
}): Promise<InstallAttemptResult> {
  return emitAck<InstallAttemptResult>('player:attempt_install', params);
}

export async function socketPowerOn(params: { code: string; playerToken: string }) {
  return emitAck<{
    ok: boolean;
    message: string;
    roundScore?: number;
    speedBonus?: number;
    finishRank?: number;
    elapsedMs?: number;
    snapshot?: RoomSnapshot;
  }>('player:power_on', params);
}
