import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { StatusModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { WorldSelectModal } from './components/WorldSelectModal';
import { audioEngine } from './game/audio';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, TILE_SIZE, TOTAL_LEVELS } from './game/constants';
import { getLevelByIndex } from './game/levels';
import {
  createWorldSim,
  extractHudSnapshot,
  GameWorldSim,
  stepWorldSim,
} from './game/physics';
import { renderGameWorld } from './game/renderer';
import { loadProgress, recordLevelCompletion, saveProgress } from './game/storage';
import { EndRunStats, GameScreenState, HudSnapshot, ProgressSave } from './game/types';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const initialProgress = useRef<ProgressSave>(loadProgress());
  const [progress, setProgress] = useState<ProgressSave>(initialProgress.current);
  const [screenState, setScreenState] = useState<GameScreenState>(() =>
    shouldAutostart() ? 'playing' : 'title'
  );
  const [worldSelectReturnTo, setWorldSelectReturnTo] = useState<'title' | 'paused' | 'playing'>('title');
  const [muted, setMuted] = useState<boolean>(initialProgress.current.muted);
  const [endStats, setEndStats] = useState<EndRunStats | null>(null);

  const startLevelIdx = 0;
  const initialLevel = getLevelByIndex(startLevelIdx);
  const simRef = useRef<GameWorldSim>(
    createWorldSim(initialLevel, {
      score: 0,
      coins: 0,
      lives: 3,
      highScore: initialProgress.current.highScore,
      poweredUp: false,
    })
  );

  const [hud, setHud] = useState<HudSnapshot>(() => extractHudSnapshot(simRef.current));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const viewWidthRef = useRef<number>(LOGICAL_WIDTH);
  const [canvasWidth, setCanvasWidth] = useState<number>(LOGICAL_WIDTH);
  const screenRef = useRef<GameScreenState>(screenState);
  const progressRef = useRef<ProgressSave>(progress);

  // Input state refs (held vs single-frame edge trigger)
  const keysRef = useRef<Set<string>>(new Set());
  const touchRef = useRef({ left: false, right: false, jump: false, down: false, run: false, fire: false });
  const prevJumpHeldRef = useRef(false);
  const prevFireHeldRef = useRef(false);

  useEffect(() => {
    screenRef.current = screenState;
    const bodyState =
      screenState === 'victory' || screenState === 'gameover'
        ? 'gameover'
        : screenState === 'world_select'
        ? 'paused'
        : screenState;
    document.body.dataset.state = bodyState;
  }, [screenState]);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    audioEngine.setMuted(muted);
  }, [muted]);

  const clearInputs = useCallback(() => {
    keysRef.current.clear();
    touchRef.current = { left: false, right: false, jump: false, down: false, run: false, fire: false };
    prevJumpHeldRef.current = false;
    prevFireHeldRef.current = false;
  }, []);

  const launchLevel = useCallback(
    (levelIndex: number, keepStats = false, preservePower = false) => {
      const clampedIdx = Math.max(0, Math.min(TOTAL_LEVELS - 1, levelIndex));
      const lvl = getLevelByIndex(clampedIdx);
      const prev = simRef.current;
      const newSim = createWorldSim(lvl, {
        score: keepStats ? prev.score : 0,
        coins: keepStats ? prev.coins : 0,
        lives: keepStats ? Math.max(1, prev.lives) : 3,
        highScore: Math.max(progressRef.current.highScore, prev.highScore),
        poweredUp: preservePower ? prev.player.poweredUp : false,
        firePower: preservePower ? prev.player.firePower : false,
      });
      simRef.current = newSim;
      newSim.viewWidth = viewWidthRef.current;
      setHud(extractHudSnapshot(newSim));
      setEndStats(null);
      clearInputs();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setScreenState('playing');
      audioEngine.startBgm(lvl.theme.biome);
    },
    [clearInputs]
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      if (!next && screenRef.current === 'playing') {
        audioEngine.startBgm(simRef.current.level.theme.biome);
      }
      const updated = { ...progressRef.current, muted: next };
      setProgress(updated);
      saveProgress(updated);
      return next;
    });
  }, []);

  const handlePause = useCallback(() => {
    if (screenRef.current === 'playing') {
      clearInputs();
      audioEngine.stopBgm();
      setScreenState('paused');
    } else if (screenRef.current === 'paused') {
      clearInputs();
      setScreenState('playing');
      audioEngine.startBgm(simRef.current.level.theme.biome);
    }
  }, [clearInputs]);

  const handleOpenWorldSelect = useCallback(
    (from: 'title' | 'paused' | 'playing') => {
      if (screenRef.current === 'playing') {
        clearInputs();
        audioEngine.stopBgm();
      }
      setWorldSelectReturnTo(from);
      setScreenState('world_select');
    },
    [clearInputs]
  );

  const handleQuitToTitle = useCallback(() => {
    clearInputs();
    audioEngine.stopBgm();
    const lvl1 = getLevelByIndex(0);
    simRef.current = createWorldSim(lvl1, {
      score: 0,
      coins: 0,
      lives: 3,
      highScore: progressRef.current.highScore,
      poweredUp: false,
    });
    setHud(extractHudSnapshot(simRef.current));
    setEndStats(null);
    setScreenState('title');
  }, [clearInputs]);

  // Autostart BGM if ?autostart=1 + ResizeObserver for zero-letterbox full-bleed viewport
  useEffect(() => {
    if (screenState === 'playing') {
      audioEngine.startBgm(simRef.current.level.theme.biome);
    }
    const el = mainRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const aspect = rect.width / rect.height;
        const w = Math.max(420, Math.min(1150, Math.round(LOGICAL_HEIGHT * aspect)));
        viewWidthRef.current = w;
        simRef.current.viewWidth = w;
        setCanvasWidth(w);
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Unified Keyboard Input Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;

      if (screenRef.current === 'title') {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          const idx = progressRef.current.unlockedLevelIndex;
          launchLevel(idx > 0 ? idx : 0, false, false);
        }
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        if (screenRef.current === 'playing' || screenRef.current === 'paused') {
          e.preventDefault();
          handlePause();
          return;
        }
      }

      if (code === 'KeyM') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (code === 'KeyR' && screenRef.current === 'playing') {
        e.preventDefault();
        launchLevel(simRef.current.level.index, false, false);
        return;
      }

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      keysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlurOrHide = () => {
      clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlurOrHide);
    document.addEventListener('visibilitychange', onBlurOrHide);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlurOrHide);
      document.removeEventListener('visibilitychange', onBlurOrHide);
    };
  }, [clearInputs, handlePause, handleToggleMute, launchLevel]);

  // Main 60fps Isolated Canvas Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncTimer = 0;
    let prevHudStr = '';

    let needsStaticRedraw = true;
    let prevMode: GameScreenState | null = null;
    let prevWidth = 0;

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      const timeSec = now / 1000;

      const sim = simRef.current;
      const mode = screenRef.current;
      if (mode !== prevMode || viewWidthRef.current !== prevWidth) {
        prevMode = mode;
        prevWidth = viewWidthRef.current;
        needsStaticRedraw = true;
      }

      if (mode === 'title') {
        // Live atmospheric camera tour pan over World 1-1!
        const maxPan = Math.max(0, sim.level.widthTiles * TILE_SIZE - viewWidthRef.current);
        sim.cameraX = (Math.sin(timeSec * 0.14 - Math.PI / 2) * 0.5 + 0.5) * Math.min(maxPan, 1400);
      } else if (mode === 'playing') {
        const keys = keysRef.current;
        const touch = touchRef.current;

        const left = keys.has('ArrowLeft') || keys.has('KeyA') || touch.left;
        const right = keys.has('ArrowRight') || keys.has('KeyD') || touch.right;
        const down = keys.has('ArrowDown') || keys.has('KeyS') || touch.down;
        const run = keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.run;
        const jumpHeld =
          keys.has('Space') ||
          keys.has('ArrowUp') ||
          keys.has('KeyW') ||
          keys.has('KeyX') ||
          touch.jump;
        const fireHeld =
          keys.has('KeyF') || keys.has('KeyZ') || keys.has('KeyJ') || touch.fire;

        const jumpJustPressed = jumpHeld && !prevJumpHeldRef.current;
        prevJumpHeldRef.current = jumpHeld;

        const fireJustPressed = fireHeld && !prevFireHeldRef.current;
        prevFireHeldRef.current = fireHeld;

        stepWorldSim(
          sim,
          dt,
          { left, right, down, run, jumpHeld, jumpJustPressed, fireJustPressed },
          {
            onSound: (ev) => audioEngine.playSfx(ev),
            onStageClear: (stats) => {
              audioEngine.stopBgm();
              const updatedProg = recordLevelCompletion(
                progressRef.current,
                sim.level.index,
                sim.level.id,
                stats.score,
                stats.clearTime
              );
              setProgress(updatedProg);
              setEndStats({
                outcome: 'victory',
                worldLabel: sim.level.id,
                levelName: sim.level.name,
                levelIndex: sim.level.index,
                score: stats.score,
                highScore: updatedProg.highScore,
                coins: stats.coins,
                timeLeft: stats.timeLeft,
                clearTime: stats.clearTime,
                livesRemaining: sim.lives,
                isFinalVictory: sim.level.index >= TOTAL_LEVELS - 1,
              });
              setScreenState('victory');
            },
            onGameOver: (stats) => {
              audioEngine.stopBgm();
              const updatedProg: ProgressSave = {
                ...progressRef.current,
                highScore: Math.max(progressRef.current.highScore, stats.score),
              };
              setProgress(updatedProg);
              saveProgress(updatedProg);
              setEndStats({
                outcome: 'gameover',
                worldLabel: sim.level.id,
                levelName: sim.level.name,
                levelIndex: sim.level.index,
                score: stats.score,
                highScore: updatedProg.highScore,
                coins: stats.coins,
                timeLeft: stats.timeLeft,
                clearTime: sim.elapsed,
                livesRemaining: 0,
                isFinalVictory: false,
              });
              setScreenState('gameover');
            },
          }
        );

        hudSyncTimer += dt;
        if (hudSyncTimer >= 0.08) {
          hudSyncTimer = 0;
          const snap = extractHudSnapshot(sim);
          const key = `${snap.score}|${snap.coins}|${snap.worldLabel}|${snap.timeLeft}|${snap.lives}|${snap.poweredUp}|${snap.firePower}|${snap.bossHp}`;
          if (key !== prevHudStr) {
            prevHudStr = key;
            setHud(snap);
          }
        }
      }

      if (mode === 'playing' || mode === 'title' || needsStaticRedraw) {
        needsStaticRedraw = false;
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            renderGameWorld(ctx, sim, timeSec);
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleTouchInput = useCallback(
    (control: 'left' | 'right' | 'jump' | 'down' | 'run' | 'fire', pressed: boolean) => {
      touchRef.current[control] = pressed;
    },
    []
  );

  return (
    <main ref={mainRef} className="relative w-full h-full bg-[#090d16] overflow-hidden">
      {/* Isolated Full-Viewport Pixel Canvas */}
      <canvas
        ref={canvasRef}
        width={canvasWidth}
        height={LOGICAL_HEIGHT}
        data-testid="game-canvas"
        className="w-full h-full pixel-canvas block"
      />

      {/* Title Screen */}
      {screenState === 'title' && (
        <TitleOverlay
          unlockedLevelIndex={progress.unlockedLevelIndex}
          highScore={progress.highScore}
          onStart={() => launchLevel(0, false, false)}
          onContinue={() => launchLevel(progress.unlockedLevelIndex, false, false)}
          onOpenWorldSelect={() => handleOpenWorldSelect('title')}
        />
      )}

      {/* Active Playing HUD */}
      {screenState === 'playing' && (
        <GameHud
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onRestart={() => launchLevel(simRef.current.level.index, false, false)}
          onOpenWorldSelect={() => handleOpenWorldSelect('playing')}
          onTouchInput={handleTouchInput}
        />
      )}

      {/* Pause / Victory / Game Over Modals */}
      {(screenState === 'paused' || screenState === 'victory' || screenState === 'gameover') && (
        <StatusModal
          mode={screenState}
          levelLabel={hud.worldLabel}
          levelName={hud.levelName}
          endStats={endStats}
          onResume={handlePause}
          onRestartLevel={() => launchLevel(simRef.current.level.index, false, false)}
          onNextLevel={() =>
            launchLevel(
              Math.min(TOTAL_LEVELS - 1, simRef.current.level.index + 1),
              true,
              true
            )
          }
          onOpenWorldSelect={() => handleOpenWorldSelect('paused')}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {/* 32-Level World Map Selector */}
      {screenState === 'world_select' && (
        <WorldSelectModal
          progress={progress}
          currentLevelIndex={simRef.current.level.index}
          onSelectLevel={(idx) => launchLevel(idx, false, false)}
          onClose={() => {
            if (worldSelectReturnTo === 'playing') {
              setScreenState('playing');
              audioEngine.startBgm(simRef.current.level.theme.biome);
            } else if (worldSelectReturnTo === 'paused') {
              setScreenState('paused');
            } else {
              setScreenState('title');
            }
          }}
        />
      )}
    </main>
  );
}
