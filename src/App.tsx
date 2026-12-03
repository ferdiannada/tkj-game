import { useEffect, useState } from 'react';
import type { RoomSnapshot } from '../shared/types.js';
import {
  clearActiveSession,
  getSocket,
  loadActiveSession,
  loadRoleSession,
  saveSession,
  socketHostSubscribe,
  socketPlayerSubscribe,
} from './services/socketClient.js';
import { AdminPage } from './components/AdminPage.js';
import { EntryHub } from './components/EntryHub.js';
import { GlobalLeaderboardView } from './components/GlobalLeaderboardView.js';
import { SchoolBenchMark } from './components/Icons.js';
import { SoloPracticeArena } from './components/SoloPracticeArena.js';
import { StudentArena } from './components/StudentArena.js';
import { TeacherConsole } from './components/TeacherConsole.js';

type ActiveView =
  | { kind: 'home'; initialRoomCode: string }
  | { kind: 'admin' }
  | { kind: 'host'; code: string; hostToken: string; snapshot: RoomSnapshot }
  | {
      kind: 'player';
      code: string;
      playerToken: string;
      playerId: number;
      snapshot: RoomSnapshot;
    }
  | { kind: 'solo' }
  | { kind: 'leaderboard' };

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export function App() {
  const params = new URLSearchParams(window.location.search);
  const urlRoomCode = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const initialIsAdmin = isAdminPath(window.location.pathname);

  const [view, setView] = useState<ActiveView>(
    initialIsAdmin ? { kind: 'admin' } : { kind: 'home', initialRoomCode: urlRoomCode }
  );
  const [restoring, setRestoring] = useState(true);
  const [connStatus, setConnStatus] = useState<'connected' | 'reconnecting'>('connected');
  const [kickedNotice, setKickedNotice] = useState<string | null>(null);

  const navigatePath = (targetPath: '/' | '/admin', nextView: ActiveView) => {
    if (window.location.pathname !== targetPath || window.location.search) {
      window.history.pushState({}, '', targetPath);
    }
    setView(nextView);
  };

  useEffect(() => {
    const onPopState = () => {
      if (isAdminPath(window.location.pathname)) {
        setView({ kind: 'admin' });
      } else {
        setView({ kind: 'home', initialRoomCode: '' });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Restore saved session on reload or when returning to an active room
  useEffect(() => {
    let mounted = true;
    const restore = async () => {
      try {
        const tabSession = loadActiveSession();
        const roleFallback = urlRoomCode ? loadRoleSession(urlRoomCode, 'player') : null;
        const candidate = tabSession || roleFallback;

        if (!candidate) {
          return;
        }

        if (candidate.role === 'host' && candidate.hostToken && initialIsAdmin) {
          const res = await socketHostSubscribe(candidate.code, candidate.hostToken);
          if (mounted && res.ok && res.snapshot) {
            setView({
              kind: 'host',
              code: candidate.code,
              hostToken: candidate.hostToken,
              snapshot: res.snapshot,
            });
            return;
          }
        } else if (candidate.role === 'player' && candidate.playerToken && !initialIsAdmin) {
          const res = await socketPlayerSubscribe({
            code: candidate.code,
            playerToken: candidate.playerToken,
            name: candidate.playerName,
            schoolOrigin: candidate.schoolOrigin,
          });
          if (mounted && res.ok && res.snapshot && res.playerId && res.playerToken) {
            setView({
              kind: 'player',
              code: candidate.code,
              playerToken: res.playerToken,
              playerId: res.playerId,
              snapshot: res.snapshot,
            });
            return;
          }
        }
        if (!initialIsAdmin) clearActiveSession();
      } catch {
        clearActiveSession();
      } finally {
        if (mounted) setRestoring(false);
      }
    };

    restore();
    return () => {
      mounted = false;
    };
  }, [urlRoomCode, initialIsAdmin]);

  // Listen to live room updates & socket reconnects
  useEffect(() => {
    const socket = getSocket();

    const onState = (nextSnap: RoomSnapshot) => {
      setView((prev) => {
        if (prev.kind === 'host' && prev.code === nextSnap.code) {
          return { ...prev, snapshot: nextSnap };
        }
        if (prev.kind === 'player' && prev.code === nextSnap.code) {
          return { ...prev, snapshot: nextSnap };
        }
        return prev;
      });
    };

    const onKicked = (payload: { message?: string }) => {
      clearActiveSession();
      setKickedNotice(payload?.message || 'Anda dikeluarkan dari room oleh guru.');
      setView({ kind: 'home', initialRoomCode: '' });
    };

    const onDisconnect = () => setConnStatus('reconnecting');
    const onConnect = async () => {
      setConnStatus('connected');
      setView((current) => {
        if (current.kind === 'host') {
          socketHostSubscribe(current.code, current.hostToken).then((res) => {
            if (res.ok && res.snapshot) {
              setView((v) => (v.kind === 'host' ? { ...v, snapshot: res.snapshot! } : v));
            }
          });
        } else if (current.kind === 'player') {
          socketPlayerSubscribe({
            code: current.code,
            playerToken: current.playerToken,
          }).then((res) => {
            if (res.ok && res.snapshot) {
              setView((v) => (v.kind === 'player' ? { ...v, snapshot: res.snapshot! } : v));
            }
          });
        }
        return current;
      });
    };

    socket.on('room:state', onState);
    socket.on('room:kicked', onKicked);
    socket.on('disconnect', onDisconnect);
    socket.on('connect', onConnect);

    return () => {
      socket.off('room:state', onState);
      socket.off('room:kicked', onKicked);
      socket.off('disconnect', onDisconnect);
      socket.off('connect', onConnect);
    };
  }, []);

  const handleEnterHost = async (data: { code: string; hostToken: string; snapshot: RoomSnapshot }) => {
    setKickedNotice(null);
    saveSession({ role: 'host', code: data.code, hostToken: data.hostToken });
    const sub = await socketHostSubscribe(data.code, data.hostToken);
    navigatePath('/admin', {
      kind: 'host',
      code: data.code,
      hostToken: data.hostToken,
      snapshot: sub.snapshot ?? data.snapshot,
    });
  };

  const handleEnterPlayer = (data: {
    code: string;
    playerToken: string;
    playerId: number;
    name: string;
    schoolOrigin: string;
    snapshot: RoomSnapshot;
  }) => {
    setKickedNotice(null);
    saveSession({
      role: 'player',
      code: data.code,
      playerToken: data.playerToken,
      playerName: data.name,
      schoolOrigin: data.schoolOrigin,
    });
    setView({
      kind: 'player',
      code: data.code,
      playerToken: data.playerToken,
      playerId: data.playerId,
      snapshot: data.snapshot,
    });
  };

  const handleLeaveToHome = () => {
    clearActiveSession();
    navigatePath('/', { kind: 'home', initialRoomCode: '' });
  };

  const handleExitHostRoom = () => {
    clearActiveSession();
    navigatePath('/admin', { kind: 'admin' });
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="site-header-inner">
          <button type="button" className="brand-lockup" onClick={handleLeaveToHome}>
            <span className="brand-emblem">
              <SchoolBenchMark size={24} />
            </span>
            <span>
              <span className="brand-title">Simulasi Rakit PC</span>
              <span className="brand-subtitle">SMK Al Azhar Sempu | Jurusan TJKT</span>
            </span>
          </button>

          <nav className="header-actions" aria-label="Navigasi utama">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setView({ kind: 'solo' })}
            >
              Mode Latihan
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setView({ kind: 'leaderboard' })}
            >
              Papan Peringkat
            </button>
          </nav>
        </div>
      </header>

      <main id="main-content" className="main-container" tabIndex={-1}>
        {connStatus === 'reconnecting' && (
          <div className="alert-banner alert-warn" role="status" style={{ marginBottom: '1rem' }}>
            Koneksi jaringan sempat terputus. Sedang menyambungkan ulang ke server...
          </div>
        )}

        {kickedNotice && (
          <div className="alert-banner alert-warn" role="status" style={{ marginBottom: '1rem' }}>
            {kickedNotice}
          </div>
        )}

        {restoring ? (
          <div className="panel" role="status">
            <p>Memuat ruang simulasi...</p>
          </div>
        ) : view.kind === 'home' ? (
          <EntryHub
            initialRoomCode={view.initialRoomCode}
            onEnterPlayer={handleEnterPlayer}
            onOpenSolo={() => setView({ kind: 'solo' })}
            onOpenLeaderboard={() => setView({ kind: 'leaderboard' })}
          />
        ) : view.kind === 'admin' ? (
          <AdminPage
            onEnterHost={handleEnterHost}
            onBackToStudent={handleLeaveToHome}
          />
        ) : view.kind === 'host' ? (
          <TeacherConsole
            snapshot={view.snapshot}
            hostToken={view.hostToken}
            onExitRoom={handleExitHostRoom}
          />
        ) : view.kind === 'player' ? (
          <StudentArena
            snapshot={view.snapshot}
            playerId={view.playerId}
            playerToken={view.playerToken}
            onSnapshotUpdate={(next) =>
              setView((prev) => (prev.kind === 'player' ? { ...prev, snapshot: next } : prev))
            }
            onLeaveRoom={handleLeaveToHome}
          />
        ) : view.kind === 'solo' ? (
          <SoloPracticeArena onBackHome={handleLeaveToHome} />
        ) : (
          <GlobalLeaderboardView onBackHome={handleLeaveToHome} />
        )}
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>SMK Al Azhar Sempu | Jurusan Teknik Jaringan Komputer dan Telekomunikasi (TJKT)</span>
          <a
            href="/admin"
            style={{ color: 'var(--ink-secondary)', fontWeight: 700, textDecoration: 'underline' }}
            onClick={(e) => {
              e.preventDefault();
              navigatePath('/admin', { kind: 'admin' });
            }}
          >
            Login Guru / Admin
          </a>
        </div>
      </footer>
    </div>
  );
}
