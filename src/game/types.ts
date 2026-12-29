export type GameScreenState = 'title' | 'playing' | 'paused' | 'victory' | 'gameover' | 'world_select';

export type HeroAnimState =
  | 'idle'
  | 'walk1'
  | 'walk2'
  | 'walk3'
  | 'run1'
  | 'run2'
  | 'jump'
  | 'fall'
  | 'land'
  | 'powerup'
  | 'damage'
  | 'throw';

export type WorldBiome =
  | 'grassland'
  | 'underground'
  | 'sky'
  | 'castle'
  | 'jungle'
  | 'water'
  | 'snow'
  | 'final';

export interface WorldTheme {
  worldNumber: number;
  name: string;
  biome: WorldBiome;
  skyTop: string;
  skyBottom: string;
  groundMain: string;
  groundDark: string;
  groundHighlight: string;
  brickMain: string;
  brickMortar: string;
  solidMain: string;
  solidLight: string;
  solidDark: string;
  pipeMain: string;
  pipeLight: string;
  pipeDark: string;
  accentColor: string;
  hillColor: string;
  hillShade: string;
  bushColor: string;
  bushShade: string;
  cloudColor: string;
  cloudShade: string;
  hazardColor: string;
  hasWaterTint?: boolean;
  isDarkBg?: boolean;
}

export type TileKind =
  | 'empty'
  | 'ground'
  | 'brick'
  | 'question_coin'
  | 'question_mushroom'
  | 'question_fire'
  | 'question_1up'
  | 'used'
  | 'solid'
  | 'hidden_coin'
  | 'pipe_tl'
  | 'pipe_tr'
  | 'pipe_bl'
  | 'pipe_br'
  | 'bridge'
  | 'spike';

export interface BlockEntity {
  id: number;
  tx: number;
  ty: number;
  kind: TileKind;
  bumpOffset: number;
  bumpVel: number;
  coinsLeft: number;
  revealed: boolean;
}

export interface MovingPlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  speed: number;
  progress: number;
  dir: 1 | -1;
  vx: number;
  vy: number;
}

export type EnemyKind = 'walker' | 'shellback' | 'piranha' | 'hopper' | 'guardian';

export type EnemyState = 'patrol' | 'shell_idle' | 'shell_spin' | 'windup' | 'lunge' | 'ko';

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  state: EnemyState;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  alive: boolean;
  koTimer: number;
  animTimer: number;
  windupTimer: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  onGround: boolean;
  attackMode?: 'leap' | 'fire';
  fireTimer?: number;
}

export type ItemKind = 'coin' | 'mushroom' | 'fire_flower' | 'oneup' | 'pop_coin';

export interface FireballEntity {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  active: boolean;
  life: number;
}

export interface ItemEntity {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  emergeY: number;
  emerging: boolean;
  collected: boolean;
  life: number;
}

export interface DecorationProp {
  kind: 'cloud' | 'hill' | 'bush' | 'tree' | 'crystal' | 'torch' | 'coral' | 'pine' | 'pillar' | 'vine';
  x: number;
  y: number;
  scale: number;
}

export interface SecretWarpPipe {
  entryTx: number;
  entryTy: number;
  bonusCoins: { tx: number; ty: number }[];
  returnTx: number;
  returnTy: number;
}

export interface LevelDefinition {
  id: string; // e.g. '1-1' .. '30-10'
  world: number; // 1..30
  stage: number; // 1..10
  index: number; // 0..299
  name: string;
  theme: WorldTheme;
  widthTiles: number;
  heightTiles: number;
  timeLimit: number;
  spawnTx: number;
  spawnTy: number;
  flagTx: number;
  flagTopTy: number;
  flagBottomTy: number;
  castleTx: number;
  castleTy: number;
  tiles: TileKind[][]; // [ty][tx]
  platforms: Omit<MovingPlatform, 'vx' | 'vy' | 'progress' | 'dir'>[];
  enemies: { kind: EnemyKind; tx: number; ty: number }[];
  coins: { tx: number; ty: number }[];
  decorations: DecorationProp[];
  secretPassage?: {
    entranceTx: number;
    entranceTy: number;
    exitTx: number;
    exitTy: number;
    secretCoins: { tx: number; ty: number }[];
  };
  isBossStage: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  wasOnGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpHeld: boolean;
  poweredUp: boolean;
  firePower: boolean;
  fireThrowTimer: number;
  fireCooldown: number;
  powerAnimTimer: number;
  invulnTimer: number;
  damageTimer: number;
  landTimer: number;
  walkDist: number;
  animState: HeroAnimState;
  scaleX: number;
  scaleY: number;
  dead: boolean;
  deathTimer: number;
  flagSliding: boolean;
  flagY: number;
  castleWalking: boolean;
  stageFinished: boolean;
  inSecretArea: boolean;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface ScorePopup {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  down: boolean;
  run: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  fireJustPressed: boolean;
}

export interface HudSnapshot {
  score: number;
  coins: number;
  worldLabel: string;
  levelName: string;
  levelIndex: number;
  timeLeft: number;
  lives: number;
  poweredUp: boolean;
  firePower: boolean;
  highScore: number;
  biome: WorldBiome;
  isBossStage: boolean;
  bossHp: number;
  bossMaxHp: number;
}

export interface EndRunStats {
  outcome: 'victory' | 'gameover';
  worldLabel: string;
  levelName: string;
  levelIndex: number;
  score: number;
  highScore: number;
  coins: number;
  timeLeft: number;
  clearTime: number;
  livesRemaining: number;
  isFinalVictory: boolean;
}

export interface ProgressSave {
  unlockedLevelIndex: number; // 0..299
  completedLevels: number[];
  highScore: number;
  bestTimes: Record<string, number>;
  muted: boolean;
}
