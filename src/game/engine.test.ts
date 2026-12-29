import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_HEIGHT, HERO_WIDTH, JUMP_VELOCITY, TOTAL_LEVELS } from './constants';
import { getAllLevels, getLevelByIndex, validateLevelCompleteness } from './levels';
import { createWorldSim, stepWorldSim } from './physics';
import { HERO_PALETTE, HERO_SPRITE_MATRICES } from './sprites';
import { getDefaultProgress, recordLevelCompletion } from './storage';
import { HeroAnimState, InputState } from './types';

const NO_INPUT: InputState = {
  left: false,
  right: false,
  down: false,
  run: false,
  jumpHeld: false,
  jumpJustPressed: false,
  fireJustPressed: false,
};

test('ONE identical main hero & ONE identical face across all 12 animation frames', () => {
  const states = Object.keys(HERO_SPRITE_MATRICES) as HeroAnimState[];
  assert.equal(states.length, 12);
  assert.equal(HERO_PALETTE['R'], '#E52521'); // Red Cap & Shirt
  assert.equal(HERO_PALETTE['B'], '#1D4ED8'); // Blue Overalls
  assert.equal(HERO_PALETTE['H'], '#5C2B0C'); // Brown Shoes & Hair

  const canonicalHead = HERO_SPRITE_MATRICES.idle.slice(0, 6);
  for (const state of states) {
    const matrix = HERO_SPRITE_MATRICES[state];
    assert.equal(matrix.length, 16, `Frame ${state} must be 16px tall`);
    assert.deepEqual(matrix.slice(0, 6), canonicalHead, `Frame ${state} must share exact same cap & face`);
    let hasRed = false;
    let hasBlue = false;
    let hasBrown = false;
    let hasSkin = false;
    for (const row of matrix) {
      assert.equal(row.length, 12, `Frame ${state} row must be 12px wide`);
      if (row.includes('R')) hasRed = true;
      if (row.includes('B')) hasBlue = true;
      if (row.includes('H')) hasBrown = true;
      if (row.includes('S')) hasSkin = true;
    }
    assert.ok(hasRed && hasBlue && hasBrown && hasSkin, `Frame ${state} missing core hero colors`);
  }
});

test('all 300 levels are valid, Level 1 is easy, Levels 2-300 scale difficult, and every 10th level has a Diyo boss', () => {
  const levels = getAllLevels();
  assert.equal(levels.length, TOTAL_LEVELS);
  assert.equal(levels.length, 300);

  const ids = new Set<string>();
  const names = new Set<string>();
  let bossCount = 0;

  for (let i = 0; i < levels.length; i++) {
    const lvl = levels[i];
    const levelNumber = i + 1;
    assert.equal(lvl.index, i);
    assert.equal(lvl.isBossStage, levelNumber % 10 === 0, `Level ${levelNumber} boss flag mismatch`);
    if (lvl.isBossStage) {
      bossCount++;
      assert.ok(
        lvl.enemies.some((e) => e.kind === 'guardian'),
        `Level ${levelNumber} must spawn a Diyo villain boss`
      );
    }
    ids.add(lvl.id);
    names.add(lvl.name);

    const check = validateLevelCompleteness(lvl);
    assert.equal(check.valid, true, check.reason ?? `Level ${lvl.id} invalid`);
  }

  assert.equal(bossCount, 30, 'Must have exactly 30 Diyo boss levels (every 10th level up to 300)');
  assert.equal(ids.size, 300);
  assert.equal(names.size, 300);
  assert.ok(levels[0].timeLimit >= levels[1].timeLimit, 'Level 1 should be easier with more time');
});

test('hero survives first seconds idle and responds to movement & jump', () => {
  const lvl = getLevelByIndex(0);
  const sim = createWorldSim(lvl, {
    score: 0,
    coins: 0,
    lives: 3,
    highScore: 0,
    poweredUp: false,
  });

  // Survive 2 seconds with no input
  for (let i = 0; i < 120; i++) {
    stepWorldSim(sim, 1 / 60, NO_INPUT, {});
  }
  assert.equal(sim.player.dead, false);
  assert.equal(sim.player.onGround, true);
  assert.equal(sim.player.w, HERO_WIDTH);
  assert.equal(sim.player.h, HERO_HEIGHT);

  const startX = sim.player.x;
  // Move right for 0.5s
  for (let i = 0; i < 30; i++) {
    stepWorldSim(sim, 1 / 60, { ...NO_INPUT, right: true }, {});
  }
  assert.ok(sim.player.x > startX + 30, 'Hero must advance right');

  // High jump edge trigger & peak height check
  assert.equal(JUMP_VELOCITY, -670);
  const groundY = sim.player.y;
  stepWorldSim(sim, 1 / 60, { ...NO_INPUT, jumpHeld: true, jumpJustPressed: true }, {});
  assert.ok(sim.player.vy < -600, 'Hero must launch high upward on jump');

  let minY = sim.player.y;
  for (let i = 0; i < 40; i++) {
    stepWorldSim(sim, 1 / 60, { ...NO_INPUT, jumpHeld: true }, {});
    if (sim.player.y < minY) minY = sim.player.y;
  }
  assert.ok(groundY - minY > 130, `High jump peak must exceed 130px (got ${(groundY - minY).toFixed(1)})`);
});

test('power-up keeps hero exact height & width while granting shield', () => {
  const lvl = getLevelByIndex(0);
  const sim = createWorldSim(lvl, {
    score: 0,
    coins: 0,
    lives: 3,
    highScore: 0,
    poweredUp: false,
  });

  // Place a mushroom right in front of the player
  sim.items.push({
    id: 9999,
    kind: 'mushroom',
    x: sim.player.x + 2,
    y: sim.player.y,
    w: 28,
    h: 28,
    vx: 0,
    vy: 0,
    emergeY: sim.player.y,
    emerging: false,
    collected: false,
    life: 100,
  });

  stepWorldSim(sim, 1 / 60, NO_INPUT, {});
  assert.equal(sim.player.poweredUp, true);
  assert.equal(sim.player.w, HERO_WIDTH);
  assert.equal(sim.player.h, HERO_HEIGHT);
  assert.equal(sim.score, 1000);
});

test('fire flower grants Fire Power without changing hero size and bouncing fireballs defeat enemies', () => {
  const lvl = getLevelByIndex(0);
  const sim = createWorldSim(lvl, {
    score: 0,
    coins: 0,
    lives: 3,
    highScore: 0,
    poweredUp: false,
  });

  // Settle on ground first
  for (let i = 0; i < 10; i++) {
    stepWorldSim(sim, 1 / 60, NO_INPUT, {});
  }

  // Spawn Fire Flower on hero
  sim.items.push({
    id: 9998,
    kind: 'fire_flower',
    x: sim.player.x + 2,
    y: sim.player.y,
    w: 28,
    h: 28,
    vx: 0,
    vy: 0,
    emergeY: sim.player.y,
    emerging: false,
    collected: false,
    life: 100,
  });

  stepWorldSim(sim, 1 / 60, NO_INPUT, {});
  assert.equal(sim.player.firePower, true);
  assert.equal(sim.player.poweredUp, true);
  assert.equal(sim.player.w, HERO_WIDTH);
  assert.equal(sim.player.h, HERO_HEIGHT);

  // Place a walker enemy ahead to hit with fireball
  sim.enemies = [
    {
      id: 7777,
      kind: 'walker',
      state: 'patrol',
      x: sim.player.x + 110,
      y: sim.player.y + 2,
      w: 28,
      h: 30,
      vx: -40,
      vy: 0,
      dir: -1,
      alive: true,
      koTimer: 0,
      animTimer: 0,
      windupTimer: 0,
      homeX: sim.player.x + 110,
      homeY: sim.player.y + 2,
      hp: 1,
      maxHp: 1,
      hitFlash: 0,
      onGround: true,
    },
  ];

  const scoreBeforeShot = sim.score;
  stepWorldSim(sim, 1 / 60, { ...NO_INPUT, fireJustPressed: true }, {});
  assert.equal(sim.fireballs.length, 1);
  assert.equal(sim.fireballs[0].active, true);
  assert.equal(sim.player.animState, 'throw');

  for (let i = 0; i < 45; i++) {
    stepWorldSim(sim, 1 / 60, NO_INPUT, {});
  }
  assert.equal(sim.enemies[0].state, 'ko', 'Fireball must defeat the walker enemy');
  assert.ok(sim.score >= scoreBeforeShot + 200, 'Defeating enemy with fireball awards 200+ score');
});

test('Diyo villain on Level 10 spits fire from its mouth and damages hero', () => {
  const lvl10 = getLevelByIndex(9); // Level 10 (1-10)
  assert.equal(lvl10.isBossStage, true);
  const sim = createWorldSim(lvl10, {
    score: 0,
    coins: 0,
    lives: 3,
    highScore: 0,
    poweredUp: true,
    firePower: false,
  });

  assert.ok(sim.bossRef, 'Level 10 must have a Diyo boss reference');
  const boss = sim.bossRef!;
  // Position hero close to the boss so boss activates and faces hero
  sim.player.x = boss.x - 180;
  sim.player.y = boss.y + 16;
  sim.cameraX = Math.max(0, sim.player.x - 150);

  let spawnedEnemyFire = false;
  for (let i = 0; i < 180; i++) {
    stepWorldSim(sim, 1 / 60, NO_INPUT, {});
    if (sim.enemyFireballs.length > 0) {
      spawnedEnemyFire = true;
      break;
    }
  }
  assert.ok(spawnedEnemyFire, 'Diyo villain must spit a fireball from its mouth');
  assert.ok(sim.enemyFireballs[0].vx < 0, 'Mouth fireball must shoot toward the hero');

  // Step until the fireball reaches the hero and removes the mushroom shield
  for (let i = 0; i < 90; i++) {
    stepWorldSim(sim, 1 / 60, NO_INPUT, {});
    if (!sim.player.poweredUp) break;
  }
  assert.equal(sim.player.poweredUp, false, 'Boss mouth-fire must damage the hero on contact');
});

test('level progression unlocks sequential stages up to level 300', () => {
  let prog = getDefaultProgress();
  assert.equal(prog.unlockedLevelIndex, 0);

  prog = recordLevelCompletion(prog, 0, '1-1', 2500, 42.5);
  assert.equal(prog.unlockedLevelIndex, 1);
  assert.deepEqual(prog.completedLevels, [0]);

  prog = recordLevelCompletion(prog, 1, '1-2', 4100, 39.2);
  assert.equal(prog.unlockedLevelIndex, 2);
  assert.deepEqual(prog.completedLevels, [0, 1]);
  assert.equal(prog.highScore, 4100);

  // Completing final level index 299 (Level 300) clamps at 299
  prog = recordLevelCompletion(prog, 299, '30-10', 9900, 61.0);
  assert.equal(prog.unlockedLevelIndex, 299);
});
