import type { LeaderboardEntry } from '../../shared/types.js';
import { TrophyRankIcon } from './Icons.js';

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

interface ResultsStandingsProps {
  leaderboard: LeaderboardEntry[];
  totalRounds: number;
  highlightPlayerId?: number;
  roomCode?: string;
}

export function ResultsStandings({
  leaderboard,
  totalRounds,
  highlightPlayerId,
  roomCode,
}: ResultsStandingsProps) {
  if (leaderboard.length === 0) {
    return (
      <div className="panel-muted">
        <p>Belum ada data peringkat peserta untuk room ini.</p>
      </div>
    );
  }

  const topThree = leaderboard.slice(0, 3);
  const podiumOrder = [topThree[1], topThree[0], topThree[2]].filter(Boolean) as LeaderboardEntry[];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="podium-grid" aria-label="Podium Juara 1 sampai 3">
        {podiumOrder.map((entry) => (
          <div key={entry.playerId} className={`podium-card rank-${entry.rank}`}>
            <span className="podium-rank-tag">
              <TrophyRankIcon size={16} />
              Juara {entry.rank}
            </span>
            <h3 style={{ fontSize: '1.15rem', marginBottom: '0.2rem' }}>{entry.name}</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)', marginBottom: '0.75rem' }}>
              {entry.schoolOrigin || 'Peserta Simulasi'}
            </p>
            <div className="mono-code" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--brand-emerald)' }}>
              {entry.totalScore} poin
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: '0.35rem' }}>
              Akurasi {entry.accuracyPct}% | Waktu {formatDuration(entry.totalTimeMs)}
            </p>
          </div>
        ))}
      </div>

      <div className="panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginBottom: '0.875rem',
          }}
        >
          <div>
            <h2>Klasemen Lengkap (Juara 1 s.d. {leaderboard.length})</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
              Urutan dihitung berdasarkan akumulasi poin kecepatan dan ketepatan di semua babak.
            </p>
          </div>
          {roomCode && (
            <a
              className="btn btn-secondary btn-sm"
              href={`/api/rooms/${encodeURIComponent(roomCode)}/export.csv`}
              download
            >
              Unduh Hasil (.csv)
            </a>
          )}
        </div>

        <div className="table-wrap">
          <table className="standings-table">
            <caption className="visually-hidden">
              Daftar peringkat akhir peserta dari juara 1 hingga peringkat terakhir
            </caption>
            <thead>
              <tr>
                <th scope="col">Juara</th>
                <th scope="col">Nama Siswa</th>
                <th scope="col">Asal SMP</th>
                <th scope="col">Babak Selesai</th>
                <th scope="col">Akurasi</th>
                <th scope="col">Salah</th>
                <th scope="col">Total Waktu</th>
                <th scope="col">Akumulasi Poin</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((row) => {
                const isSelf = highlightPlayerId === row.playerId;
                return (
                  <tr
                    key={row.playerId}
                    style={
                      isSelf
                        ? { backgroundColor: 'var(--brand-emerald-tint)', fontWeight: 700 }
                        : undefined
                    }
                  >
                    <td className="tabular">
                      <strong>#{row.rank}</strong>
                    </td>
                    <td>
                      {row.name}
                      {isSelf && (
                        <span
                          style={{
                            marginLeft: '0.45rem',
                            fontSize: '0.78rem',
                            color: 'var(--brand-emerald)',
                            fontWeight: 700,
                          }}
                        >
                          (Anda)
                        </span>
                      )}
                    </td>
                    <td>{row.schoolOrigin || '-'}</td>
                    <td className="tabular">
                      {row.roundsCompleted}/{totalRounds}
                    </td>
                    <td className="tabular">{row.accuracyPct}%</td>
                    <td className="tabular">{row.totalMistakes}</td>
                    <td className="mono-code">{formatDuration(row.totalTimeMs)}</td>
                    <td className="mono-code" style={{ fontWeight: 800, color: 'var(--brand-emerald)' }}>
                      {row.totalScore}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <section className="panel" aria-labelledby="tjkt-promo-heading">
        <div className="school-tag" style={{ marginBottom: '0.65rem' }}>
          SMK Al Azhar Sempu | Jurusan TJKT
        </div>
        <h2 id="tjkt-promo-heading">Tertarik Merakit PC dan Menguasai Teknologi Jaringan?</h2>
        <p style={{ marginTop: '0.45rem', color: 'var(--ink-secondary)', maxWidth: '70ch' }}>
          Di Jurusan Teknik Jaringan Komputer dan Telekomunikasi (TJKT) SMK Al Azhar Sempu, siswa belajar langsung
          praktikum perakitan komputer, instalasi sistem operasi, konfigurasi router dan jaringan kabel/nirkabel,
          administrasi server, hingga teknologi fiber optik.
        </p>
      </section>
    </div>
  );
}
