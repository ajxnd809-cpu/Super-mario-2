import { LOGICAL_HEIGHT, LOGICAL_WIDTH, TILE_SIZE } from './constants';
import { GameWorldSim } from './physics';
import { getEnemySprite, getFireFlowerSprite, getHeroSprite, getMushroomSprite } from './sprites';
import { DecorationProp, WorldTheme } from './types';

const skyStripCache = new Map<string, HTMLCanvasElement>();

function getSkyStrip(theme: WorldTheme): HTMLCanvasElement {
  const key = `${theme.biome}_${theme.skyTop}_${theme.skyBottom}`;
  const cached = skyStripCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = LOGICAL_HEIGHT;
  const gctx = c.getContext('2d');
  if (gctx) {
    const grad = gctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(1, theme.skyBottom);
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 1, LOGICAL_HEIGHT);
  }
  skyStripCache.set(key, c);
  return c;
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, theme: WorldTheme) {
  const s = scale;
  ctx.fillStyle = theme.cloudShade;
  ctx.fillRect(x + 6 * s, y + 16 * s, 52 * s, 14 * s);
  ctx.fillStyle = theme.cloudColor;
  ctx.fillRect(x + 8 * s, y + 8 * s, 48 * s, 16 * s);
  ctx.fillRect(x + 18 * s, y, 26 * s, 14 * s);
  ctx.fillRect(x + 2 * s, y + 12 * s, 14 * s, 12 * s);
  ctx.fillRect(x + 48 * s, y + 12 * s, 14 * s, 12 * s);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x + 6 * s, y + 28 * s, 52 * s, 2);
}

function drawHill(ctx: CanvasRenderingContext2D, x: number, y: number, theme: WorldTheme) {
  // Classic retro rounded hill with two pixel eyes
  ctx.fillStyle = theme.hillColor;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 40, y - 54);
  ctx.quadraticCurveTo(x + 56, y - 70, x + 72, y - 54);
  ctx.lineTo(x + 112, y);
  ctx.closePath();
  ctx.fill();

  // Shading & classic hill eyes
  ctx.fillStyle = theme.hillShade;
  ctx.fillRect(x + 46, y - 42, 6, 12);
  ctx.fillRect(x + 60, y - 34, 6, 12);
}

function drawBush(ctx: CanvasRenderingContext2D, x: number, y: number, theme: WorldTheme) {
  ctx.fillStyle = theme.bushColor;
  ctx.fillRect(x + 12, y - 24, 40, 24);
  ctx.fillRect(x, y - 16, 64, 16);
  ctx.fillRect(x + 22, y - 30, 20, 12);
  ctx.fillStyle = theme.bushShade;
  ctx.fillRect(x + 4, y - 8, 56, 8);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x, y - 16, 2, 16);
  ctx.fillRect(x + 62, y - 16, 2, 16);
}

function drawDecoration(
  ctx: CanvasRenderingContext2D,
  deco: DecorationProp,
  camX: number,
  theme: WorldTheme,
  time: number,
  viewWidth: number
) {
  const parallax = deco.kind === 'cloud' ? 0.55 : deco.kind === 'hill' ? 0.8 : 1;
  const x = Math.round(deco.x - camX * parallax);
  const y = Math.round(deco.y);
  if (x < -160 || x > viewWidth + 160) return;

  switch (deco.kind) {
    case 'cloud':
      drawCloud(ctx, x, y, deco.scale, theme);
      break;
    case 'hill':
      drawHill(ctx, x, y, theme);
      break;
    case 'bush':
      drawBush(ctx, x, y, theme);
      break;
    case 'pine':
      ctx.fillStyle = '#1E3A5F';
      ctx.fillRect(x + 22, y - 18, 12, 18);
      ctx.fillStyle = '#F8FAFC';
      for (let tier = 0; tier < 3; tier++) {
        const w = 52 - tier * 12;
        const ty = y - 20 - tier * 18;
        ctx.fillStyle = tier % 2 === 0 ? '#0F766E' : '#14B8A6';
        ctx.beginPath();
        ctx.moveTo(x + 28 - w / 2, ty);
        ctx.lineTo(x + 28, ty - 24);
        ctx.lineTo(x + 28 + w / 2, ty);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 22, ty - 20, 12, 5);
      }
      break;
    case 'crystal':
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(x + 8, y - 34, 12, 34);
      ctx.fillRect(x + 24, y - 22, 10, 22);
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(x + 10, y - 30, 4, 24);
      break;
    case 'pillar':
      ctx.fillStyle = theme.solidDark;
      ctx.fillRect(x + 6, 32, 24, y - 32);
      ctx.fillStyle = theme.solidMain;
      ctx.fillRect(x + 10, 32, 12, y - 32);
      break;
    case 'torch': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 8, y, 8, 28);
      const flicker = Math.sin(time * 12 + x) * 3;
      ctx.fillStyle = '#F97316';
      ctx.fillRect(x + 6, y - 12 + flicker * 0.4, 12, 14);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(x + 8, y - 8 + flicker * 0.2, 8, 8);
      break;
    }
    case 'tree':
      ctx.fillStyle = '#78350F';
      ctx.fillRect(x + 18, y - 64, 16, 64);
      ctx.fillStyle = '#15803D';
      ctx.fillRect(x, y - 92, 52, 32);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(x + 8, y - 104, 36, 20);
      break;
    case 'vine':
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(x + 12, 0, 6, 130);
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(x + 6, 40, 18, 8);
      ctx.fillRect(x + 6, 90, 18, 8);
      break;
    case 'coral':
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(x + 10, y - 32, 10, 32);
      ctx.fillRect(x + 4, y - 24, 22, 8);
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(x + 26, y - 20, 8, 20);
      break;
  }
}

function drawQuestionBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shimmerIdx: number
) {
  const s = TILE_SIZE;
  const goldColors = ['#F59E0B', '#FBBF24', '#FDE047'];
  const main = goldColors[shimmerIdx % 3];

  ctx.fillStyle = '#111827';
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = main;
  ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
  ctx.fillStyle = '#FFFBEB';
  ctx.fillRect(x + 2, y + 2, s - 4, 2);
  ctx.fillRect(x + 2, y + 2, 2, s - 4);
  ctx.fillStyle = '#B45309';
  ctx.fillRect(x + 2, y + s - 4, s - 4, 2);
  ctx.fillRect(x + s - 4, y + 2, 2, s - 4);

  // 4 Corner rivets
  ctx.fillStyle = '#451A03';
  ctx.fillRect(x + 4, y + 4, 3, 3);
  ctx.fillRect(x + s - 7, y + 4, 3, 3);
  ctx.fillRect(x + 4, y + s - 7, 3, 3);
  ctx.fillRect(x + s - 7, y + s - 7, 3, 3);

  // Crisp pixel '?' glyph
  ctx.fillStyle = '#451A03';
  ctx.fillRect(x + 11, y + 7, 10, 3);
  ctx.fillRect(x + 9, y + 9, 4, 4);
  ctx.fillRect(x + 18, y + 9, 4, 6);
  ctx.fillRect(x + 14, y + 14, 5, 4);
  ctx.fillRect(x + 14, y + 21, 4, 4);
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  kind: string,
  x: number,
  y: number,
  theme: WorldTheme,
  shimmerIdx: number
) {
  const s = TILE_SIZE;

  if (kind === 'ground') {
    ctx.fillStyle = theme.groundDark;
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = theme.groundMain;
    ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
    ctx.fillStyle = theme.groundHighlight;
    ctx.fillRect(x + 2, y + 2, s - 4, 3);
    ctx.fillStyle = theme.groundDark;
    ctx.fillRect(x, y + 15, s, 2);
    ctx.fillRect(x + 15, y, 2, 16);
    ctx.fillRect(x + 7, y + 16, 2, 16);
    ctx.fillRect(x + 24, y + 16, 2, 16);
    return;
  }

  if (kind === 'brick') {
    ctx.fillStyle = theme.brickMortar;
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = theme.brickMain;
    ctx.fillRect(x + 1, y + 1, 14, 6);
    ctx.fillRect(x + 17, y + 1, 14, 6);
    ctx.fillRect(x + 1, y + 9, 7, 6);
    ctx.fillRect(x + 10, y + 9, 13, 6);
    ctx.fillRect(x + 25, y + 9, 6, 6);
    ctx.fillRect(x + 1, y + 17, 14, 6);
    ctx.fillRect(x + 17, y + 17, 14, 6);
    ctx.fillRect(x + 1, y + 25, 7, 6);
    ctx.fillRect(x + 10, y + 25, 13, 6);
    ctx.fillRect(x + 25, y + 25, 6, 6);
    return;
  }

  if (
    kind === 'question_coin' ||
    kind === 'question_mushroom' ||
    kind === 'question_fire' ||
    kind === 'question_1up'
  ) {
    drawQuestionBlock(ctx, x, y, shimmerIdx);
    return;
  }

  if (kind === 'used') {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
    ctx.fillStyle = '#451A03';
    ctx.fillRect(x + 5, y + 5, 3, 3);
    ctx.fillRect(x + s - 8, y + 5, 3, 3);
    ctx.fillRect(x + 5, y + s - 8, 3, 3);
    ctx.fillRect(x + s - 8, y + s - 8, 3, 3);
    return;
  }

  if (kind === 'solid') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = theme.solidMain;
    ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
    ctx.fillStyle = theme.solidLight;
    ctx.fillRect(x + 2, y + 2, s - 4, 4);
    ctx.fillRect(x + 2, y + 2, 4, s - 4);
    ctx.fillStyle = theme.solidDark;
    ctx.fillRect(x + 2, y + s - 6, s - 4, 4);
    ctx.fillRect(x + s - 6, y + 2, 4, s - 4);
    return;
  }

  if (kind === 'bridge') {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(x, y, s, 12);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(x + 2, y + 2, s - 4, 8);
    ctx.fillStyle = '#111827';
    ctx.fillRect(x, y + 12, s, 2);
    return;
  }

  if (kind === 'spike') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(x, y + s - 4, s, 4);
    ctx.fillStyle = theme.hazardColor;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 16 + 1, y + s - 2);
      ctx.lineTo(x + i * 16 + 8, y + 8);
      ctx.lineTo(x + i * 16 + 15, y + s - 2);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  // Green Pipes (classic 2-tile wide with bright specular left bars & rim)
  if (kind === 'pipe_tl' || kind === 'pipe_tr') {
    const isLeft = kind === 'pipe_tl';
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = theme.pipeMain;
    ctx.fillRect(x + (isLeft ? 2 : 0), y + 2, s - 2, s - 4);
    if (isLeft) {
      ctx.fillStyle = theme.pipeLight;
      ctx.fillRect(x + 6, y + 2, 8, s - 4);
      ctx.fillRect(x + 18, y + 2, 3, s - 4);
    } else {
      ctx.fillStyle = theme.pipeDark;
      ctx.fillRect(x + s - 10, y + 2, 8, s - 4);
    }
    return;
  }

  if (kind === 'pipe_bl' || kind === 'pipe_br') {
    const isLeft = kind === 'pipe_bl';
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(x + (isLeft ? 3 : 0), y, s - 3, s);
    ctx.fillStyle = theme.pipeMain;
    ctx.fillRect(x + (isLeft ? 5 : 0), y, s - 5, s);
    if (isLeft) {
      ctx.fillStyle = theme.pipeLight;
      ctx.fillRect(x + 9, y, 7, s);
      ctx.fillRect(x + 20, y, 3, s);
    } else {
      ctx.fillStyle = theme.pipeDark;
      ctx.fillRect(x + s - 11, y, 8, s);
    }
  }
}

function drawCastle(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  theme: WorldTheme
) {
  // Classic 5x5 tile brick fortress at end of every level
  const w = 5 * TILE_SIZE;
  const h = 5 * TILE_SIZE;
  const topY = groundY - h;

  // Main base
  ctx.fillStyle = '#111827';
  ctx.fillRect(x - 2, topY + 62, w + 4, h - 62);
  ctx.fillStyle = theme.brickMain;
  ctx.fillRect(x, topY + 64, w, h - 64);

  // Upper keep tower
  ctx.fillStyle = '#111827';
  ctx.fillRect(x + 30, topY + 14, w - 60, 52);
  ctx.fillStyle = theme.brickMain;
  ctx.fillRect(x + 32, topY + 16, w - 64, 50);

  // Brick mortar lines
  ctx.fillStyle = theme.brickMortar;
  for (let row = topY + 24; row < groundY; row += 12) {
    ctx.fillRect(x + 32, row, w - 64, 2);
    if (row >= topY + 64) ctx.fillRect(x, row, w, 2);
  }

  // Battlement crenellations
  for (let bx = x; bx < x + w; bx += 20) {
    ctx.fillStyle = theme.brickMain;
    ctx.fillRect(bx, topY + 54, 12, 12);
    ctx.fillStyle = '#111827';
    ctx.strokeRect(bx, topY + 54, 12, 12);
  }
  for (let bx = x + 32; bx < x + w - 32; bx += 20) {
    ctx.fillStyle = theme.brickMain;
    ctx.fillRect(bx, topY + 6, 12, 12);
    ctx.fillStyle = '#111827';
    ctx.strokeRect(bx, topY + 6, 12, 12);
  }

  // Arched Doorway
  ctx.fillStyle = '#090D16';
  ctx.fillRect(x + w / 2 - 16, groundY - 44, 32, 44);
  ctx.beginPath();
  ctx.arc(x + w / 2, groundY - 44, 16, Math.PI, 0);
  ctx.fill();

  // Windows
  ctx.fillStyle = '#090D16';
  ctx.fillRect(x + 20, topY + 84, 16, 22);
  ctx.fillRect(x + w - 36, topY + 84, 16, 22);

  // Royal Flag on Castle Roof
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(x + w / 2 - 1, topY - 22, 3, 28);
  ctx.fillStyle = '#E52521';
  ctx.fillRect(x + w / 2 + 2, topY - 20, 20, 12);
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  sim: GameWorldSim,
  time: number
): void {
  ctx.imageSmoothingEnabled = false;
  const theme = sim.level.theme;
  const vw = sim.viewWidth || LOGICAL_WIDTH;

  // Camera shake offset
  const shakeMag = sim.shakeTrauma * sim.shakeTrauma * 9;
  const shakeX = shakeMag > 0.2 ? Math.sin(time * 55) * shakeMag : 0;
  const shakeY = shakeMag > 0.2 ? Math.cos(time * 63) * shakeMag : 0;
  const camX = Math.round(sim.cameraX + shakeX);
  const camY = Math.round(shakeY);

  // 1. Sky Gradient (cached 1x480 offscreen strip per biome)
  const skyStrip = getSkyStrip(theme);
  ctx.drawImage(skyStrip, 0, 0, vw, LOGICAL_HEIGHT);

  // Atmospheric biome accents (stars in dark worlds, snow in Snow World, bubbles in Water World)
  if (theme.isDarkBg) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 97 - camX * 0.2) % vw + vw) % vw;
      const sy = (i * 53) % 240;
      ctx.fillRect(Math.round(sx), sy, 2, 2);
    }
  } else if (theme.biome === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 32; i++) {
      const sx = ((i * 73 + time * 24 - camX * 0.4) % vw + vw) % vw;
      const sy = ((i * 41 + time * 42) % LOGICAL_HEIGHT);
      ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
    }
  } else if (theme.biome === 'water') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      const bx = ((i * 113 - camX * 0.5) % vw + vw) % vw;
      const by = LOGICAL_HEIGHT - ((i * 61 + time * 35) % LOGICAL_HEIGHT);
      ctx.beginPath();
      ctx.arc(bx, by, 4 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 2. Parallax Decorations
  for (const deco of sim.level.decorations) {
    drawDecoration(ctx, deco, camX, theme, time, vw);
  }

  // 3. Piranha enemies behind pipe lips
  for (const en of sim.enemies) {
    if (!en.alive || en.kind !== 'piranha') continue;
    const ex = Math.round(en.x - camX);
    const ey = Math.round(en.y + camY);
    if (ex < -60 || ex > vw + 60) continue;
    const spr = getEnemySprite('piranha', 0, en.dir);
    ctx.drawImage(spr, ex, ey);
    if (en.state === 'windup') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(ex + 12, ey - 8, 6, 4);
    }
  }

  // 4. Flagpole & Castle
  const flagScreenX = Math.round(sim.level.flagTx * TILE_SIZE + 14 - camX);
  const flagTopY = sim.level.flagTopTy * TILE_SIZE + camY;
  const flagBotY = sim.level.flagBottomTy * TILE_SIZE + camY;
  if (flagScreenX > -40 && flagScreenX < vw + 40) {
    ctx.fillStyle = '#14532D';
    ctx.fillRect(flagScreenX, flagTopY, 6, flagBotY - flagTopY);
    ctx.fillStyle = '#86EFAC';
    ctx.fillRect(flagScreenX + 1, flagTopY, 2, flagBotY - flagTopY);
    // Emerald Finial Ball
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(flagScreenX + 3, flagTopY, 8, 0, Math.PI * 2);
    ctx.fill();
    // Pennant Flag
    const pennantY = Math.round(sim.flagSlideY + camY);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(flagScreenX + 2, pennantY);
    ctx.lineTo(flagScreenX - 28, pennantY + 12);
    ctx.lineTo(flagScreenX + 2, pennantY + 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(flagScreenX - 14, pennantY + 8, 8, 8);
  }

  const castleScreenX = Math.round(sim.level.castleTx * TILE_SIZE - camX);
  if (castleScreenX > -220 && castleScreenX < vw + 40) {
    drawCastle(ctx, castleScreenX, sim.level.castleTy * TILE_SIZE + camY, theme);
  }

  // 5. Tiles (with bump animation offset!)
  const startTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const endTx = Math.min(sim.level.widthTiles - 1, Math.ceil((camX + vw) / TILE_SIZE) + 1);
  const shimmerIdx = Math.floor(time * 5) % 3;

  for (let ty = 0; ty < sim.level.heightTiles; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const kind = sim.grid[ty][tx];
      if (kind === 'empty' || kind === 'hidden_coin') continue;
      const block = sim.blocks.get(`${tx},${ty}`);
      const bump = block ? block.bumpOffset : 0;
      const drawX = tx * TILE_SIZE - camX;
      const drawY = Math.round(ty * TILE_SIZE + bump + camY);
      drawTile(ctx, kind, drawX, drawY, theme, shimmerIdx);
    }
  }

  // Secret warp pipe hint arrow if hero is close
  if (sim.level.secretPassage && !sim.player.inSecretArea) {
    const sp = sim.level.secretPassage;
    const pipeX = sp.entranceTx * TILE_SIZE - camX + 22;
    const pipeY = sp.entranceTy * TILE_SIZE - 18 + Math.sin(time * 6) * 3;
    if (pipeX > 0 && pipeX < vw) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(pipeX, pipeY);
      ctx.lineTo(pipeX + 18, pipeY);
      ctx.lineTo(pipeX + 9, pipeY + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 6. Moving Platforms
  for (const plat of sim.platforms) {
    const px = Math.round(plat.x - camX);
    const py = Math.round(plat.y + camY);
    if (px + plat.w < -20 || px > vw + 20) continue;
    ctx.fillStyle = '#111827';
    ctx.fillRect(px, py, plat.w, plat.h);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(px + 2, py + 2, plat.w - 4, plat.h - 4);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(px + 2, py + 2, plat.w - 4, 3);
    // Rivet dots
    ctx.fillStyle = '#78350F';
    for (let rx = px + 8; rx < px + plat.w - 8; rx += 16) {
      ctx.fillRect(rx, py + 7, 4, 4);
    }
  }

  // 7. Items (Coins & Mushrooms)
  const coinSpinPhase = Math.floor(time * 8) % 4;
  for (const item of sim.items) {
    if (item.collected) continue;
    const ix = Math.round(item.x - camX);
    const iy = Math.round(item.y + camY);
    if (ix < -40 || ix > vw + 40) continue;

    if (item.kind === 'coin' || item.kind === 'pop_coin') {
      const widths = [16, 12, 6, 12];
      const w = widths[coinSpinPhase];
      const ox = Math.round((item.w - w) / 2);
      ctx.fillStyle = '#111827';
      ctx.fillRect(ix + ox - 1, iy - 1, w + 2, item.h + 2);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(ix + ox, iy, w, item.h);
      ctx.fillStyle = '#FEF08A';
      if (w >= 10) ctx.fillRect(ix + ox + 3, iy + 4, 3, item.h - 8);
    } else if (item.kind === 'fire_flower') {
      const spr = getFireFlowerSprite();
      ctx.drawImage(spr, ix - 2, iy - 2);
    } else {
      const spr = getMushroomSprite(item.kind === 'oneup');
      ctx.drawImage(spr, ix - 2, iy - 2);
    }
  }

  // 7b. Active Bouncing Fireballs ("Fire guleya")
  for (const fb of sim.fireballs) {
    if (!fb.active) continue;
    const fx = Math.round(fb.x - camX);
    const fy = Math.round(fb.y + camY);
    if (fx < -24 || fx > vw + 24) continue;
    const cx = fx + fb.w / 2;
    const cy = fy + fb.h / 2;
    const pulse = Math.floor(time * 24) % 2 === 0;
    ctx.fillStyle = '#7C2D12';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pulse ? '#F97316' : '#EA580C';
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pulse ? '#FEF08A' : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx + (pulse ? -1 : 1), cy - 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7c. Diyo Villain Mouth-Fireballs
  for (const efb of sim.enemyFireballs) {
    if (!efb.active) continue;
    const fx = Math.round(efb.x - camX);
    const fy = Math.round(efb.y + camY);
    if (fx < -40 || fx > vw + 40) continue;
    const dir = efb.vx >= 0 ? 1 : -1;
    const flicker = Math.floor(time * 28) % 2 === 0;
    const cx = fx + efb.w / 2;
    const cy = fy + efb.h / 2;
    // Trailing flame tail behind the boss fireball
    ctx.fillStyle = flicker ? '#DC2626' : '#EA580C';
    ctx.beginPath();
    ctx.moveTo(cx + dir * 8, cy);
    ctx.lineTo(cx - dir * 16, cy - 7);
    ctx.lineTo(cx - dir * 12, cy);
    ctx.lineTo(cx - dir * 16, cy + 7);
    ctx.closePath();
    ctx.fill();
    // Blazing core
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flicker ? '#FEF08A' : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx + dir * 2, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Ground & Airborne Enemies (with clear windup telegraphs & hit flashes!)
  const enemyFrame = Math.floor(time * 6) % 2;
  for (const en of sim.enemies) {
    if (!en.alive || en.kind === 'piranha') continue;
    const ex = Math.round(en.x - camX);
    const ey = Math.round(en.y + camY);
    if (ex < -80 || ex > vw + 80) continue;

    ctx.save();
    if (en.state === 'ko') {
      ctx.translate(ex + en.w / 2, ey + en.h / 2);
      ctx.scale(1, -0.8);
      ctx.translate(-(ex + en.w / 2), -(ey + en.h / 2));
    } else if (en.state === 'windup') {
      // Windup crouch telegraph!
      ctx.translate(ex + en.w / 2, ey + en.h);
      ctx.scale(1.16, 0.84);
      ctx.translate(-(ex + en.w / 2), -(ey + en.h));
    }

    const isShell =
      en.kind === 'shellback' && (en.state === 'shell_idle' || en.state === 'shell_spin');
    const mouthOpen =
      en.kind === 'guardian' && en.state === 'windup' && en.attackMode === 'fire';
    const spr = getEnemySprite(en.kind, enemyFrame, en.dir, isShell, mouthOpen);
    ctx.drawImage(spr, ex - 2, ey - 2);

    if (en.hitFlash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(ex - 2, ey - 2, en.w + 4, en.h + 4);
    }
    ctx.restore();

    // Telegraph exclamation / mouth fire glow cue on windup
    if (en.state === 'windup') {
      if (mouthOpen) {
        const mouthX = en.dir === 1 ? ex + en.w - 4 : ex - 6;
        const mouthY = ey + 24;
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(mouthX, mouthY, 6 + Math.sin(time * 32) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(mouthX, mouthY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(ex + en.w / 2 - 2, ey - 14, 4, 8);
      ctx.fillRect(ex + en.w / 2 - 2, ey - 4, 4, 3);
    }
  }

  // 9. ONE IDENTICAL PLAYABLE HERO (Same Red Cap, Red Shirt, Blue Overalls, Brown Shoes, Face & Height in ALL 32 levels!)
  const p = sim.player;
  const blinkSkip = p.invulnTimer > 0 && Math.floor(time * 20) % 2 === 0;
  if (!blinkSkip) {
    const px = Math.round(p.x - camX);
    const py = Math.round(p.y + camY);

    ctx.save();
    // Subtle power-up shield / fire aura shimmer ring around the hero (without altering hero size/clothes/colors!)
    if (p.firePower) {
      ctx.strokeStyle =
        Math.floor(time * 14) % 2 === 0 ? 'rgba(249, 115, 22, 0.9)' : 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px + p.w / 2, py + p.h / 2, p.w * 0.78, p.h * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.poweredUp) {
      ctx.strokeStyle =
        Math.floor(time * 10) % 2 === 0 ? 'rgba(250, 204, 21, 0.75)' : 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px + p.w / 2, py + p.h / 2, p.w * 0.75, p.h * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pivot at feet center for crisp squash-and-stretch
    const footX = px + p.w / 2;
    const footY = py + p.h;
    ctx.translate(footX, footY);
    ctx.scale(p.scaleX, p.scaleY);
    ctx.translate(-footX, -footY);

    const heroSpr = getHeroSprite(p.animState, p.facing);
    ctx.drawImage(heroSpr, px, py);
    ctx.restore();
  }

  // 10. Pooled Particles
  for (const pt of sim.particles) {
    if (!pt.active) continue;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x - camX), Math.round(pt.y + camY), pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // 11. Floating Score Popups
  ctx.font = 'bold 12px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  for (const pop of sim.popups) {
    if (!pop.active) continue;
    const x = Math.round(pop.x - camX + 12);
    const y = Math.round(pop.y + camY);
    ctx.fillStyle = '#000000';
    ctx.fillText(pop.text, x + 2, y + 2);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, x, y);
  }

  // 12. Subtle Water Biome Caustic Tint
  if (theme.hasWaterTint) {
    ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
    ctx.fillRect(0, 0, vw, LOGICAL_HEIGHT);
  }
}
