import React, { useMemo, useState } from 'react';
import { Lock, Check, X, Flame } from 'lucide-react';
import { LEVELS_PER_WORLD, TOTAL_LEVELS, TOTAL_WORLDS, WORLD_THEMES } from '../game/constants';
import { getLevelSummaries } from '../game/levels';
import { ProgressSave } from '../game/types';

interface WorldSelectModalProps {
  progress: ProgressSave;
  currentLevelIndex: number;
  onSelectLevel: (levelIndex: number) => void;
  onClose: () => void;
}

export const WorldSelectModal: React.FC<WorldSelectModalProps> = ({
  progress,
  currentLevelIndex,
  onSelectLevel,
  onClose,
}) => {
  const summaries = useMemo(() => getLevelSummaries(), []);
  const initialWorld = Math.max(1, Math.min(TOTAL_WORLDS, Math.floor(currentLevelIndex / LEVELS_PER_WORLD) + 1));
  const [selectedWorld, setSelectedWorld] = useState<number>(initialWorld);

  const worldTheme = WORLD_THEMES[(selectedWorld - 1) % WORLD_THEMES.length];
  const worldLevels = useMemo(
    () => summaries.filter((l) => l.world === selectedWorld),
    [summaries, selectedWorld]
  );

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-label="World and Level Select"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-[#0f172a] border-4 border-[#facc15] shadow-[8px_8px_0px_#000000]">
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-slate-700">
          <div>
            <h2 className="font-pixel text-sm sm:text-base text-yellow-300">
              WORLD MAP · {TOTAL_LEVELS} LEVELS
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {progress.completedLevels.length} / {TOTAL_LEVELS} Cleared · Diyo Fire Boss Every 10th Level
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close World Map"
            className="w-9 h-9 flex items-center justify-center bg-slate-800 hover:bg-slate-700 border-2 border-black text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Fast World Selector Tabs (W1..W30, 10 levels each) */}
        <div className="px-3 py-2 border-b-2 border-slate-800 bg-slate-950/60 flex items-center gap-1.5 overflow-x-auto">
          {Array.from({ length: TOTAL_WORLDS }, (_, idx) => {
            const wNum = idx + 1;
            const theme = WORLD_THEMES[idx % WORLD_THEMES.length];
            const firstIdx = idx * LEVELS_PER_WORLD;
            const unlockedWorld = firstIdx <= progress.unlockedLevelIndex;
            const isSelected = wNum === selectedWorld;

            return (
              <button
                key={wNum}
                type="button"
                onClick={() => setSelectedWorld(wNum)}
                className={`px-2.5 py-1.5 font-pixel text-[9px] border-2 shrink-0 flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-[#facc15] text-slate-950 border-white'
                    : unlockedWorld
                    ? 'bg-slate-800 hover:bg-slate-700 text-white border-black'
                    : 'bg-slate-950 text-slate-500 border-slate-800'
                }`}
              >
                <span
                  className="w-2 h-2 border border-black shrink-0"
                  style={{ backgroundColor: theme.skyTop }}
                  aria-hidden="true"
                />
                W{wNum}
              </button>
            );
          })}
        </div>

        {/* Selected World's 10 Levels */}
        <div className="overflow-y-auto p-3.5 sm:p-4">
          <div className="flex items-center gap-2 mb-3">
            <span
              className="w-4 h-4 border border-black shrink-0"
              style={{ backgroundColor: worldTheme.skyTop }}
              aria-hidden="true"
            />
            <h3 className="font-pixel text-[11px] sm:text-xs text-white">
              WORLD {selectedWorld} · {worldTheme.name} (L{(selectedWorld - 1) * LEVELS_PER_WORLD + 1}–L{selectedWorld * LEVELS_PER_WORLD})
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {worldLevels.map((lvl) => {
              const unlocked = lvl.index <= progress.unlockedLevelIndex;
              const completed = progress.completedLevels.includes(lvl.index);
              const isCurrent = lvl.index === currentLevelIndex;
              const best = progress.bestTimes[lvl.id];

              return (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectLevel(lvl.index)}
                  className={`flex flex-col justify-between px-3 py-2.5 text-left border-2 transition-colors ${
                    !unlocked
                      ? 'bg-slate-950/70 border-slate-800 text-slate-600 cursor-not-allowed'
                      : isCurrent
                      ? 'bg-[#1d4ed8] border-yellow-300 text-white cursor-pointer'
                      : lvl.isBossStage
                      ? 'bg-[#450a0a] hover:bg-[#7f1d1d] border-orange-400 text-white cursor-pointer'
                      : 'bg-slate-800 hover:bg-slate-700 border-black text-white cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className="font-pixel text-[10px] text-amber-200">
                      L{lvl.levelNumber}
                    </span>
                    <div className="shrink-0">
                      {!unlocked ? (
                        <Lock className="w-3.5 h-3.5 text-slate-600" />
                      ) : completed ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : lvl.isBossStage ? (
                        <Flame className="w-3.5 h-3.5 text-orange-400" aria-label="Diyo Boss" />
                      ) : null}
                    </div>
                  </div>
                  <div className="font-pixel text-[8px] mt-1 flex items-center gap-1">
                    <span>{lvl.id}</span>
                    {lvl.levelNumber === 1 && (
                      <span className="text-emerald-300">EASY</span>
                    )}
                    {lvl.isBossStage && (
                      <span className="text-orange-300">DIYO</span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-300 truncate mt-1">
                    {lvl.name.split(' · ')[0]}
                  </div>
                  {best !== undefined && (
                    <div className="text-[10px] font-mono-tabular text-emerald-300 mt-0.5">
                      {best.toFixed(1)}s
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
