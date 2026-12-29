import React from 'react';
import { Volume2, VolumeX, Pause, RotateCcw, Map, ArrowLeft, ArrowRight, ArrowUp, Shield, Flame } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onOpenWorldSelect: () => void;
  onTouchInput: (control: 'left' | 'right' | 'jump' | 'down' | 'run' | 'fire', pressed: boolean) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onPause,
  onRestart,
  onOpenWorldSelect,
  onTouchInput,
}) => {
  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter HUD Bar (Leaves >85% of viewport open) */}
      <div className="flex items-start justify-between gap-4">
        {/* Left/Center Retro Stat Readouts matching classic screenshot layout */}
        <div className="flex flex-wrap items-center gap-5 sm:gap-9 px-3 py-1.5 bg-[#090d16]/55 border border-white/15 hud-text-shadow">
          <div>
            <div className="font-pixel text-[9px] sm:text-[10px] text-amber-200 tracking-wider">SCORE</div>
            <div className="font-pixel text-xs sm:text-base text-white tabular-nums mt-0.5">
              {String(hud.score).padStart(6, '0')}
            </div>
          </div>

          <div>
            <div className="font-pixel text-[9px] sm:text-[10px] text-amber-200 tracking-wider">COINS</div>
            <div className="font-pixel text-xs sm:text-base text-yellow-300 tabular-nums mt-0.5 flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-3.5 bg-yellow-400 border border-black" aria-hidden="true" />
              ×{String(hud.coins).padStart(2, '0')}
            </div>
          </div>

          <div>
            <div className="font-pixel text-[9px] sm:text-[10px] text-amber-200 tracking-wider">WORLD</div>
            <div className="font-pixel text-xs sm:text-base text-white tabular-nums mt-0.5">
              {hud.worldLabel}
            </div>
          </div>

          <div>
            <div className="font-pixel text-[9px] sm:text-[10px] text-amber-200 tracking-wider">TIME</div>
            <div
              className={`font-pixel text-xs sm:text-base tabular-nums mt-0.5 ${
                hud.timeLeft <= 60 ? 'text-red-400' : 'text-white'
              }`}
            >
              {String(hud.timeLeft).padStart(3, '0')}
            </div>
          </div>

          <div>
            <div className="font-pixel text-[9px] sm:text-[10px] text-amber-200 tracking-wider">LIVES</div>
            <div className="font-pixel text-xs sm:text-base text-white tabular-nums mt-0.5 flex items-center gap-1.5">
              <span className="inline-block w-3 h-2.5 bg-[#e52521] border border-black" aria-hidden="true" />
              ×{String(hud.lives).padStart(2, '0')}
              {hud.firePower ? (
                <Flame className="w-3.5 h-3.5 text-orange-400 inline ml-1" aria-label="Fire Power active" />
              ) : (
                hud.poweredUp && (
                  <Shield className="w-3.5 h-3.5 text-yellow-300 inline ml-1" aria-label="Shield active" />
                )
              )}
            </div>
          </div>
        </div>

        {/* Right Compact Utility Icon Buttons */}
        <div className="flex items-center gap-2 pointer-events-auto shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Open World Map"
            title="World Map (300 Levels)"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenWorldSelect();
            }}
            className="w-10 h-10 flex items-center justify-center bg-[#0f172a]/85 hover:bg-[#1e293b] border-2 border-black shadow-[3px_3px_0px_#000] text-amber-300 cursor-pointer"
          >
            <Map className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
            title="Toggle Sound (M)"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 flex items-center justify-center bg-[#0f172a]/85 hover:bg-[#1e293b] border-2 border-black shadow-[3px_3px_0px_#000] text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart Level"
            title="Restart Level (R)"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-10 h-10 flex items-center justify-center bg-[#0f172a]/85 hover:bg-[#1e293b] border-2 border-black shadow-[3px_3px_0px_#000] text-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Game"
            title="Pause (Esc / P)"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-10 h-10 flex items-center justify-center bg-[#e52521] hover:bg-[#dc2626] border-2 border-black shadow-[3px_3px_0px_#000] text-white cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Boss HP Meter on X-4 Castle Stages */}
      {hud.isBossStage && hud.bossHp > 0 && (
        <div className="mx-auto mt-2 px-4 py-1.5 bg-[#090d16]/80 border-2 border-red-500 flex items-center gap-3">
          <span className="font-pixel text-[10px] text-orange-300">DIYO BOSS</span>
          <div className="flex items-center gap-1">
            {Array.from({ length: hud.bossMaxHp }).map((_, idx) => (
              <span
                key={idx}
                className={`w-4 h-3 border border-black ${
                  idx < hud.bossHp ? 'bg-red-500' : 'bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Bottom Mobile Touch Controls (Left, Right, Jump + Down/Run on touch or small screens) */}
      <div className="flex items-end justify-between w-full lg:hidden pb-1">
        {/* Left / Right / Down D-Pad Cluster */}
        <div className="flex items-center gap-2.5 pointer-events-auto">
          <button
            type="button"
            aria-label="Move Left"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchInput('left', true);
            }}
            onPointerUp={() => onTouchInput('left', false)}
            onPointerLeave={() => onTouchInput('left', false)}
            onPointerCancel={() => onTouchInput('left', false)}
            className="w-14 h-14 flex items-center justify-center bg-[#0f172a]/80 active:bg-[#1d4ed8] border-2 border-white/50 text-white shadow-[3px_3px_0px_#000] select-none"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>

          <button
            type="button"
            aria-label="Move Right"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchInput('right', true);
            }}
            onPointerUp={() => onTouchInput('right', false)}
            onPointerLeave={() => onTouchInput('right', false)}
            onPointerCancel={() => onTouchInput('right', false)}
            className="w-14 h-14 flex items-center justify-center bg-[#0f172a]/80 active:bg-[#1d4ed8] border-2 border-white/50 text-white shadow-[3px_3px_0px_#000] select-none"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>

        {/* Right Action Cluster: Fire + Run + Jump */}
        <div className="flex items-center gap-2.5 pointer-events-auto">
          <button
            type="button"
            aria-label="Fireball"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchInput('fire', true);
            }}
            onPointerUp={() => onTouchInput('fire', false)}
            onPointerLeave={() => onTouchInput('fire', false)}
            onPointerCancel={() => onTouchInput('fire', false)}
            className={`w-12 h-12 flex items-center justify-center font-pixel text-[9px] border-2 border-black shadow-[3px_3px_0px_#000] select-none ${
              hud.firePower
                ? 'bg-[#f97316]/95 active:bg-orange-400 text-white'
                : 'bg-[#431407]/75 active:bg-orange-800 text-orange-200/80'
            }`}
          >
            FIRE
          </button>

          <button
            type="button"
            aria-label="Sprint"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchInput('run', true);
            }}
            onPointerUp={() => onTouchInput('run', false)}
            onPointerLeave={() => onTouchInput('run', false)}
            onPointerCancel={() => onTouchInput('run', false)}
            className="w-12 h-12 flex items-center justify-center bg-[#facc15]/90 active:bg-amber-300 text-slate-950 font-pixel text-[10px] border-2 border-black shadow-[3px_3px_0px_#000] select-none"
          >
            RUN
          </button>

          <button
            type="button"
            aria-label="Jump"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchInput('jump', true);
            }}
            onPointerUp={() => onTouchInput('jump', false)}
            onPointerLeave={() => onTouchInput('jump', false)}
            onPointerCancel={() => onTouchInput('jump', false)}
            className="w-16 h-16 flex items-center justify-center bg-[#e52521]/90 active:bg-red-400 text-white border-2 border-black shadow-[4px_4px_0px_#000] select-none"
          >
            <ArrowUp className="w-7 h-7" />
          </button>
        </div>
      </div>
    </div>
  );
};
