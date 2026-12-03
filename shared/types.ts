export type RoomStatus = 'lobby' | 'countdown' | 'playing' | 'round_ended' | 'finished';

export type SlotId =
  | 'slot-motherboard'
  | 'slot-cpu'
  | 'slot-ram'
  | 'slot-m2'
  | 'slot-gpu'
  | 'slot-pcie-x4'
  | 'slot-sata'
  | 'slot-psu'
  | 'slot-cables';

export type PartCategory =
  | 'motherboard'
  | 'cpu'
  | 'thermal_paste'
  | 'cooler'
  | 'ram'
  | 'ssd'
  | 'sata_ssd'
  | 'gpu'
  | 'nic'
  | 'psu'
  | 'cables';

export type HardwareVisualModel =
  | 'motherboard_atx'
  | 'motherboard_creator'
  | 'motherboard_server'
  | 'cpu_chip'
  | 'thermal_syringe'
  | 'cooler_tower'
  | 'cooler_dual'
  | 'ram_ddr5'
  | 'ram_legacy'
  | 'ram_sodimm'
  | 'ssd_nvme'
  | 'ssd_sata'
  | 'hdd_ide'
  | 'gpu_dual'
  | 'gpu_agp'
  | 'nic_pcie'
  | 'psu_bronze'
  | 'psu_gold'
  | 'psu_weak'
  | 'cable_bundle';

export interface CatalogPart {
  id: string;
  name: string;
  shortName: string;
  category: PartCategory;
  targetSlot: SlotId;
  visualModel: HardwareVisualModel;
  specs: string;
  functionInfo: string;
  isDistractor?: boolean;
  distractorReason?: string;
  prerequisites: string[];
  stepOrderHint: number;
}

export interface RoundBlueprint {
  roundNumber: number;
  title: string;
  subtitle: string;
  badgeLabel: string;
  requiredPartIds: string[];
  trayPartIds: string[];
}

export interface PlayerProgressState {
  playerId: number;
  name: string;
  schoolOrigin: string;
  isConnected: boolean;
  totalScore: number;
  totalTimeMs: number;
  totalMistakes: number;
  totalCorrectFirst: number;
  totalAttempts: number;
  currentRoundScore: number;
  installedPartIds: string[];
  streak: number;
  mistakesInRound: number;
  attemptsInRound: number;
  correctFirstInRound: number;
  completedRound: boolean;
  finishRank: number | null;
  roundElapsedMs: number | null;
  poweredOn: boolean;
}

export interface RoundResultEntry {
  playerId: number;
  name: string;
  schoolOrigin: string;
  roundNumber: number;
  score: number;
  speedBonus: number;
  accuracyScore: number;
  elapsedMs: number;
  mistakes: number;
  correctFirst: number;
  totalSteps: number;
  accuracyPct: number;
  completed: boolean;
  finishRank: number | null;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: number;
  name: string;
  schoolOrigin: string;
  totalScore: number;
  totalTimeMs: number;
  accuracyPct: number;
  totalMistakes: number;
  roundsCompleted: number;
  roundScores: Array<{
    roundNumber: number;
    score: number;
    elapsedMs: number;
    accuracyPct: number;
    completed: boolean;
  }>;
}

export interface RoomSnapshot {
  roomId: number;
  code: string;
  title: string;
  teacherName: string;
  status: RoomStatus;
  totalRounds: number;
  currentRound: number;
  roundDurationSec: number;
  countdownEndsAt: number | null;
  roundStartedAt: number | null;
  roundEndsAt: number | null;
  serverNow: number;
  players: PlayerProgressState[];
  leaderboard: LeaderboardEntry[];
  roundResults: RoundResultEntry[];
}

export interface InstallAttemptResult {
  ok: boolean;
  partId: string;
  targetSlot: SlotId;
  message: string;
  pointsDelta: number;
  currentRoundScore: number;
  totalScore: number;
  streak: number;
  mistakesInRound: number;
  installedPartIds: string[];
  canPowerOn: boolean;
}

export interface GlobalRecord {
  id: number;
  playerName: string;
  schoolOrigin: string;
  roomCode: string;
  roomTitle: string;
  totalScore: number;
  totalTimeMs: number;
  accuracyPct: number;
  totalRounds: number;
  finishedAt: string;
}

export interface PastRoomSummary {
  code: string;
  title: string;
  teacherName: string;
  status: RoomStatus;
  totalRounds: number;
  playerCount: number;
  winnerName: string | null;
  winnerScore: number | null;
  createdAt: string;
}
