import { App, TFile } from 'obsidian';
import {
  CropPlot,
  CropStage,
  CropType,
  CrystalTone,
  LandmarkKind,
  StratumLandmark,
  VaultSnapshot,
  VaultValeSettings
} from './types';

export interface NoteRecord {
  path: string;
  basename: string;
  folder: string;
  mtime: number;
  wordCount: number;
  completedTasks: number;
  openTasks: number;
  backlinks: number;
}

const CROP_CYCLE: CropType[] = ['sunroot', 'dewberry', 'moonfern', 'hearthwheat'];
const TONE_CYCLE: CrystalTone[] = ['cyan', 'emerald', 'amethyst', 'amber'];

export function countWordsQuick(content: string): number {
  const trimmed = content.trim();
  if (!trimmed) return 0;
  // Handle both space-delimited Latin words and CJK characters cleanly
  const latin = trimmed.match(/[A-Za-z0-9_'-]+/g)?.length || 0;
  const cjk = trimmed.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g)?.length || 0;
  return latin + cjk;
}

export function countTaskCheckboxes(content: string): { completed: number; open: number } {
  const completedMatches = content.match(/^\s*[-*]\s+\[[xX]\]/gm);
  const openMatches = content.match(/^\s*[-*]\s+\[\s\]/gm);
  return {
    completed: completedMatches ? completedMatches.length : 0,
    open: openMatches ? openMatches.length : 0
  };
}

export function computeStreakDays(mtimes: number[], nowMs = Date.now()): number {
  if (!mtimes.length) return 0;
  const dayKeys = new Set<string>();
  for (const ms of mtimes) {
    const d = new Date(ms);
    dayKeys.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  }
  const cursor = new Date(nowMs);
  cursor.setHours(0, 0, 0, 0);
  const keyOf = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  if (!dayKeys.has(keyOf(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!dayKeys.has(keyOf(cursor))) return 0;
  }

  let streak = 0;
  while (dayKeys.has(keyOf(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function buildSnapshotFromRecords(
  vaultName: string,
  records: NoteRecord[],
  settings: VaultValeSettings,
  nowMs = Date.now()
): VaultSnapshot {
  const isPro = settings.license.active && settings.license.tier === 'pro';
  const todayStart = new Date(nowMs);
  todayStart.setHours(0, 0, 0, 0);
  const todayCutoff = todayStart.getTime();

  let totalWords = 0;
  let todayWords = 0;
  let completedTasks = 0;
  let openTasks = 0;
  const mtimes: number[] = [];
  const folderMap = new Map<string, NoteRecord[]>();

  for (const rec of records) {
    totalWords += rec.wordCount;
    completedTasks += rec.completedTasks;
    openTasks += rec.openTasks;
    mtimes.push(rec.mtime);
    if (rec.mtime >= todayCutoff) {
      todayWords += rec.wordCount;
    }
    const topFolder = rec.folder === '/' || !rec.folder ? 'Root Hearth' : rec.folder.split('/')[0];
    const bucket = folderMap.get(topFolder) || [];
    bucket.push(rec);
    folderMap.set(topFolder, bucket);
  }

  const totalNotes = records.length;
  const streakDays = computeStreakDays(mtimes, nowMs);
  const cottageTier: 1 | 2 | 3 = totalNotes >= 100 ? 3 : totalNotes >= 25 ? 2 : 1;

  // Build 4 Crop Plots driven by real daily notes, completed tasks, streak, and total volume
  const goal = Math.max(100, settings.dailyWordGoal || 400);
  const recentSorted = [...records].sort((a, b) => b.mtime - a.mtime);
  const stageFromRatio = (ratio: number): CropStage => {
    if (ratio >= 1) return 3;
    if (ratio >= 0.55) return 2;
    if (ratio >= 0.2) return 1;
    return 0;
  };

  let todayCompletedTasks = 0;
  let todayOpenTasks = 0;
  for (const rec of records) {
    if (rec.mtime >= todayCutoff) {
      todayCompletedTasks += rec.completedTasks;
      todayOpenTasks += rec.openTasks;
    }
  }
  const hasTodayTasks = todayCompletedTasks + todayOpenTasks > 0;
  const taskDone = hasTodayTasks ? todayCompletedTasks : completedTasks;
  const taskTotal = hasTodayTasks ? (todayCompletedTasks + todayOpenTasks) : (completedTasks + openTasks);

  const cropMetrics = [
    { label: 'Daily Words', ratio: todayWords / goal, notePath: recentSorted[0]?.path },
    { label: hasTodayTasks ? 'Today Tasks' : 'Completed Tasks', ratio: taskDone / Math.max(4, taskTotal || 4), notePath: recentSorted[1]?.path || recentSorted[0]?.path },
    { label: 'Writing Streak', ratio: streakDays / 7, notePath: recentSorted[2]?.path || recentSorted[0]?.path },
    { label: 'Vault Harvest', ratio: totalWords / 4000, notePath: recentSorted[3]?.path || recentSorted[0]?.path }
  ];

  const crops: CropPlot[] = cropMetrics.map((m, idx) => {
    const clamped = Math.max(0, Math.min(1, m.ratio));
    return {
      id: `crop-${idx}`,
      crop: CROP_CYCLE[idx],
      stage: stageFromRatio(clamped),
      label: m.label,
      notePath: m.notePath,
      progressPct: Math.round(clamped * 100)
    };
  });

  // Map real Vault folders & backlink hubs into Subterranean Strata (layers 0..3)
  const foldersSorted = Array.from(folderMap.entries()).sort((a, b) => b[1].length - a[1].length);
  const hubsSorted = [...records].sort((a, b) => b.backlinks - a.backlinks || b.wordCount - a.wordCount);

  const landmarks: StratumLandmark[] = [];
  const usedPaths = new Set<string>();

  // Place folder signposts & chests across layers 0..3
  foldersSorted.slice(0, 6).forEach(([folderName, items], idx) => {
    const customLayer = settings.customFolderStratums[folderName];
    const defaultLayer = (idx % 4) as 0 | 1 | 2 | 3;
    const depthLayer: 0 | 1 | 2 | 3 = isPro && customLayer !== undefined ? customLayer : defaultLayer;
    const topNote = [...items].sort((a, b) => b.backlinks - a.backlinks || b.mtime - a.mtime)[0];
    if (topNote) usedPaths.add(topNote.path);

    const kind: LandmarkKind = idx % 3 === 2 ? 'chest' : 'signpost';
    landmarks.push({
      id: `folder-${idx}`,
      kind,
      label: folderName,
      subtitle: `${items.length} note${items.length === 1 ? '' : 's'} · opens ${topNote?.basename || folderName}`,
      notePath: topNote?.path || '',
      folderPath: folderName,
      noteCount: items.length,
      backlinkCount: topNote?.backlinks || 0,
      depthLayer,
      xNorm: 0.16 + ((idx * 0.23) % 0.68),
      accent: TONE_CYCLE[idx % TONE_CYCLE.length],
      lockedByFreeTier: !isPro && depthLayer >= 2
    });
  });

  // Place glowing Crystal Shrines & Ancient Tomes for top linked hub notes (MOCs)
  let hubAdded = 0;
  for (const hub of hubsSorted) {
    if (hubAdded >= 6) break;
    if (usedPaths.has(hub.path) && hubsSorted.length > 6) continue;
    const depthLayer = ((hubAdded + 1) % 4) as 0 | 1 | 2 | 3;
    const kind: LandmarkKind = hubAdded % 2 === 0 ? 'crystal' : 'tome';
    landmarks.push({
      id: `hub-${hubAdded}`,
      kind,
      label: hub.basename,
      subtitle: `${hub.backlinks} backlinks · ${hub.wordCount} words`,
      notePath: hub.path,
      folderPath: hub.folder || '/',
      noteCount: 1,
      backlinkCount: hub.backlinks,
      depthLayer,
      xNorm: 0.22 + ((hubAdded * 0.27) % 0.66),
      accent: TONE_CYCLE[(hubAdded + 1) % TONE_CYCLE.length],
      lockedByFreeTier: !isPro && depthLayer >= 2
    });
    hubAdded++;
  }

  // Spread landmarks within each stratum layer cleanly so sprites never overlap horizontally
  for (let layer = 0; layer < 4; layer++) {
    const group = landmarks.filter((l) => l.depthLayer === layer);
    const n = group.length;
    group.forEach((item, i) => {
      item.xNorm = (i + 1) / (n + 1);
      item.xNorm = Math.max(0.14, Math.min(0.86, item.xNorm));
    });
  }

  return {
    vaultName: vaultName || 'My Vault',
    totalNotes,
    totalWords,
    todayWords,
    completedTasks,
    openTasks,
    streakDays,
    cottageTier,
    deepestLayerUnlocked: isPro ? 4 : 2,
    crops,
    landmarks,
    folderNames: foldersSorted.map(([name]) => name),
    scannedAt: nowMs
  };
}

export async function scanObsidianVault(app: App, settings: VaultValeSettings): Promise<VaultSnapshot> {
  const files: TFile[] = app.vault.getMarkdownFiles();
  const backlinkCounts = new Map<string, number>();

  const resolvedLinks = app.metadataCache.resolvedLinks || {};
  for (const sourcePath of Object.keys(resolvedLinks)) {
    const targets = resolvedLinks[sourcePath];
    if (!targets) continue;
    for (const targetPath of Object.keys(targets)) {
      backlinkCounts.set(targetPath, (backlinkCounts.get(targetPath) || 0) + (targets[targetPath] || 1));
    }
  }

  // Cap synchronous body reads at 600 most-recent notes to stay instantaneous even on huge 10k-note vaults
  const sortedByMtime = [...files].sort((a, b) => (b.stat?.mtime || 0) - (a.stat?.mtime || 0));
  const sampled = sortedByMtime.slice(0, 600);

  const records: NoteRecord[] = [];
  for (let i = 0; i < sortedByMtime.length; i++) {
    const file = sortedByMtime[i];
    let wordCount = Math.max(40, Math.round((file.stat?.size || 200) / 6));
    let completedTasks = 0;
    let openTasks = 0;

    if (i < sampled.length) {
      try {
        const text = await app.vault.cachedRead(file);
        wordCount = countWordsQuick(text);
        const tasks = countTaskCheckboxes(text);
        completedTasks = tasks.completed;
        openTasks = tasks.open;
      } catch {
        // Fallback to stat size estimate cleanly
      }
    }

    records.push({
      path: file.path,
      basename: file.basename,
      folder: file.parent?.path || '/',
      mtime: file.stat?.mtime || 0,
      wordCount,
      completedTasks,
      openTasks,
      backlinks: backlinkCounts.get(file.path) || 0
    });
  }

  const vaultName = typeof app.vault.getName === 'function' ? app.vault.getName() : 'Vault';
  return buildSnapshotFromRecords(vaultName, records, settings);
}
