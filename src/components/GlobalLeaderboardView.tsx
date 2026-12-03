import { useCallback, useEffect, useState } from 'react';
import { apiGetGlobalLeaderboard, apiGetRoom } from '../services/socketClient.js';
import type { GlobalRecord, PastRoomSummary, RoomSnapshot } from '../../shared/types.js';
import { AlertIcon, TrophyRankIcon } from './Icons.js';
import { ResultsStandings, formatDuration } from './ResultsStandings.js';

interface GlobalLeaderboardViewProps {
  onBackHome: () => void;
}

export function GlobalLeaderboardView({ onBackHome }: GlobalLeaderboardViewProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [records, setRecords] = useState<GlobalRecord[]>([]);
  const [rooms, setRooms] = useState<PastRoomSummary[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<RoomSnapshot | null>(null);
  const [loadingRoom, setLoadingRoom] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGetGlobalLeaderboard();
      setRecords(data.records);
      setRooms(data.rooms);
    } catch (err) {
      setError((err as Error).message || 'Gagal memuat data peringkat dari database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenRoomDetail = async (code: string) => {
    setLoadingRoom(true);
    try {
      const snap = await apiGetRoom(code);
      setSelectedRoom(snap);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingRoom(false);
    }
  };

  if (selectedRoom) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div>
            <span className="school-tag">Arsip Room {selectedRoom.code}</span>
            <h1 style={{ marginTop: '0.4rem' }}>{selectedRoom.title}</h1>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
              Guru: {selectedRoom.teacherName} | {selectedRoom.players.length} peserta
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedRoom(null)}>
            Kembali ke Papan Peringkat
          </button>
        </div>
        <ResultsStandings
          leaderboard={selectedRoom.leaderboard}
          totalRounds={selectedRoom.totalRounds}
          roomCode={selectedRoom.code}
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <span className="school-tag">Database Peringkat Sekolah</span>
          <h1 style={{ marginTop: '0.45rem' }}>Papan Peringkat & Riwayat Sesi Rakit PC</h1>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9375rem' }}>
            Seluruh hasil lomba siswa tersimpan permanen di database server untuk evaluasi dan arsip promosi sekolah.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadData} disabled={loading}>
            Muat Ulang
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onBackHome}>
            Kembali ke Beranda
          </button>
        </div>
      </div>

      {loading && (
        <div className="panel" role="status">
          <p>Memuat data papan peringkat dari database...</p>
        </div>
      )}

      {!loading && error && (
        <div className="alert-banner alert-err" role="alert">
          <AlertIcon size={18} />
          <div>
            <p>{error}</p>
            <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: '0.5rem' }} onClick={loadData}>
              Coba Lagi
            </button>
          </div>
        </div>
      )}

      {!loading && !error && (
        <>
          <section className="panel" aria-labelledby="global-top-heading">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
              <TrophyRankIcon size={22} />
              <h2 id="global-top-heading">Skor Akumulasi Tertinggi Siswa</h2>
            </div>

            {records.length === 0 ? (
              <div className="panel-muted">
                <p style={{ fontWeight: 700 }}>Belum ada skor sesi lomba yang selesai</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginTop: '0.25rem' }}>
                  Buat room sebagai guru dan selesaikan minimal satu babak lomba agar peringkat siswa muncul di sini.
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="standings-table">
                  <thead>
                    <tr>
                      <th scope="col">Peringkat</th>
                      <th scope="col">Nama Siswa</th>
                      <th scope="col">Asal SMP</th>
                      <th scope="col">Sesi / Room</th>
                      <th scope="col">Akurasi</th>
                      <th scope="col">Total Waktu</th>
                      <th scope="col">Poin Akumulasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((rec, i) => (
                      <tr key={rec.id}>
                        <td className="tabular">
                          <strong>#{i + 1}</strong>
                        </td>
                        <td style={{ fontWeight: 700 }}>{rec.playerName}</td>
                        <td>{rec.schoolOrigin || '-'}</td>
                        <td>
                          {rec.roomTitle}{' '}
                          <span className="mono-code" style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                            ({rec.roomCode})
                          </span>
                        </td>
                        <td className="tabular">{rec.accuracyPct}%</td>
                        <td className="mono-code">{formatDuration(rec.totalTimeMs)}</td>
                        <td className="mono-code" style={{ fontWeight: 800, color: 'var(--brand-emerald)' }}>
                          {rec.totalScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel" aria-labelledby="room-history-heading">
            <h2 id="room-history-heading" style={{ marginBottom: '0.85rem' }}>
              Riwayat Room Guru Terbaru
            </h2>

            {rooms.length === 0 ? (
              <div className="panel-muted">
                <p>Belum ada room yang pernah dibuat di server ini.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="standings-table">
                  <thead>
                    <tr>
                      <th scope="col">Kode</th>
                      <th scope="col">Nama Sesi</th>
                      <th scope="col">Guru</th>
                      <th scope="col">Peserta</th>
                      <th scope="col">Juara 1</th>
                      <th scope="col">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rooms.map((rm) => (
                      <tr key={rm.code}>
                        <td className="mono-code" style={{ fontWeight: 700 }}>
                          {rm.code}
                        </td>
                        <td>{rm.title}</td>
                        <td>{rm.teacherName}</td>
                        <td className="tabular">{rm.playerCount} siswa</td>
                        <td>
                          {rm.winnerName ? `${rm.winnerName} (${rm.winnerScore ?? 0} poin)` : '-'}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={loadingRoom}
                            onClick={() => handleOpenRoomDetail(rm.code)}
                          >
                            Lihat Klasemen
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
