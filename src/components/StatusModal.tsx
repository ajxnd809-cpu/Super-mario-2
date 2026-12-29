import React from 'react';
import { EndRunStats } from '../game/types';

interface StatusModalProps {
  mode: 'paused' | 'victory' | 'gameover';
  levelLabel: string;
  levelName: string;
  endStats: EndRunStats | null;
  onResume: () => void;
  onRestartLevel: () => void;
  onNextLevel: () => void;
  onOpenWorldSelect: () => void;
  onQuitToTitle: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  mode,
  levelLabel,
  levelName,
  endStats,
  onResume,
  onRestartLevel,
  onNextLevel,
  onOpenWorldSelect,
  onQuitToTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === 'paused'
          ? 'Game Paused'
          : mode === 'victory'
          ? 'Stage Clear'
          : 'Game Over'
      }
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#0f172a] border-4 border-[#facc15] p-4 sm:p-6 shadow-[8px_8px_0px_#000000]">
        {mode === 'paused' && (
          <>
            <h2 className="font-pixel text-base sm:text-lg text-yellow-300">PAUSED</h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              World {levelLabel} · {levelName}
            </p>
            <div className="mt-4 sm:mt-6 flex flex-col gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onResume}
                className="w-full py-2.5 sm:py-3 bg-[#16a34a] hover:bg-[#15803d] text-white font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onRestartLevel}
                className="w-full py-2.5 sm:py-3 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
              >
                Restart Level
              </button>
              <button
                type="button"
                onClick={onOpenWorldSelect}
                className="w-full py-2.5 sm:py-3 bg-[#facc15] hover:bg-[#eab308] text-slate-950 font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
              >
                World Map (300)
              </button>
              <button
                type="button"
                onClick={onQuitToTitle}
                className="w-full py-2.5 sm:py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
              >
                Title Screen
              </button>
            </div>
          </>
        )}

        {mode === 'victory' && endStats && (
          <>
            <h2 className="font-pixel text-lg text-emerald-400">
              {endStats.isFinalVictory ? 'KINGDOM SAVED!' : `WORLD ${endStats.worldLabel} CLEAR!`}
            </h2>
            <p className="text-sm text-slate-300 mt-1.5">
              {endStats.isFinalVictory
                ? 'You cleared all 300 levels and defeated every Diyo boss!'
                : endStats.levelName}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="bg-slate-900 border-2 border-slate-700 p-2.5">
                <div className="font-pixel text-[9px] text-amber-200">SCORE</div>
                <div className="font-pixel text-xs text-white tabular-nums mt-1">
                  {String(endStats.score).padStart(6, '0')}
                </div>
              </div>
              <div className="bg-slate-900 border-2 border-slate-700 p-2.5">
                <div className="font-pixel text-[9px] text-amber-200">TIME</div>
                <div className="font-pixel text-xs text-white tabular-nums mt-1">
                  {endStats.clearTime.toFixed(1)}s
                </div>
              </div>
              <div className="bg-slate-900 border-2 border-slate-700 p-2.5">
                <div className="font-pixel text-[9px] text-amber-200">COINS</div>
                <div className="font-pixel text-xs text-yellow-300 tabular-nums mt-1">
                  ×{String(endStats.coins).padStart(2, '0')}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              {!endStats.isFinalVictory ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={onNextLevel}
                  className="w-full py-3 bg-[#16a34a] hover:bg-[#15803d] text-white font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
                >
                  Next Level
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={onOpenWorldSelect}
                  className="w-full py-3 bg-[#16a34a] hover:bg-[#15803d] text-white font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
                >
                  Replay Any World
                </button>
              )}
              <button
                type="button"
                onClick={onRestartLevel}
                className="w-full py-3 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
              >
                Replay {endStats.worldLabel}
              </button>
              <button
                type="button"
                onClick={onQuitToTitle}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
              >
                Title Screen
              </button>
            </div>
          </>
        )}

        {mode === 'gameover' && endStats && (
          <>
            <h2 className="font-pixel text-lg text-red-400">GAME OVER</h2>
            <p className="text-sm text-slate-300 mt-1.5">
              Reached World {endStats.worldLabel} · {endStats.levelName}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <div className="bg-slate-900 border-2 border-slate-700 p-2.5">
                <div className="font-pixel text-[9px] text-amber-200">SCORE</div>
                <div className="font-pixel text-xs text-white tabular-nums mt-1">
                  {String(endStats.score).padStart(6, '0')}
                </div>
              </div>
              <div className="bg-slate-900 border-2 border-slate-700 p-2.5">
                <div className="font-pixel text-[9px] text-amber-200">BEST</div>
                <div className="font-pixel text-xs text-yellow-300 tabular-nums mt-1">
                  {String(endStats.highScore).padStart(6, '0')}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                data-start="true"
                onClick={onRestartLevel}
                className="w-full py-3 bg-[#e52521] hover:bg-[#dc2626] text-white font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={onOpenWorldSelect}
                className="w-full py-3 bg-[#facc15] hover:bg-[#eab308] text-slate-950 font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
              >
                World Map
              </button>
              <button
                type="button"
                onClick={onQuitToTitle}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000] cursor-pointer"
              >
                Title Screen
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
