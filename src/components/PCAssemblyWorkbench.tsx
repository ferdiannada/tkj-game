import { useEffect, useMemo, useRef, useState } from 'react';
import { PARTS_CATALOG, getRoundBlueprint } from '../../shared/pcCatalog.js';
import type { SlotId } from '../../shared/types.js';
import { soundEngine } from '../utils/sound.js';
import { PartThumbnail2D } from './HardwareArt2D.js';
import { AlertIcon, CheckCircleIcon, PowerBoltIcon, SoundWaveIcon } from './Icons.js';
import { PCWorkbench2D } from './PCWorkbench2D.js';
import { formatDuration } from './ResultsStandings.js';

export interface FeedbackBanner {
  ok: boolean;
  message: string;
}

interface PCAssemblyWorkbenchProps {
  roundNumber: number;
  totalRounds: number;
  remainingMs: number;
  roundScore: number;
  totalScore: number;
  accuracyPct: number;
  streak: number;
  installedPartIds: string[];
  poweredOn: boolean;
  feedback: FeedbackBanner | null;
  busy?: boolean;
  onAttemptInstall: (partId: string, slotId: SlotId) => Promise<void> | void;
  onPowerOn: () => Promise<void> | void;
}

export function PCAssemblyWorkbench({
  roundNumber,
  totalRounds,
  remainingMs,
  roundScore,
  totalScore,
  accuracyPct,
  streak,
  installedPartIds,
  poweredOn,
  feedback,
  busy = false,
  onAttemptInstall,
  onPowerOn,
}: PCAssemblyWorkbenchProps) {
  const blueprint = getRoundBlueprint(roundNumber);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [draggedPartId, setDraggedPartId] = useState<string | null>(null);
  const [showPendingOnly, setShowPendingOnly] = useState(false);
  const [muted, setMuted] = useState(soundEngine.muted);
  const [guideOpen, setGuideOpen] = useState(false);

  const guideDialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dlg = guideDialogRef.current;
    if (!dlg) return;
    if (guideOpen && !dlg.open) dlg.showModal();
    if (!guideOpen && dlg.open) dlg.close();
  }, [guideOpen]);

  useEffect(() => {
    if (selectedPartId && installedPartIds.includes(selectedPartId)) {
      setSelectedPartId(null);
    }
  }, [installedPartIds, selectedPartId]);

  const trayParts = useMemo(() => {
    const list = blueprint.trayPartIds.map((id) => PARTS_CATALOG[id]).filter(Boolean);
    if (!showPendingOnly) return list;
    return list.filter((p) => !installedPartIds.includes(p.id));
  }, [blueprint, showPendingOnly, installedPartIds]);

  const canPowerOn =
    !poweredOn && installedPartIds.length >= blueprint.requiredPartIds.length;

  const handleToggleMute = () => {
    soundEngine.muted = !muted;
    setMuted(soundEngine.muted);
  };

  return (
    <div className="workbench-shell">
      <div className="hud-strip">
        <div>
          <div style={{ fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600 }}>
            Babak {roundNumber} / {totalRounds} | {blueprint.badgeLabel}
          </div>
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>{blueprint.title}</div>
        </div>

        <div className="hud-metrics">
          <div className="hud-stat">
            <span className="hud-stat-label">Sisa Waktu</span>
            <span className={`hud-stat-value ${remainingMs < 30000 ? 'hud-timer-urgent' : ''}`}>
              {formatDuration(remainingMs)}
            </span>
          </div>
          <div className="hud-stat">
            <span className="hud-stat-label">Progres</span>
            <span className="hud-stat-value">
              {installedPartIds.length}/{blueprint.requiredPartIds.length}
            </span>
          </div>
          <div className="hud-stat">
            <span className="hud-stat-label">Akurasi</span>
            <span className="hud-stat-value">{accuracyPct}%</span>
          </div>
          <div className="hud-stat">
            <span className="hud-stat-label">Streak</span>
            <span className="hud-stat-value">x{streak}</span>
          </div>
          <div className="hud-stat">
            <span className="hud-stat-label">Poin Babak</span>
            <span className="hud-stat-value">{roundScore}</span>
          </div>
          <div className="hud-stat">
            <span className="hud-stat-label">Total Akumulasi</span>
            <span className="hud-stat-value">{totalScore}</span>
          </div>

          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-pressed={muted}
              aria-label={muted ? 'Aktifkan suara efek' : 'Bisukan suara efek'}
              onClick={handleToggleMute}
            >
              <SoundWaveIcon muted={muted} size={17} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setGuideOpen(true)}
            >
              Urutan Rakit
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`alert-banner ${feedback.ok ? 'alert-ok' : 'alert-err'}`}
          role="status"
          aria-live="polite"
        >
          {feedback.ok ? <CheckCircleIcon size={18} /> : <AlertIcon size={18} />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="workbench-grid">
        <PCWorkbench2D
          roundNumber={roundNumber}
          installedPartIds={installedPartIds}
          selectedPartId={selectedPartId}
          draggedPartId={draggedPartId}
          poweredOn={poweredOn}
          disabled={busy || poweredOn || canPowerOn}
          onSlotDropOrClick={(slotId, partIdOverride) => {
            const targetPart = partIdOverride || selectedPartId;
            setDraggedPartId(null);
            if (targetPart && !busy && !poweredOn) {
              onAttemptInstall(targetPart, slotId);
            }
          }}
        />

        <aside className="tray-panel" aria-label="Rak komponen dan kontrol pemasangan">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.05rem' }}>Komponen Hardware</h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-pressed={showPendingOnly}
              onClick={() => setShowPendingOnly((v) => !v)}
            >
              {showPendingOnly ? 'Tampilkan Semua' : 'Sembunyikan Terpasang'}
            </button>
          </div>

          {canPowerOn ? (
            <div className="panel-muted" style={{ background: 'var(--brand-emerald-tint)', borderColor: 'var(--brand-emerald)' }}>
              <p style={{ fontWeight: 800, color: 'var(--brand-emerald)' }}>
                Semua Komponen Wajib Sudah Terpasang!
              </p>
              <p style={{ fontSize: '0.875rem', marginTop: '0.3rem', color: 'var(--ink-primary)' }}>
                Tekan tombol di bawah untuk melakukan uji nyala (POST) dan mengunci bonus kecepatan Anda.
              </p>
              <button
                type="button"
                className="btn btn-accent"
                style={{ width: '100%', marginTop: '0.75rem' }}
                disabled={busy}
                onClick={() => onPowerOn()}
              >
                <PowerBoltIcon size={19} />
                Nyalakan PC (Uji POST)
              </button>
            </div>
          ) : (
            <div className="parts-list" role="list">
              {trayParts.map((part) => {
                const isInstalled = installedPartIds.includes(part.id);
                const isSelected = selectedPartId === part.id;
                const canDrag = !isInstalled && !busy && !poweredOn;
                return (
                  <button
                    key={part.id}
                    type="button"
                    className={`part-card-btn ${isInstalled ? 'is-installed' : ''}`}
                    aria-pressed={isSelected}
                    disabled={isInstalled || busy || poweredOn}
                    draggable={canDrag}
                    onDragStart={(e) => {
                      if (!canDrag) return;
                      e.dataTransfer.setData('text/plain', part.id);
                      e.dataTransfer.effectAllowed = 'move';
                      setDraggedPartId(part.id);
                      setSelectedPartId(part.id);
                    }}
                    onDragEnd={() => setDraggedPartId(null)}
                    onClick={() => setSelectedPartId((prev) => (prev === part.id ? null : part.id))}
                  >
                    <span className="part-icon-box">
                      <PartThumbnail2D model={part.visualModel} />
                    </span>
                    <span className="part-card-body">
                      <span className="part-card-header">
                        <strong className="part-card-title">{part.name}</strong>
                        {isInstalled && (
                          <span className="part-installed-pill">Terpasang</span>
                        )}
                      </span>
                      <span className="part-card-specs mono-code">{part.specs}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      <dialog
        ref={guideDialogRef}
        className="app-dialog"
        aria-labelledby="guide-dialog-title"
        onClose={() => setGuideOpen(false)}
      >
        <h1 id="guide-dialog-title" style={{ fontSize: '1.25rem' }}>
          Panduan Merakit PC yang Benar
        </h1>
        <p style={{ marginTop: '0.45rem', color: 'var(--ink-secondary)', fontSize: '0.9375rem' }}>
          Perhatikan urutan pemasangan dan spesifikasi motherboard agar skor akurasi tetap 100%:
        </p>
        <ol style={{ marginTop: '0.75rem', paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.92rem' }}>
          <li>Pasang <strong>Motherboard</strong> ke dudukan casing terlebih dahulu.</li>
          <li>Pasang <strong>Prosesor (CPU)</strong> ke soket LGA1700, oleskan <strong>Pasta Termal</strong>, baru pasang <strong>CPU Cooler</strong>.</li>
          <li>Pasang <strong>RAM DDR5</strong>, <strong>SSD M.2 NVMe</strong>, dan komponen tambahan (<strong>GPU</strong> / <strong>LAN Card</strong> / <strong>SSD SATA</strong> jika diminta pada babak).</li>
          <li>Pasang <strong>Power Supply (PSU)</strong> di ruang bawah casing.</li>
          <li>Hubungkan <strong>Set Kabel Daya</strong> setelah motherboard dan PSU terpasang.</li>
          <li>Hindari komponen lawas atau daya rendah (seperti DDR3, IDE, SO-DIMM laptop, atau PSU 350W).</li>
        </ol>
        <form method="dialog" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
          <button type="submit" className="btn btn-primary" autoFocus>
            Tutup Panduan
          </button>
        </form>
      </dialog>
    </div>
  );
}
