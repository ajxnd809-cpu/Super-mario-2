import { ProgressSave } from './types';
import { TOTAL_LEVELS } from './constants';

const STORAGE_KEY = 'super_pixel_odyssey_save_v1';

export function getDefaultProgress(): ProgressSave {
  return {
    unlockedLevelIndex: 0,
    completedLevels: [],
    highScore: 0,
    bestTimes: {},
    muted: false,
  };
}

export function loadProgress(): ProgressSave {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return getDefaultProgress();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressSave>;
    return {
      unlockedLevelIndex: Math.max(
        0,
        Math.min(TOTAL_LEVELS - 1, Number(parsed.unlockedLevelIndex ?? 0))
      ),
      completedLevels: Array.isArray(parsed.completedLevels)
        ? parsed.completedLevels.filter((n) => Number.isInteger(n) && n >= 0 && n < TOTAL_LEVELS)
        : [],
      highScore: Math.max(0, Number(parsed.highScore ?? 0)),
      bestTimes:
        parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
      muted: Boolean(parsed.muted),
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: ProgressSave): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function recordLevelCompletion(
  progress: ProgressSave,
  levelIndex: number,
  levelId: string,
  score: number,
  clearTime: number
): ProgressSave {
  const completedSet = new Set(progress.completedLevels);
  completedSet.add(levelIndex);

  const nextUnlock = Math.min(TOTAL_LEVELS - 1, Math.max(progress.unlockedLevelIndex, levelIndex + 1));
  const prevBest = progress.bestTimes[levelId];
  const updatedBest =
    prevBest === undefined ? clearTime : Math.min(prevBest, clearTime);

  const updated: ProgressSave = {
    unlockedLevelIndex: nextUnlock,
    completedLevels: Array.from(completedSet).sort((a, b) => a - b),
    highScore: Math.max(progress.highScore, score),
    bestTimes: {
      ...progress.bestTimes,
      [levelId]: Number(updatedBest.toFixed(1)),
    },
    muted: progress.muted,
  };
  saveProgress(updated);
  return updated;
}
