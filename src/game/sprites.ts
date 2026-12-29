import { HeroAnimState } from './types';

// Locked Hero Palette — NEVER altered across any of the 32 levels or 8 worlds
export const HERO_PALETTE: Record<string, string> = {
  '.': 'transparent',
  R: '#E52521', // Red Cap & Red Shirt
  D: '#B91C1C', // Cap Visor / Dark Red Shadow
  S: '#FDBA74', // Warm Skin Face & Hands
  H: '#5C2B0C', // Hair / Mustache / Brown Shoes
  E: '#111827', // Eyes / Crisp Outline
  B: '#1D4ED8', // Blue Overalls
  N: '#1E3A8A', // Dark Blue Overall Shadow
  Y: '#FACC15', // Gold Overall Buttons
  K: '#3B1A06', // Dark Shoe Sole
};

// Shared 6-row Cap + Face — guaranteed 100% identical ("one face") in EVERY animation frame!
const HERO_HEAD_ROWS = [
  '...RRRRR....',
  '..RRRRRRRRD.',
  '..HHHSSEH...',
  '.HSHSSSHSS..',
  '.HSHHSSSHHH.',
  '..HSSSSSHH..',
];

// Every hero animation frame is strictly 12x16 pixels (rendered crisp 2x => 24x32)
// Identical Red Cap, Face, Red Shirt, Blue Overalls, Brown Shoes, and Height in every state!
export const HERO_SPRITE_MATRICES: Record<HeroAnimState, string[]> = {
  idle: [
    ...HERO_HEAD_ROWS,
    '...RRRRR....',
    '..RRRBYRRR..',
    '.SRRRBBRRRS.',
    '.SSRBBBBBRS.',
    '..BBBBBBBB..',
    '..BBBNBBBB..',
    '..BBB..BBB..',
    '..HHH..HHH..',
    '.KKKK..KKKK.',
    '............',
  ],
  walk1: [
    ...HERO_HEAD_ROWS,
    '...RRRRR....',
    '..RRRBYRRR..',
    '.SRRRBBRRRS.',
    '..RRBBBBBR..',
    '..BBBBBBBB..',
    '..BBBNBBBB..',
    '.BBB....BBB.',
    '.HHH....HHH.',
    'KKKK....KKKK',
    '............',
  ],
  walk2: [
    ...HERO_HEAD_ROWS,
    '...RRRRR....',
    '..RRRBYRRR..',
    '..SRRBBRRS..',
    '..BBBBBBBB..',
    '..BBBNBBBB..',
    '...BB..BB...',
    '...HH..HH...',
    '..KKKK.KKKK.',
    '............',
    '............',
  ],
  walk3: [
    ...HERO_HEAD_ROWS,
    '...RRRRR....',
    '..RRRBYRRR..',
    '..RRRBBRRR..',
    '.SRBBBBBBBS.',
    '..BBBBBBBB..',
    '..BBBNBBBB..',
    '...BBB.BBB..',
    '..HHH...HHH.',
    '.KKKK...KKKK',
    '............',
  ],
  run1: [
    ...HERO_HEAD_ROWS,
    '...RRRRR....',
    '..RRRBYRRRS.',
    '.SRRRBBRRR..',
    '..RRBBBBBR..',
    '..BBBBBBBB..',
    '.BBBBNBBBB..',
    'BBB.....BBB.',
    'HHH.....HHH.',
    'KKK.....KKKK',
    '............',
  ],
  run2: [
    ...HERO_HEAD_ROWS,
    '...RRRRR....',
    '..RRRBYRRR..',
    '.SRRRBBRRRS.',
    '..BBBBBBBB..',
    '..BBBNBBBB..',
    '..BBB.BBB...',
    '..HHH..HHH..',
    '..KKKK.KKKK.',
    '............',
    '............',
  ],
  jump: [
    ...HERO_HEAD_ROWS,
    '...RRRRRRRS.',
    '..RRRBYRRR..',
    '.SRRRBBRR...',
    '..BBBBBBB...',
    '.BBBBBBBB...',
    '.BBBNBBB....',
    '.BBB..BBB...',
    '.HHH...HHH..',
    '.KKK...KKKK.',
    '............',
  ],
  fall: [
    ...HERO_HEAD_ROWS,
    '.SRRRRRRRS..',
    '.SRRRBYRRRS.',
    '..RRBBBBBR..',
    '..BBBBBBBB..',
    '..BBBNBBBB..',
    '..BBB..BBB..',
    '..HHH..HHH..',
    '..KKKK.KKKK.',
    '............',
    '............',
  ],
  land: [
    ...HERO_HEAD_ROWS,
    '...RRRRR....',
    '.SRRRBYRRRS.',
    '.SRRRBBRRRS.',
    '..BBBBBBBB..',
    '..BBBNBBBB..',
    '.BBBB..BBBB.',
    '.HHHH..HHHH.',
    'KKKKK..KKKKK',
    '............',
    '............',
  ],
  powerup: [
    ...HERO_HEAD_ROWS,
    '...RRRRR....',
    '.SRRRBYRRRS.',
    'SSRRRBBRRRSS',
    '..BBBBBBBB..',
    '..BBBNBBBB..',
    '..BBB..BBB..',
    '..HHH..HHH..',
    '.KKKK..KKKK.',
    '............',
    '............',
  ],
  damage: [
    ...HERO_HEAD_ROWS,
    '..SRRRRRRS..',
    '..RRRBYRRR..',
    '..RRBBBBBR..',
    '..BBBBBBBB..',
    '..BBBNBBBB..',
    '..BBB..BBB..',
    '..HHH..HHH..',
    '.KKKK..KKKK.',
    '............',
    '............',
  ],
  throw: [
    ...HERO_HEAD_ROWS,
    '...RRRRRRR..',
    '..RRRBYRRRSS',
    '..RRRBBRRRS.',
    '..BBBBBBBB..',
    '..BBBNBBBB..',
    '..BBB..BBB..',
    '..HHH..HHH..',
    '.KKKK..KKKK.',
    '............',
    '............',
  ],
};

// Offscreen sprite cache for crisp pixel rendering in browser
const spriteCache = new Map<string, HTMLCanvasElement>();

function bakeMatrixToCanvas(
  key: string,
  matrix: string[],
  palette: Record<string, string>,
  scale: number,
  flipX = false
): HTMLCanvasElement {
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const h = matrix.length;
  const w = matrix[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  for (let y = 0; y < h; y++) {
    const row = matrix[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      const color = palette[ch];
      if (!color || color === 'transparent') continue;
      ctx.fillStyle = color;
      const drawX = flipX ? (w - 1 - x) * scale : x * scale;
      ctx.fillRect(drawX, y * scale, scale, scale);
    }
  }
  spriteCache.set(key, canvas);
  return canvas;
}

export function getHeroSprite(state: HeroAnimState, facing: 1 | -1): HTMLCanvasElement {
  const key = `hero_${state}_${facing}`;
  return bakeMatrixToCanvas(key, HERO_SPRITE_MATRICES[state], HERO_PALETTE, 2, facing === -1);
}

// Enemy Sprite Matrices (16x16 rendered at 2x => 32x32)
const WALKER_PALETTE: Record<string, string> = {
  '.': 'transparent',
  B: '#9A4B1C',
  D: '#5C290C',
  C: '#FDE68A',
  W: '#FFFFFF',
  E: '#111827',
};

const WALKER_FRAME_1 = [
  '......BBBB......',
  '....BBBBBBBB....',
  '...BBBBBBBBBB...',
  '..BBBBBBBBBBBB..',
  '.BBBEBBBBBBBEBB.',
  '.BBWEEBBBBEEWBB.',
  '.BBWWEBBBBEEWBB.',
  '.BBBBBBBBBBBBBB.',
  '..BBBBBBBBBBBB..',
  '....CCCCCCCC....',
  '...CCCCCCCCCC...',
  '...CCCCCCCCCC...',
  '..EEEE....DDD...',
  '.EEEEEE...DDDD..',
  '.EEEEEE.........',
  '................',
];

const WALKER_FRAME_2 = [
  '......BBBB......',
  '....BBBBBBBB....',
  '...BBBBBBBBBB...',
  '..BBBBBBBBBBBB..',
  '.BBBEBBBBBBBEBB.',
  '.BBWEEBBBBEEWBB.',
  '.BBWWEBBBBEEWBB.',
  '.BBBBBBBBBBBBBB.',
  '..BBBBBBBBBBBB..',
  '....CCCCCCCC....',
  '...CCCCCCCCCC...',
  '...CCCCCCCCCC...',
  '....DDD..EEEE...',
  '...DDDD..EEEEEE.',
  '.........EEEEEE.',
  '................',
];

const SHELLBACK_PALETTE: Record<string, string> = {
  '.': 'transparent',
  G: '#16A34A',
  L: '#86EFAC',
  D: '#14532D',
  Y: '#FACC15',
  C: '#FEF3C7',
  E: '#111827',
  W: '#FFFFFF',
};

const SHELLBACK_WALK_1 = [
  '.........YYYY...',
  '........YYWEYY..',
  '........YYYYYY..',
  '....GGGG..YY....',
  '..GGLLLLGGGG....',
  '.GLLLLGGGGGGGY..',
  '.GGGGGGGGGGGGY..',
  '.GDDDDDDDDDDDY..',
  '..CCCCCCCCCCC...',
  '..CCC.....CCC...',
  '..YYY.....YYY...',
  '.YYYY.....YYYY..',
  '................',
  '................',
  '................',
  '................',
];

const SHELLBACK_SHELL = [
  '................',
  '................',
  '................',
  '................',
  '....GGGGGGGG....',
  '..GGLLLLLLLLGG..',
  '.GLLGGGGGGGGLLG.',
  '.GGGGDDDDDDGGGG.',
  '.GDDDDDDDDDDDDG.',
  '..CCCCCCCCCCCC..',
  '..EEEEEEEEEEEE..',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const PIRANHA_PALETTE: Record<string, string> = {
  '.': 'transparent',
  R: '#DC2626',
  W: '#FFFFFF',
  G: '#16A34A',
  L: '#4ADE80',
  E: '#111827',
};

const PIRANHA_OPEN = [
  '..RRR......RRR..',
  '.RRWRR....RRWRR.',
  '.RRRRWW..WWRRRR.',
  '.RRRWWWRRWWWRRR.',
  '.RRRRWWWWWWWRRR.',
  '..RRRRWWWWWRRRR.',
  '...RRRRRRRRRRR..',
  '....RRRRRRRRR...',
  '......GGGGG.....',
  '....GGGGGGGGG...',
  '...GGLLGGGGGLL..',
  '......GGGGG.....',
  '......GLLGG.....',
  '......GGGGG.....',
  '......GLLGG.....',
  '......GGGGG.....',
];

const HOPPER_PALETTE: Record<string, string> = {
  '.': 'transparent',
  P: '#9333EA',
  L: '#E9D5FF',
  D: '#581C87',
  Y: '#FACC15',
  W: '#FFFFFF',
  E: '#111827',
};

const HOPPER_FRAME = [
  '..W........W....',
  '.WWW......WWW...',
  '.WWPPPPP..WWW...',
  '..PPPPPPPPPP....',
  '.PPLLLLLLLLPP...',
  '.PPWEEPPPEEWPP..',
  '.PPPEEPPPPEEPP..',
  '.PPPPPPPPPPPPP..',
  '..PDDDDDDDDDP...',
  '...YYYYYYYYY....',
  '..YY......YYY...',
  '.YY........YYY..',
  '................',
  '................',
  '................',
  '................',
];

const GUARDIAN_PALETTE: Record<string, string> = {
  '.': 'transparent',
  G: '#15803D',
  L: '#4ADE80',
  D: '#052E16',
  R: '#EF4444',
  Y: '#FACC15',
  W: '#FFFFFF',
  E: '#111827',
};

const GUARDIAN_FRAME = [
  '.W..........W...',
  '.WW..GGGG..WW...',
  '..WGGGGGGGGW....',
  '..GGGGGGGGGG....',
  '.GGRREEGGEERRG..',
  '.GGGGGGGGGGGGG..',
  '.GGYYYYYYYYYYG..',
  '..GGWWWWWWWWG...',
  '.DDDDGGGGGGDDDD.',
  'DDLLGGGGGGGGLLDD',
  'DDGGGGGGGGGGGGDD',
  '.DDDDDDDDDDDDDD.',
  '..YYYY....YYYY..',
  '..GGGG....GGGG..',
  '.EEEEE....EEEEE.',
  '................',
];

const GUARDIAN_FIRE_FRAME = [
  '.W...YYYY...W...',
  '.WW..GGGG..WW...',
  '..WGGGGGGGGW....',
  '..GGGGGGGGGG....',
  '.GGRREEGGEERRG..',
  '.GGGGGGGGGGGGG..',
  '.GGWWRRRRRRWWG..',
  '.GGWRYYYYYYRWG..',
  '.GGWRYYYYYYRWG..',
  'DDLLRRRRRRRRLLDD',
  'DDGGGGGGGGGGGGDD',
  '.DDDDDDDDDDDDDD.',
  '..YYYY....YYYY..',
  '..GGGG....GGGG..',
  '.EEEEE....EEEEE.',
  '................',
];

// Collectible & Block Sprites (16x16 @ 2x => 32x32)
const MUSHROOM_PALETTE: Record<string, string> = {
  '.': 'transparent',
  R: '#DC2626',
  G: '#16A34A',
  W: '#FFFFFF',
  C: '#FEF3C7',
  E: '#111827',
};

const MUSHROOM_MATRIX = [
  '.....EEEEEE.....',
  '...EERRRRRREE...',
  '..ERRWWWRRWWRRE.',
  '.ERWWWWWRWWWWRE.',
  '.ERRWWWRRRWWWRRE',
  '.ERRRRRRRRRRRRRE',
  'ERRRWWWRRRRWWWRR',
  'ERWWWWWRRRRWWWWR',
  'EEEEEEEEEEEEEEEE',
  '..ECCCCCCCCCCE..',
  '..ECCCECCCECCE..',
  '..ECCCECCCECCE..',
  '..ECCCCCCCCCCE..',
  '...ECCCCCCCCE...',
  '....EEEEEEEE....',
  '................',
];

const ONEUP_MATRIX = MUSHROOM_MATRIX.map((row) => row.replace(/R/g, 'G'));

export function getEnemySprite(
  kind: 'walker' | 'shellback' | 'piranha' | 'hopper' | 'guardian',
  frame: number,
  facing: 1 | -1,
  isShell = false,
  mouthOpen = false
): HTMLCanvasElement {
  if (kind === 'walker') {
    const m = frame % 2 === 0 ? WALKER_FRAME_1 : WALKER_FRAME_2;
    return bakeMatrixToCanvas(`enemy_walker_${frame % 2}`, m, WALKER_PALETTE, 2);
  }
  if (kind === 'shellback') {
    const m = isShell ? SHELLBACK_SHELL : SHELLBACK_WALK_1;
    return bakeMatrixToCanvas(
      `enemy_shell_${isShell ? 's' : 'w'}_${facing}`,
      m,
      SHELLBACK_PALETTE,
      2,
      facing === 1
    );
  }
  if (kind === 'piranha') {
    return bakeMatrixToCanvas(`enemy_piranha`, PIRANHA_OPEN, PIRANHA_PALETTE, 2);
  }
  if (kind === 'hopper') {
    return bakeMatrixToCanvas(`enemy_hopper_${facing}`, HOPPER_FRAME, HOPPER_PALETTE, 2, facing === 1);
  }
  return bakeMatrixToCanvas(
    `enemy_guardian_${mouthOpen ? 'open' : 'idle'}_${facing}`,
    mouthOpen ? GUARDIAN_FIRE_FRAME : GUARDIAN_FRAME,
    GUARDIAN_PALETTE,
    3,
    facing === 1
  );
}

const FIRE_FLOWER_PALETTE: Record<string, string> = {
  '.': 'transparent',
  O: '#F97316',
  Y: '#FACC15',
  W: '#FFFFFF',
  G: '#16A34A',
  L: '#4ADE80',
  E: '#111827',
};

const FIRE_FLOWER_MATRIX = [
  '....EEEEEEEE....',
  '..EEOOOOOOOOEE..',
  '.EOOOYYYYYYOOOE.',
  '.EOYYWWWWWWYYOE.',
  '.EOYWEWWWWEYWOE.',
  '.EOYWEWWWWEYWOE.',
  '.EOYYWWWWWWYYOE.',
  '..EOOYYYYYYOOE..',
  '...EEEEEEEEEE...',
  '.......EE.......',
  '..GGE..EE..EGG..',
  '.GLLGE.EE.EGLLG.',
  '.GLLGGGGGGGGLLG.',
  '..GGGGGGGGGGGG..',
  '....EEEEEEEE....',
  '................',
];

export function getMushroomSprite(isOneUp: boolean): HTMLCanvasElement {
  return bakeMatrixToCanvas(
    isOneUp ? 'item_1up' : 'item_mushroom',
    isOneUp ? ONEUP_MATRIX : MUSHROOM_MATRIX,
    MUSHROOM_PALETTE,
    2
  );
}

export function getFireFlowerSprite(): HTMLCanvasElement {
  return bakeMatrixToCanvas('item_fire_flower', FIRE_FLOWER_MATRIX, FIRE_FLOWER_PALETTE, 2);
}
