import { useEffect, useState } from 'react';
import {
  PARTS_CATALOG,
  ROUND_BLUEPRINTS,
  SLOT_LABELS,
  getPrerequisiteHint,
  getRoundBlueprint,
} from '../../shared/pcCatalog.js';
import type { SlotId } from '../../shared/types.js';
import { soundEngine } from '../utils/sound.js';
import { CheckCircleIcon } from './Icons.js';
import { PCAssemblyWorkbench, type FeedbackBanner } from './PCAssemblyWorkbench.js';
import { formatDuration } from './ResultsStandings.js';

interface SoloPracticeArenaProps {
  onBackHome: () => void;
}

const SOLO_DURATION_SEC = 180;

export function SoloPracticeArena({ onBackHome }: SoloPracticeArenaProps) {
  const [roundNumber, setRoundNumber] = useState(1);
  const [installedPartIds, setInstalledPartIds] = useState<string[]>([]);
  const [failedParts, setFailedParts] = useState<Set<string>>(new Set());
  const [attempts, setAttempts] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [roundScore, setRoundScore] = useState(0);
  const [accumulatedScore, setAccumulatedScore] = useState(0);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [poweredOn, setPoweredOn] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [summaryText, setSummaryText] = useState<string | null>(null);

  useEffect(() => {
    if (poweredOn) return;
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, [poweredOn]);

  const blueprint = getRoundBlueprint(roundNumber);
  const elapsedMs = Math.max(0, nowMs - startedAt);
  const remainingMs = Math.max(0, SOLO_DURATION_SEC * 1000 - elapsedMs);
  const accuracyPct =
    attempts > 0 ? Math.min(100, Math.round((installedPartIds.length / attempts) * 100)) : 100;

  const resetRound = (nextRound: number, keepAccumulated = false) => {
    setRoundNumber(nextRound);
    setInstalledPartIds([]);
    setFailedParts(new Set());
    setAttempts(0);
    setMistakes(0);
    setStreak(0);
    setRoundScore(0);
    if (!keepAccumulated) setAccumulatedScore(0);
    const now = Date.now();
    setStartedAt(now);
    setNowMs(now);
    setPoweredOn(false);
    setFeedback(null);
    setSummaryText(null);
  };

  const handleAttemptInstall = (partId: string, targetSlot: SlotId) => {
    if (poweredOn) return;
    const part = PARTS_CATALOG[partId];
    if (!part || installedPartIds.includes(partId)) return;

    setAttempts((a) => a + 1);

    const applyMistake = (msg: string) => {
      soundEngine.playError();
      setMistakes((m) => m + 1);
      setStreak(0);
      setFailedParts((prev) => new Set(prev).add(partId));
      setRoundScore((s) => Math.max(0, s - 20));
      setFeedback({ ok: false, message: msg });
    };

    if (part.isDistractor) {
      applyMistake(part.distractorReason || 'Komponen tidak kompatibel.');
      return;
    }

    if (part.targetSlot !== targetSlot) {
      applyMistake(`Slot salah! ${part.shortName} bukan untuk ${SLOT_LABELS[targetSlot]}.`);
      return;
    }

    const prereqHint = getPrerequisiteHint(part, installedPartIds);
    if (prereqHint) {
      applyMistake(prereqHint);
      return;
    }

    const isFirstTry = !failedParts.has(partId);
    const nextStreak = isFirstTry ? streak + 1 : 0;
    const delta = 100 + (isFirstTry ? 50 + Math.min(5, nextStreak) * 10 : 0);

    soundEngine.playSnap();
    const nextInstalled = [...installedPartIds, partId];
    setInstalledPartIds(nextInstalled);
    setStreak(nextStreak);
    setRoundScore((s) => s + delta);

    const remaining = blueprint.requiredPartIds.length - nextInstalled.length;
    setFeedback({
      ok: true,
      message:
        remaining > 0
          ? `${part.shortName} terpasang (+${delta} poin). Sisa ${remaining} komponen.`
          : `${part.shortName} terpasang! Klik Nyalakan PC (Uji POST) sekarang!`,
    });
  };

  const handlePowerOn = () => {
    if (poweredOn || installedPartIds.length < blueprint.requiredPartIds.length) return;
    const ratio = Math.max(0, remainingMs / (SOLO_DURATION_SEC * 1000));
    const speedBonus = Math.round(ratio * 400);
    const perfectBonus = mistakes === 0 ? 100 : 0;
    const finalRound = roundScore + speedBonus + perfectBonus;

    soundEngine.playPostBoot();
    setRoundScore(finalRound);
    setAccumulatedScore((acc) => acc + finalRound);
    setPoweredOn(true);
    setSummaryText(
      `PC Berhasil Menyala (POST OK)! Waktu ${formatDuration(elapsedMs)} | Bonus Kecepatan +${speedBonus} | Bonus Sempurna +${perfectBonus} | Skor Babak: ${finalRound}`
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div>
          <span className="school-tag">Mode Latihan Mandiri | SMK Al Azhar Sempu TJKT</span>
          <h1 style={{ marginTop: '0.4rem', fontSize: '1.35rem' }}>
            Simulasi Rakit PC (Tanpa Room)
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {ROUND_BLUEPRINTS.map((bp) => (
            <button
              key={bp.roundNumber}
              type="button"
              className={`btn btn-sm ${roundNumber === bp.roundNumber ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => resetRound(bp.roundNumber, false)}
            >
              Babak {bp.roundNumber}: {bp.badgeLabel}
            </button>
          ))}
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBackHome}>
            Kembali ke Beranda
          </button>
        </div>
      </div>

      {summaryText && (
        <div
          className="alert-banner alert-ok"
          style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <CheckCircleIcon size={20} />
            <span>{summaryText}</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => resetRound(roundNumber, false)}>
              Ulangi Babak Ini
            </button>
            {roundNumber < 3 && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => resetRound(roundNumber + 1, true)}>
                Lanjut Babak {roundNumber + 1}
              </button>
            )}
          </div>
        </div>
      )}

      <PCAssemblyWorkbench
        roundNumber={roundNumber}
        totalRounds={3}
        remainingMs={remainingMs}
        roundScore={roundScore}
        totalScore={accumulatedScore + (poweredOn ? 0 : roundScore)}
        accuracyPct={accuracyPct}
        streak={streak}
        installedPartIds={installedPartIds}
        poweredOn={poweredOn}
        feedback={feedback}
        onAttemptInstall={handleAttemptInstall}
        onPowerOn={handlePowerOn}
      />
    </div>
  );
}
