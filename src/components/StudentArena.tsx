import { useEffect, useState } from 'react';
import { getRoundBlueprint } from '../../shared/pcCatalog.js';
import type { RoomSnapshot, SlotId } from '../../shared/types.js';
import { socketAttemptInstall, socketPowerOn } from '../services/socketClient.js';
import { soundEngine } from '../utils/sound.js';
import { CheckCircleIcon } from './Icons.js';
import { PCAssemblyWorkbench, type FeedbackBanner } from './PCAssemblyWorkbench.js';
import { ResultsStandings, formatDuration } from './ResultsStandings.js';

interface StudentArenaProps {
  snapshot: RoomSnapshot;
  playerId: number;
  playerToken: string;
  onSnapshotUpdate: (snap: RoomSnapshot) => void;
  onLeaveRoom: () => void;
}

export function StudentArena({
  snapshot,
  playerId,
  playerToken,
  onSnapshotUpdate,
  onLeaveRoom,
}: StudentArenaProps) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [finishBanner, setFinishBanner] = useState<string | null>(null);

  useEffect(() => {
    if (snapshot.status !== 'playing' && snapshot.status !== 'countdown') return;
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, [snapshot.status]);

  // Clear round-specific feedback when advancing to a new round
  useEffect(() => {
    setFeedback(null);
    setFinishBanner(null);
  }, [snapshot.currentRound]);

  const selfPlayer = snapshot.players.find((p) => p.playerId === playerId);
  const blueprint = getRoundBlueprint(snapshot.currentRound);
  const serverOffset = snapshot.serverNow - Date.now();
  const alignedNow = nowMs + serverOffset;
  const remainingMs = snapshot.roundEndsAt
    ? Math.max(0, snapshot.roundEndsAt - alignedNow)
    : snapshot.roundDurationSec * 1000;
  const countdownSec = snapshot.countdownEndsAt
    ? Math.max(1, Math.ceil((snapshot.countdownEndsAt - alignedNow) / 1000))
    : 3;

  const accuracyPct =
    selfPlayer && selfPlayer.attemptsInRound > 0
      ? Math.min(100, Math.round((selfPlayer.installedPartIds.length / selfPlayer.attemptsInRound) * 100))
      : 100;

  const handleAttemptInstall = async (partId: string, slotId: SlotId) => {
    setBusy(true);
    try {
      const res = await socketAttemptInstall({
        code: snapshot.code,
        playerToken,
        partId,
        targetSlot: slotId,
      });
      if (res.ok) {
        soundEngine.playSnap();
      } else {
        soundEngine.playError();
      }
      setFeedback({ ok: res.ok, message: res.message });
    } catch (err) {
      setFeedback({ ok: false, message: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const handlePowerOn = async () => {
    setBusy(true);
    try {
      const res = await socketPowerOn({ code: snapshot.code, playerToken });
      if (res.ok) {
        soundEngine.playPostBoot();
        setFinishBanner(res.message);
        if (res.snapshot) {
          onSnapshotUpdate(res.snapshot);
        }
      } else {
        soundEngine.playError();
        setFeedback({ ok: false, message: res.message });
      }
    } catch (err) {
      setFeedback({ ok: false, message: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const selfStanding = snapshot.leaderboard.find((row) => row.playerId === playerId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {snapshot.status === 'lobby' && (
        <div className="lobby-grid">
          <section className="room-code-stage" aria-label="Status siswa di lobi">
            <span style={{ fontSize: '0.8125rem', color: '#cbd5e1', fontWeight: 600 }}>
              KODE ROOM AKTIF
            </span>
            <div className="room-code-display">{snapshot.code}</div>
            <p style={{ fontWeight: 700, fontSize: '1.1rem' }}>
              Halo, {selfPlayer?.name || 'Siswa'}
            </p>
            <p style={{ fontSize: '0.875rem', color: '#cbd5e1', marginTop: '0.25rem' }}>
              {selfPlayer?.schoolOrigin ? `Asal: ${selfPlayer.schoolOrigin}` : 'Peserta Simulasi TJKT'}
            </p>
            <div
              className="alert-banner alert-warn"
              style={{ marginTop: '1rem', fontSize: '0.875rem' }}
              role="status"
            >
              Menunggu guru ({snapshot.teacherName}) menekan tombol Mulai Lomba Serentak.
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: '1rem' }}
              onClick={onLeaveRoom}
            >
              Ganti Nama / Keluar Room
            </button>
          </section>

          <section className="panel" aria-labelledby="student-lobby-list">
            <h1 id="student-lobby-list" style={{ fontSize: '1.35rem' }}>
              Lobi: {snapshot.title}
            </h1>
            <p style={{ color: 'var(--ink-secondary)', marginTop: '0.35rem', marginBottom: '1rem' }}>
              Terdiri dari {snapshot.totalRounds} babak perakitan ({snapshot.roundDurationSec / 60} menit per babak).
              Peserta di lobi saat ini: {snapshot.players.length} siswa.
            </p>
            <ul className="player-roster">
              {snapshot.players.map((p) => (
                <li
                  key={p.playerId}
                  className="player-chip"
                  style={
                    p.playerId === playerId
                      ? { borderColor: 'var(--brand-emerald)', background: 'var(--brand-emerald-tint)' }
                      : undefined
                  }
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    <span className="player-avatar" aria-hidden="true">
                      {p.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <div style={{ fontWeight: 700 }}>
                        {p.name} {p.playerId === playerId ? '(Anda)' : ''}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                        {p.schoolOrigin || 'Siap bertanding'}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {snapshot.status === 'countdown' && (
        <div className="countdown-overlay" role="status" aria-live="assertive">
          <div>
            <p style={{ fontSize: '1.1rem', fontWeight: 700, color: '#cbd5e1' }}>
              {blueprint.title}
            </p>
            <div className="countdown-number">{countdownSec}</div>
            <p style={{ fontSize: '1rem', marginTop: '0.5rem' }}>
              Bersiap merakit PC dengan cepat dan tepat!
            </p>
          </div>
        </div>
      )}

      {snapshot.status === 'playing' && selfPlayer && (
        <>
          {selfPlayer.completedRound && (
            <div className="alert-banner alert-ok" role="status">
              <CheckCircleIcon size={20} />
              <div>
                <strong>
                  {finishBanner ||
                    `Selesai urutan ke-${selfPlayer.finishRank ?? '-'}! Waktu ${formatDuration(selfPlayer.roundElapsedMs ?? 0)}`}
                </strong>
                <p style={{ fontSize: '0.875rem', marginTop: '0.2rem' }}>
                  PC Anda sudah menyala normal. Menunggu peserta lain menyelesaikan babak ini atau guru menampilkan klasemen.
                </p>
              </div>
            </div>
          )}

          <PCAssemblyWorkbench
            roundNumber={snapshot.currentRound}
            totalRounds={snapshot.totalRounds}
            remainingMs={remainingMs}
            roundScore={selfPlayer.currentRoundScore}
            totalScore={selfPlayer.totalScore}
            accuracyPct={accuracyPct}
            streak={selfPlayer.streak}
            installedPartIds={selfPlayer.installedPartIds}
            poweredOn={selfPlayer.poweredOn}
            feedback={feedback}
            busy={busy}
            onAttemptInstall={handleAttemptInstall}
            onPowerOn={handlePowerOn}
          />
        </>
      )}

      {(snapshot.status === 'round_ended' || snapshot.status === 'finished') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section className="panel" style={{ borderColor: 'var(--brand-emerald)' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <span className="school-tag">
                  {snapshot.status === 'finished'
                    ? 'Hasil Akhir Kompetisi'
                    : `Hasil Babak ${snapshot.currentRound} dari ${snapshot.totalRounds}`}
                </span>
                <h1 style={{ marginTop: '0.5rem' }}>
                  {selfStanding
                    ? `Peringkat Anda: Juara #${selfStanding.rank} dari ${snapshot.leaderboard.length} Peserta`
                    : 'Babak Selesai'}
                </h1>
                {selfStanding && (
                  <p style={{ color: 'var(--ink-secondary)', marginTop: '0.3rem' }}>
                    Total Akumulasi: <strong>{selfStanding.totalScore} poin</strong> | Akurasi{' '}
                    <strong>{selfStanding.accuracyPct}%</strong> | Total Waktu{' '}
                    <strong>{formatDuration(selfStanding.totalTimeMs)}</strong>
                  </p>
                )}
              </div>

              {snapshot.status === 'round_ended' ? (
                <div className="alert-banner alert-warn" role="status">
                  Tunggu guru memulai Babak {snapshot.currentRound + 1} di proyektor.
                </div>
              ) : (
                <button type="button" className="btn btn-secondary" onClick={onLeaveRoom}>
                  Kembali ke Beranda
                </button>
              )}
            </div>
          </section>

          <ResultsStandings
            leaderboard={snapshot.leaderboard}
            totalRounds={snapshot.totalRounds}
            highlightPlayerId={playerId}
          />
        </div>
      )}
    </div>
  );
}
