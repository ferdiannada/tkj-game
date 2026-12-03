import { useEffect, useRef, useState } from 'react';
import { socketPlayerSubscribe } from '../services/socketClient.js';
import type { RoomSnapshot } from '../../shared/types.js';
import { AlertIcon, CpuChipIcon, TrophyRankIcon } from './Icons.js';

interface EntryHubProps {
  initialRoomCode: string;
  onEnterPlayer: (data: {
    code: string;
    playerToken: string;
    playerId: number;
    name: string;
    schoolOrigin: string;
    snapshot: RoomSnapshot;
  }) => void;
  onOpenSolo: () => void;
  onOpenLeaderboard: () => void;
}

export function EntryHub({
  initialRoomCode,
  onEnterPlayer,
  onOpenSolo,
  onOpenLeaderboard,
}: EntryHubProps) {
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [studentName, setStudentName] = useState('');
  const [schoolOrigin, setSchoolOrigin] = useState('');
  const [studentErrors, setStudentErrors] = useState<{ code?: string; name?: string; server?: string }>({});
  const [joining, setJoining] = useState(false);

  const codeInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode.toUpperCase());
    }
  }, [initialRoomCode]);

  const validateStudentCode = (val: string): string | undefined => {
    const clean = val.trim().toUpperCase();
    if (!clean) return 'Masukkan kode room 6 karakter dari guru.';
    if (clean.length < 4) return 'Kode room terlalu pendek (contoh: TKJ482).';
    return undefined;
  };

  const validateStudentName = (val: string): string | undefined => {
    const clean = val.trim();
    if (!clean) return 'Masukkan nama Anda agar tercatat di papan peringkat.';
    if (clean.length < 2) return 'Nama minimal 2 huruf.';
    return undefined;
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const codeErr = validateStudentCode(roomCode);
    const nameErr = validateStudentName(studentName);
    if (codeErr || nameErr) {
      setStudentErrors({ code: codeErr, name: nameErr });
      if (codeErr) codeInputRef.current?.focus();
      else nameInputRef.current?.focus();
      return;
    }

    setJoining(true);
    setStudentErrors({});
    try {
      const cleanCode = roomCode.trim().toUpperCase();
      const res = await socketPlayerSubscribe({
        code: cleanCode,
        name: studentName.trim(),
        schoolOrigin: schoolOrigin.trim(),
      });
      if (!res.ok || !res.snapshot || !res.playerToken || !res.playerId) {
        setStudentErrors({ server: res.error || 'Gagal bergabung ke room.' });
        return;
      }
      onEnterPlayer({
        code: cleanCode,
        playerToken: res.playerToken,
        playerId: res.playerId,
        name: studentName.trim(),
        schoolOrigin: schoolOrigin.trim(),
        snapshot: res.snapshot,
      });
    } catch (err) {
      setStudentErrors({ server: (err as Error).message || 'Tidak dapat terhubung ke server.' });
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="hub-hero">
      <section className="hub-intro" aria-labelledby="hero-heading">
        <div>
          <span className="school-tag">SMK Al Azhar Sempu | Jurusan TJKT</span>
          <h1 id="hero-heading" style={{ marginTop: '0.85rem' }}>
            Simulasi Rakit PC Interaktif untuk Siswa SMP
          </h1>
          <p className="lead-copy" style={{ marginTop: '0.75rem' }}>
            Belajar mengenal komponen perangkat keras komputer secara langsung lewat kompetisi merakit PC.
            Masukkan kode room dari guru pembimbing, isi nama masing-masing, lalu berlomba merakit komputer
            dengan cepat dan tepat hingga berhasil menyala.
          </p>
        </div>

        <div className="spec-strip" aria-label="Ringkasan alur kompetisi dan materi">
          <div className="spec-box">
            <strong>Penilaian Kecepatan & Ketepatan</strong>
            <span>Salah pilih slot atau komponen lawas memengaruhi skor akurasi dan combo streak.</span>
          </div>
          <div className="spec-box">
            <strong>Akumulasi Poin Multi-Babak</strong>
            <span>Poin dari Babak Lab Dasar, Workstation Gaming, hingga Server TJKT diakumulasi hingga Juara 1 sampai terakhir.</span>
          </div>
          <div className="spec-box">
            <strong>Model Hardware Realistis</strong>
            <span>Motherboard ATX, prosesor LGA1700, pasta termal, heatpipe cooler, DDR5, M.2 NVMe, GPU, dan kabel daya.</span>
          </div>
          <div className="spec-box">
            <strong>Kompetensi Jurusan TJKT</strong>
            <span>Mengenalkan praktik nyata siswa Jurusan Teknik Jaringan Komputer dan Telekomunikasi SMK Al Azhar Sempu.</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={onOpenSolo}>
            <CpuChipIcon size={18} />
            Coba Mode Latihan Mandiri
          </button>
          <button type="button" className="btn btn-secondary" onClick={onOpenLeaderboard}>
            <TrophyRankIcon size={18} />
            Papan Peringkat Sekolah
          </button>
        </div>
      </section>

      <section className="panel" aria-labelledby="panel-student-heading">
        <h2 id="panel-student-heading" style={{ marginBottom: '0.35rem' }}>
          Masuk Lobi Siswa
        </h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginBottom: '1.1rem' }}>
          Masukkan kode room yang ditampilkan guru di layar proyektor.
        </p>

        <form onSubmit={handleJoinSubmit} noValidate>
          <div className="field-group">
            <label className="field-label" htmlFor="student-room-code">
              Kode Room <span aria-hidden="true">*</span>
            </label>
            <span id="code-hint" className="field-hint">
              Minta kode 6 huruf/angka yang tampil di layar guru.
            </span>
            <input
              ref={codeInputRef}
              id="student-room-code"
              name="roomCode"
              type="text"
              className="input-control code-input"
              value={roomCode}
              maxLength={8}
              placeholder="TKJ482"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="next"
              required
              aria-invalid={Boolean(studentErrors.code)}
              aria-describedby={studentErrors.code ? 'code-hint code-error' : 'code-hint'}
              onChange={(e) => {
                setRoomCode(e.target.value.toUpperCase());
                if (studentErrors.code || studentErrors.server) {
                  setStudentErrors((prev) => ({ ...prev, code: undefined, server: undefined }));
                }
              }}
              onBlur={() => {
                if (roomCode.trim()) {
                  setStudentErrors((prev) => ({ ...prev, code: validateStudentCode(roomCode) }));
                }
              }}
            />
            {studentErrors.code && (
              <span id="code-error" className="field-error" role="alert">
                <AlertIcon size={16} />
                {studentErrors.code}
              </span>
            )}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="student-name">
              Nama Siswa <span aria-hidden="true">*</span>
            </label>
            <input
              ref={nameInputRef}
              id="student-name"
              name="studentName"
              type="text"
              className="input-control"
              value={studentName}
              maxLength={32}
              placeholder="Nama lengkap atau panggilan"
              autoComplete="name"
              enterKeyHint="next"
              required
              aria-invalid={Boolean(studentErrors.name)}
              aria-describedby={studentErrors.name ? 'name-error' : undefined}
              onChange={(e) => {
                setStudentName(e.target.value);
                if (studentErrors.name || studentErrors.server) {
                  setStudentErrors((prev) => ({ ...prev, name: undefined, server: undefined }));
                }
              }}
              onBlur={() => {
                if (studentName.trim()) {
                  setStudentErrors((prev) => ({ ...prev, name: validateStudentName(studentName) }));
                }
              }}
            />
            {studentErrors.name && (
              <span id="name-error" className="field-error" role="alert">
                <AlertIcon size={16} />
                {studentErrors.name}
              </span>
            )}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="student-school">
              Asal Sekolah SMP (Opsional)
            </label>
            <input
              id="student-school"
              name="schoolOrigin"
              type="text"
              className="input-control"
              value={schoolOrigin}
              maxLength={48}
              placeholder="Contoh: SMPN 1 Sempu"
              enterKeyHint="done"
              onChange={(e) => setSchoolOrigin(e.target.value)}
            />
          </div>

          {studentErrors.server && (
            <div className="alert-banner alert-err" role="alert" style={{ marginBottom: '1rem' }}>
              <AlertIcon size={18} />
              <span>{studentErrors.server}</span>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={joining}>
            {joining ? 'Menghubungkan ke Lobi...' : 'Masuk ke Lobi Room'}
          </button>
        </form>
      </section>
    </div>
  );
}
