export type BiomeId = 'meadow' | 'autumn' | 'blossom' | 'winter' | 'mycelium' | 'ember';

export type CompanionId = 'fox' | 'owl' | 'wisp' | 'cat';

export type TimePhaseSetting = 'auto' | 'dawn' | 'day' | 'dusk' | 'night';
export type ResolvedTimePhase = 'dawn' | 'day' | 'dusk' | 'night';

export type CropType = 'sunroot' | 'dewberry' | 'moonfern' | 'hearthwheat';
export type CropStage = 0 | 1 | 2 | 3;

export type LandmarkKind = 'signpost' | 'crystal' | 'tome' | 'chest';
export type CrystalTone = 'cyan' | 'amethyst' | 'amber' | 'emerald';

export interface CropPlot {
  id: string;
  crop: CropType;
  stage: CropStage;
  label: string;
  notePath?: string;
  progressPct: number;
}

export interface StratumLandmark {
  id: string;
  kind: LandmarkKind;
  label: string;
  subtitle: string;
  notePath: string;
  folderPath: string;
  noteCount: number;
  backlinkCount: number;
  depthLayer: 0 | 1 | 2 | 3;
  xNorm: number; // 0.10 .. 0.90 across cavern width
  accent: CrystalTone;
  lockedByFreeTier: boolean;
}

export interface VaultSnapshot {
  vaultName: string;
  totalNotes: number;
  totalWords: number;
  todayWords: number;
  completedTasks: number;
  openTasks: number;
  streakDays: number;
  cottageTier: 1 | 2 | 3;
  deepestLayerUnlocked: number;
  crops: CropPlot[];
  landmarks: StratumLandmark[];
  folderNames: string[];
  scannedAt: number;
}

export interface PlacedDecor {
  id: string;
  kind: 'lantern' | 'planter' | 'bench' | 'shrine';
  xNorm: number;
}

export interface LicenseState {
  active: boolean;
  tier: 'free' | 'pro';
  isOwner?: boolean;
  planLabel: string;
  licenseKey: string;
  email: string;
  productId: string;
  verifiedAt: number;
}

export interface VaultValeSettings {
  biome: BiomeId;
  companion: CompanionId;
  timeOfDay: TimePhaseSetting;
  dailyWordGoal: number;
  ambientSoundEnabled: boolean;
  soundRainMix: number;
  soundVolume: number;
  customFolderStratums: Record<string, 0 | 1 | 2 | 3>;
  focusCompletedSessions: number;
  focusSparks: number;
  placedDecor: PlacedDecor[];
  license: LicenseState;
}

export interface FocusSessionState {
  running: boolean;
  durationMinutes: number;
  remainingSeconds: number;
  completedSessions: number;
  focusSparks: number;
}

export interface HitTarget {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  subtitle: string;
  notePath?: string;
  actionLabel?: string;
  lockedPro?: boolean;
}
