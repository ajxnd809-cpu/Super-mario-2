import {
  AIR_ACCEL_MULT,
  COYOTE_TIME,
  GRAVITY,
  GROUND_FRICTION,
  HERO_HEIGHT,
  HERO_WIDTH,
  JUMP_BUFFER_TIME,
  JUMP_CUT_MULT,
  JUMP_VELOCITY,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MAX_FALL_SPEED,
  RUN_ACCEL,
  RUN_JUMP_BONUS,
  RUN_MAX_SPEED,
  STOMP_BOUNCE_VY,
  STOMP_HIGH_BOUNCE_VY,
  TILE_SIZE,
  WALK_ACCEL,
  WALK_MAX_SPEED,
} from './constants';
import {
  BlockEntity,
  EnemyEntity,
  FireballEntity,
  HudSnapshot,
  InputState,
  ItemEntity,
  LevelDefinition,
  MovingPlatform,
  Particle,
  PlayerState,
  ScorePopup,
  TileKind,
} from './types';

export type SoundEvent =
  | 'jump'
  | 'coin'
  | 'bump'
  | 'brick'
  | 'mushroom_appear'
  | 'powerup'
  | 'oneup'
  | 'stomp'
  | 'kick'
  | 'pipe'
  | 'hurt'
  | 'flagpole'
  | 'stage_clear'
  | 'gameover'
  | 'boss_hit'
  | 'fireball'
  | 'fire_hit';

export interface SimCallbacks {
  onSound?: (ev: SoundEvent) => void;
  onStageClear?: (stats: { score: number; coins: number; timeLeft: number; clearTime: number }) => void;
  onGameOver?: (stats: { score: number; coins: number; timeLeft: number }) => void;
}

const PARTICLE_POOL_SIZE = 96;
const POPUP_POOL_SIZE = 24;

export interface GameWorldSim {
  level: LevelDefinition;
  grid: TileKind[][];
  blocks: Map<string, BlockEntity>;
  platforms: MovingPlatform[];
  enemies: EnemyEntity[];
  items: ItemEntity[];
  fireballs: FireballEntity[];
  enemyFireballs: FireballEntity[];
  particles: Particle[];
  particleCursor: number;
  popups: ScorePopup[];
  popupCursor: number;
  player: PlayerState;
  cameraX: number;
  viewWidth: number;
  timeLeft: number;
  elapsed: number;
  score: number;
  coins: number;
  lives: number;
  highScore: number;
  hitstopTimer: number;
  shakeTrauma: number;
  nextEntityId: number;
  flagReached: boolean;
  flagSlideY: number;
  bossRef: EnemyEntity | null;
}

export function isSolidTile(kind: TileKind): boolean {
  return (
    kind === 'ground' ||
    kind === 'brick' ||
    kind === 'question_coin' ||
    kind === 'question_mushroom' ||
    kind === 'question_fire' ||
    kind === 'question_1up' ||
    kind === 'used' ||
    kind === 'solid' ||
    kind === 'pipe_tl' ||
    kind === 'pipe_tr' ||
    kind === 'pipe_bl' ||
    kind === 'pipe_br' ||
    kind === 'bridge'
  );
}

export function createPlayer(
  level: LevelDefinition,
  poweredUp = false,
  firePower = false
): PlayerState {
  return {
    x: level.spawnTx * TILE_SIZE + 4,
    y: level.spawnTy * TILE_SIZE,
    w: HERO_WIDTH,
    h: HERO_HEIGHT,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    wasOnGround: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpHeld: false,
    poweredUp: poweredUp || firePower,
    firePower,
    fireThrowTimer: 0,
    fireCooldown: 0,
    powerAnimTimer: 0,
    invulnTimer: 0,
    damageTimer: 0,
    landTimer: 0,
    walkDist: 0,
    animState: 'idle',
    scaleX: 1,
    scaleY: 1,
    dead: false,
    deathTimer: 0,
    flagSliding: false,
    flagY: level.flagTopTy * TILE_SIZE,
    castleWalking: false,
    stageFinished: false,
    inSecretArea: false,
  };
}

export function createWorldSim(
  level: LevelDefinition,
  carry: {
    score: number;
    coins: number;
    lives: number;
    highScore: number;
    poweredUp: boolean;
    firePower?: boolean;
  }
): GameWorldSim {
  const grid = level.tiles.map((row) => [...row]);
  const blocks = new Map<string, BlockEntity>();
  let nextId = 1;

  for (let ty = 0; ty < level.heightTiles; ty++) {
    for (let tx = 0; tx < level.widthTiles; tx++) {
      const kind = grid[ty][tx];
      if (
        kind === 'brick' ||
        kind === 'question_coin' ||
        kind === 'question_mushroom' ||
        kind === 'question_fire' ||
        kind === 'question_1up' ||
        kind === 'hidden_coin'
      ) {
        blocks.set(`${tx},${ty}`, {
          id: nextId++,
          tx,
          ty,
          kind,
          bumpOffset: 0,
          bumpVel: 0,
          coinsLeft: kind === 'question_coin' || kind === 'hidden_coin' ? 1 : 0,
          revealed: kind !== 'hidden_coin',
        });
      }
    }
  }

  const platforms: MovingPlatform[] = level.platforms.map((p) => ({
    ...p,
    progress: 0,
    dir: 1,
    vx: 0,
    vy: 0,
  }));

  const items: ItemEntity[] = level.coins.map((c) => ({
    id: nextId++,
    kind: 'coin',
    x: c.tx * TILE_SIZE + 6,
    y: c.ty * TILE_SIZE + 4,
    w: 20,
    h: 24,
    vx: 0,
    vy: 0,
    emergeY: c.ty * TILE_SIZE + 4,
    emerging: false,
    collected: false,
    life: 9999,
  }));

  const enemySpeedMult =
    level.index === 0 ? 1 : 1.18 + Math.min(0.55, level.index / 300);
  const bossTier = Math.floor((level.index + 1) / 10);
  const bossMaxHp = Math.min(10, 4 + Math.ceil(bossTier / 4));

  let bossRef: EnemyEntity | null = null;
  const enemies: EnemyEntity[] = level.enemies.map((e) => {
    const isBoss = e.kind === 'guardian';
    const isPiranha = e.kind === 'piranha';
    const ent: EnemyEntity = {
      id: nextId++,
      kind: e.kind,
      state: 'patrol',
      x: e.tx * TILE_SIZE + (isPiranha ? 16 : 2),
      y: e.ty * TILE_SIZE + (isBoss ? -16 : 0),
      w: isBoss ? 48 : 28,
      h: isBoss ? 48 : 30,
      vx: isBoss
        ? -75 * Math.min(1.4, 1 + bossTier * 0.025)
        : e.kind === 'walker' || e.kind === 'shellback'
        ? -58 * enemySpeedMult
        : 0,
      vy: 0,
      dir: -1,
      alive: true,
      koTimer: 0,
      animTimer: 0,
      windupTimer: isPiranha ? 1.0 : isBoss ? 1.2 : 0.8,
      homeX: e.tx * TILE_SIZE + (isPiranha ? 16 : 2),
      homeY: e.ty * TILE_SIZE,
      hp: isBoss ? bossMaxHp : 1,
      maxHp: isBoss ? bossMaxHp : 1,
      hitFlash: 0,
      onGround: false,
      attackMode: isBoss ? 'leap' : undefined,
      fireTimer: isBoss ? 1.4 : undefined,
    };
    if (isBoss) bossRef = ent;
    return ent;
  });

  const particles: Particle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    color: '#FACC15',
    life: 0,
    maxLife: 0.4,
    gravity: 400,
  }));

  const popups: ScorePopup[] = Array.from({ length: POPUP_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vy: -48,
    text: '',
    color: '#FFFFFF',
    life: 0,
  }));

  return {
    level,
    grid,
    blocks,
    platforms,
    enemies,
    items,
    fireballs: [],
    enemyFireballs: [],
    particles,
    particleCursor: 0,
    popups,
    popupCursor: 0,
    player: createPlayer(level, carry.poweredUp, Boolean(carry.firePower)),
    cameraX: 0,
    viewWidth: LOGICAL_WIDTH,
    timeLeft: level.timeLimit,
    elapsed: 0,
    score: carry.score,
    coins: carry.coins,
    lives: carry.lives,
    highScore: carry.highScore,
    hitstopTimer: 0,
    shakeTrauma: 0,
    nextEntityId: nextId,
    flagReached: false,
    flagSlideY: level.flagTopTy * TILE_SIZE,
    bossRef,
  };
}

function spawnParticles(
  sim: GameWorldSim,
  x: number,
  y: number,
  count: number,
  color: string,
  speed = 160,
  gravity = 500
) {
  for (let i = 0; i < count; i++) {
    const p = sim.particles[sim.particleCursor];
    sim.particleCursor = (sim.particleCursor + 1) % sim.particles.length;
    const angle = (Math.PI * 2 * i) / count + (i % 2) * 0.35;
    const spd = speed * (0.55 + ((i * 37) % 10) / 15);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * spd;
    p.vy = Math.sin(angle) * spd - 90;
    p.size = 4 + (i % 3) * 2;
    p.color = color;
    p.life = 0.45 + (i % 3) * 0.1;
    p.maxLife = p.life;
    p.gravity = gravity;
  }
}

function spawnPopup(sim: GameWorldSim, x: number, y: number, text: string, color = '#FFFFFF') {
  const pop = sim.popups[sim.popupCursor];
  sim.popupCursor = (sim.popupCursor + 1) % sim.popups.length;
  pop.active = true;
  pop.x = x;
  pop.y = y;
  pop.vy = -52;
  pop.text = text;
  pop.color = color;
  pop.life = 0.75;
}

function awardScore(sim: GameWorldSim, pts: number) {
  sim.score += pts;
  if (sim.score > sim.highScore) sim.highScore = sim.score;
}

function collectCoin(sim: GameWorldSim, x: number, y: number, callbacks: SimCallbacks) {
  sim.coins += 1;
  awardScore(sim, 200);
  if (sim.coins >= 100) {
    sim.coins -= 100;
    sim.lives += 1;
    spawnPopup(sim, x, y - 12, '1-UP', '#4ADE80');
    callbacks.onSound?.('oneup');
  } else {
    callbacks.onSound?.('coin');
  }
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function getTileAt(sim: GameWorldSim, tx: number, ty: number): TileKind {
  if (tx < 0 || tx >= sim.level.widthTiles) return 'solid';
  if (ty < 0) return 'empty';
  if (ty >= sim.level.heightTiles) return 'empty';
  return sim.grid[ty][tx];
}

function hitBlockFromBelow(
  sim: GameWorldSim,
  tx: number,
  ty: number,
  callbacks: SimCallbacks
) {
  const tile = getTileAt(sim, tx, ty);
  const block = sim.blocks.get(`${tx},${ty}`);

  if (tile === 'question_coin' || (tile === 'hidden_coin' && block && !block.revealed)) {
    sim.grid[ty][tx] = 'used';
    if (block) {
      block.kind = 'used';
      block.revealed = true;
      block.bumpOffset = -8;
      block.bumpVel = 80;
    }
    sim.items.push({
      id: sim.nextEntityId++,
      kind: 'pop_coin',
      x: tx * TILE_SIZE + 8,
      y: ty * TILE_SIZE - 24,
      w: 16,
      h: 22,
      vx: 0,
      vy: -240,
      emergeY: ty * TILE_SIZE - 24,
      emerging: false,
      collected: false,
      life: 0.42,
    });
    collectCoin(sim, tx * TILE_SIZE + 8, ty * TILE_SIZE - 16, callbacks);
    spawnPopup(sim, tx * TILE_SIZE + 4, ty * TILE_SIZE - 12, '200', '#FACC15');
    spawnParticles(sim, tx * TILE_SIZE + 16, ty * TILE_SIZE, 5, '#FACC15', 110);
    return;
  }

  if (tile === 'question_mushroom' || tile === 'question_fire' || tile === 'question_1up') {
    const isOneUp = tile === 'question_1up';
    const isFire = tile === 'question_fire' || (tile === 'question_mushroom' && sim.player.poweredUp);
    sim.grid[ty][tx] = 'used';
    if (block) {
      block.kind = 'used';
      block.bumpOffset = -8;
      block.bumpVel = 80;
    }
    sim.items.push({
      id: sim.nextEntityId++,
      kind: isOneUp ? 'oneup' : isFire ? 'fire_flower' : 'mushroom',
      x: tx * TILE_SIZE + 2,
      y: ty * TILE_SIZE - 4,
      w: 28,
      h: 28,
      vx: isFire ? 0 : 84,
      vy: 0,
      emergeY: ty * TILE_SIZE - 30,
      emerging: true,
      collected: false,
      life: 9999,
    });
    callbacks.onSound?.('mushroom_appear');
    return;
  }

  if (tile === 'brick') {
    if (sim.player.poweredUp) {
      sim.grid[ty][tx] = 'empty';
      sim.blocks.delete(`${tx},${ty}`);
      awardScore(sim, 50);
      spawnParticles(sim, tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 12, sim.level.theme.brickMain, 220, 650);
      sim.shakeTrauma = Math.min(1, sim.shakeTrauma + 0.22);
      callbacks.onSound?.('brick');
    } else if (block) {
      block.bumpOffset = -7;
      block.bumpVel = 75;
      callbacks.onSound?.('bump');
    }
    return;
  }

  if (tile === 'used' || tile === 'solid') {
    callbacks.onSound?.('bump');
  }
}

function hurtPlayer(sim: GameWorldSim, callbacks: SimCallbacks) {
  const p = sim.player;
  if (p.invulnTimer > 0 || p.dead || p.flagSliding || p.stageFinished) return;

  if (p.poweredUp || p.firePower) {
    // Power-up acts as a crisp protective shield without changing hero height/face/appearance!
    p.firePower = false;
    p.poweredUp = false;
    p.invulnTimer = 1.8;
    p.damageTimer = 0.45;
    p.vy = -260;
    sim.hitstopTimer = 0.05;
    sim.shakeTrauma = Math.min(1, sim.shakeTrauma + 0.45);
    spawnParticles(sim, p.x + p.w / 2, p.y + p.h / 2, 14, '#FACC15', 180);
    callbacks.onSound?.('hurt');
    return;
  }

  killPlayer(sim, callbacks);
}

function killPlayer(sim: GameWorldSim, callbacks: SimCallbacks) {
  const p = sim.player;
  if (p.dead) return;
  p.dead = true;
  p.deathTimer = 1.4;
  p.vx = 0;
  p.vy = -440;
  p.animState = 'damage';
  sim.lives -= 1;
  sim.hitstopTimer = 0.06;
  sim.shakeTrauma = Math.min(1, sim.shakeTrauma + 0.65);
  spawnParticles(sim, p.x + p.w / 2, p.y + p.h / 2, 16, '#EF4444', 200);
  callbacks.onSound?.('gameover');
}

export function stepWorldSim(
  sim: GameWorldSim,
  rawDt: number,
  input: InputState,
  callbacks: SimCallbacks
): void {
  const dt = Math.min(rawDt, 0.05);

  // Decay camera trauma and update particles/popups even during hitstop
  sim.shakeTrauma = Math.max(0, sim.shakeTrauma - dt * 1.9);

  for (const pt of sim.particles) {
    if (!pt.active) continue;
    pt.life -= dt;
    if (pt.life <= 0) {
      pt.active = false;
      continue;
    }
    pt.vy += pt.gravity * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }

  for (const pop of sim.popups) {
    if (!pop.active) continue;
    pop.life -= dt;
    if (pop.life <= 0) {
      pop.active = false;
      continue;
    }
    pop.y += pop.vy * dt;
  }

  for (const b of sim.blocks.values()) {
    if (b.bumpOffset < 0 || b.bumpVel !== 0) {
      b.bumpOffset += b.bumpVel * dt;
      if (b.bumpOffset >= 0) {
        b.bumpOffset = 0;
        b.bumpVel = 0;
      }
    }
  }

  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    return;
  }

  const p = sim.player;

  // Death animation
  if (p.dead) {
    p.deathTimer -= dt;
    p.vy += GRAVITY * dt;
    p.y += p.vy * dt;
    if (p.deathTimer <= 0) {
      if (sim.lives <= 0) {
        callbacks.onGameOver?.({
          score: sim.score,
          coins: sim.coins,
          timeLeft: Math.ceil(sim.timeLeft),
        });
      } else {
        // Respawn in current level with kept score/coins/lives
        const respawned = createPlayer(sim.level, false);
        sim.player = respawned;
        sim.cameraX = 0;
        sim.timeLeft = sim.level.timeLimit;
      }
    }
    return;
  }

  // Flagpole slide & walk to castle sequence
  if (p.flagSliding) {
    const bottomY = sim.level.flagBottomTy * TILE_SIZE - p.h;
    p.y = Math.min(bottomY, p.y + 210 * dt);
    sim.flagSlideY = Math.min(sim.level.flagBottomTy * TILE_SIZE - 24, sim.flagSlideY + 210 * dt);
    p.animState = 'fall';
    if (p.y >= bottomY) {
      p.flagSliding = false;
      p.castleWalking = true;
      p.facing = 1;
      callbacks.onSound?.('stage_clear');
    }
    return;
  }

  if (p.castleWalking) {
    const castleDoorX = sim.level.castleTx * TILE_SIZE + 28;
    p.x += 120 * dt;
    p.walkDist += 120 * dt;
    const cycle = Math.floor(p.walkDist / 16) % 3;
    p.animState = cycle === 0 ? 'walk1' : cycle === 1 ? 'walk2' : 'walk3';
    if (p.x >= castleDoorX && !p.stageFinished) {
      p.stageFinished = true;
      const timeBonus = Math.ceil(sim.timeLeft) * 10;
      awardScore(sim, timeBonus);
      callbacks.onStageClear?.({
        score: sim.score,
        coins: sim.coins,
        timeLeft: Math.ceil(sim.timeLeft),
        clearTime: sim.elapsed,
      });
    }
    return;
  }

  // Timers
  sim.elapsed += dt;
  sim.timeLeft = Math.max(0, sim.timeLeft - dt);
  if (sim.timeLeft <= 0) {
    killPlayer(sim, callbacks);
    return;
  }

  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.damageTimer > 0) p.damageTimer = Math.max(0, p.damageTimer - dt);
  if (p.powerAnimTimer > 0) p.powerAnimTimer = Math.max(0, p.powerAnimTimer - dt);
  if (p.landTimer > 0) p.landTimer = Math.max(0, p.landTimer - dt);
  if (p.fireThrowTimer > 0) p.fireThrowTimer = Math.max(0, p.fireThrowTimer - dt);
  if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);

  // Fireball ("Fire guleya") shooting when Fire Power is active
  if (p.firePower && input.fireJustPressed && p.fireCooldown <= 0) {
    const activeCount = sim.fireballs.filter((f) => f.active).length;
    if (activeCount < 3) {
      const fx = p.facing === 1 ? p.x + p.w - 2 : p.x - 10;
      const fy = p.y + 10;
      sim.fireballs.push({
        id: sim.nextEntityId++,
        x: fx,
        y: fy,
        w: 12,
        h: 12,
        vx: 410 * p.facing,
        vy: 140,
        active: true,
        life: 2.5,
      });
      p.fireThrowTimer = 0.16;
      p.fireCooldown = 0.22;
      spawnParticles(sim, fx + 6, fy + 6, 5, '#F97316', 110, 200);
      callbacks.onSound?.('fireball');
    }
  }

  // Squash-and-stretch exponential recovery
  p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 16);
  p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 16);

  // Update moving platforms first so we can carry the player
  for (const plat of sim.platforms) {
    const prevX = plat.x;
    const prevY = plat.y;
    const dx = plat.endX - plat.startX;
    const dy = plat.endY - plat.startY;
    const dist = Math.hypot(dx, dy);
    if (dist > 0) {
      plat.progress += (plat.speed / dist) * plat.dir * dt;
      if (plat.progress >= 1) {
        plat.progress = 1;
        plat.dir = -1;
      } else if (plat.progress <= 0) {
        plat.progress = 0;
        plat.dir = 1;
      }
      plat.x = plat.startX + dx * plat.progress;
      plat.y = plat.startY + dy * plat.progress;
    }
    plat.vx = plat.x - prevX;
    plat.vy = plat.y - prevY;
  }

  // Carry player if standing on a moving platform
  if (p.onGround) {
    for (const plat of sim.platforms) {
      const standingOn =
        p.x + p.w > plat.x + 2 &&
        p.x < plat.x + plat.w - 2 &&
        Math.abs(p.y + p.h - (plat.y - plat.vy)) <= 6;
      if (standingOn) {
        p.x += plat.vx;
        p.y += plat.vy;
        break;
      }
    }
  }

  // Horizontal Movement
  const maxSpd = input.run ? RUN_MAX_SPEED : WALK_MAX_SPEED;
  const accel = (input.run ? RUN_ACCEL : WALK_ACCEL) * (p.onGround ? 1 : AIR_ACCEL_MULT);

  if (input.left && !input.right) {
    p.facing = -1;
    p.vx -= accel * dt;
    if (p.vx < -maxSpd) p.vx = -maxSpd;
  } else if (input.right && !input.left) {
    p.facing = 1;
    p.vx += accel * dt;
    if (p.vx > maxSpd) p.vx = maxSpd;
  } else {
    const decel = GROUND_FRICTION * (p.onGround ? 1 : 0.45) * dt;
    if (Math.abs(p.vx) <= decel) p.vx = 0;
    else p.vx -= Math.sign(p.vx) * decel;
  }

  // Coyote time & Jump buffer
  if (p.onGround) {
    p.coyoteTimer = COYOTE_TIME;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    p.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
    const speedFactor = Math.abs(p.vx) > WALK_MAX_SPEED ? 1 : 0;
    p.vy = JUMP_VELOCITY + speedFactor * RUN_JUMP_BONUS;
    p.onGround = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.scaleX = 0.85;
    p.scaleY = 1.18;
    spawnParticles(sim, p.x + p.w / 2, p.y + p.h, 4, '#E2E8F0', 75, 220);
    callbacks.onSound?.('jump');
  }

  // Variable jump height cut when button released early
  if (p.jumpHeld && !input.jumpHeld && p.vy < -80) {
    p.vy *= JUMP_CUT_MULT;
  }
  p.jumpHeld = input.jumpHeld;

  // Secret warp pipe check (standing on entrance pipe & pressing down)
  if (p.onGround && input.down && sim.level.secretPassage && !p.inSecretArea) {
    const sp = sim.level.secretPassage;
    const pipeCenterX = (sp.entranceTx + 1) * TILE_SIZE;
    const pipeTopY = sp.entranceTy * TILE_SIZE;
    if (
      Math.abs(p.x + p.w / 2 - pipeCenterX) <= 22 &&
      Math.abs(p.y + p.h - pipeTopY) <= 6
    ) {
      p.inSecretArea = true;
      for (const sc of sp.secretCoins) {
        collectCoin(sim, sc.tx * TILE_SIZE, sc.ty * TILE_SIZE, callbacks);
      }
      spawnPopup(sim, p.x, p.y - 18, 'SECRET +600!', '#38BDF8');
      spawnParticles(sim, p.x + p.w / 2, p.y + p.h / 2, 16, '#4ADE80', 180);
      p.x = sp.exitTx * TILE_SIZE + 8;
      p.y = sp.exitTy * TILE_SIZE;
      p.vy = -220;
      callbacks.onSound?.('pipe');
    }
  }

  // Gravity
  p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);

  // Move X & resolve tile collisions
  p.x += p.vx * dt;
  if (p.x < 0) {
    p.x = 0;
    p.vx = 0;
  }
  const maxLevelX = sim.level.widthTiles * TILE_SIZE - p.w;
  if (p.x > maxLevelX) {
    p.x = maxLevelX;
    p.vx = 0;
  }

  const leftTx = Math.floor(p.x / TILE_SIZE);
  const rightTx = Math.floor((p.x + p.w - 0.01) / TILE_SIZE);
  const topTy = Math.floor((p.y + 2) / TILE_SIZE);
  const botTy = Math.floor((p.y + p.h - 2) / TILE_SIZE);

  for (let ty = topTy; ty <= botTy; ty++) {
    for (let tx = leftTx; tx <= rightTx; tx++) {
      if (isSolidTile(getTileAt(sim, tx, ty))) {
        if (p.vx > 0) {
          p.x = tx * TILE_SIZE - p.w;
          p.vx = 0;
        } else if (p.vx < 0) {
          p.x = (tx + 1) * TILE_SIZE;
          p.vx = 0;
        }
      }
    }
  }

  // Move Y & resolve tile/platform collisions
  p.wasOnGround = p.onGround;
  p.onGround = false;
  p.y += p.vy * dt;

  const yLeftTx = Math.floor((p.x + 2) / TILE_SIZE);
  const yRightTx = Math.floor((p.x + p.w - 2.01) / TILE_SIZE);
  const yTopTy = Math.floor(p.y / TILE_SIZE);
  const yBotTy = Math.floor((p.y + p.h - 0.01) / TILE_SIZE);

  if (p.vy >= 0) {
    // Landing check on solid tiles
    for (let tx = yLeftTx; tx <= yRightTx; tx++) {
      const t = getTileAt(sim, tx, yBotTy);
      if (isSolidTile(t)) {
        p.y = yBotTy * TILE_SIZE - p.h;
        p.vy = 0;
        p.onGround = true;
        break;
      }
    }
    // Landing check on moving platforms
    if (!p.onGround) {
      for (const plat of sim.platforms) {
        if (
          p.x + p.w > plat.x + 2 &&
          p.x < plat.x + plat.w - 2 &&
          p.y + p.h >= plat.y &&
          p.y + p.h <= plat.y + plat.h + 10 &&
          p.vy >= 0
        ) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }
    }
  } else {
    // Rising ceiling collision (includes hidden blocks!)
    let hitHead = false;
    for (let tx = yLeftTx; tx <= yRightTx; tx++) {
      const t = getTileAt(sim, tx, yTopTy);
      if (isSolidTile(t) || t === 'hidden_coin') {
        p.y = (yTopTy + 1) * TILE_SIZE;
        p.vy = 0;
        hitHead = true;
        // Hit block centered closest to player center
        const centerTx = Math.floor((p.x + p.w / 2) / TILE_SIZE);
        const targetTx =
          isSolidTile(getTileAt(sim, centerTx, yTopTy)) ||
          getTileAt(sim, centerTx, yTopTy) === 'hidden_coin'
            ? centerTx
            : tx;
        hitBlockFromBelow(sim, targetTx, yTopTy, callbacks);
        break;
      }
    }
    if (hitHead) {
      // Bump enemies standing on top of the hit block!
      const bumpX = p.x + p.w / 2;
      for (const en of sim.enemies) {
        if (
          en.alive &&
          en.state !== 'ko' &&
          Math.abs(en.x + en.w / 2 - bumpX) < 34 &&
          Math.abs(en.y + en.h - yTopTy * TILE_SIZE) < 12
        ) {
          en.state = 'ko';
          en.koTimer = 0.45;
          en.vy = -260;
          en.vx = 90 * p.facing;
          awardScore(sim, 100);
          spawnPopup(sim, en.x, en.y - 8, '100', '#FACC15');
        }
      }
    }
  }

  // Landing squash & stretch
  if (p.onGround && !p.wasOnGround) {
    p.landTimer = 0.08;
    p.scaleX = 1.22;
    p.scaleY = 0.78;
    spawnParticles(sim, p.x + p.w / 2, p.y + p.h, 4, '#CBD5E1', 70, 220);
  }

  // Spike tile hazard check
  const spikeTxLeft = Math.floor((p.x + 4) / TILE_SIZE);
  const spikeTxRight = Math.floor((p.x + p.w - 4) / TILE_SIZE);
  const spikeTy = Math.floor((p.y + p.h - 4) / TILE_SIZE);
  for (let tx = spikeTxLeft; tx <= spikeTxRight; tx++) {
    if (getTileAt(sim, tx, spikeTy) === 'spike') {
      hurtPlayer(sim, callbacks);
      break;
    }
  }

  // Pit fall check
  if (p.y > LOGICAL_HEIGHT + 40) {
    killPlayer(sim, callbacks);
    return;
  }

  // Hero Animation State Selection (gait-synced to distance traveled!)
  if (p.damageTimer > 0) {
    p.animState = 'damage';
  } else if (p.fireThrowTimer > 0) {
    p.animState = 'throw';
  } else if (p.powerAnimTimer > 0) {
    p.animState = 'powerup';
  } else if (!p.onGround) {
    p.animState = p.vy < 0 ? 'jump' : 'fall';
  } else if (p.landTimer > 0 && Math.abs(p.vx) < 25) {
    p.animState = 'land';
  } else if (Math.abs(p.vx) > 12) {
    p.walkDist += Math.abs(p.vx) * dt;
    if (Math.abs(p.vx) > WALK_MAX_SPEED + 15) {
      p.animState = Math.floor(p.walkDist / 16) % 2 === 0 ? 'run1' : 'run2';
    } else {
      const f = Math.floor(p.walkDist / 18) % 3;
      p.animState = f === 0 ? 'walk1' : f === 1 ? 'walk2' : 'walk3';
    }
  } else {
    p.animState = 'idle';
  }

  // Update Items (coins, mushrooms, fire flowers, 1-UPs, pop_coins)
  for (const item of sim.items) {
    if (item.collected) continue;

    if (item.kind === 'pop_coin') {
      item.life -= dt;
      item.vy += 850 * dt;
      item.y += item.vy * dt;
      if (item.life <= 0) item.collected = true;
      continue;
    }

    if (item.kind === 'mushroom' || item.kind === 'oneup' || item.kind === 'fire_flower') {
      if (item.emerging) {
        item.y -= 48 * dt;
        if (item.y <= item.emergeY) {
          item.y = item.emergeY;
          item.emerging = false;
        }
      } else if (item.kind !== 'fire_flower') {
        item.vy = Math.min(MAX_FALL_SPEED, item.vy + GRAVITY * dt);
        item.x += item.vx * dt;

        // Horizontal wall bounce
        const mLeft = Math.floor(item.x / TILE_SIZE);
        const mRight = Math.floor((item.x + item.w - 0.1) / TILE_SIZE);
        const mTop = Math.floor((item.y + 3) / TILE_SIZE);
        const mBot = Math.floor((item.y + item.h - 3) / TILE_SIZE);
        for (let ty = mTop; ty <= mBot; ty++) {
          if (item.vx > 0 && isSolidTile(getTileAt(sim, mRight, ty))) {
            item.x = mRight * TILE_SIZE - item.w;
            item.vx = -Math.abs(item.vx);
            break;
          }
          if (item.vx < 0 && isSolidTile(getTileAt(sim, mLeft, ty))) {
            item.x = (mLeft + 1) * TILE_SIZE;
            item.vx = Math.abs(item.vx);
            break;
          }
        }

        item.y += item.vy * dt;
        const fLeft = Math.floor((item.x + 2) / TILE_SIZE);
        const fRight = Math.floor((item.x + item.w - 2) / TILE_SIZE);
        const fBot = Math.floor((item.y + item.h) / TILE_SIZE);
        for (let tx = fLeft; tx <= fRight; tx++) {
          if (isSolidTile(getTileAt(sim, tx, fBot))) {
            item.y = fBot * TILE_SIZE - item.h;
            item.vy = 0;
            break;
          }
        }
        if (item.y > LOGICAL_HEIGHT + 64) item.collected = true;
      }
    }

    // Check Player <-> Item pickup
    if (rectsOverlap(p.x, p.y, p.w, p.h, item.x, item.y, item.w, item.h)) {
      item.collected = true;
      if (item.kind === 'coin') {
        collectCoin(sim, item.x, item.y, callbacks);
        spawnParticles(sim, item.x + 10, item.y + 12, 6, '#FACC15', 95);
      } else if (item.kind === 'mushroom') {
        p.poweredUp = true;
        p.powerAnimTimer = 0.45;
        awardScore(sim, 1000);
        spawnPopup(sim, p.x, p.y - 14, '1000', '#FACC15');
        spawnParticles(sim, p.x + p.w / 2, p.y + p.h / 2, 16, '#FACC15', 160);
        callbacks.onSound?.('powerup');
      } else if (item.kind === 'fire_flower') {
        p.poweredUp = true;
        p.firePower = true;
        p.powerAnimTimer = 0.45;
        awardScore(sim, 1000);
        spawnPopup(sim, p.x, p.y - 16, 'FIRE!', '#F97316');
        spawnParticles(sim, p.x + p.w / 2, p.y + p.h / 2, 20, '#F97316', 180);
        callbacks.onSound?.('powerup');
      } else if (item.kind === 'oneup') {
        sim.lives += 1;
        spawnPopup(sim, p.x, p.y - 14, '1-UP', '#4ADE80');
        spawnParticles(sim, p.x + p.w / 2, p.y + p.h / 2, 16, '#4ADE80', 160);
        callbacks.onSound?.('oneup');
      }
    }
  }

  // Update Active Fireballs ("Fire guleya")
  for (const fb of sim.fireballs) {
    if (!fb.active) continue;
    fb.life -= dt;
    if (fb.life <= 0) {
      fb.active = false;
      continue;
    }

    fb.vy = Math.min(MAX_FALL_SPEED, fb.vy + GRAVITY * 0.9 * dt);
    fb.x += fb.vx * dt;

    // Wall impact bursts fireball
    const fTx = Math.floor((fb.vx > 0 ? fb.x + fb.w : fb.x) / TILE_SIZE);
    const fTyTop = Math.floor((fb.y + 2) / TILE_SIZE);
    const fTyBot = Math.floor((fb.y + fb.h - 2) / TILE_SIZE);
    let hitWall = false;
    for (let ty = fTyTop; ty <= fTyBot; ty++) {
      if (isSolidTile(getTileAt(sim, fTx, ty))) {
        hitWall = true;
        break;
      }
    }
    if (hitWall) {
      fb.active = false;
      spawnParticles(sim, fb.x + 6, fb.y + 6, 8, '#F97316', 140);
      continue;
    }

    fb.y += fb.vy * dt;
    const gLeft = Math.floor((fb.x + 1) / TILE_SIZE);
    const gRight = Math.floor((fb.x + fb.w - 1) / TILE_SIZE);
    const gBot = Math.floor((fb.y + fb.h) / TILE_SIZE);
    const gTop = Math.floor(fb.y / TILE_SIZE);

    if (fb.vy >= 0) {
      for (let tx = gLeft; tx <= gRight; tx++) {
        if (isSolidTile(getTileAt(sim, tx, gBot))) {
          fb.y = gBot * TILE_SIZE - fb.h;
          fb.vy = -275; // Classic crisp fireball bounce!
          break;
        }
      }
    } else {
      for (let tx = gLeft; tx <= gRight; tx++) {
        if (isSolidTile(getTileAt(sim, tx, gTop))) {
          fb.y = (gTop + 1) * TILE_SIZE;
          fb.vy = 120;
          break;
        }
      }
    }

    if (
      fb.y > LOGICAL_HEIGHT + 32 ||
      fb.x < sim.cameraX - 80 ||
      fb.x > sim.cameraX + sim.viewWidth + 80
    ) {
      fb.active = false;
      continue;
    }

    // Fireball <-> Enemy collision!
    for (const en of sim.enemies) {
      if (!en.alive || en.state === 'ko') continue;
      if (rectsOverlap(fb.x, fb.y, fb.w, fb.h, en.x, en.y, en.w, en.h)) {
        fb.active = false;
        spawnParticles(sim, fb.x + 6, fb.y + 6, 14, '#FB923C', 180);
        if (en.kind === 'guardian') {
          en.hp -= 1;
          en.hitFlash = 0.14;
          sim.hitstopTimer = 0.035;
          sim.shakeTrauma = Math.min(1, sim.shakeTrauma + 0.3);
          if (en.hp <= 0) {
            en.state = 'ko';
            en.koTimer = 0.55;
            en.vy = -300;
            sim.enemyFireballs = [];
            awardScore(sim, 5000);
            spawnPopup(sim, en.x, en.y - 16, '5000!', '#FACC15');
          } else {
            awardScore(sim, 300);
            spawnPopup(sim, en.x, en.y - 12, 'BURN!', '#FB923C');
          }
          callbacks.onSound?.('boss_hit');
        } else {
          en.state = 'ko';
          en.koTimer = 0.45;
          en.vy = -250;
          en.vx = Math.sign(fb.vx) * 110;
          awardScore(sim, 200);
          spawnPopup(sim, en.x, en.y - 10, '200', '#FB923C');
          callbacks.onSound?.('fire_hit');
        }
        break;
      }
    }
  }
  if (sim.fireballs.length > 16) {
    sim.fireballs = sim.fireballs.filter((f) => f.active);
  }

  // Update Diyo Villain Mouth-Fireballs!
  for (const efb of sim.enemyFireballs) {
    if (!efb.active) continue;
    efb.life -= dt;
    if (efb.life <= 0) {
      efb.active = false;
      continue;
    }

    efb.x += efb.vx * dt;
    efb.y += efb.vy * dt;

    // Wall hit bursts flame
    const fTx = Math.floor((efb.vx > 0 ? efb.x + efb.w : efb.x) / TILE_SIZE);
    const fTy = Math.floor((efb.y + efb.h / 2) / TILE_SIZE);
    if (isSolidTile(getTileAt(sim, fTx, fTy))) {
      efb.active = false;
      spawnParticles(sim, efb.x + efb.w / 2, efb.y + efb.h / 2, 8, '#F97316', 140);
      continue;
    }

    if (
      efb.x < sim.cameraX - 120 ||
      efb.x > sim.cameraX + sim.viewWidth + 120 ||
      efb.y > LOGICAL_HEIGHT + 32
    ) {
      efb.active = false;
      continue;
    }

    // Flame hits hero
    if (rectsOverlap(efb.x + 2, efb.y + 2, efb.w - 4, efb.h - 4, p.x + 2, p.y + 2, p.w - 4, p.h - 2)) {
      efb.active = false;
      spawnParticles(sim, efb.x + efb.w / 2, efb.y + efb.h / 2, 12, '#EF4444', 170);
      hurtPlayer(sim, callbacks);
    }
  }
  if (sim.enemyFireballs.length > 20) {
    sim.enemyFireballs = sim.enemyFireballs.filter((f) => f.active);
  }

  // Update Enemies (5 distinct movement/decision policies!)
  const activeMinX = sim.cameraX - 180;
  const activeMaxX = sim.cameraX + sim.viewWidth + 220;

  for (const en of sim.enemies) {
    if (!en.alive) continue;
    if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);

    if (en.state === 'ko') {
      en.koTimer -= dt;
      en.vy += GRAVITY * dt;
      en.x += en.vx * dt;
      en.y += en.vy * dt;
      if (en.koTimer <= 0) en.alive = false;
      continue;
    }

    // Activate only near camera view
    if (en.x < activeMinX || en.x > activeMaxX) continue;
    en.animTimer += dt;

    if (en.kind === 'piranha') {
      // Policy: Pipe ambush with visible windup telegraph before rising
      const playerClose = Math.abs(p.x + p.w / 2 - (en.homeX + 16)) < 46;
      en.windupTimer -= dt;
      if (en.state === 'patrol') {
        // Hidden inside pipe
        en.y = en.homeY + 8;
        if (en.windupTimer <= 0 && !playerClose) {
          en.state = 'windup';
          en.windupTimer = 0.35;
        }
      } else if (en.state === 'windup') {
        // Telegraph peek
        en.y = en.homeY - 4;
        if (en.windupTimer <= 0) {
          en.state = 'lunge';
          en.windupTimer = 1.35;
        }
      } else if (en.state === 'lunge') {
        en.y = Math.max(en.homeY - 28, en.y - 80 * dt);
        if (en.windupTimer <= 0) {
          en.state = 'patrol';
          en.windupTimer = 1.4;
        }
      }
    } else if (en.kind === 'hopper') {
      // Policy: Telegraphed rhythmic jumper
      if (en.onGround) {
        en.windupTimer -= dt;
        en.vx = 0;
        if (en.windupTimer <= 0) {
          en.dir = p.x < en.x ? -1 : 1;
          en.vx = 85 * en.dir;
          en.vy = -380;
          en.onGround = false;
          en.windupTimer = 1.1;
          en.state = 'patrol';
        } else if (en.windupTimer < 0.3) {
          en.state = 'windup';
        }
      }
      en.vy = Math.min(MAX_FALL_SPEED, en.vy + GRAVITY * dt);
      moveEnemyWithTiles(sim, en, dt);
    } else if (en.kind === 'guardian') {
      // Policy: Diyo Villain Boss (every 10th level) — breathes fire from mouth + telegraphed leap!
      const bossTier = Math.floor((sim.level.index + 1) / 10);
      const fireSpeed = 215 + Math.min(115, bossTier * 7);
      const patrolSpeed = 72 * Math.min(1.45, 1 + bossTier * 0.025);
      en.windupTimer -= dt;
      if (en.state === 'patrol') {
        en.vx = patrolSpeed * en.dir;
        if (en.windupTimer <= 0) {
          en.dir = p.x < en.x ? -1 : 1;
          en.state = 'windup';
          en.vx = 0;
          // Prioritize mouth-fire attack (~70% fire breath, ~30% leap charge)
          en.attackMode = (en.attackMode ?? 'leap') === 'fire' ? 'leap' : 'fire';
          en.windupTimer = en.attackMode === 'fire' ? 0.55 : 0.45;
        }
      } else if (en.state === 'windup') {
        en.dir = p.x < en.x ? -1 : 1;
        en.vx = 0;
        if (en.windupTimer <= 0) {
          if (en.attackMode === 'fire') {
            // Spit fire straight from Diyo villain's mouth!
            const mouthX = en.dir === 1 ? en.x + en.w - 4 : en.x - 14;
            const mouthY = en.y + 20;
            sim.enemyFireballs.push({
              id: sim.nextEntityId++,
              x: mouthX,
              y: mouthY,
              w: 18,
              h: 14,
              vx: fireSpeed * en.dir,
              vy: 0,
              active: true,
              life: 3.5,
            });
            spawnParticles(sim, mouthX + 9, mouthY + 7, 10, '#F97316', 140);
            callbacks.onSound?.('fireball');
            en.state = 'patrol';
            en.windupTimer = Math.max(1.0, 1.85 - bossTier * 0.04);
          } else {
            en.state = 'lunge';
            en.vx = (185 + Math.min(70, bossTier * 4)) * en.dir;
            en.vy = -340;
            en.onGround = false;
            en.windupTimer = 1.25;
          }
        }
      } else if (en.state === 'lunge') {
        if (en.onGround && en.windupTimer <= 0.7) {
          en.state = 'patrol';
          en.windupTimer = Math.max(0.95, 1.5 - bossTier * 0.03);
        }
      }
      en.vy = Math.min(MAX_FALL_SPEED, en.vy + GRAVITY * dt);
      moveEnemyWithTiles(sim, en, dt);
    } else {
      // Walker & Shellback policies (difficulty-scaled speed for levels 2..300)
      const spdMult = sim.level.index === 0 ? 1 : 1.18 + Math.min(0.55, sim.level.index / 300);
      if (en.state === 'shell_idle') {
        en.vx = 0;
      } else if (en.state === 'shell_spin') {
        en.vx = 280 * en.dir;
        // Spinning shell knocks out other enemies!
        for (const other of sim.enemies) {
          if (
            other.id !== en.id &&
            other.alive &&
            other.state !== 'ko' &&
            other.kind !== 'piranha' &&
            rectsOverlap(en.x, en.y, en.w, en.h, other.x, other.y, other.w, other.h)
          ) {
            other.state = 'ko';
            other.koTimer = 0.45;
            other.vy = -240;
            other.vx = 120 * en.dir;
            awardScore(sim, 200);
            spawnParticles(sim, other.x + 14, other.y + 14, 10, '#FACC15', 140);
            spawnPopup(sim, other.x, other.y - 8, '200', '#FACC15');
            callbacks.onSound?.('kick');
          }
        }
      } else {
        en.vx = 58 * spdMult * en.dir;
      }
      en.vy = Math.min(MAX_FALL_SPEED, en.vy + GRAVITY * dt);
      moveEnemyWithTiles(sim, en, dt);
    }

    // Player <-> Enemy collision
    if (
      en.alive &&
      rectsOverlap(p.x + 2, p.y + 2, p.w - 4, p.h - 2, en.x + 2, en.y + 2, en.w - 4, en.h - 2)
    ) {
      const stomping =
        p.vy > 0 && p.y + p.h - p.vy * dt <= en.y + en.h * 0.55 && en.kind !== 'piranha';

      if (stomping) {
        p.vy = input.jumpHeld ? STOMP_HIGH_BOUNCE_VY : STOMP_BOUNCE_VY;
        p.scaleX = 1.25;
        p.scaleY = 0.75;

        if (en.kind === 'guardian') {
          en.hp -= 1;
          en.hitFlash = 0.14;
          sim.hitstopTimer = 0.05;
          sim.shakeTrauma = Math.min(1, sim.shakeTrauma + 0.45);
          spawnParticles(sim, en.x + en.w / 2, en.y + 8, 16, '#F97316', 200);
          if (en.hp <= 0) {
            en.state = 'ko';
            en.koTimer = 0.55;
            en.vy = -300;
            sim.enemyFireballs = [];
            awardScore(sim, 5000);
            spawnPopup(sim, en.x, en.y - 16, '5000!', '#FACC15');
            callbacks.onSound?.('boss_hit');
          } else {
            awardScore(sim, 300);
            spawnPopup(sim, en.x, en.y - 12, 'HIT!', '#FB923C');
            callbacks.onSound?.('boss_hit');
          }
        } else if (en.kind === 'shellback' && en.state === 'patrol') {
          en.state = 'shell_idle';
          en.vx = 0;
          sim.hitstopTimer = 0.03;
          awardScore(sim, 100);
          spawnParticles(sim, en.x + 14, en.y + 14, 8, '#86EFAC', 120);
          callbacks.onSound?.('stomp');
        } else if (en.kind === 'shellback' && en.state === 'shell_idle') {
          en.state = 'shell_spin';
          en.dir = p.x + p.w / 2 < en.x + en.w / 2 ? 1 : -1;
          awardScore(sim, 200);
          callbacks.onSound?.('kick');
        } else {
          en.state = 'ko';
          en.koTimer = 0.35;
          en.vy = -120;
          en.vx = 0;
          sim.hitstopTimer = 0.035;
          sim.shakeTrauma = Math.min(1, sim.shakeTrauma + 0.18);
          awardScore(sim, 100);
          spawnParticles(sim, en.x + 14, en.y + 14, 12, '#FDE68A', 150);
          spawnPopup(sim, en.x, en.y - 8, '100', '#FFFFFF');
          callbacks.onSound?.('stomp');
        }
      } else if (en.kind === 'shellback' && en.state === 'shell_idle') {
        // Kick idle shell safely from the side
        en.state = 'shell_spin';
        en.dir = p.x + p.w / 2 < en.x + en.w / 2 ? 1 : -1;
        en.x += en.dir * 12;
        awardScore(sim, 200);
        callbacks.onSound?.('kick');
      } else {
        hurtPlayer(sim, callbacks);
      }
    }
  }

  // Flagpole Goal Check
  const flagX = sim.level.flagTx * TILE_SIZE + 12;
  const flagTopY = sim.level.flagTopTy * TILE_SIZE;
  const flagBottomY = sim.level.flagBottomTy * TILE_SIZE;
  if (
    !sim.flagReached &&
    p.x + p.w >= flagX &&
    p.x <= flagX + 12 &&
    p.y + p.h >= flagTopY &&
    p.y <= flagBottomY
  ) {
    // If boss stage, require boss defeated or allow once boss defeated
    const bossAlive = sim.bossRef && sim.bossRef.alive && sim.bossRef.state !== 'ko';
    if (!bossAlive) {
      sim.flagReached = true;
      p.flagSliding = true;
      p.vx = 0;
      p.vy = 0;
      p.x = flagX - p.w / 2;
      const heightRatio = Math.max(
        0,
        Math.min(1, (flagBottomY - p.y) / Math.max(1, flagBottomY - flagTopY))
      );
      const flagPts = Math.round(200 + heightRatio * 1800);
      awardScore(sim, flagPts);
      spawnPopup(sim, p.x, p.y - 16, `${flagPts}`, '#FACC15');
      spawnParticles(sim, flagX + 4, p.y + 12, 18, '#FACC15', 180);
      callbacks.onSound?.('flagpole');
    }
  }

  // Smooth Camera Follow with forward lookahead
  const targetCamX = Math.max(
    0,
    Math.min(
      sim.level.widthTiles * TILE_SIZE - sim.viewWidth,
      p.x - sim.viewWidth * 0.38
    )
  );
  sim.cameraX += (targetCamX - sim.cameraX) * Math.min(1, dt * 8);
}

function moveEnemyWithTiles(sim: GameWorldSim, en: EnemyEntity, dt: number) {
  en.x += en.vx * dt;
  const leftTx = Math.floor(en.x / TILE_SIZE);
  const rightTx = Math.floor((en.x + en.w - 0.1) / TILE_SIZE);
  const topTy = Math.floor((en.y + 3) / TILE_SIZE);
  const botTy = Math.floor((en.y + en.h - 3) / TILE_SIZE);

  for (let ty = topTy; ty <= botTy; ty++) {
    if (en.vx > 0 && isSolidTile(getTileAt(sim, rightTx, ty))) {
      en.x = rightTx * TILE_SIZE - en.w;
      en.dir = -1;
      en.vx = -Math.abs(en.vx);
      break;
    }
    if (en.vx < 0 && isSolidTile(getTileAt(sim, leftTx, ty))) {
      en.x = (leftTx + 1) * TILE_SIZE;
      en.dir = 1;
      en.vx = Math.abs(en.vx);
      break;
    }
  }

  en.y += en.vy * dt;
  en.onGround = false;
  const fLeft = Math.floor((en.x + 2) / TILE_SIZE);
  const fRight = Math.floor((en.x + en.w - 2) / TILE_SIZE);
  const fBot = Math.floor((en.y + en.h) / TILE_SIZE);
  for (let tx = fLeft; tx <= fRight; tx++) {
    if (en.vy >= 0 && isSolidTile(getTileAt(sim, tx, fBot))) {
      en.y = fBot * TILE_SIZE - en.h;
      en.vy = 0;
      en.onGround = true;
      break;
    }
  }

  if (en.y > LOGICAL_HEIGHT + 64) {
    en.alive = false;
  }
}

export function extractHudSnapshot(sim: GameWorldSim): HudSnapshot {
  return {
    score: Math.round(sim.score),
    coins: Math.round(sim.coins),
    worldLabel: sim.level.id,
    levelName: sim.level.name,
    levelIndex: sim.level.index,
    timeLeft: Math.ceil(sim.timeLeft),
    lives: Math.max(0, sim.lives),
    poweredUp: sim.player.poweredUp,
    firePower: sim.player.firePower,
    highScore: Math.round(sim.highScore),
    biome: sim.level.theme.biome,
    isBossStage: sim.level.isBossStage,
    bossHp: sim.bossRef && sim.bossRef.alive ? sim.bossRef.hp : 0,
    bossMaxHp: sim.bossRef ? sim.bossRef.maxHp : 0,
  };
}
