import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { getRoundBlueprint } from '../../shared/pcCatalog.js';
import type { RoomSnapshot } from '../../shared/types.js';
import { emitAck } from '../services/socketClient.js';
import { AlertIcon, CheckCircleIcon } from './Icons.js';
import { ResultsStandings, formatDuration } from './ResultsStandings.js';

interface TeacherConsoleProps {
  snapshot: RoomSnapshot;
  hostToken: string;
  onExitRoom: () => void;
}

export function TeacherConsole({ snapshot, hostToken, onExitRoom }: TeacherConsoleProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [kickCandidate, setKickCandidate] = useState<{ id: number; name: string } | null>(null);

  const confirmEndDialogRef = useRef<HTMLDialogElement | null>(null);
  const kickDialogRef = useRef<HTMLDialogElement | null>(null);

  const inviteUrl = `${window.location.origin}/?room=${snapshot.code}`;

  useEffect(() => {
    QRCode.toDataURL(inviteUrl, { width: 172, margin: 1, color: { dark: '#111827', light: '#ffffff' } })
      .then(setQrUrl)
      .catch(() => {});
  }, [inviteUrl]);

  useEffect(() => {
    if (snapshot.status !== 'playing' && snapshot.status !== 'countdown') return;
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, [snapshot.status]);

  useEffect(() => {
    const dlg = confirmEndDialogRef.current;
    if (!dlg) return;
    if (confirmEndOpen && !dlg.open) dlg.showModal();
    if (!confirmEndOpen && dlg.open) dlg.close();
  }, [confirmEndOpen]);

  useEffect(() => {
    const dlg = kickDialogRef.current;
    if (!dlg) return;
    if (kickCandidate && !dlg.open) dlg.showModal();
    if (!kickCandidate && dlg.open) dlg.close();
  }, [kickCandidate]);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleStartRound = async () => {
    setActionError(null);
    const res = await emitAck<{ ok: boolean; error?: string }>('host:start_round', {
      code: snapshot.code,
      hostToken,
    });
    if (!res.ok) {
      setActionError(res.error || 'Gagal memulai babak.');
    }
  };

  const handleConfirmEndRound = async () => {
    setConfirmEndOpen(false);
    setActionError(null);
    const res = await emitAck<{ ok: boolean; error?: string }>('host:end_round', {
      code: snapshot.code,
      hostToken,
    });
    if (!res.ok) {
      setActionError(res.error || 'Gagal mengakhiri babak.');
    }
  };

  const handleFinishSession = async () => {
    setActionError(null);
    const res = await emitAck<{ ok: boolean; error?: string }>('host:finish_session', {
      code: snapshot.code,
      hostToken,
    });
    if (!res.ok) {
      setActionError(res.error || 'Gagal menyelesaikan sesi.');
    }
  };

  const handleConfirmKick = async () => {
    if (!kickCandidate) return;
    const targetId = kickCandidate.id;
    setKickCandidate(null);
    const res = await emitAck<{ ok: boolean; error?: string }>('host:kick_player', {
      code: snapshot.code,
      hostToken,
      playerId: targetId,
    });
    if (!res.ok) {
      setActionError(res.error || 'Gagal mengeluarkan peserta.');
    }
  };

  const blueprint = getRoundBlueprint(snapshot.currentRound);
  const serverOffset = snapshot.serverNow - Date.now();
  const alignedNow = nowMs + serverOffset;
  const remainingMs = snapshot.roundEndsAt ? Math.max(0, snapshot.roundEndsAt - alignedNow) : snapshot.roundDurationSec * 1000;
  const countdownSec = snapshot.countdownEndsAt ? Math.max(1, Math.ceil((snapshot.countdownEndsAt - alignedNow) / 1000)) : 3;

  const finishedCount = snapshot.players.filter((p) => p.completedRound).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <span className="school-tag">Panel Guru | {snapshot.teacherName}</span>
          <h1 style={{ marginTop: '0.45rem' }}>{snapshot.title}</h1>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9375rem' }}>
            Babak {snapshot.currentRound} dari {snapshot.totalRounds} | Durasi {snapshot.roundDurationSec / 60} menit per babak
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExitRoom}>
            Kembali ke Panel Admin
          </button>
        </div>
      </div>

      {actionError && (
        <div className="alert-banner alert-err" role="alert">
          <AlertIcon size={18} />
          <span>{actionError}</span>
        </div>
      )}

      {snapshot.status === 'lobby' && (
        <div className="lobby-grid">
          <aside className="room-code-stage" aria-label="Informasi undangan room">
            <p style={{ fontSize: '0.875rem', color: '#cbd5e1', fontWeight: 600 }}>
              KODE ROOM PESERTA
            </p>
            <div className="room-code-display">{snapshot.code}</div>
            <p style={{ fontSize: '0.875rem', color: '#e2e8f0' }}>
              Siswa masuk melalui browser HP/laptop ke alamat ini atau pindai QR Code:
            </p>
            {qrUrl && (
              <div className="qr-frame">
                <img
                  src={qrUrl}
                  alt={`QR Code masuk room ${snapshot.code}`}
                  width={172}
                  height={172}
                />
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyInvite}>
                {copied ? 'Link Tersalin' : 'Salin Link Undangan'}
              </button>
            </div>
            <p className="mono-code" style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: '0.75rem', wordBreak: 'break-all' }}>
              {inviteUrl}
            </p>
          </aside>

          <section className="panel" aria-labelledby="lobby-roster-heading">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                flexWrap: 'wrap',
                marginBottom: '1rem',
              }}
            >
              <div>
                <h2 id="lobby-roster-heading">
                  Siswa di Lobi ({snapshot.players.length} Peserta)
                </h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                  Semua siswa yang masuk lobi akan memulai hitungan waktu serentak saat tombol di bawah ditekan.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleStartRound}
                disabled={snapshot.players.length === 0}
              >
                Mulai Lomba Serentak ({snapshot.players.length})
              </button>
            </div>

            {snapshot.players.length === 0 ? (
              <div className="panel-muted">
                <p style={{ fontWeight: 700 }}>Menunggu siswa masuk ke lobi</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginTop: '0.25rem' }}>
                  Tampilkan kode room <strong>{snapshot.code}</strong> atau QR Code di proyektor agar siswa dapat masuk dan mengisi nama masing-masing.
                </p>
              </div>
            ) : (
              <ul className="player-roster">
                {snapshot.players.map((p) => (
                  <li key={p.playerId} className="player-chip">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', minWidth: 0 }}>
                      <span className="player-avatar" aria-hidden="true">
                        {p.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                          {p.schoolOrigin || 'Siap merakit'} | {p.isConnected ? 'Terhubung' : 'Terputus'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      aria-label={`Keluarkan ${p.name} dari lobi`}
                      onClick={() => setKickCandidate({ id: p.playerId, name: p.name })}
                    >
                      Hapus
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {snapshot.status === 'countdown' && (
        <section className="panel" style={{ textAlign: 'center', paddingBlock: '3rem' }} aria-live="polite">
          <p style={{ fontWeight: 700, color: 'var(--brand-emerald)' }}>
            {blueprint.title} Segera Dimulai
          </p>
          <div className="countdown-number" style={{ color: 'var(--accent-copper)', marginBlock: '0.5rem' }}>
            {countdownSec}
          </div>
          <p style={{ color: 'var(--ink-secondary)' }}>
            Bersiap di perangkat masing-masing, semua peserta mulai serentak.
          </p>
        </section>
      )}

      {snapshot.status === 'playing' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }} aria-label="Pantauan langsung guru">
          <div className="hud-strip">
            <div>
              <div style={{ fontSize: '0.8125rem', color: '#cbd5e1', fontWeight: 600 }}>
                {blueprint.title}
              </div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                {finishedCount} dari {snapshot.players.length} siswa sudah uji POST & selesai
              </div>
            </div>

            <div className="hud-metrics">
              <div className="hud-stat">
                <span className="hud-stat-label">Sisa Waktu</span>
                <span className={`hud-stat-value ${remainingMs < 30000 ? 'hud-timer-urgent' : ''}`}>
                  {formatDuration(remainingMs)}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={() => setConfirmEndOpen(true)}
              >
                Akhiri Babak Sekarang
              </button>
            </div>
          </div>

          <div className="panel">
            <h2 style={{ marginBottom: '0.85rem' }}>Progres Perakitan Siswa (Real-Time)</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[...snapshot.players]
                .sort((a, b) => {
                  if (a.completedRound !== b.completedRound) return a.completedRound ? -1 : 1;
                  if (a.finishRank && b.finishRank) return a.finishRank - b.finishRank;
                  if (b.installedPartIds.length !== a.installedPartIds.length) {
                    return b.installedPartIds.length - a.installedPartIds.length;
                  }
                  return b.totalScore - a.totalScore;
                })
                .map((p) => {
                  const pct = Math.round(
                    (p.installedPartIds.length / blueprint.requiredPartIds.length) * 100
                  );
                  return (
                    <div
                      key={p.playerId}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(160px, 1.2fr) minmax(140px, 2fr) auto',
                        gap: '0.85rem',
                        alignItems: 'center',
                        padding: '0.75rem',
                        background: p.completedRound ? 'var(--status-ok-bg)' : 'var(--bg-lab)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{p.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                          {p.schoolOrigin || 'Peserta'} | Salah: {p.mistakesInRound}
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                          <span>
                            {p.installedPartIds.length}/{blueprint.requiredPartIds.length} komponen
                          </span>
                          <span className="tabular">{pct}%</span>
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div className="mono-code" style={{ fontWeight: 800, color: 'var(--brand-emerald)' }}>
                          {p.totalScore} poin
                        </div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: p.completedRound ? 'var(--status-ok)' : 'var(--ink-secondary)' }}>
                          {p.completedRound ? `Selesai #${p.finishRank}` : p.isConnected ? 'Merakit...' : 'Terputus'}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </section>
      )}

      {(snapshot.status === 'round_ended' || snapshot.status === 'finished') && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div
            className="alert-banner alert-ok"
            style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <CheckCircleIcon size={20} />
              <span>
                {snapshot.status === 'finished'
                  ? 'Semua babak selesai dan skor akhir sudah tersimpan di database.'
                  : `Babak ${snapshot.currentRound} selesai. Poin sudah diakumulasikan ke klasemen sementara.`}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {snapshot.status === 'round_ended' && snapshot.currentRound < snapshot.totalRounds && (
                <>
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleStartRound}>
                    Mulai Babak {snapshot.currentRound + 1} Serentak
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleFinishSession}>
                    Akhiri Sesi Sekarang
                  </button>
                </>
              )}
            </div>
          </div>

          <ResultsStandings
            leaderboard={snapshot.leaderboard}
            totalRounds={snapshot.totalRounds}
            roomCode={snapshot.code}
          />
        </section>
      )}

      <dialog
        ref={confirmEndDialogRef}
        className="app-dialog"
        aria-labelledby="confirm-end-title"
        onClose={() => setConfirmEndOpen(false)}
      >
        <h1 id="confirm-end-title" style={{ fontSize: '1.25rem' }}>
          Akhiri Babak {snapshot.currentRound} Sekarang?
        </h1>
        <p style={{ marginTop: '0.5rem', color: 'var(--ink-secondary)' }}>
          Peserta yang belum menyalakan PC akan langsung dicatat skor komponen yang sudah berhasil dipasang tanpa bonus kecepatan.
        </p>
        <form
          method="dialog"
          style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.625rem', marginTop: '1.25rem' }}
        >
          <button type="submit" value="cancel" className="btn btn-secondary" autoFocus>
            Batal
          </button>
          <button type="button" className="btn btn-accent" onClick={handleConfirmEndRound}>
            Ya, Akhiri Babak
          </button>
        </form>
      </dialog>

      <dialog
        ref={kickDialogRef}
        className="app-dialog"
        aria-labelledby="confirm-kick-title"
        onClose={() => setKickCandidate(null)}
      >
        <h1 id="confirm-kick-title" style={{ fontSize: '1.25rem' }}>
          Keluarkan Siswa dari Lobi?
        </h1>
        <p style={{ marginTop: '0.5rem', color: 'var(--ink-secondary)' }}>
          Peserta <strong>{kickCandidate?.name}</strong> akan dikeluarkan dari room <strong>{snapshot.code}</strong>.
        </p>
        <form
          method="dialog"
          style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.625rem', marginTop: '1.25rem' }}
        >
          <button type="submit" value="cancel" className="btn btn-secondary" autoFocus>
            Batal
          </button>
          <button type="button" className="btn btn-danger" onClick={handleConfirmKick}>
            Keluarkan
          </button>
        </form>
      </dialog>
    </div>
  );
}
