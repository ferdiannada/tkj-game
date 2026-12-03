import { useCallback, useEffect, useRef, useState } from 'react';
import {
  apiAdminLogin,
  apiAdminLogout,
  apiAdminRooms,
  apiAdminSession,
  apiCreateRoom,
  apiGetRoom,
  clearAdminToken,
  loadAdminToken,
  saveAdminToken,
  type AdminRoomListItem,
} from '../services/socketClient.js';
import type { RoomSnapshot } from '../../shared/types.js';
import { AlertIcon } from './Icons.js';

interface AdminPageProps {
  onEnterHost: (data: { code: string; hostToken: string; snapshot: RoomSnapshot }) => void;
  onBackToStudent: () => void;
}

export function AdminPage({ onEnterHost, onBackToStudent }: AdminPageProps) {
  const [adminToken, setAdminToken] = useState<string | null>(() => loadAdminToken());
  const [checkingSession, setCheckingSession] = useState(Boolean(loadAdminToken()));

  // Login form state
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Admin dashboard create room state
  const [sessionTitle, setSessionTitle] = useState('Simulasi Rakit PC Promosi TJKT');
  const [teacherName, setTeacherName] = useState('');
  const [totalRounds, setTotalRounds] = useState(2);
  const [roundDurationSec, setRoundDurationSec] = useState(180);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Existing rooms list for re-opening host console
  const [rooms, setRooms] = useState<AdminRoomListItem[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const pinInputRef = useRef<HTMLInputElement | null>(null);
  const teacherInputRef = useRef<HTMLInputElement | null>(null);

  const loadRooms = useCallback(async (token: string) => {
    setLoadingRooms(true);
    try {
      const list = await apiAdminRooms(token);
      setRooms(list);
    } catch {
      // Ignore transient load error
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    const token = loadAdminToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }
    apiAdminSession(token)
      .then((res) => {
        if (!res.authenticated) {
          clearAdminToken();
          setAdminToken(null);
        } else {
          setAdminToken(token);
          if (res.teacherName) setTeacherName(res.teacherName);
          loadRooms(token);
        }
      })
      .catch(() => {
        clearAdminToken();
        setAdminToken(null);
      })
      .finally(() => setCheckingSession(false));
  }, [loadRooms]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) {
      setLoginError('Masukkan PIN khusus Admin/Guru terlebih dahulu.');
      pinInputRef.current?.focus();
      return;
    }
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await apiAdminLogin({ pin: pin.trim(), teacherName: teacherName.trim() });
      saveAdminToken(res.adminToken);
      setAdminToken(res.adminToken);
      setPin('');
      await loadRooms(res.adminToken);
    } catch (err) {
      setLoginError((err as Error).message || 'PIN Admin tidak valid.');
      pinInputRef.current?.focus();
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await apiAdminLogout(adminToken);
    }
    clearAdminToken();
    setAdminToken(null);
    setRooms([]);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    if (!teacherName.trim() || teacherName.trim().length < 2) {
      setCreateError('Masukkan nama guru atau pembimbing minimal 2 huruf.');
      teacherInputRef.current?.focus();
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      const created = await apiCreateRoom(adminToken, {
        title: sessionTitle.trim() || 'Simulasi Rakit PC Promosi TJKT',
        teacherName: teacherName.trim(),
        totalRounds,
        roundDurationSec,
      });
      onEnterHost(created);
    } catch (err) {
      const msg = (err as Error).message;
      setCreateError(msg);
      if (msg.toLowerCase().includes('sesi admin')) {
        clearAdminToken();
        setAdminToken(null);
      }
    } finally {
      setCreating(false);
    }
  };

  const handleResumeRoom = async (room: AdminRoomListItem) => {
    try {
      const snapshot = await apiGetRoom(room.code);
      onEnterHost({ code: room.code, hostToken: room.hostToken, snapshot });
    } catch (err) {
      setCreateError((err as Error).message || 'Gagal membuka kembali room.');
    }
  };

  if (checkingSession) {
    return (
      <div className="panel" role="status" style={{ maxWidth: '500px', marginInline: 'auto' }}>
        <p>Memeriksa sesi login admin...</p>
      </div>
    );
  }

  if (!adminToken) {
    return (
      <section
        className="panel"
        aria-labelledby="admin-login-heading"
        style={{ maxWidth: '480px', marginInline: 'auto' }}
      >
        <span className="school-tag">Akses Khusus Guru & Panitia TJKT</span>
        <h1 id="admin-login-heading" style={{ marginTop: '0.75rem', fontSize: '1.5rem' }}>
          Login Panel Admin / Guru
        </h1>
        <p style={{ color: 'var(--ink-secondary)', marginTop: '0.45rem', marginBottom: '1.25rem', fontSize: '0.9375rem' }}>
          Masukkan PIN khusus guru untuk membuka room simulasi, mengontrol jalannya lomba, dan mengunduh hasil siswa.
        </p>

        <form onSubmit={handleLoginSubmit} noValidate>
          <div className="field-group">
            <label className="field-label" htmlFor="admin-pin-input">
              PIN Khusus Admin <span aria-hidden="true">*</span>
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                ref={pinInputRef}
                id="admin-pin-input"
                name="adminPin"
                type={showPin ? 'text' : 'password'}
                className="input-control mono-code"
                value={pin}
                placeholder="Masukkan PIN Guru"
                autoComplete="current-password"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                aria-invalid={Boolean(loginError)}
                aria-describedby={loginError ? 'admin-login-error' : undefined}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (loginError) setLoginError(null);
                }}
              />
              <button
                type="button"
                className="btn btn-secondary"
                aria-pressed={showPin}
                aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                onClick={() => setShowPin((v) => !v)}
              >
                {showPin ? 'Tutup' : 'Lihat'}
              </button>
            </div>
            {loginError && (
              <span id="admin-login-error" className="field-error" role="alert">
                <AlertIcon size={16} />
                {loginError}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loggingIn}>
              {loggingIn ? 'Memverifikasi PIN...' : 'Masuk ke Panel Guru'}
            </button>
            <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={onBackToStudent}>
              Kembali ke Halaman Siswa
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div
        className="panel"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span className="school-tag">Terotentikasi sebagai Guru / Admin</span>
          <h1 style={{ marginTop: '0.45rem', fontSize: '1.5rem' }}>
            Panel Manajemen Room Lomba TJKT
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBackToStudent}>
            Halaman Siswa
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
            Keluar Admin
          </button>
        </div>
      </div>

      <div className="lobby-grid">
        <section className="panel" aria-labelledby="admin-create-heading">
          <h2 id="admin-create-heading" style={{ marginBottom: '0.85rem' }}>
            Buat Room Lomba Baru
          </h2>

          <form onSubmit={handleCreateRoom} noValidate>
            <div className="field-group">
              <label className="field-label" htmlFor="admin-session-title">
                Judul Sesi / Nama Sekolah Tujuan
              </label>
              <input
                id="admin-session-title"
                name="sessionTitle"
                type="text"
                className="input-control"
                value={sessionTitle}
                maxLength={80}
                placeholder="Contoh: Sosialisasi TJKT di SMPN 1 Sempu"
                onChange={(e) => setSessionTitle(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="admin-teacher-name">
                Nama Guru / Pembimbing <span aria-hidden="true">*</span>
              </label>
              <input
                ref={teacherInputRef}
                id="admin-teacher-name"
                name="teacherName"
                type="text"
                className="input-control"
                value={teacherName}
                maxLength={50}
                placeholder="Contoh: Pak Ahmad (Guru TJKT)"
                autoComplete="name"
                required
                aria-invalid={Boolean(createError)}
                aria-describedby={createError ? 'admin-create-error' : undefined}
                onChange={(e) => {
                  setTeacherName(e.target.value);
                  if (createError) setCreateError(null);
                }}
              />
              {createError && (
                <span id="admin-create-error" className="field-error" role="alert">
                  <AlertIcon size={16} />
                  {createError}
                </span>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="field-group">
                <label className="field-label" htmlFor="admin-total-rounds">
                  Jumlah Babak
                </label>
                <select
                  id="admin-total-rounds"
                  className="select-control"
                  value={totalRounds}
                  onChange={(e) => setTotalRounds(Number(e.target.value))}
                >
                  <option value={1}>1 Babak (PC Lab Dasar)</option>
                  <option value={2}>2 Babak (Lab + Gaming)</option>
                  <option value={3}>3 Babak (Lengkap + Server)</option>
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="admin-round-duration">
                  Durasi per Babak
                </label>
                <select
                  id="admin-round-duration"
                  className="select-control"
                  value={roundDurationSec}
                  onChange={(e) => setRoundDurationSec(Number(e.target.value))}
                >
                  <option value={120}>2 Menit (Cepat)</option>
                  <option value={180}>3 Menit (Standar)</option>
                  <option value={240}>4 Menit (Santai)</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-accent" style={{ width: '100%' }} disabled={creating}>
              {creating ? 'Membuat Room...' : 'Buat Room & Buka Lobi Proyektor'}
            </button>
          </form>
        </section>

        <section className="panel" aria-labelledby="admin-rooms-heading">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <h2 id="admin-rooms-heading">Daftar Room Sesi Guru</h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={loadingRooms}
              onClick={() => adminToken && loadRooms(adminToken)}
            >
              Segarkan
            </button>
          </div>

          {loadingRooms ? (
            <p style={{ color: 'var(--ink-secondary)' }}>Memuat daftar room...</p>
          ) : rooms.length === 0 ? (
            <div className="panel-muted">
              <p style={{ fontWeight: 700 }}>Belum ada room yang dibuat</p>
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)', marginTop: '0.25rem' }}>
                Gunakan formulir di samping untuk membuat room baru dan membagikan kodenya ke siswa.
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="standings-table">
                <thead>
                  <tr>
                    <th scope="col">Kode</th>
                    <th scope="col">Sesi & Guru</th>
                    <th scope="col">Status</th>
                    <th scope="col">Peserta</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((rm) => (
                    <tr key={rm.code}>
                      <td className="mono-code" style={{ fontWeight: 700 }}>
                        {rm.code}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{rm.title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                          {rm.teacherName} | {rm.totalRounds} babak
                        </div>
                      </td>
                      <td>{rm.status}</td>
                      <td className="tabular">{rm.playerCount}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleResumeRoom(rm)}
                        >
                          Buka Panel
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
