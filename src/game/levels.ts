import {
  LEVELS_PER_WORLD,
  TILE_SIZE,
  TOTAL_LEVELS,
  VIEW_HEIGHT_TILES,
  WORLD_THEMES,
} from './constants';
import {
  DecorationProp,
  EnemyKind,
  LevelDefinition,
  TileKind,
} from './types';

const BIOME_STAGE_PREFIXES: string[][] = [
  // World theme 1: Green Grassland
  ['Sunny Meadows', 'Clover Ridge', 'Pipe Valley', 'Emerald Hills', 'Bramble Run', 'Acorn Trail', 'Vinewood Pass', 'Timber Cliffs', 'Highland Path'],
  // World theme 2: Underground
  ['Cavern Gate', 'Crystal Tunnels', 'Subterranean Vault', 'Basalt Shaft', 'Echo Mines', 'Gloom Chamber', 'Obsidian Pit', 'Stalagmite Run', 'Deep Core'],
  // World theme 3: Sky Adventure
  ['Cloudtop Trail', 'Zephyr Bridges', 'Nimbus Heights', 'Gale Spires', 'Aether Arch', 'Storm Drift', 'Stratosphere', 'Thunder Ridge', 'Horizon Peak'],
  // World theme 4: Castle
  ['Outer Battlement', 'Molten Moat', 'Iron Ramparts', 'Cinder Hall', 'Ashen Bridge', 'Torture Vault', 'Ember Walk', 'Magma Gate', 'Dread Keep'],
  // World theme 5: Jungle
  ['Emerald Canopy', 'Vine Crossing', 'Ancient Totem', 'Fern Gorge', 'Serpent Trail', 'Mossy Ruins', 'Wildwood Leap', 'Canopy Abyss', 'Temple Gate'],
  // World theme 6: Water World
  ['Coral Shallows', 'Sunken Reef', 'Tidal Trenches', 'Kelp Maze', 'Riptide Path', 'Abyssal Cave', 'Pearl Drop', 'Vortex Wall', 'Deep Trench'],
  // World theme 7: Snow World
  ['Frostbite Foothills', 'Glacier Bridges', 'Blizzard Peaks', 'Icicle Pass', 'Frozen Shelf', 'Avalanche Run', 'Polar Ridge', 'Whiteout Gap', 'Glacier Gate'],
  // World theme 8: Final Kingdom
  ['Twilight March', 'Obsidian Gauntlet', 'Royal Approaches', 'Shadow Causeway', 'Phantom Spires', 'Eclipse Bridge', 'Sovereign Wall', 'Blood Moon', 'Inner Sanctum'],
];

const DIYO_BOSS_NAMES: string[] = [
  'Diyo Flame Keep',
  'Diyo Cavern Lair',
  'Diyo Sky Citadel',
  'Diyo Magma Throne',
  'Diyo Jungle Temple',
  'Diyo Abyss Fortress',
  'Diyo Ice Spire',
  'Diyo Final Throne',
];

export interface LevelSummary {
  id: string;
  levelNumber: number; // 1..300
  world: number; // 1..30
  stage: number; // 1..10
  index: number; // 0..299
  name: string;
  isBossStage: boolean;
  themeColor: string;
  worldName: string;
}

function getLevelName(world: number, stage: number): string {
  const themeIdx = (world - 1) % WORLD_THEMES.length;
  const levelNumber = (world - 1) * LEVELS_PER_WORLD + stage;
  if (levelNumber === 1) return 'Sunny Meadows (Easy)';
  if (stage === LEVELS_PER_WORLD) {
    return `${DIYO_BOSS_NAMES[themeIdx]} · L${levelNumber}`;
  }
  const pool = BIOME_STAGE_PREFIXES[themeIdx];
  const base = pool[(stage - 1) % pool.length];
  return `${base} · L${levelNumber}`;
}

// Deterministic PRNG per level index so every one of the 300 levels is consistent and reproducible
function createRng(seed: number) {
  let s = (seed + 1) * 2654435761;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeEmptyGrid(w: number, h: number): TileKind[][] {
  return Array.from({ length: h }, () => Array<TileKind>(w).fill('empty'));
}

function fillGroundColumn(tiles: TileKind[][], tx: number, topTy: number) {
  for (let ty = topTy; ty < VIEW_HEIGHT_TILES; ty++) {
    tiles[ty][tx] = 'ground';
  }
}

function placePipe(
  tiles: TileKind[][],
  tx: number,
  groundTy: number,
  height: number
) {
  const topTy = groundTy - height;
  if (topTy < 2 || tx + 1 >= tiles[0].length) return;
  tiles[topTy][tx] = 'pipe_tl';
  tiles[topTy][tx + 1] = 'pipe_tr';
  for (let ty = topTy + 1; ty < groundTy; ty++) {
    tiles[ty][tx] = 'pipe_bl';
    tiles[ty][tx + 1] = 'pipe_br';
  }
}

function placeStaircase(
  tiles: TileKind[][],
  startTx: number,
  groundTy: number,
  height: number,
  ascending = true
) {
  for (let i = 0; i < height; i++) {
    const colHeight = ascending ? i + 1 : height - i;
    const tx = startTx + i;
    if (tx >= tiles[0].length) break;
    for (let h = 1; h <= colHeight; h++) {
      const ty = groundTy - h;
      if (ty >= 0) tiles[ty][tx] = 'solid';
    }
  }
}

function buildWorld1Stage1(): LevelDefinition {
  const world = 1;
  const stage = 1;
  const index = 0;
  const theme = WORLD_THEMES[0];
  const widthTiles = 128;
  const heightTiles = VIEW_HEIGHT_TILES;
  const tiles = makeEmptyGrid(widthTiles, heightTiles);
  const enemies: { kind: EnemyKind; tx: number; ty: number }[] = [];
  const coins: { tx: number; ty: number }[] = [];
  const platforms: LevelDefinition['platforms'] = [];
  const decorations: DecorationProp[] = [];

  const groundTy = 13;
  // Ground with 2 classic manageable gaps
  for (let tx = 0; tx < widthTiles; tx++) {
    const inGap1 = tx >= 48 && tx <= 49;
    const inGap2 = tx >= 82 && tx <= 84;
    if (!inGap1 && !inGap2) {
      fillGroundColumn(tiles, tx, groundTy);
    }
  }

  // Opening iconic ? block & brick/mushroom formation (echoing the uploaded screenshots)
  tiles[9][14] = 'question_coin';
  tiles[9][18] = 'brick';
  tiles[9][19] = 'question_mushroom';
  tiles[9][20] = 'brick';
  tiles[9][21] = 'question_coin';
  tiles[9][22] = 'brick';
  tiles[5][20] = 'question_fire';
  // Secret hidden 1-UP block above pipe zone
  tiles[8][34] = 'question_1up';

  // Iconic green pipes
  placePipe(tiles, 26, groundTy, 2);
  placePipe(tiles, 36, groundTy, 3);
  placePipe(tiles, 44, groundTy, 4); // Secret warp pipe entrance!
  placePipe(tiles, 64, groundTy, 3);
  placePipe(tiles, 92, groundTy, 2);

  // Mid-level platforms and brick rows
  tiles[9][54] = 'brick';
  tiles[9][55] = 'question_fire';
  tiles[9][56] = 'brick';
  tiles[5][57] = 'brick';
  tiles[5][58] = 'brick';
  tiles[5][59] = 'brick';
  tiles[5][60] = 'question_mushroom';
  for (let i = 0; i < 4; i++) coins.push({ tx: 57 + i, ty: 4 });

  // Moving platform over Gap 2 / high coin route
  platforms.push({
    id: 1,
    x: 74 * TILE_SIZE,
    y: 9 * TILE_SIZE,
    w: 3 * TILE_SIZE,
    h: 16,
    startX: 72 * TILE_SIZE,
    startY: 9 * TILE_SIZE,
    endX: 79 * TILE_SIZE,
    endY: 9 * TILE_SIZE,
    speed: 65,
  });
  coins.push({ tx: 75, ty: 7 }, { tx: 76, ty: 7 }, { tx: 77, ty: 7 });

  // Second brick + question cluster
  tiles[9][87] = 'brick';
  tiles[9][88] = 'brick';
  tiles[9][89] = 'question_coin';
  tiles[9][90] = 'brick';
  coins.push({ tx: 82, ty: 9 }, { tx: 83, ty: 9 }, { tx: 84, ty: 9 });

  // Classic ascending & descending staircases
  placeStaircase(tiles, 70, groundTy, 3, true);
  placeStaircase(tiles, 98, groundTy, 4, true);
  placeStaircase(tiles, 102, groundTy, 4, false);

  // Final staircase before flagpole
  placeStaircase(tiles, 108, groundTy, 5, true);

  // Flagpole & Castle
  const flagTx = 117;
  const flagTopTy = 4;
  const flagBottomTy = 12;
  tiles[flagBottomTy][flagTx] = 'solid';

  const castleTx = 121;
  const castleTy = groundTy;

  // Enemies
  enemies.push(
    { kind: 'walker', tx: 20, ty: 12 },
    { kind: 'walker', tx: 32, ty: 12 },
    { kind: 'walker', tx: 41, ty: 12 },
    { kind: 'shellback', tx: 58, ty: 12 },
    { kind: 'walker', tx: 60, ty: 12 },
    { kind: 'piranha', tx: 64, ty: 10 },
    { kind: 'walker', tx: 88, ty: 12 },
    { kind: 'shellback', tx: 95, ty: 12 }
  );

  // Decorations (Clouds, Hills, Bushes matching screenshot style)
  for (let tx = 4; tx < widthTiles - 10; tx += 14) {
    decorations.push({ kind: 'hill', x: tx * TILE_SIZE, y: groundTy * TILE_SIZE, scale: 1 });
    decorations.push({ kind: 'cloud', x: (tx + 3) * TILE_SIZE, y: (2 + (tx % 3)) * TILE_SIZE, scale: 1 });
    decorations.push({ kind: 'bush', x: (tx + 8) * TILE_SIZE, y: groundTy * TILE_SIZE, scale: 1 });
  }

  return {
    id: `${world}-${stage}`,
    world,
    stage,
    index,
    name: getLevelName(1, 1),
    theme,
    widthTiles,
    heightTiles,
    timeLimit: 400,
    spawnTx: 3,
    spawnTy: 11,
    flagTx,
    flagTopTy,
    flagBottomTy,
    castleTx,
    castleTy,
    tiles,
    platforms,
    enemies,
    coins,
    decorations,
    secretPassage: {
      entranceTx: 44,
      entranceTy: 9,
      exitTx: 64,
      exitTy: 8,
      secretCoins: [
        { tx: 44, ty: 6 },
        { tx: 45, ty: 6 },
        { tx: 46, ty: 6 },
        { tx: 47, ty: 6 },
      ],
    },
    isBossStage: false,
  };
}

function buildGeneratedLevel(world: number, stage: number): LevelDefinition {
  const index = (world - 1) * LEVELS_PER_WORLD + (stage - 1);
  if (index === 0) {
    return buildWorld1Stage1();
  }

  const levelNumber = index + 1; // 2..300
  const difficulty = Math.min(1, index / 180); // Starts difficult right from Level 2 and scales to Level 300
  const theme = WORLD_THEMES[(world - 1) % WORLD_THEMES.length];
  const rng = createRng(index * 97 + world * 13 + stage);
  const isBossStage = levelNumber % 10 === 0;
  const widthTiles = 122 + Math.floor(difficulty * 46) + (isBossStage ? 14 : 0);
  const heightTiles = VIEW_HEIGHT_TILES;
  const tiles = makeEmptyGrid(widthTiles, heightTiles);
  const enemies: { kind: EnemyKind; tx: number; ty: number }[] = [];
  const coins: { tx: number; ty: number }[] = [];
  const platforms: LevelDefinition['platforms'] = [];
  const decorations: DecorationProp[] = [];

  const baseGroundTy = theme.biome === 'sky' ? 14 : 13;
  const isCavernOrCastle =
    theme.biome === 'underground' || theme.biome === 'castle' || theme.biome === 'final';

  // Safe starting plaza (tiles 0..11)
  for (let tx = 0; tx < 12; tx++) {
    fillGroundColumn(tiles, tx, baseGroundTy);
  }

  // Optional ceiling in Underground / Castle / Final Kingdom
  if (isCavernOrCastle) {
    for (let tx = 0; tx < widthTiles - 16; tx++) {
      tiles[0][tx] = 'solid';
      if (theme.biome === 'underground' && tx > 10 && tx % 9 < 5) {
        tiles[1][tx] = 'brick';
      }
    }
  }

  // Construct modular chunks from tx = 12 to widthTiles - 22
  let cursor = 12;
  let platformId = 1;
  let currentGroundTy = baseGroundTy;
  let secretPassage: LevelDefinition['secretPassage'] | undefined;

  while (cursor < widthTiles - 26) {
    const roll = rng();

    if (theme.biome === 'sky' && roll < 0.42) {
      // Sky moving platform bridge or aerial cloud islands
      const span = 5 + Math.floor(rng() * 3); // 5..7 tiles wide gap with moving platform
      const platY = 9 + Math.floor(rng() * 3); // ty 9..11
      platforms.push({
        id: platformId++,
        x: (cursor + 1) * TILE_SIZE,
        y: platY * TILE_SIZE,
        w: 3 * TILE_SIZE,
        h: 16,
        startX: cursor * TILE_SIZE,
        startY: platY * TILE_SIZE,
        endX: (cursor + span - 2) * TILE_SIZE,
        endY: platY * TILE_SIZE,
        speed: 75 + Math.floor(difficulty * 70),
      });
      for (let c = 1; c < span - 1; c++) {
        coins.push({ tx: cursor + c, ty: platY - 2 });
      }
      cursor += span;
      // Landing island
      const islandW = 5 + Math.floor(rng() * 4);
      const islandTy = 11 + Math.floor(rng() * 3);
      for (let i = 0; i < islandW; i++) {
        fillGroundColumn(tiles, cursor + i, islandTy);
      }
      if (islandW >= 5) {
        tiles[islandTy - 4][cursor + 2] = rng() < 0.4 ? 'question_mushroom' : 'question_coin';
      }
      if (rng() < 0.7) {
        enemies.push({
          kind: rng() < 0.5 ? 'hopper' : 'shellback',
          tx: cursor + 2,
          ty: islandTy - 1,
        });
      }
      cursor += islandW;
      continue;
    }

    if (roll < 0.28) {
      // Difficult gaps (3 tiles commonly from Level 2+, 4 tiles with moving platform)
      const gapW = rng() < 0.35 + difficulty * 0.35 ? 4 : 3;
      if (gapW === 4) {
        platforms.push({
          id: platformId++,
          x: (cursor + 1) * TILE_SIZE,
          y: (currentGroundTy - 1) * TILE_SIZE,
          w: 2 * TILE_SIZE,
          h: 16,
          startX: cursor * TILE_SIZE,
          startY: (currentGroundTy - 1) * TILE_SIZE,
          endX: (cursor + 2) * TILE_SIZE,
          endY: (currentGroundTy - 1) * TILE_SIZE,
          speed: 75 + Math.floor(difficulty * 65),
        });
      }
      // Coin arc over gap
      for (let i = 0; i < gapW; i++) {
        coins.push({ tx: cursor + i, ty: currentGroundTy - 3 });
      }
      cursor += gapW;
      // Guaranteed solid landing segment
      const landW = 5 + Math.floor(rng() * 3);
      currentGroundTy = Math.max(11, Math.min(13, baseGroundTy - (rng() < 0.3 ? 1 : 0)));
      for (let i = 0; i < landW; i++) {
        fillGroundColumn(tiles, cursor + i, currentGroundTy);
      }
      cursor += landW;
    } else if (roll < 0.50) {
      // Pipe segment (with optional piranha or secret bonus pipe!)
      const segW = 8;
      for (let i = 0; i < segW; i++) {
        fillGroundColumn(tiles, cursor + i, currentGroundTy);
      }
      const pipeH = 2 + Math.floor(rng() * 2); // 2 or 3 tiles tall
      placePipe(tiles, cursor + 3, currentGroundTy, pipeH);

      if (!secretPassage && cursor > 28 && cursor < widthTiles - 45) {
        secretPassage = {
          entranceTx: cursor + 3,
          entranceTy: currentGroundTy - pipeH,
          exitTx: cursor + 12,
          exitTy: currentGroundTy - 4,
          secretCoins: [
            { tx: cursor + 3, ty: currentGroundTy - pipeH - 3 },
            { tx: cursor + 4, ty: currentGroundTy - pipeH - 3 },
            { tx: cursor + 5, ty: currentGroundTy - pipeH - 3 },
          ],
        };
      } else {
        // Difficult levels (2-300) actively guard pipes with piranha ambushers
        enemies.push({
          kind: 'piranha',
          tx: cursor + 3,
          ty: currentGroundTy - pipeH,
        });
      }

      if (rng() < 0.8 + difficulty * 0.18) {
        enemies.push({
          kind: rng() < 0.45 ? 'walker' : rng() < 0.78 ? 'shellback' : 'hopper',
          tx: cursor + 6,
          ty: currentGroundTy - 1,
        });
      }
      cursor += segW;
    } else if (roll < 0.78) {
      // Question & Brick block structure (multi-tier platforming + hidden blocks)
      const segW = 9;
      for (let i = 0; i < segW; i++) {
        fillGroundColumn(tiles, cursor + i, currentGroundTy);
      }
      const rowY = currentGroundTy - 4;
      tiles[rowY][cursor + 2] = 'brick';
      const qRoll = rng();
      tiles[rowY][cursor + 3] =
        qRoll < 0.25 ? 'question_fire' : qRoll < 0.55 ? 'question_mushroom' : 'question_coin';
      tiles[rowY][cursor + 4] = 'brick';
      tiles[rowY][cursor + 5] = 'question_coin';
      tiles[rowY][cursor + 6] = 'brick';

      // Upper tier on select segments
      if (rng() < 0.55) {
        const highY = rowY - 4;
        if (highY >= 3) {
          tiles[highY][cursor + 3] = 'brick';
          tiles[highY][cursor + 4] = rng() < 0.25 ? 'question_1up' : 'question_coin';
          tiles[highY][cursor + 5] = 'brick';
          coins.push({ tx: cursor + 4, ty: highY - 1 });
        }
      } else {
        // Hidden coin block
        tiles[rowY][cursor + 7] = 'hidden_coin';
      }

      enemies.push({
        kind: rng() < 0.35 + difficulty * 0.25 ? 'hopper' : 'walker',
        tx: cursor + 4,
        ty: currentGroundTy - 1,
      });
      if (rng() < 0.55 + difficulty * 0.4) {
        enemies.push({
          kind: rng() < 0.6 ? 'shellback' : 'hopper',
          tx: cursor + 7,
          ty: currentGroundTy - 1,
        });
      }
      cursor += segW;
    } else {
      // Staircase / Vertical moving platform / Hazard bridge
      const segW = 10;
      for (let i = 0; i < segW; i++) {
        fillGroundColumn(tiles, cursor + i, currentGroundTy);
      }
      if ((isCavernOrCastle || rng() < 0.35 + difficulty * 0.35) && rng() < 0.75) {
        // Spike hazard pit with elevated bridge
        tiles[currentGroundTy - 1][cursor + 3] = 'spike';
        tiles[currentGroundTy - 1][cursor + 4] = 'spike';
        if (difficulty > 0.3) tiles[currentGroundTy - 1][cursor + 5] = 'spike';
        tiles[currentGroundTy - 3][cursor + 2] = 'bridge';
        tiles[currentGroundTy - 3][cursor + 3] = 'bridge';
        tiles[currentGroundTy - 3][cursor + 4] = 'bridge';
        tiles[currentGroundTy - 3][cursor + 5] = 'bridge';
        coins.push(
          { tx: cursor + 3, ty: currentGroundTy - 4 },
          { tx: cursor + 4, ty: currentGroundTy - 4 }
        );
      } else {
        placeStaircase(tiles, cursor + 2, currentGroundTy, 3, true);
        if (rng() < 0.65) {
          platforms.push({
            id: platformId++,
            x: (cursor + 6) * TILE_SIZE,
            y: (currentGroundTy - 4) * TILE_SIZE,
            w: 3 * TILE_SIZE,
            h: 16,
            startX: (cursor + 6) * TILE_SIZE,
            startY: (currentGroundTy - 6) * TILE_SIZE,
            endX: (cursor + 6) * TILE_SIZE,
            endY: (currentGroundTy - 2) * TILE_SIZE,
            speed: 70 + Math.floor(difficulty * 65),
          });
        }
        enemies.push({
          kind: rng() < 0.45 ? 'shellback' : 'hopper',
          tx: cursor + 7,
          ty: currentGroundTy - 1,
        });
      }
      cursor += segW;
    }
  }

  // Final stretch: fill ground from cursor to end
  for (let tx = cursor; tx < widthTiles; tx++) {
    fillGroundColumn(tiles, tx, baseGroundTy);
  }

  if (isBossStage) {
    // Open Diyo Villain Boss Arena every 10th level (10, 20, 30, ..., 300)
    const arenaStart = widthTiles - 28;
    // Clear any ceiling over the boss arena so player can easily leap over Diyo's mouth-fire!
    for (let tx = arenaStart; tx < widthTiles - 12; tx++) {
      if (tiles[0][tx] === 'solid') tiles[0][tx] = 'empty';
      if (tiles[1][tx] === 'brick') tiles[1][tx] = 'empty';
    }
    tiles[baseGroundTy - 4][arenaStart + 2] = 'question_fire';
    tiles[baseGroundTy - 4][arenaStart + 5] = 'brick';
    tiles[baseGroundTy - 4][arenaStart + 6] = 'brick';
    enemies.push({
      kind: 'guardian',
      tx: arenaStart + 11,
      ty: baseGroundTy - 2,
    });
  } else {
    // Classic approach staircase before flagpole
    placeStaircase(tiles, widthTiles - 19, baseGroundTy, 5, true);
  }

  const flagTx = widthTiles - 11;
  const flagTopTy = 4;
  const flagBottomTy = baseGroundTy - 1;
  tiles[flagBottomTy][flagTx] = 'solid';

  const castleTx = widthTiles - 7;
  const castleTy = baseGroundTy;

  // World-themed decorations
  const decoStep = 12;
  for (let tx = 4; tx < widthTiles - 12; tx += decoStep) {
    if (theme.biome === 'grassland' || theme.biome === 'snow') {
      decorations.push({
        kind: theme.biome === 'snow' ? 'pine' : 'hill',
        x: tx * TILE_SIZE,
        y: baseGroundTy * TILE_SIZE,
        scale: 1,
      });
      decorations.push({
        kind: 'cloud',
        x: (tx + 4) * TILE_SIZE,
        y: (2 + (tx % 3)) * TILE_SIZE,
        scale: 1,
      });
      decorations.push({
        kind: 'bush',
        x: (tx + 7) * TILE_SIZE,
        y: baseGroundTy * TILE_SIZE,
        scale: 1,
      });
    } else if (theme.biome === 'underground') {
      decorations.push({ kind: 'crystal', x: tx * TILE_SIZE, y: baseGroundTy * TILE_SIZE, scale: 1 });
      decorations.push({ kind: 'pillar', x: (tx + 6) * TILE_SIZE, y: baseGroundTy * TILE_SIZE, scale: 1 });
    } else if (theme.biome === 'sky') {
      decorations.push({ kind: 'cloud', x: tx * TILE_SIZE, y: (2 + (tx % 4)) * TILE_SIZE, scale: 1.2 });
      decorations.push({ kind: 'cloud', x: (tx + 5) * TILE_SIZE, y: (7 + (tx % 3)) * TILE_SIZE, scale: 0.9 });
    } else if (theme.biome === 'castle' || theme.biome === 'final') {
      decorations.push({ kind: 'torch', x: tx * TILE_SIZE, y: (baseGroundTy - 3) * TILE_SIZE, scale: 1 });
      decorations.push({ kind: 'pillar', x: (tx + 5) * TILE_SIZE, y: baseGroundTy * TILE_SIZE, scale: 1 });
    } else if (theme.biome === 'jungle') {
      decorations.push({ kind: 'tree', x: tx * TILE_SIZE, y: baseGroundTy * TILE_SIZE, scale: 1 });
      decorations.push({ kind: 'vine', x: (tx + 5) * TILE_SIZE, y: 0, scale: 1 });
      decorations.push({ kind: 'bush', x: (tx + 7) * TILE_SIZE, y: baseGroundTy * TILE_SIZE, scale: 1 });
    } else if (theme.biome === 'water') {
      decorations.push({ kind: 'coral', x: tx * TILE_SIZE, y: baseGroundTy * TILE_SIZE, scale: 1 });
      decorations.push({ kind: 'bush', x: (tx + 6) * TILE_SIZE, y: baseGroundTy * TILE_SIZE, scale: 1 });
    }
  }

  return {
    id: `${world}-${stage}`,
    world,
    stage,
    index,
    name: getLevelName(world, stage),
    theme,
    widthTiles,
    heightTiles,
    timeLimit: Math.max(240, 360 - Math.floor(difficulty * 90)),
    spawnTx: 3,
    spawnTy: baseGroundTy - 2,
    flagTx,
    flagTopTy,
    flagBottomTy,
    castleTx,
    castleTy,
    tiles,
    platforms,
    enemies,
    coins,
    decorations,
    secretPassage,
    isBossStage,
  };
}

const levelCache = new Map<number, LevelDefinition>();
let cachedSummaries: LevelSummary[] | null = null;

export function getLevelSummaries(): LevelSummary[] {
  if (cachedSummaries) return cachedSummaries;
  const list: LevelSummary[] = [];
  for (let i = 0; i < TOTAL_LEVELS; i++) {
    const world = Math.floor(i / LEVELS_PER_WORLD) + 1;
    const stage = (i % LEVELS_PER_WORLD) + 1;
    const theme = WORLD_THEMES[(world - 1) % WORLD_THEMES.length];
    list.push({
      id: `${world}-${stage}`,
      levelNumber: i + 1,
      world,
      stage,
      index: i,
      name: getLevelName(world, stage),
      isBossStage: (i + 1) % 10 === 0,
      themeColor: theme.skyTop,
      worldName: theme.name,
    });
  }
  cachedSummaries = list;
  return list;
}

export function getLevelByIndex(index: number): LevelDefinition {
  const safe = Math.max(0, Math.min(TOTAL_LEVELS - 1, index));
  const cached = levelCache.get(safe);
  if (cached) return cached;
  const world = Math.floor(safe / LEVELS_PER_WORLD) + 1;
  const stage = (safe % LEVELS_PER_WORLD) + 1;
  const built = buildGeneratedLevel(world, stage);
  levelCache.set(safe, built);
  return built;
}

export function getAllLevels(): LevelDefinition[] {
  const list: LevelDefinition[] = [];
  for (let i = 0; i < TOTAL_LEVELS; i++) {
    list.push(getLevelByIndex(i));
  }
  return list;
}

export function validateLevelCompleteness(level: LevelDefinition): { valid: boolean; reason?: string } {
  if (level.spawnTx < 0 || level.spawnTx >= level.widthTiles) {
    return { valid: false, reason: 'Invalid spawnX' };
  }
  if (level.flagTx <= level.spawnTx || level.flagTx >= level.castleTx) {
    return { valid: false, reason: 'Invalid flagpole/castle order' };
  }
  // Ensure spawn tile is empty and has solid ground underneath
  const spawnTile = level.tiles[level.spawnTy]?.[level.spawnTx];
  if (spawnTile !== 'empty') {
    return { valid: false, reason: `Spawn tile occupied in ${level.id}` };
  }
  let hasGroundUnderSpawn = false;
  for (let ty = level.spawnTy + 1; ty < level.heightTiles; ty++) {
    if (level.tiles[ty][level.spawnTx] === 'ground') {
      hasGroundUnderSpawn = true;
      break;
    }
  }
  if (!hasGroundUnderSpawn) {
    return { valid: false, reason: `No ground below spawn in ${level.id}` };
  }
  // Ensure no impossible unbridged gap > 6 tiles without a moving platform
  let consecutiveGap = 0;
  for (let tx = 0; tx < level.widthTiles; tx++) {
    let hasSolidInCol = false;
    for (let ty = 3; ty < level.heightTiles; ty++) {
      if (level.tiles[ty][tx] !== 'empty' && level.tiles[ty][tx] !== 'spike') {
        hasSolidInCol = true;
        break;
      }
    }
    if (!hasSolidInCol) {
      const coveredByPlatform = level.platforms.some(
        (p) => tx * TILE_SIZE >= Math.min(p.startX, p.endX) - 48 &&
               tx * TILE_SIZE <= Math.max(p.startX, p.endX) + p.w + 48
      );
      if (!coveredByPlatform) {
        consecutiveGap++;
        if (consecutiveGap > 5) {
          return { valid: false, reason: `Gap too wide at tx=${tx} in ${level.id}` };
        }
      } else {
        consecutiveGap = 0;
      }
    } else {
      consecutiveGap = 0;
    }
  }
  return { valid: true };
}
