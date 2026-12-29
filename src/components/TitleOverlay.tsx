import React from 'react';
import { LEVELS_PER_WORLD, TOTAL_LEVELS } from '../game/constants';

interface TitleOverlayProps {
  unlockedLevelIndex: number;
  highScore: number;
  onStart: () => void;
  onContinue: () => void;
  onOpenWorldSelect: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  unlockedLevelIndex,
  highScore,
  onStart,
  onContinue,
  onOpenWorldSelect,
}) => {
  const continueWorld = Math.floor(unlockedLevelIndex / LEVELS_PER_WORLD) + 1;
  const continueStage = (unlockedLevelIndex % LEVELS_PER_WORLD) + 1;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Top Row: Calm Negative-Space Header with Bespoke Inline SVG Title Lockup */}
      <div className="flex flex-col items-start max-w-2xl pt-2 md:pt-4 pointer-events-auto">
        <div className="bg-[#0f172a]/80 border-2 border-[#facc15] px-5 py-4 md:px-7 md:py-5 shadow-[6px_6px_0px_#000000]">
          <svg
            viewBox="0 0 540 112"
            className="w-[290px] sm:w-[420px] md:w-[500px] h-auto block"
            role="img"
            aria-label="Super Pixel Odyssey"
          >
            {/* Outer dark shadow plate */}
            <rect x="4" y="4" width="532" height="104" fill="#1e293b" stroke="#000" strokeWidth="4" />
            <rect x="0" y="0" width="532" height="104" fill="#991b1b" stroke="#000" strokeWidth="4" />
            {/* Corner rivets */}
            <rect x="8" y="8" width="6" height="6" fill="#facc15" />
            <rect x="518" y="8" width="6" height="6" fill="#facc15" />
            <rect x="8" y="90" width="6" height="6" fill="#facc15" />
            <rect x="518" y="90" width="6" height="6" fill="#facc15" />
            {/* Hero Red Cap Icon integrated on left */}
            <g transform="translate(22, 24)">
              <rect x="6" y="0" width="32" height="12" fill="#e52521" stroke="#000" strokeWidth="2" />
              <rect x="4" y="12" width="42" height="8" fill="#b91c1c" stroke="#000" strokeWidth="2" />
              <rect x="8" y="20" width="28" height="18" fill="#fdba74" stroke="#000" strokeWidth="2" />
              <rect x="24" y="24" width="5" height="6" fill="#111827" />
              <rect x="18" y="31" width="16" height="4" fill="#5c2b0c" />
              <rect x="10" y="38" width="24" height="16" fill="#1d4ed8" stroke="#000" strokeWidth="2" />
              <rect x="14" y="42" width="4" height="4" fill="#facc15" />
              <rect x="26" y="42" width="4" height="4" fill="#facc15" />
            </g>
            {/* Main Retro Typography */}
            <text
              x="88"
              y="46"
              fill="#fde047"
              stroke="#000000"
              strokeWidth="6"
              paintOrder="stroke fill"
              fontFamily="'Press Start 2P', monospace"
              fontSize="24"
              letterSpacing="1"
            >
              SUPER PIXEL
            </text>
            <text
              x="88"
              y="84"
              fill="#ffffff"
              stroke="#000000"
              strokeWidth="6"
              paintOrder="stroke fill"
              fontFamily="'Press Start 2P', monospace"
              fontSize="26"
              letterSpacing="2"
            >
              ODYSSEY
            </text>
          </svg>

          <p className="mt-3 text-xs sm:text-sm text-amber-100/95 font-medium tracking-wide">
            30 Worlds · {TOTAL_LEVELS} Levels · One Iconic Hero
            {highScore > 0 ? ` · Top Score ${String(highScore).padStart(6, '0')}` : ''}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={unlockedLevelIndex > 0 ? onContinue : onStart}
              className="px-5 py-3 bg-[#e52521] hover:bg-[#dc2626] active:translate-y-0.5 text-white font-pixel text-xs sm:text-sm border-2 border-black shadow-[4px_4px_0px_#000000] transition-transform cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-yellow-300"
            >
              {unlockedLevelIndex > 0
                ? `Continue ${continueWorld}-${continueStage}`
                : 'Start Adventure'}
            </button>

            {unlockedLevelIndex > 0 && (
              <button
                type="button"
                onClick={onStart}
                className="px-4 py-3 bg-[#1d4ed8] hover:bg-[#1e40af] active:translate-y-0.5 text-white font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000000] transition-transform cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-yellow-300"
              >
                New Game 1-1
              </button>
            )}

            <button
              type="button"
              onClick={onOpenWorldSelect}
              className="px-4 py-3 bg-[#facc15] hover:bg-[#eab308] active:translate-y-0.5 text-slate-950 font-pixel text-xs border-2 border-black shadow-[4px_4px_0px_#000000] transition-transform cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              World Map ({TOTAL_LEVELS})
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Safe Margin: Single Flat Control-Hint Line */}
      <div className="flex justify-center">
        <p className="px-4 py-1.5 bg-[#0f172a]/85 border border-white/20 text-[11px] sm:text-xs font-mono-tabular text-slate-100 tracking-wide">
          A/D or Arrows Move · Space/W Jump · Shift Run · F/Z Fireball · S/Down Pipe · Esc Pause
        </p>
      </div>
    </div>
  );
};
