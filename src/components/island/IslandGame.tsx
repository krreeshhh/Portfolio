'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import {
  ABOUT_SPOT,
  CONTACT_SPOT,
  ISLAND_SPOTS,
  SITE_PROFILE,
  type Spot,
} from '@/data/island-spots';
import './island.css';

// ---------------------------------------------------------------------------
// World & Geometry Constants (from module 52418)
// ---------------------------------------------------------------------------

const SEED = 861204;
const GRAPH_COLS = 220;
const GRAPH_ROWS = 34;
const TILE = 64;
const WEEKS = 53;
const DAYS = 7;
const GH_PAD_X = 4;
const GH_PAD_Y = 3;
const GH_CELL_TILES = 4;
const ELEV_COMMITS = 10;
const HOUSE_COMMITS = 12;
const PALACE_COMMITS = 20;

const ELEV_GROUND = 0;
const ELEV_PLATEAU = 1;
const ELEV_CLIFF = 2;
const ELEV_STAIR = 3;

const CARDINAL_DIRS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const TREE_SOLID: Record<string, number> = {
  treePine: 0.3,
  treeOak: 0.32,
  treeRound: 0.28,
  treeBushy: 0.3,
};

function hash2d(x: number, y: number, salt: number): number {
  let d = (Math.imul(x + 13, 0x165667b1) + Math.imul(y + 29, 0x27d4eb2f) + salt + SEED) | 0;
  d = Math.imul(d ^ (d >>> 13), 0x4bf19f61);
  return ((d ^ (d >>> 16)) >>> 0) / 0x100000000;
}

function lcg(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (Math.imul(s, 1664525) + 0x3c6ef35f) | 0;
    return ((s >>> 8) & 0xffffff) / 0x1000000;
  };
}

interface BuildingFootprint {
  x: number;
  y: number;
  hw: number;
  hh: number;
}

function buildingBox(b: BuildingFootprint) {
  return { cx: b.x, cy: b.y - 0.35 * b.hh, hw: b.hw, hh: b.hh };
}

function insideBuilding(b: BuildingFootprint, x: number, y: number): boolean {
  const box = buildingBox(b);
  return Math.abs(x - box.cx) < box.hw && Math.abs(y - box.cy) < box.hh;
}

function distToBuilding(b: BuildingFootprint, x: number, y: number): number {
  const box = buildingBox(b);
  return Math.hypot(
    Math.max(0, Math.abs(x - box.cx) - box.hw),
    Math.max(0, Math.abs(y - box.cy) - box.hh)
  );
}

// ---------------------------------------------------------------------------
// Sprite Definitions
// ---------------------------------------------------------------------------

interface SpriteSpec {
  src: string;
  pitch: number;
  height: number;
  frames: number;
  anchorY: number;
  fps: number;
  row: number;
}

const sp = (
  name: string,
  pitch: number,
  height: number,
  frames: number,
  anchorY: number,
  fps = 8,
  row = 0
): SpriteSpec => ({
  src: `/sprites/${name}.png`,
  pitch,
  height,
  frames,
  anchorY,
  fps,
  row,
});

const TILESET = sp('tileset-1', 64, 64, 1, 64);

const PROPS_SPRITES: Record<string, SpriteSpec> = {
  waterBg: sp('water-bg', 64, 64, 1, 0),
  shadow: sp('shadow', 192, 192, 1, 0),
  treePine: sp('tree-pine', 192, 256, 8, 16, 2),
  treeOak: sp('tree-oak', 192, 256, 8, 8, 2),
  treeRound: sp('tree-round', 192, 192, 8, 23, 2),
  treeBushy: sp('tree-bushy', 192, 192, 8, 25, 2),
  bush1: sp('bush-1', 128, 128, 8, 50, 2.5),
  bush2: sp('bush-2', 128, 128, 8, 53, 2.5),
  bush3: sp('bush-3', 128, 128, 8, 45, 2.5),
  bush4: sp('bush-4', 128, 128, 8, 50, 2.5),
  rock1: sp('rock-1', 64, 64, 1, 14),
  rock2: sp('rock-2', 64, 64, 1, 12),
  rock3: sp('rock-3', 64, 64, 1, 13),
  rock4: sp('rock-4', 64, 64, 1, 9),
  gold1: sp('gold-1', 128, 128, 1, 50),
  gold2: sp('gold-2', 128, 128, 1, 54),
  gold3: sp('gold-3', 128, 128, 1, 41),
  gold4: sp('gold-4', 128, 128, 1, 43),
  gold5: sp('gold-5', 128, 128, 1, 29),
  gold6: sp('gold-6', 128, 128, 1, 31),
  goldNode: sp('gold-node', 128, 128, 1, 54),
  sheepIdle: sp('sheep-idle', 128, 128, 6, 45, 6),
  sheepMove: sp('sheep-move', 128, 128, 4, 45, 8),
  sheepGraze: sp('sheep-graze', 128, 128, 12, 45, 6),
};

const UI_SPRITES = {
  hammer: sp('ui-hammer', 64, 64, 1, 0),
  gold: sp('ui-gold', 64, 64, 1, 0),
  ribbon: sp('ui-ribbon', 320, 640, 1, 0),
};

const CLOUDS = [
  sp('cloud-1', 576, 256, 1, 0),
  sp('cloud-2', 576, 256, 1, 0),
  sp('cloud-3', 576, 256, 1, 0),
];

type Team = 'blue' | 'red' | 'black';

const mkWarrior = (color: string, anchorY: number) => ({
  idle: sp(`warrior-idle-${color}`, 192, 192, 8, anchorY, 8),
  run: sp(`warrior-run-${color}`, 192, 192, 6, anchorY, 12),
  attack: sp(`warrior-atk1-${color}`, 192, 192, 4, anchorY, 12),
});

const WARRIOR_SPRITES: Record<'blue' | 'red' | 'black' | 'yellow', ReturnType<typeof mkWarrior>> = {
  blue: mkWarrior('blue', 56),
  red: mkWarrior('red', 56),
  black: mkWarrior('black', 56),
  yellow: mkWarrior('yellow', 56),
};

const LANCER_BLUE = {
  idle: sp('lancer-idle-blue', 320, 320, 12, 122, 8),
  run: sp('lancer-run-blue', 320, 320, 6, 120, 12),
  attack: sp('lancer-atk-blue', 320, 320, 3, 122, 10),
};

const ARROW_SPRITE = sp('arrow', 64, 64, 1, 32);

const mkTorch = (sheet: string) => ({
  idle: sp(sheet, 192, 192, 7, 60, 8, 0),
  run: sp(sheet, 192, 192, 6, 60, 12, 1),
  side: sp(sheet, 192, 192, 6, 60, 14, 2),
  down: sp(sheet, 192, 192, 6, 60, 14, 3),
  up: sp(sheet, 192, 192, 6, 60, 14, 4),
});

const TORCH_RED = mkTorch('goblin-torch-red');
const TORCH_YELLOW = mkTorch('goblin-torch-yellow');

const TNT_GOBLIN = {
  idle: sp('goblin-tnt-red', 192, 192, 6, 58, 8, 0),
  run: sp('goblin-tnt-red', 192, 192, 6, 58, 12, 1),
  throw: sp('goblin-tnt-red', 192, 192, 7, 58, 12, 2),
};

const KEG_SPRITES = {
  hidden: sp('goblin-barrel-red', 128, 128, 1, 29, 1, 0),
  pop: sp('goblin-barrel-red', 128, 128, 6, 29, 12, 1),
  peek: sp('goblin-barrel-red', 128, 128, 1, 29, 1, 2),
  hide: sp('goblin-barrel-red', 128, 128, 6, 29, 12, 3),
  run: sp('goblin-barrel-red', 128, 128, 3, 29, 10, 4),
  lit: sp('goblin-barrel-red', 128, 128, 3, 29, 14, 5),
};

const DYNAMITE_SPRITE = sp('dynamite', 64, 64, 6, 32, 12);

const LANCER_DIRS = ['right', 'downright', 'down', 'upright', 'up'] as const;
type LancerDir = (typeof LANCER_DIRS)[number];

const LANCER_BLACK = {
  idle: sp('lancer-idle-black', 320, 320, 12, 122, 8),
  run: sp('lancer-run-black', 320, 320, 6, 120, 12),
  attack: Object.fromEntries(
    LANCER_DIRS.map((d) => [d, sp(`lancer-atk-${d}-black`, 320, 320, 3, 122, 12)])
  ) as Record<LancerDir, SpriteSpec>,
  brace: Object.fromEntries(
    LANCER_DIRS.map((d) => [d, sp(`lancer-def-${d}-black`, 320, 320, 6, 122, 10)])
  ) as Record<LancerDir, SpriteSpec>,
};

const MONK_SPRITES = {
  idle: sp('monk-idle-black', 192, 192, 6, 58, 8),
  run: sp('monk-run-black', 192, 192, 4, 58, 10),
  heal: sp('monk-heal-black', 192, 192, 11, 58, 12),
};

const FX_SPRITES = {
  skull: sp('fx-skull', 128, 128, 7, 30, 10),
  boom: sp('fx-boom', 192, 192, 8, 96, 16),
  bigBoom: sp('fx-boom-big', 192, 192, 10, 96, 14),
  dust: sp('fx-dust', 64, 64, 8, 18, 14),
  fire: sp('fx-fire', 64, 64, 12, 2, 16),
  flame: sp('fx-flame', 128, 128, 7, 14, 12),
  heal: sp('fx-heal', 192, 192, 11, 56, 12),
  splash: sp('fx-splash', 192, 192, 9, 52, 14),
};

const SKULL_ROW2: SpriteSpec = { ...FX_SPRITES.skull, row: 1 };
const MEAT_SPRITE = sp('meat-node', 64, 64, 1, 12);

const ARCHER_SPRITES: Record<Team, { idle: SpriteSpec; run: SpriteSpec; shoot: SpriteSpec }> = {
  blue: {
    idle: sp('archer-idle-blue', 192, 192, 6, 57, 7),
    run: sp('archer-run-blue', 192, 192, 4, 57, 12),
    shoot: sp('archer-shoot-blue', 192, 192, 8, 57, 12),
  },
  red: {
    idle: sp('archer-idle-red', 192, 192, 6, 57, 7),
    run: sp('archer-run-red', 192, 192, 4, 57, 12),
    shoot: sp('archer-shoot-red', 192, 192, 8, 57, 12),
  },
  black: {
    idle: sp('archer-idle-black', 192, 192, 6, 57, 7),
    run: sp('archer-run-black', 192, 192, 4, 57, 12),
    shoot: sp('archer-shoot-black', 192, 192, 8, 57, 12),
  },
};

type BuildingKind =
  | 'house1'
  | 'house2'
  | 'house3'
  | 'castle'
  | 'tower'
  | 'monastery'
  | 'archery'
  | 'barracks'
  | 'goldsmith';

const BUILDING_ANCHORS: Record<BuildingKind, number> = {
  house1: 20,
  house2: 15,
  house3: 21,
  castle: 8,
  tower: 27,
  monastery: 11,
  archery: 17,
  barracks: 12,
  goldsmith: 21,
};

const BUILDING_SIZES: Record<BuildingKind, [number, number]> = {
  house1: [128, 192],
  house2: [128, 192],
  house3: [128, 192],
  castle: [320, 256],
  tower: [128, 256],
  monastery: [192, 320],
  archery: [192, 256],
  barracks: [192, 256],
  goldsmith: [128, 192],
};

function buildingSprite(kind: BuildingKind, team: 'blue' | 'red'): SpriteSpec {
  const [pitch, height] = BUILDING_SIZES[kind];
  const fileKind = kind === 'goldsmith' ? 'house3' : kind;
  return {
    src: `/sprites/${fileKind}-${team}.png`,
    pitch,
    height,
    frames: 1,
    anchorY: BUILDING_ANCHORS[kind],
    fps: 0,
    row: 0,
  };
}

// ---------------------------------------------------------------------------
// Default Archipelago ASCII Map
// ---------------------------------------------------------------------------

const DEFAULT_ARCHIPELAGO = [
  '.......................................................................................................................................',
  '.......................................................................................................................................',
  '...........................g...............................g..................g........................................................',
  '...gPPPPPPggg............gggggggggggggggg..ggg..ggggggggggggggggggggg..gg..gg.gg.ggggggggg.....gggggggggggggggggggggg..................',
  '...PPPPPPPPgg...........ggggggggggggggggg...ggg.gggggggggggggggggggg...gg..ggggggggggPPPPP.....gggggggggggggggggggggg..................',
  '...PPPPPPPggg.....gg...ggggggggggggggggg....ggg.ggggggggggggPPPPgggg...ggg.ggggggggggPPPPP.....gggggggggggggggggggggg..................',
  '...gggPPPPggggggggggg..ggggggggggggggggg....ggg.ggggg......gPPPPPggg...gg.gggggggggggPPPPPPPg..gggggggg.....ggggggggg..................',
  '.....gggggggggggggggg..gggggggggggggggggggggggggggggg......gPPggggggggg.gg.ggggggggggPPPPPPPg..gggggggg........gggggg..................',
  '......ggggggggggggggg..gggggggggggggggggggggggggggggg......gPPggggggggg.gg.gggggggggggggggggg..gggggggg.........ggggg..................',
  '........ggggggggggggg..ggggggggggggggggggggggggggggg.......gPg..ggggggggggggggggggggggggggggg...........PPPPP...ggggg..................',
  '........ggggggggggggg..ggggggggggggggggggggggggggggg..gggg.ggg....gggggggggggggggggggggggg..ggg.........PPPPP...ggggPPPPg..............',
  '............gggggggggggggggggggggggggggggggggggggggg..gggg.........gggggggggggggggggggggggggggg.........PPPPP...ggggPPPPg..............',
  '.............ggggggggggggggggggggggggggggggggggggggg..gggg.........gggggggggggggggggggggggggggg.....ggggPPPPg...ggggPPPPg..............',
  '.............ggggggggggggggggggggggggggggggggggggggg..gggg.........gggggggggggggggggg....gggggg.....ggggggggg..gggggPPPPg..............',
  '..PPPPPP.....ggggggggggggggggggggggggggggggggggggggg...........gggggggggggggggggggggg....gggggg.....gggggggg.gggggggPPPPg..............',
  '..PPPPPPggg..ggggggggggggggggggggggggggggggggggggggg...........gggggggggggggggggggggg.....gggggggg..ggggggg..ggggggPPPPPg..............',
  '..PPPPPPggg..gggggggggggggggggggggggg.gggggggggggggg...........gggggggggggggggggggggg.....gggggggg..ggggggg..ggggggPPPPPg......gPPgPP..',
  '..PPPPPPggg..ggggggggggggggggggggggg...ggggggggggggg............ggggggggggggggggggggg.....ggggggg...gggggggggggggggPPPPPg......PPPPPP..',
  '..PPPPPPggg..g..gggggggggggggggggggg.....ggggggggggg................ggggggg.....ggggg.....gggggg....gggggggggggggggPPPPPg......gPPPPP..',
  '..PPPPPPggg.ggg.gggggggggggggggggggg..gg...ggggggggg.....ggggg......ggggggg.....ggggg.....gggggg....gggggggggggggggPPPggg......gggggg..',
  '..PPPPPPggggggg.......gggggggggggggg..gg...gggggPPPPPPP..ggggg......ggggggg.gg..ggggg.ggg.gggggggg...gggggggggggggPPPP.................',
  '..ggggggggggggg.......gggggggggggggg..gg...gggggPPPPPPPg.ggggg......ggggggg.gg..ggggg.ggg.gggggggg...gggggggggggggPggg.................',
  '..ggggggggggggg.......gggggggggggggg..gg...gggggPPPPgggg.ggggg......ggggggg.gg..ggggg.ggg.gggggggg...ggggggggggggggggg.................',
  '......ggggg.ggg......ggggggggggggggg.......gggggPPPggggggggggg......ggggggg.ggg.ggggg.ggg...gggggg...gggggggggggggggg..................',
  '.......gggg.ggg.....ggggggggggggg..........ggggPPPPgg....ggggg......gggg........ggggg.......ggggggggggggggggggggggg....................',
  '............ggg......ggggg..gggg....ggggggggggggPPPggggggggggg......gggg.......gggggggg.....gggggggggggggggggggggg........gg...........',
  '............ggg.....ggggg...ggggg...gggggggggggggggggggggggggg....gggggg......ggggggggg.....gggggggggggggggggggggg........PPg..........',
  'PPPPPPPg....ggggggggggggg...gggggggggggggggggggggggggggggggggg...gggggggggggggggggggggg..gg.gggggggggggggggggggggg........PPPPPP.......',
  'PPPPPPggggggggggggggggggg...ggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg..gg.gggggggggggggggggggggg........PPPPPP.......',
  'PPPPPgggggggggggggggggggg...ggg....gggggggggggggggggggggggggggggggggggggggggggggggggggg..gg.gggggg...gggggggggggggg.......gPPPPPP......',
  'ggPPPgggggggggggggggggggg...ggg.....gggggggggggggggggggg.ggg.gggggggggggggggggggggggggg...g..gggg....gggggggggggggg.......gggggPPg.....',
  'ggPPPgggggggggggggggggggg...ggg.....gggggggggggggggggggg......ggggg...........ggggggggg..............ggggggggggggg.........ggggggg.....',
  '..PPPPPP.gggggg......gggggggggggg...gggggggggggggggggggg....ggggggggggg.....ggggggggggg..........ggggggggggggggggg.............ggg.....',
  '..PPPPPP.gggggg......gggggggggggg...gggggggggggggggggggg.....gggggggggg.....gggggggggggg.........gggggggggggggggPPPPg..................',
  '..gggggg.............gggggggggggg...ggggggggggggggggggggggg..gggggggggg.....gggggggggggg..........ggggggggggggggPPPPP..................',
  '..gggggg.............ggggggggggg....ggggggggggggggggggPPPPP..gggggggggg.....ggggggggggg...........ggggggggggggggPPPPP..................',
  '...................................PPPPPggggggggggggPPPPPPP.....................................................PPPPPPPPg..............',
  '..................................PPPPPPggggggggggggPPPPPPP...........................PPPPPPPg..................ggggPPPPg..............',
  '..................................PPPPPPPPPgggggggggPPPPPPP...........................PPPPPPPP.....................gggPPg..............',
  '..................................ggPPPPPPPPgggg..ggPPPPPPP...........................gggPPPPP......................ggPPg..............',
  '..................................gggPPPPPPP........ggggggg...........................gggPPPPP........................ggg..............',
  '....................................gPPPPPPg........ggggggg...........................gggPPPPg........................ggg..............',
  '....................................gggggggg.............................................ggggg.........................................',
  '...........................................g.............................................g.............................................',
  '.......................................................................................................................................',
  '.......................................................................................................................................',
];

const DEFAULT_TREES: readonly [number, number][] = [
  [59.48, 3.27], [78.63, 3.79], [26.86, 4.18], [95.98, 4.57], [104.26, 4.57],
  [39.74, 4.7], [10.87, 5.88], [64.59, 7.19], [73, 9.28], [115.13, 9.67],
  [9.64, 9.93], [23.69, 10.45], [50.48, 11.63], [13.46, 11.76], [103.68, 14.24],
  [37.21, 15.03], [13.53, 15.55], [77.34, 15.55], [109.37, 15.68], [21.74, 18.03],
  [13.46, 19.34], [35.27, 19.34], [47.31, 19.34], [74.17, 21.95], [114.48, 21.95],
  [14.17, 24.57], [21.23, 24.57], [52.49, 25.22], [47.31, 25.88], [70.35, 27.18],
  [101.09, 27.7], [93.45, 29.14], [36.5, 29.66], [8.41, 30.32], [19.87, 30.32],
  [113.9, 30.32], [85.69, 31.62], [62.71, 32.28], [31.97, 33.59], [22.39, 34.24],
  [51.19, 34.89], [40.38, 36.2],
];

const DEFAULT_BUSHES: readonly [number, number][] = [
  [31.84, 3.79], [109.7, 3.79], [67.31, 3.92], [108.6, 3.92], [53.2, 4.05],
  [80.38, 5.1], [18.57, 6.53], [68.73, 7.71], [95.98, 8.49], [69.12, 9.8],
  [51.32, 13.59], [9.06, 16.99], [10.16, 19.34], [19.35, 19.99], [69.12, 21.43],
  [90.93, 22.61], [12.17, 22.74], [7.25, 23.78], [115.97, 23.91], [67.5, 27.05],
  [66.46, 27.18], [7.44, 28.36], [33.26, 29.14], [38.44, 30.58], [54.88, 32.93],
  [55.2, 33.45], [13.2, 34.24], [31.19, 35.55], [77.27, 35.55], [86.92, 35.55],
  [111.18, 36.07], [50.93, 39.73],
];

const DEFAULT_SPAWN_ANCHOR: readonly [number, number] = [44.2, 33.6];

const TREE_KINDS = ['treePine', 'treeOak', 'treeRound', 'treeBushy'] as const;
const BUSH_KINDS = ['bush1', 'bush2', 'bush3', 'bush4'] as const;
const ROCK_KINDS = ['rock1', 'rock2', 'rock3', 'rock4'] as const;
const GOLD_KINDS = ['gold1', 'gold2', 'gold3', 'gold4', 'gold5', 'gold6'] as const;

// ---------------------------------------------------------------------------
// Game Types & Enemy Stats
// ---------------------------------------------------------------------------

type EnemyKind =
  | 'warrior'
  | 'archer'
  | 'torch'
  | 'bomber'
  | 'keg'
  | 'lancer'
  | 'monk'
  | 'chief';

interface EnemyStats {
  title: string;
  hp: number;
  hpPerWave: number;
  hpCap: number;
  speed: number;
  aggro: number;
  leash: number;
  keep: number;
  meat: number;
}

const ENEMY_STATS: Record<EnemyKind, EnemyStats> = {
  warrior: { title: 'WARRIOR', hp: 70, hpPerWave: 8, hpCap: 160, speed: 1, aggro: 440, leash: 720, keep: 46, meat: 0.3 },
  archer: { title: 'ARCHER', hp: 70, hpPerWave: 8, hpCap: 160, speed: 1, aggro: 440, leash: 720, keep: 150, meat: 0.3 },
  torch: { title: 'TORCH GOBLIN', hp: 48, hpPerWave: 6, hpCap: 110, speed: 1.18, aggro: 460, leash: 720, keep: 40, meat: 0.25 },
  bomber: { title: 'TNT GOBLIN', hp: 55, hpPerWave: 6, hpCap: 120, speed: 0.9, aggro: 520, leash: 760, keep: 250, meat: 0.3 },
  keg: { title: 'POWDER KEG', hp: 30, hpPerWave: 3, hpCap: 60, speed: 1.28, aggro: 220, leash: 560, keep: 0, meat: 0.2 },
  lancer: { title: 'LANCER', hp: 95, hpPerWave: 10, hpCap: 200, speed: 0.95, aggro: 460, leash: 760, keep: 50, meat: 0.4 },
  monk: { title: 'MONK', hp: 50, hpPerWave: 6, hpCap: 110, speed: 0.85, aggro: 240, leash: 240, keep: 0, meat: 0.5 },
  chief: { title: 'GOBLIN CHIEF', hp: 300, hpPerWave: 30, hpCap: 1000, speed: 0.78, aggro: Infinity, leash: Infinity, keep: 64, meat: 1 },
};

const BASE_WAVE_ENEMIES: EnemyKind[] = [
  'archer',
  'warrior',
  'warrior',
  'archer',
  'torch',
  'warrior',
  'archer',
  'torch',
  'warrior',
];

const WAVE_SPAWNS: Record<number, EnemyKind[]> = {
  2: ['bomber', 'bomber', 'torch'],
  3: ['lancer', 'lancer', 'warrior'],
  4: ['keg', 'keg', 'keg'],
  5: ['monk', 'monk', 'bomber'],
  6: ['lancer', 'torch', 'keg'],
  7: ['bomber', 'monk', 'torch'],
  8: ['lancer', 'keg', 'archer'],
};

const CYCLIC_ENEMIES: EnemyKind[] = [
  'torch',
  'bomber',
  'lancer',
  'keg',
  'monk',
  'warrior',
  'archer',
];

const WAVE_NOTES: Record<number, string> = {
  2: 'TNT goblins join the raid. They lob dynamite: step out of the red circle before it lands.',
  3: 'Lancers arrive. They brace, then charge in a straight line: sidestep, then strike while they recover.',
  4: 'Powder kegs are hiding among the barrels. Get close and one runs at you and blows up.',
  5: 'The goblin chief is coming for you, with monks who heal the raiders. Take the monks out first.',
};

interface WeaponSpec {
  name: string;
  damage: number;
  reach: number;
  cooldown: number;
  range: number;
}

const WEAPONS: WeaponSpec[] = [
  { name: 'Sword', damage: 34, reach: 78, cooldown: 0.5, range: 0 },
  { name: 'Spear', damage: 42, reach: 124, cooldown: 0.55, range: 0 },
  { name: 'Bow', damage: 38, reach: 78, cooldown: 0.6, range: 400 },
  { name: 'Golden Blade', damage: 84, reach: 106, cooldown: 0.45, range: 0 },
];

const UPGRADE_COSTS = [6, 10, 15];
const MAX_WEAPON = WEAPONS.length - 1;

interface MapProp {
  kind: string;
  x: number;
  y: number;
  phase: number;
  solid: number;
}

interface Bridge {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface MapBuilding {
  kind: BuildingKind;
  team: 'blue' | 'red';
  x: number;
  y: number;
  hw: number;
  hh: number;
}

interface SheepSeed {
  x: number;
  y: number;
  tx: number;
  ty: number;
  wait: number;
  state: 'idle' | 'walk' | 'graze';
  phase: number;
  flip: boolean;
  pet: number;
  follow: number;
}

interface IslandMap {
  cols: number;
  rows: number;
  worldW: number;
  worldH: number;
  bounds: { x0: number; y0: number; x1: number; y1: number };
  grid: number[][] | null;
  land: Uint8Array;
  elev: Uint8Array;
  bridges: Bridge[];
  props: MapProp[];
  buildings: MapBuilding[];
  sheep: SheepSeed[];
  smith: MapBuilding;
  openTiles: number[];
  isLand: (tx: number, ty: number) => boolean;
  isBridge: (x: number, y: number) => boolean;
  nearestLand: (x: number, y: number) => { x: number; y: number };
  reachable: (tx: number, ty: number) => boolean;
  walkable: (x: number, y: number) => boolean;
  elevAt: (x: number, y: number) => number;
  canStep: (x0: number, y0: number, x1: number, y1: number) => boolean;
  spawns: { blue: { x: number; y: number }; red: { x: number; y: number } };
  commitsAt: (x: number, y: number) => number | null;
}

interface Hostile {
  kind: EnemyKind;
  x: number;
  y: number;
  facing: number;
  hp: number;
  maxHp: number;
  hx: number;
  hy: number;
  turn: number;
  anim: number;
  moving: boolean;
  stuck: number;
  alerted: boolean;
  cooldown: number;
  action: number;
  actionTotal: number;
  respawn: number;
  phase: number;
  level: number;
  hurt: number;
  aimX: number;
  aimY: number;
  mode: string;
  timer: number;
  special: number;
  run: number;
  struck: boolean;
  ward: Hostile | null;
}

interface Turret {
  building: number;
  x: number;
  y: number;
  hw: number;
  hh: number;
  team: 'blue' | 'red';
  hp: number;
  dead: boolean;
  cooldown: number;
  action: number;
  actionTotal: number;
  facing: number;
  anim: number;
}

interface GoldNode {
  propIndex: number;
  kind: 'gold';
  reward: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  dead: boolean;
  fall: number;
}

interface Sheep extends SheepSeed {
  hp: number;
  hurt: number;
  scared: number;
}

interface Player {
  id: string;
  team: 'blue';
  name: string;
  x: number;
  y: number;
  facing: number;
  moving: boolean;
  anim: number;
  hp: number;
  bag: { gold: number };
  weapon: number;
  lives: number;
  patHeal: number;
  cooldown: number;
  action: number;
  actionTotal: number;
  down: number;
  invuln: number;
  distance: number;
  hurt: number;
  burning: number;
  burnTick: number;
  kx: number;
  ky: number;
  vx: number;
  vy: number;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface Arrow {
  x: number;
  y: number;
  tx: number;
  ty: number;
  life: number;
}

interface Bomb {
  x0: number;
  y0: number;
  tx: number;
  ty: number;
  t: number;
  flight: number;
}

interface Meat {
  x: number;
  y: number;
  life: number;
  heal: number;
  phase: number;
}

type FxKind = 'skull' | 'boom' | 'bigBoom' | 'fireRing' | 'dust' | 'heal' | 'splash';

interface Fx {
  kind: FxKind;
  x: number;
  y: number;
  t: number;
  life: number;
  scale: number;
  flip: boolean;
  on: Hostile | null;
}

interface SwingArc {
  x: number;
  y: number;
  facing: number;
  life: number;
}

type GameEvent =
  | { type: 'impact'; target: object; dx: number; dy: number; pushed?: number }
  | { type: 'swing' }
  | { type: 'hit' }
  | { type: 'mine'; node: number }
  | { type: 'tower'; index: number }
  | { type: 'kill'; kind: EnemyKind; x: number; y: number }
  | { type: 'hurt' }
  | { type: 'down' }
  | { type: 'wave'; wave: number }
  | { type: 'buy' }
  | { type: 'heal' }
  | { type: 'sheepHurt' }
  | { type: 'sheepLost' };

interface SolidProp {
  index: number;
  x: number;
  y: number;
  r: number;
}

interface GameState {
  map: IslandMap;
  player: Player;
  hostiles: Hostile[];
  turrets: Turret[];
  nodes: GoldNode[];
  sheep: Sheep[];
  sheepLost: number;
  popups: Popup[];
  arrows: Arrow[];
  bombs: Bomb[];
  meats: Meat[];
  fx: Fx[];
  swings: SwingArc[];
  defeated: number;
  kills: Record<EnemyKind, number>;
  chiefsDown: number;
  pats: number;
  meatsEaten: number;
  towersDown: number;
  time: number;
  wave: number;
  events: GameEvent[];
  over: boolean;
  solidProps: SolidProp[];
  felled: Set<number>;
  goldRegrows: boolean;
  regrow: { propIndex: number; at: number }[];
  treeCells: (SolidProp[] | undefined)[];
  buildingCells: (MapBuilding[] | undefined)[];
  flow: Int16Array;
  flowTile: number;
  flowVersion: number;
  walkGrid: Uint8Array;
  walkVersion: number;
  canStand: (x: number, y: number) => boolean;
  seed: number;
}

interface SmithStatus {
  near: boolean;
  item: 'weapon' | 'life' | null;
  cost: number | null;
  canAfford: boolean;
  weapon: number;
}

interface RunStats {
  time: number;
  wave: number;
  defeated: number;
  towers: number;
  chiefs: number;
  sheep: number;
}

interface GameOverResult {
  run: RunStats;
  best: RunStats | null;
  isBest: boolean;
}

// ---------------------------------------------------------------------------
// Map Builders
// ---------------------------------------------------------------------------

function finalizeMap(input: {
  cols: number;
  rows: number;
  grid: number[][] | null;
  land: Uint8Array;
  elev: Uint8Array;
  bridges: Bridge[];
  buildings: MapBuilding[];
  smith: MapBuilding;
  spawn: { x: number; y: number };
  props?: Omit<MapProp, 'phase'>[];
  sheepCount?: number;
  commitsAt: (x: number, y: number) => number | null;
}): IslandMap {
  const { cols, rows, grid, land, elev, bridges, smith, spawn, commitsAt } = input;
  const buildings = [smith, ...input.buildings.filter((b) => b !== smith)];
  const idx = (x: number, y: number) => y * cols + x;
  const isLand = (tx: number, ty: number) =>
    tx >= 0 && ty >= 0 && tx < cols && ty < rows && land[idx(tx, ty)] === 1;
  const isBridge = (x: number, y: number) =>
    bridges.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const elevTile = (tx: number, ty: number) =>
    tx >= 0 && ty >= 0 && tx < cols && ty < rows ? elev[idx(tx, ty)] : ELEV_GROUND;
  const elevAt = (x: number, y: number) =>
    elevTile(Math.floor(x / TILE), Math.floor(y / TILE));
  const canStep = (x0: number, y0: number, x1: number, y1: number) => {
    if (isBridge(x0, y0) || isBridge(x1, y1)) return true;
    const e0 = elevAt(x0, y0);
    const e1 = elevAt(x1, y1);
    return (
      e0 === ELEV_STAIR ||
      e1 === ELEV_STAIR ||
      (e0 === ELEV_PLATEAU) === (e1 === ELEV_PLATEAU)
    );
  };

  const reach = new Uint8Array(cols * rows);
  const canEnterTile = (tx: number, ty: number) =>
    (isLand(tx, ty) && elevTile(tx, ty) !== ELEV_CLIFF) ||
    isBridge((tx + 0.5) * TILE, (ty + 0.5) * TILE);

  const startTx = Math.floor(spawn.x / TILE);
  const startTy = Math.floor(spawn.y / TILE);
  const queue = [idx(startTx, startTy)];
  reach[queue[0]] = 1;

  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    for (const [dx, dy] of CARDINAL_DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (
        nx >= 0 &&
        ny >= 0 &&
        nx < cols &&
        ny < rows &&
        !reach[idx(nx, ny)] &&
        canEnterTile(nx, ny) &&
        canStep((cx + 0.5) * TILE, (cy + 0.5) * TILE, (nx + 0.5) * TILE, (ny + 0.5) * TILE)
      ) {
        reach[idx(nx, ny)] = 1;
        queue.push(idx(nx, ny));
      }
    }
  }

  const reachable = (tx: number, ty: number) =>
    tx >= 0 && ty >= 0 && tx < cols && ty < rows && reach[idx(tx, ty)] === 1;
  const inBuilding = (x: number, y: number) =>
    buildings.some((b) => insideBuilding(b, x, y));
  const isOpen = (tx: number, ty: number) => {
    const e = elevTile(tx, ty);
    return (
      reachable(tx, ty) &&
      isLand(tx, ty) &&
      (e === ELEV_GROUND || e === ELEV_PLATEAU) &&
      !isBridge((tx + 0.5) * TILE, (ty + 0.5) * TILE)
    );
  };
  const surrounded = (tx: number, ty: number) =>
    isLand(tx - 1, ty) &&
    isLand(tx + 1, ty) &&
    isLand(tx, ty - 1) &&
    isLand(tx, ty + 1);

  let interiorCount = 0;
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (isOpen(x, y) && surrounded(x, y)) interiorCount++;
    }
  }
  const smallIsland = interiorCount < 40;
  const propOk = (tx: number, ty: number) =>
    isOpen(tx, ty) && (smallIsland || surrounded(tx, ty));

  const nearStair = (tx: number, ty: number) => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (elevTile(tx + dx, ty + dy) === ELEV_STAIR) return true;
      }
    }
    return false;
  };
  const nearSpawn = (x: number, y: number) =>
    Math.hypot(x - spawn.x, y - spawn.y) < 2.4 * TILE;

  const rng = lcg(SEED);
  const props: MapProp[] = [];
  const trees: MapProp[] = [];
  const openTiles: number[] = [];

  if (input.props) {
    for (const p of input.props) {
      const tx = Math.floor(p.x / TILE);
      const ty = Math.floor(p.y / TILE);
      if (
        (!isOpen(tx, ty) &&
          !(
            isLand(tx, ty) &&
            elevTile(tx, ty) !== ELEV_CLIFF &&
            elevTile(tx, ty) !== ELEV_STAIR
          )) ||
        inBuilding(p.x, p.y) ||
        nearStair(tx, ty) ||
        Math.hypot(p.x - spawn.x, p.y - spawn.y) < 1.4 * TILE ||
        buildings.some((b) => distToBuilding(b, p.x, p.y) < 0.5 * TILE)
      ) {
        continue;
      }
      const prop: MapProp = { ...p, phase: rng() };
      props.push(prop);
      if (prop.kind.startsWith('tree')) trees.push(prop);
    }
  }
  const goldCount = () => props.filter((p) => p.kind.startsWith('gold')).length;

  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (!propOk(x, y)) continue;
      const wx = (x + 0.5) * TILE;
      const wy = (y + 0.5) * TILE;
      if (
        inBuilding(wx, wy) ||
        !buildings.every(
          (b) => Math.abs(wx - b.x) > b.hw + 0.9 * TILE || Math.abs(wy - b.y) > b.hh + 0.8 * TILE
        )
      ) {
        continue;
      }
      openTiles.push(idx(x, y));
      if (nearStair(x, y) || nearSpawn(wx, wy)) continue;

      const r = rng();
      const h = hash2d(x, y, 7);
      if (r < 0.145 && h > 0.3) {
        if (trees.some((t) => Math.hypot(t.x - wx, t.y - wy) < 1.7 * TILE)) continue;
        const kind = TREE_KINDS[Math.floor(rng() * TREE_KINDS.length)];
        const tProp: MapProp = {
          kind,
          x: wx,
          y: wy,
          phase: rng(),
          solid: (TREE_SOLID[kind] ?? 0.2) * TILE,
        };
        props.push(tProp);
        trees.push(tProp);
      } else if (r < 0.2) {
        const kind =
          r < 0.165 ? 'rock1' : ROCK_KINDS[1 + Math.floor(3 * rng())];
        props.push({ kind, x: wx, y: wy, phase: rng(), solid: 0 });
      } else if (r < 0.42) {
        const kind = BUSH_KINDS[Math.floor(rng() * BUSH_KINDS.length)];
        props.push({ kind, x: wx, y: wy, phase: rng(), solid: 0 });
      } else if (r < 0.445 && goldCount() < 75) {
        const kind = GOLD_KINDS[Math.floor(rng() * GOLD_KINDS.length)];
        props.push({ kind, x: wx, y: wy, phase: rng(), solid: 0 });
      } else if (
        goldCount() < 75 &&
        ((hash2d(x >> 3, y >> 3, 31) > 0.72 && h > 0.38) ||
          (hash2d(x >> 2, y >> 2, 57) > 0.8 && r < 0.48 && rng() < 0.65))
      ) {
        props.push({ kind: 'goldNode', x: wx, y: wy, phase: rng(), solid: 0 });
      }
    }
  }

  if (goldCount() < 60) {
    const sx = spawn.x / TILE;
    const sy = spawn.y / TILE;
    const candidates: number[] = [];
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        const wx = (x + 0.5) * TILE;
        const wy = (y + 0.5) * TILE;
        if (
          isOpen(x, y) &&
          !buildings.some((b) => distToBuilding(b, wx, wy) < 0.5 * TILE)
        ) {
          candidates.push(idx(x, y));
        }
      }
    }
    const sorted = candidates
      .map((c) => ({ tx: c % cols, ty: Math.floor(c / cols), r: hash2d(c % cols, Math.floor(c / cols), 77) }))
      .filter((c) => !nearStair(c.tx, c.ty))
      .sort((a, b) => a.r - b.r);

    for (const [spacing, maxDist, avoidSpawn] of [
      [3, 40, true],
      [2, 80, true],
      [1.5, 200, true],
      [1, 400, false],
    ] as const) {
      for (const c of sorted) {
        if (goldCount() >= 60) break;
        const wx = (c.tx + 0.5) * TILE;
        const wy = (c.ty + 0.5) * TILE;
        if (
          Math.hypot(c.tx - sx, c.ty - sy) > maxDist ||
          (avoidSpawn && nearSpawn(wx, wy))
        ) {
          continue;
        }
        if (
          !props.some(
            (p) =>
              Math.hypot(p.x - wx, p.y - wy) <
              (p.kind.startsWith('gold') ? spacing : 1) * TILE
          )
        ) {
          props.push({ kind: 'goldNode', x: wx, y: wy, phase: rng(), solid: 0 });
        }
      }
    }
  }

  const sheep: SheepSeed[] = [];
  const groundTiles = openTiles.filter((t) => elev[t] === ELEV_GROUND);
  const sheepPool = groundTiles.length > 0 ? groundTiles : openTiles;
  const totalSheep = input.sheepCount ?? 14;
  for (let i = 0; i < totalSheep && sheepPool.length > 0; i++) {
    const t = sheepPool[Math.floor(rng() * sheepPool.length)];
    const sx = ((t % cols) + 0.5) * TILE;
    const sy = (Math.floor(t / cols) + 0.5) * TILE;
    sheep.push({
      x: sx,
      y: sy,
      tx: sx,
      ty: sy,
      wait: 3 * rng(),
      state: 'idle',
      phase: rng(),
      flip: rng() > 0.5,
      pet: 0,
      follow: 0,
    });
  }

  let minX = cols;
  let minY = rows;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (land[y * cols + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) {
    minX = 0;
    minY = 0;
    maxX = cols - 1;
    maxY = rows - 1;
  }

  const bounds = {
    x0: Math.max(0, minX - 2) * TILE,
    y0: Math.max(0, minY - 2) * TILE,
    x1: Math.min(cols, maxX + 3) * TILE,
    y1: Math.min(rows, maxY + 3) * TILE,
  };

  return {
    cols,
    rows,
    worldW: cols * TILE,
    worldH: rows * TILE,
    bounds,
    grid,
    land,
    elev,
    bridges,
    props,
    buildings,
    sheep,
    smith,
    openTiles,
    isLand,
    isBridge,
    nearestLand: (x: number, y: number) => {
      const tx = Math.floor(x / TILE);
      const ty = Math.floor(y / TILE);
      if (isLand(tx, ty)) return { x, y };
      for (let r = 1; r < Math.max(cols, rows); r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) === r && isLand(tx + dx, ty + dy)) {
              return { x: (tx + dx + 0.5) * TILE, y: (ty + dy + 0.5) * TILE };
            }
          }
        }
      }
      return { x, y };
    },
    reachable,
    walkable: (x: number, y: number) => reachable(Math.floor(x / TILE), Math.floor(y / TILE)),
    elevAt,
    canStep,
    spawns: {
      blue: spawn,
      red: { x: spawn.x - 0.8 * TILE, y: spawn.y },
    },
    commitsAt,
  };
}

function generateFallbackGraph(): number[][] {
  const rng = lcg(SEED);
  const grid: number[][] = [];
  for (let w = 0; w < WEEKS; w++) {
    const col: number[] = [];
    const base = 0.9 + 0.08 * Math.sin(w / 4.2);
    for (let d = 0; d < DAYS; d++) {
      const prob = base * (d === 0 || d === 6 ? 0.9 : 1);
      if (rng() > prob) {
        col.push(0);
        continue;
      }
      const v = rng();
      col.push(
        v < 0.07
          ? PALACE_COMMITS + Math.floor(8 * rng())
          : v < 0.28
            ? ELEV_COMMITS + Math.floor(8 * rng())
            : 1 + Math.floor(8 * rng())
      );
    }
    grid.push(col);
  }
  return grid;
}

function buildGraphIsland(rawGrid: number[][] = generateFallbackGraph()): IslandMap {
  let activeDays = 0;
  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < DAYS; d++) {
      if ((rawGrid[w]?.[d] ?? 0) > 0) activeDays++;
    }
  }
  let grid: number[][];
  if (activeDays >= 180) {
    grid = rawGrid;
  } else {
    const fallback = generateFallbackGraph();
    grid = fallback.map((col, w) =>
      col.map((val, d) => Math.max(val, rawGrid[w]?.[d] ?? 0))
    );
  }
  const cIdx = (w: number, d: number) => w * DAYS + d;
  const inGraph = (w: number, d: number) => w >= 0 && d >= 0 && w < WEEKS && d < DAYS;
  const commits = (w: number, d: number) => (inGraph(w, d) ? Math.max(0, grid[w]?.[d] ?? 0) : 0);

  const cells = new Uint8Array(WEEKS * DAYS);
  const plateau = new Uint8Array(WEEKS * DAYS);
  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < DAYS; d++) {
      const c = commits(w, d);
      cells[cIdx(w, d)] = c > 0 ? 1 : 0;
      plateau[cIdx(w, d)] = c >= ELEV_COMMITS ? 1 : 0;
    }
  }

  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < DAYS; d++) {
      if (!plateau[cIdx(w, d)]) continue;
      let end = d;
      while (end + 1 < DAYS && plateau[cIdx(w, end + 1)]) end++;
      if (!(end + 1 < DAYS && cells[cIdx(w, end + 1)] === 1)) {
        for (let k = d; k <= end; k++) plateau[cIdx(w, k)] = 0;
      }
      d = end;
    }
  }

  const sameRegion = (w0: number, d0: number, w1: number, d1: number) => {
    const p0 = plateau[cIdx(w0, d0)];
    const p1 = plateau[cIdx(w1, d1)];
    if (p0 === p1) return true;
    if (w1 !== w0) return false;
    const top = d0 < d1 ? p0 : p1;
    const bot = d0 < d1 ? p1 : p0;
    return top === 1 && bot === 0;
  };

  const region = new Int16Array(WEEKS * DAYS).fill(-1);
  let regionCount = 0;
  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < DAYS; d++) {
      if (cells[cIdx(w, d)] !== 1 || region[cIdx(w, d)] !== -1) continue;
      const stack: [number, number][] = [[w, d]];
      region[cIdx(w, d)] = regionCount;
      while (stack.length > 0) {
        const [cw, cd] = stack.pop()!;
        for (const [dw, dd] of CARDINAL_DIRS) {
          const nw = cw + dw;
          const nd = cd + dd;
          if (
            inGraph(nw, nd) &&
            cells[cIdx(nw, nd)] === 1 &&
            region[cIdx(nw, nd)] === -1 &&
            sameRegion(cw, cd, nw, nd)
          ) {
            region[cIdx(nw, nd)] = regionCount;
            stack.push([nw, nd]);
          }
        }
      }
      regionCount++;
    }
  }

  const regionSizes = new Array<number>(regionCount).fill(0);
  for (let i = 0; i < region.length; i++) {
    if (region[i] >= 0) regionSizes[region[i]]++;
  }
  const mainRegion = regionSizes.indexOf(Math.max(...regionSizes));
  const bridges: Bridge[] = [];
  const bw = 1.5 * TILE;
  const cellCenter = (w: number, d: number) => ({
    x: (GH_PAD_X + w * GH_CELL_TILES + GH_CELL_TILES / 2) * TILE,
    y: (GH_PAD_Y + d * GH_CELL_TILES + GH_CELL_TILES / 2) * TILE,
  });

  const addBridgeSeg = (x: number, y: number, dx: number, dy: number, toLand: boolean) => {
    const reach = (GH_CELL_TILES / 2) * TILE + (toLand ? 0.5 * TILE : 0);
    const halfW = bw / 2;
    if (dx !== 0) {
      const x0 = dx > 0 ? x - halfW : x - reach;
      const x1 = dx > 0 ? x + reach : x + halfW;
      bridges.push({ x: x0, y: y - bw / 2, w: x1 - x0, h: bw });
    } else {
      const y0 = dy > 0 ? y - halfW : y - reach;
      const y1 = dy > 0 ? y + reach : y + halfW;
      bridges.push({ x: x - bw / 2, y: y0, w: bw, h: y1 - y0 });
    }
  };

  for (let pass = 0; pass < regionCount; pass++) {
    const parent = new Map<number, number>();
    const bfs: number[] = [];
    for (let w = 0; w < WEEKS; w++) {
      for (let d = 0; d < DAYS; d++) {
        if (cells[cIdx(w, d)] === 1 && region[cIdx(w, d)] === mainRegion) {
          for (const [dw, dd] of CARDINAL_DIRS) {
            const nw = w + dw;
            const nd = d + dd;
            if (inGraph(nw, nd) && cells[cIdx(nw, nd)] !== 1 && !parent.has(cIdx(nw, nd))) {
              parent.set(cIdx(nw, nd), -1 - cIdx(w, d));
              bfs.push(cIdx(nw, nd));
            }
          }
        }
      }
    }

    let found: { water: number; target: number } | null = null;
    for (let i = 0; i < bfs.length && !found; i++) {
      const cur = bfs[i];
      const cw = Math.floor(cur / DAYS);
      const cd = cur % DAYS;
      for (const [dw, dd] of CARDINAL_DIRS) {
        const nw = cw + dw;
        const nd = cd + dd;
        if (!inGraph(nw, nd)) continue;
        const nIdx = cIdx(nw, nd);
        if (cells[nIdx] === 1) {
          if (region[nIdx] !== mainRegion) {
            found = { water: cur, target: nIdx };
            break;
          }
          continue;
        }
        if (!parent.has(nIdx)) {
          parent.set(nIdx, cur);
          bfs.push(nIdx);
        }
      }
    }

    if (!found) break;
    const path: number[] = [found.target];
    let cur = found.water;
    while (true) {
      path.push(cur);
      const p = parent.get(cur)!;
      if (p < 0) {
        path.push(-1 - p);
        break;
      }
      cur = p;
    }

    for (let i = 1; i < path.length - 1; i++) {
      const cell = path[i];
      const cw = Math.floor(cell / DAYS);
      const cd = cell % DAYS;
      cells[cell] = 2;
      const cc = cellCenter(cw, cd);
      for (const neighbor of [path[i - 1], path[i + 1]]) {
        const nw = Math.floor(neighbor / DAYS);
        const nd = neighbor % DAYS;
        addBridgeSeg(cc.x, cc.y, Math.sign(nw - cw), Math.sign(nd - cd), cells[neighbor] === 1);
      }
    }

    const mergedRegion = region[found.target];
    for (let i = 0; i < region.length; i++) {
      if (region[i] === mergedRegion) region[i] = mainRegion;
    }
  }

  const land = new Uint8Array(GRAPH_COLS * GRAPH_ROWS);
  const elev = new Uint8Array(GRAPH_COLS * GRAPH_ROWS);
  const tileIdx = (x: number, y: number) => y * GRAPH_COLS + x;

  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < DAYS; d++) {
      if (cells[cIdx(w, d)] !== 1) continue;
      const tx = GH_PAD_X + w * GH_CELL_TILES;
      const ty = GH_PAD_Y + d * GH_CELL_TILES;
      const isPlat = plateau[cIdx(w, d)] === 1;
      const nextPlat = d + 1 < DAYS && plateau[cIdx(w, d + 1)] === 1;
      for (let dy = 0; dy < GH_CELL_TILES; dy++) {
        for (let dx = 0; dx < GH_CELL_TILES; dx++) {
          const ti = tileIdx(tx + dx, ty + dy);
          land[ti] = 1;
          if (isPlat) {
            if (dy < GH_CELL_TILES - 1 || nextPlat) {
              elev[ti] = ELEV_PLATEAU;
            } else {
              elev[ti] = dx === 1 || dx === 2 ? ELEV_STAIR : ELEV_CLIFF;
            }
          }
        }
      }
    }
  }

  const flatNeighbors = (w: number, d: number) => {
    let count = 0;
    for (let dw = -1; dw <= 1; dw++) {
      for (let dd = -1; dd <= 1; dd++) {
        if (
          (dw !== 0 || dd !== 0) &&
          inGraph(w + dw, d + dd) &&
          cells[cIdx(w + dw, d + dd)] === 1 &&
          !plateau[cIdx(w + dw, d + dd)]
        ) {
          count++;
        }
      }
    }
    return count;
  };

  let bestFlat: { w: number; d: number } | null = null;
  let bestFlatScore = Infinity;
  let fallbackCell: { w: number; d: number } | null = null;
  let fallbackScore = Infinity;

  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < DAYS; d++) {
      if (cells[cIdx(w, d)] !== 1 || region[cIdx(w, d)] !== mainRegion) continue;
      const centerDist = Math.hypot(w - (WEEKS - 1) / 2, (d - (DAYS - 1) / 2) * 1.6);
      if (centerDist < fallbackScore) {
        fallbackScore = centerDist;
        fallbackCell = { w, d };
      }
      if (plateau[cIdx(w, d)] || commits(w, d) >= PALACE_COMMITS) continue;
      const score = centerDist - 1.4 * flatNeighbors(w, d);
      if (score < bestFlatScore) {
        bestFlatScore = score;
        bestFlat = { w, d };
      }
    }
  }

  const baseCell = bestFlat ?? fallbackCell ?? { w: 0, d: 0 };
  const baseTx = GH_PAD_X + baseCell.w * GH_CELL_TILES;
  const baseTy = GH_PAD_Y + baseCell.d * GH_CELL_TILES;
  const buildings: MapBuilding[] = [];
  const smith: MapBuilding = {
    kind: 'goldsmith',
    team: 'blue',
    x: (baseTx + 1.15) * TILE,
    y: (baseTy + 1.9) * TILE,
    hw: 0.8 * TILE,
    hh: 0.65 * TILE,
  };
  buildings.push(smith);

  const spawn = { x: (baseTx + 2.9) * TILE, y: (baseTy + 3) * TILE };

  const busyCells: { w: number; d: number; n: number }[] = [];
  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < DAYS; d++) {
      if (
        cells[cIdx(w, d)] === 1 &&
        commits(w, d) >= HOUSE_COMMITS &&
        (w !== baseCell.w || d !== baseCell.d)
      ) {
        busyCells.push({ w, d, n: commits(w, d) });
      }
    }
  }
  busyCells.sort((a, b) => b.n - a.n || a.w - b.w || a.d - b.d);

  const placed: { w: number; d: number }[] = [];
  const farEnough = (w: number, d: number, minGap: number) =>
    placed.every((p) => Math.max(Math.abs(p.w - w), Math.abs(p.d - d)) >= minGap);

  const castles: typeof busyCells = [];
  for (const c of busyCells) {
    if (castles.length >= 4) break;
    if (c.n < PALACE_COMMITS || !farEnough(c.w, c.d, 9)) continue;
    castles.push(c);
    placed.push(c);
    const tx = GH_PAD_X + c.w * GH_CELL_TILES;
    const ty = GH_PAD_Y + c.d * GH_CELL_TILES;
    buildings.push({
      kind: 'castle',
      team: 'blue',
      x: (tx + 2) * TILE,
      y: (ty + (plateau[cIdx(c.w, c.d)] ? 2.75 : 3.2)) * TILE,
      hw: 1.25 * TILE,
      hh: 0.9 * TILE,
    });
  }

  const houseOptions: readonly [BuildingKind, number, number][] = [
    ['house1', 0.7, 0.55],
    ['house2', 0.7, 0.55],
    ['house3', 0.7, 0.55],
    ['house1', 0.7, 0.55],
    ['house2', 0.7, 0.55],
    ['house3', 0.7, 0.55],
    ['archery', 0.95, 0.7],
    ['barracks', 0.95, 0.7],
    ['monastery', 0.9, 0.75],
  ];

  let houseCount = 0;
  for (const c of busyCells) {
    if (houseCount >= 16) break;
    if (castles.includes(c) || !farEnough(c.w, c.d, 3)) continue;
    const spec = houseOptions[Math.floor(hash2d(c.w, c.d, 91) * houseOptions.length)];
    const tx = GH_PAD_X + c.w * GH_CELL_TILES;
    const ty = GH_PAD_Y + c.d * GH_CELL_TILES;
    const ox = 1.3 + 1.4 * hash2d(c.w, c.d, 92);
    const oy = (plateau[cIdx(c.w, c.d)] ? 1.5 : 2) + 0.9 * hash2d(c.w, c.d, 93);
    const pos = { x: (tx + ox) * TILE, y: (ty + oy) * TILE };
    if (!buildings.some((b) => Math.hypot(b.x - pos.x, b.y - pos.y) < 3 * TILE)) {
      buildings.push({
        kind: spec[0],
        team: 'blue',
        x: pos.x,
        y: pos.y,
        hw: spec[1] * TILE,
        hh: spec[2] * TILE,
      });
      placed.push(c);
      houseCount++;
    }
  }

  const blueTowerCandidates: { w: number; d: number; score: number }[] = [];
  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < DAYS; d++) {
      if (
        cells[cIdx(w, d)] === 1 &&
        region[cIdx(w, d)] === mainRegion &&
        !plateau[cIdx(w, d)] &&
        commits(w, d) < PALACE_COMMITS &&
        !(w === baseCell.w && d === baseCell.d)
      ) {
        blueTowerCandidates.push({
          w,
          d,
          score: Math.hypot(w - baseCell.w, (d - baseCell.d) * 1.6),
        });
      }
    }
  }
  blueTowerCandidates.sort((a, b) => a.score - b.score);
  for (const c of blueTowerCandidates.slice(0, 2)) {
    buildings.push({
      kind: 'tower',
      team: 'blue',
      x: (GH_PAD_X + c.w * GH_CELL_TILES + 2) * TILE,
      y: (GH_PAD_Y + c.d * GH_CELL_TILES + 2.3) * TILE,
      hw: 0.6 * TILE,
      hh: 0.6 * TILE,
    });
  }

  const redTowerCandidates: MapBuilding[] = [];
  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < DAYS; d++) {
      if (
        plateau[cIdx(w, d)] &&
        commits(w, d) < PALACE_COMMITS &&
        (w + d) % 2 === 0
      ) {
        redTowerCandidates.push({
          kind: 'tower',
          team: 'red',
          x: (GH_PAD_X + w * GH_CELL_TILES + 2) * TILE,
          y: (GH_PAD_Y + d * GH_CELL_TILES + 1.9) * TILE,
          hw: 0.6 * TILE,
          hh: 0.6 * TILE,
        });
      }
    }
  }
  const farRed = redTowerCandidates.filter(
    (b) => Math.hypot(b.x - spawn.x, b.y - spawn.y) >= 1100
  );
  const redTowers =
    farRed.length > 8
      ? Array.from({ length: 8 }, (_, i) => farRed[Math.floor(((i + 0.5) * farRed.length) / 8)])
      : farRed;
  buildings.push(...redTowers);

  const allTowers = buildings.filter((b) => b.kind === 'tower');
  for (let i = buildings.length - 1; i >= 0; i--) {
    const b = buildings[i];
    if (
      b.kind !== 'tower' &&
      b.kind !== 'goldsmith' &&
      b.kind !== 'castle' &&
      allTowers.some((t) => Math.hypot(t.x - b.x, t.y - b.y) < 2.8 * TILE)
    ) {
      buildings.splice(i, 1);
    }
  }

  return finalizeMap({
    cols: GRAPH_COLS,
    rows: GRAPH_ROWS,
    grid,
    land,
    elev,
    bridges,
    buildings,
    smith,
    spawn,
    commitsAt: (x: number, y: number) => {
      const w = Math.floor((Math.floor(x / TILE) - GH_PAD_X) / GH_CELL_TILES);
      const d = Math.floor((Math.floor(y / TILE) - GH_PAD_Y) / GH_CELL_TILES);
      return inGraph(w, d) && cells[cIdx(w, d)] === 1 ? commits(w, d) : null;
    },
  });
}

function buildDefaultIsland(): IslandMap {
  const rows = DEFAULT_ARCHIPELAGO.length;
  const cols = DEFAULT_ARCHIPELAGO[0].length;
  const idx = (x: number, y: number) => y * cols + x;
  const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows;

  const land = new Uint8Array(cols * rows);
  const elev = new Uint8Array(cols * rows);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const ch = DEFAULT_ARCHIPELAGO[y][x];
      if (ch !== '.') {
        land[idx(x, y)] = 1;
        if (ch === 'P') elev[idx(x, y)] = ELEV_PLATEAU;
      }
    }
  }

  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < cols; x++) {
      if (elev[idx(x, y)] === ELEV_PLATEAU && elev[idx(x, y + 1)] !== ELEV_PLATEAU) {
        land[idx(x, y + 1)] = 1;
        elev[idx(x, y + 1)] = ELEV_CLIFF;
      }
    }
  }

  const isFlatGround = (x: number, y: number) =>
    inBounds(x, y) && land[idx(x, y)] === 1 && elev[idx(x, y)] === ELEV_GROUND;

  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < cols; x++) {
      if (elev[idx(x, y)] !== ELEV_CLIFF || (x > 0 && elev[idx(x - 1, y)] === ELEV_CLIFF)) {
        continue;
      }
      let end = x;
      while (end + 1 < cols && elev[idx(end + 1, y)] === ELEV_CLIFF) end++;
      const span = end - x + 1;
      if (span < 3) continue;
      const stairW = span >= 5 ? 2 : 1;
      const mid = x + Math.floor((span - stairW) / 2);
      const tries = [mid];
      for (let d = 1; d <= span; d++) tries.push(mid - d, mid + d);
      const chosen = tries.find((sx) => {
        if (sx < x + 1 || sx + stairW - 1 > end - 1) return false;
        for (let k = 0; k < stairW; k++) {
          if (!isFlatGround(sx + k, y + 1)) return false;
        }
        return true;
      });
      if (chosen !== undefined) {
        for (let k = 0; k < stairW; k++) elev[idx(chosen + k, y)] = ELEV_STAIR;
      }
    }
  }

  const region = new Int16Array(cols * rows).fill(-1);
  const regionSizes: number[] = [];
  const regionGrounds: number[] = [];
  const canConnect = (e0: number, e1: number) =>
    e0 === ELEV_STAIR || e1 === ELEV_STAIR || (e0 === ELEV_PLATEAU) === (e1 === ELEV_PLATEAU);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const start = idx(x, y);
      if (!land[start] || elev[start] === ELEV_CLIFF || region[start] !== -1) continue;
      const rid = regionSizes.length;
      regionSizes.push(0);
      regionGrounds.push(0);
      const stack = [start];
      region[start] = rid;
      while (stack.length > 0) {
        const cur = stack.pop()!;
        regionSizes[rid]++;
        if (elev[cur] === ELEV_GROUND) regionGrounds[rid]++;
        const cx = cur % cols;
        const cy = Math.floor(cur / cols);
        for (const [dx, dy] of CARDINAL_DIRS) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (!inBounds(nx, ny)) continue;
          const ni = idx(nx, ny);
          if (land[ni] && elev[ni] !== ELEV_CLIFF && region[ni] === -1 && canConnect(elev[cur], elev[ni])) {
            region[ni] = rid;
            stack.push(ni);
          }
        }
      }
    }
  }

  const mainRegion = regionSizes.indexOf(Math.max(...regionSizes));
  const bridges: Bridge[] = [];
  const addBridge = (tx: number, ty: number, dx: number, dy: number, toLand: boolean) => {
    const x = tx * TILE;
    const y = ty * TILE;
    const ext = toLand ? 0.5 * TILE : 0;
    if (dx !== 0) {
      const x0 = dx > 0 ? x : x - ext;
      const x1 = dx > 0 ? x + TILE + ext : x + TILE;
      bridges.push({ x: x0, y, w: x1 - x0, h: 2 * TILE });
    } else {
      const y0 = dy > 0 ? y : y - ext;
      const y1 = dy > 0 ? y + TILE + ext : y + TILE;
      bridges.push({ x, y: y0, w: 2 * TILE, h: y1 - y0 });
    }
  };
  const isWater = (x: number, y: number) => inBounds(x, y) && land[idx(x, y)] === 0;

  for (let pass = 0; pass < regionSizes.length; pass++) {
    const parent = new Map<number, number>();
    const depth = new Map<number, number>();
    const bfs: number[] = [];
    for (let i = 0; i < region.length; i++) {
      if (region[i] !== mainRegion) continue;
      const cx = i % cols;
      const cy = Math.floor(i / cols);
      for (const [dx, dy] of CARDINAL_DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (isWater(nx, ny) && !parent.has(idx(nx, ny))) {
          parent.set(idx(nx, ny), -1 - i);
          depth.set(idx(nx, ny), 1);
          bfs.push(idx(nx, ny));
        }
      }
    }

    let found: { water: number; target: number } | null = null;
    for (let i = 0; i < bfs.length && !found; i++) {
      const cur = bfs[i];
      const cx = cur % cols;
      const cy = Math.floor(cur / cols);
      for (const [dx, dy] of CARDINAL_DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (!inBounds(nx, ny)) continue;
        const ni = idx(nx, ny);
        if (land[ni]) {
          const rid = region[ni];
          if (rid >= 0 && rid !== mainRegion && regionGrounds[rid] >= 30 && elev[ni] === ELEV_GROUND) {
            found = { water: cur, target: ni };
            break;
          }
          continue;
        }
        if (!parent.has(ni) && (depth.get(cur) ?? 0) < 14) {
          parent.set(ni, cur);
          depth.set(ni, (depth.get(cur) ?? 0) + 1);
          bfs.push(ni);
        }
      }
    }

    if (!found) break;
    const path = [found.target];
    let cur = found.water;
    while (true) {
      path.push(cur);
      const p = parent.get(cur)!;
      if (p < 0) {
        path.push(-1 - p);
        break;
      }
      cur = p;
    }

    for (let i = 1; i < path.length - 1; i++) {
      const cx = path[i] % cols;
      const cy = Math.floor(path[i] / cols);
      for (const nb of [path[i - 1], path[i + 1]]) {
        addBridge(
          cx,
          cy,
          Math.sign((nb % cols) - cx),
          Math.sign(Math.floor(nb / cols) - cy),
          land[nb] === 1
        );
      }
    }

    const merged = region[found.target];
    for (let i = 0; i < region.length; i++) {
      if (region[i] === merged) region[i] = mainRegion;
    }
  }

  const [anchorX, anchorY] = DEFAULT_SPAWN_ANCHOR;
  const clearArea = (tx: number, ty: number, rx: number, ry: number) => {
    for (let y = ty - ry; y <= ty + ry; y++) {
      for (let x = tx - rx; x <= tx + rx; x++) {
        if (!isFlatGround(x, y) || region[idx(x, y)] !== mainRegion) return false;
      }
    }
    return true;
  };

  let spawnTile: { tx: number; ty: number } | null = null;
  for (const [rx, ry] of [
    [5, 3],
    [3, 2],
    [2, 2],
    [1, 1],
    [0, 0],
  ] as const) {
    let bestD = Infinity;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const d = Math.hypot(x - anchorX, y - anchorY);
        if (d < bestD && clearArea(x, y, rx, ry)) {
          bestD = d;
          spawnTile = { tx: x, ty: y };
        }
      }
    }
    if (spawnTile) break;
  }

  const st = spawnTile ?? { tx: Math.floor(cols / 2), ty: Math.floor(rows / 2) };
  const spawn = { x: (st.tx + 0.5) * TILE, y: (st.ty + 0.5) * TILE };
  const smith: MapBuilding = {
    kind: 'goldsmith',
    team: 'blue',
    x: spawn.x - 1.75 * TILE,
    y: spawn.y - 1.1 * TILE,
    hw: 0.8 * TILE,
    hh: 0.65 * TILE,
  };
  const buildings: MapBuilding[] = [smith];
  for (const side of [-1, 1]) {
    buildings.push({
      kind: 'tower',
      team: 'blue',
      x: spawn.x + 4 * side * TILE,
      y: spawn.y - 0.2 * TILE,
      hw: 0.6 * TILE,
      hh: 0.6 * TILE,
    });
  }

  const seenPlat = new Set<number>();
  let redCount = 0;
  for (let y = 0; y < rows && redCount < 8; y++) {
    for (let x = 0; x < cols && redCount < 8; x++) {
      const start = idx(x, y);
      if (elev[start] !== ELEV_PLATEAU || seenPlat.has(start)) continue;
      const group: number[] = [];
      let hasStair = false;
      const stack = [start];
      seenPlat.add(start);
      while (stack.length > 0) {
        const cur = stack.pop()!;
        group.push(cur);
        const cx = cur % cols;
        const cy = Math.floor(cur / cols);
        if (inBounds(cx, cy + 1) && elev[idx(cx, cy + 1)] === ELEV_CLIFF) {
          for (let dx = -6; dx <= 6; dx++) {
            if (inBounds(cx + dx, cy + 1) && elev[idx(cx + dx, cy + 1)] === ELEV_STAIR) {
              hasStair = true;
            }
          }
        }
        for (const [dx, dy] of CARDINAL_DIRS) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (inBounds(nx, ny) && elev[idx(nx, ny)] === ELEV_PLATEAU && !seenPlat.has(idx(nx, ny))) {
            seenPlat.add(idx(nx, ny));
            stack.push(idx(nx, ny));
          }
        }
      }
      if (!hasStair || group.length < 12) continue;
      const avgX = group.reduce((s, t) => s + (t % cols), 0) / group.length;
      const avgY = group.reduce((s, t) => s + Math.floor(t / cols), 0) / group.length;
      let centerTile = group[0];
      let bestDist = Infinity;
      for (const t of group) {
        const d = Math.hypot((t % cols) - avgX, Math.floor(t / cols) - avgY);
        if (d < bestDist) {
          bestDist = d;
          centerTile = t;
        }
      }
      buildings.push({
        kind: 'tower',
        team: 'red',
        x: ((centerTile % cols) + 0.5) * TILE,
        y: (Math.floor(centerTile / cols) + 0.9) * TILE,
        hw: 0.6 * TILE,
        hh: 0.6 * TILE,
      });
      redCount++;
    }
  }

  return finalizeMap({
    cols,
    rows,
    grid: null,
    land,
    elev,
    bridges,
    buildings,
    smith,
    spawn,
    props: [
      ...DEFAULT_TREES.map(([x, y]) => ({
        kind: 'treeBushy',
        x: x * TILE,
        y: y * TILE,
        solid: (TREE_SOLID.treeBushy ?? 0.3) * TILE,
      })),
      ...DEFAULT_BUSHES.map(([x, y], i) => ({
        kind: i % 2 === 0 ? 'bush3' : 'bush4',
        x: x * TILE,
        y: y * TILE,
        solid: 0,
      })),
    ],
    commitsAt: () => null,
  });
}

// ---------------------------------------------------------------------------
// Game Logic Helpers
// ---------------------------------------------------------------------------

const FX_LIFE: Record<FxKind, number> = {
  skull: 1.4,
  boom: 0.5,
  bigBoom: 0.72,
  fireRing: 0.8,
  dust: 0.55,
  heal: 0.92,
  splash: 0.65,
};

function addPopup(state: GameState, x: number, y: number, text: string, color: string) {
  state.popups.push({ x, y, text, color, life: 1.1 });
  if (state.popups.length > 24) state.popups.shift();
}

function addFx(
  state: GameState,
  kind: FxKind,
  x: number,
  y: number,
  scale = 1,
  flip = false,
  on: Hostile | null = null
) {
  state.fx.push({ kind, x, y, t: 0, life: FX_LIFE[kind], scale, flip, on });
  if (state.fx.length > 40) state.fx.shift();
}

const enemyHpForWave = (kind: EnemyKind, wave: number) => {
  const s = ENEMY_STATS[kind];
  return Math.min(s.hpCap, s.hp + s.hpPerWave * (wave - 1));
};

const sizeScale = (e: Hostile) => (e.kind === 'chief' ? 1.5 : 1);
const isKegHidden = (e: Hostile) => e.mode === 'hidden' || e.mode === 'hiding';

function initialSpecial(kind: EnemyKind, idx: number): number {
  if (kind === 'keg') return 2 + (idx % 5) * 0.7;
  if (kind === 'lancer') return 1.5;
  return kind === 'chief' ? 3 : 0;
}

function createHostile(
  kind: EnemyKind,
  x: number,
  y: number,
  level: number,
  idx: number
): Hostile {
  const hp = enemyHpForWave(kind, level);
  return {
    kind,
    x,
    y,
    facing: 1,
    hp,
    maxHp: hp,
    hx: 0,
    hy: 0,
    turn: 0,
    anim: 0.37 * idx,
    moving: false,
    stuck: 0,
    alerted: false,
    cooldown: 0,
    action: 0,
    actionTotal: 0,
    respawn: 0,
    phase: 1.7 * idx,
    level,
    hurt: 0,
    aimX: 1,
    aimY: 0,
    mode: kind === 'keg' ? 'hidden' : '',
    timer: 0,
    special: initialSpecial(kind, idx),
    run: 0,
    struck: false,
    ward: null,
  };
}

function resetHostileMode(e: Hostile) {
  e.mode = e.kind === 'keg' ? 'hidden' : '';
  e.timer = 0;
  e.run = 0;
  e.ward = null;
  e.alerted = false;
  e.stuck = 0;
  e.turn = 0;
}

const STAND_OFFSETS: readonly [number, number][] = [
  [0, 0],
  [-16, -10],
  [16, -10],
  [-16, 8],
  [16, 8],
];

function isPointClear(state: GameState, x: number, y: number): boolean {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if ((!state.map.isLand(tx, ty) && !state.map.isBridge(x, y)) || state.map.elevAt(x, y) === ELEV_CLIFF) {
    return false;
  }
  if (tx < 0 || ty < 0 || tx >= state.map.cols || ty >= state.map.rows) return true;
  const cell = ty * state.map.cols + tx;
  const bList = state.buildingCells[cell];
  if (bList) {
    for (const b of bList) {
      if (insideBuilding(b, x, y)) return false;
    }
  }
  const tList = state.treeCells[cell];
  if (tList) {
    for (const t of tList) {
      if (state.felled.has(t.index)) continue;
      const dx = x - t.x;
      const dy = y - t.y;
      if (dx * dx + dy * dy < t.r * t.r) return false;
    }
  }
  return true;
}

function canStandAt(state: GameState, x: number, y: number): boolean {
  for (const [ox, oy] of STAND_OFFSETS) {
    if (!isPointClear(state, x + ox, y + oy)) return false;
  }
  return true;
}

function randomSpawnPoint(
  state: GameState,
  seed: number,
  awayFromSpawn = false
): { x: number; y: number } {
  const { map } = state;
  const blue = map.spawns.blue;
  if (map.openTiles.length === 0) return { x: blue.x, y: blue.y };
  const rng = lcg(seed);
  for (let i = 0; i < 400; i++) {
    const t = map.openTiles[Math.floor(rng() * map.openTiles.length)];
    const x = ((t % map.cols) + 0.5) * TILE;
    const y = (Math.floor(t / map.cols) + 0.5) * TILE;
    if (i < 300 && awayFromSpawn && Math.hypot(x - blue.x, y - blue.y) <= 620) continue;
    if (canStandAt(state, x, y)) return { x, y };
  }
  return { x: blue.x, y: blue.y };
}

function canStepTo(state: GameState, entity: { x: number; y: number }, x: number, y: number): boolean {
  return (
    state.map.walkable(x, y) &&
    canStandAt(state, x, y) &&
    state.map.canStep(entity.x, entity.y, x, y)
  );
}

const FLOW_DIRS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];

function ensureWalkGrid(state: GameState) {
  if (state.walkVersion === 1) return;
  state.walkVersion = 1;
  const { cols, rows } = state.map;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      state.walkGrid[y * cols + x] =
        state.map.reachable(x, y) && canStandAt(state, (x + 0.5) * TILE, (y + 0.5) * TILE) ? 1 : 0;
    }
  }
  state.flowVersion = -1;
}

function updateFlowField(state: GameState) {
  ensureWalkGrid(state);
  const { cols, rows } = state.map;
  const p = state.player;
  const px = Math.min(cols - 1, Math.max(0, Math.floor(p.x / TILE)));
  const py = Math.min(rows - 1, Math.max(0, Math.floor(p.y / TILE)));
  const pTile = py * cols + px;
  if (state.flowTile === pTile && state.flowVersion === state.walkVersion) return;
  state.flowTile = pTile;
  state.flowVersion = state.walkVersion;

  const flow = state.flow;
  flow.fill(-1);
  flow[pTile] = 0;
  const queue = [pTile];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    const cx = cur % cols;
    const cy = (cur - cx) / cols;
    for (const [dx, dy] of FLOW_DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = ny * cols + nx;
      if (
        flow[ni] === -1 &&
        state.walkGrid[ni] &&
        (dx === 0 || dy === 0 || (state.walkGrid[cy * cols + nx] && state.walkGrid[ny * cols + cx])) &&
        state.map.canStep((cx + 0.5) * TILE, (cy + 0.5) * TILE, (nx + 0.5) * TILE, (ny + 0.5) * TILE)
      ) {
        flow[ni] = flow[cur] + 1;
        queue.push(ni);
      }
    }
  }
}

function flowNextStep(
  state: GameState,
  x: number,
  y: number,
  groundOnly = false
): { x: number; y: number; pathTiles: number } | null {
  const { cols, rows } = state.map;
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return null;
  const d = state.flow[ty * cols + tx];
  if (d === -1) {
    let bestD = Infinity;
    let bx = -1;
    let by = -1;
    for (const [dx, dy] of FLOW_DIRS) {
      const nx = tx + dx;
      const ny = ty + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nd = state.flow[ny * cols + nx];
      if ((!groundOnly || state.map.elev[ny * cols + nx] === 0) && nd !== -1 && nd < bestD) {
        bestD = nd;
        bx = nx;
        by = ny;
      }
    }
    return bx < 0 ? null : { x: (bx + 0.5) * TILE, y: (by + 0.5) * TILE, pathTiles: bestD + 1 };
  }
  if (d <= 1) return { x: state.player.x, y: state.player.y, pathTiles: d };

  let bestD = d;
  let bx = -1;
  let by = -1;
  for (const [dx, dy] of FLOW_DIRS) {
    const nx = tx + dx;
    const ny = ty + dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    const nd = state.flow[ny * cols + nx];
    if (
      nd !== -1 &&
      nd < bestD &&
      (!groundOnly || state.map.elev[ny * cols + nx] === 0) &&
      (dx === 0 || dy === 0 || (state.walkGrid[ty * cols + nx] && state.walkGrid[ny * cols + tx]))
    ) {
      bestD = nd;
      bx = nx;
      by = ny;
    }
  }
  return bx < 0 ? null : { x: (bx + 0.5) * TILE, y: (by + 0.5) * TILE, pathTiles: d };
}

function fleeVector(state: GameState, entity: { x: number; y: number }): { x: number; y: number } {
  const { cols, rows } = state.map;
  const tx = Math.floor(entity.x / TILE);
  const ty = Math.floor(entity.y / TILE);
  if (tx >= 0 && ty >= 0 && tx < cols && ty < rows) {
    let bestD = state.flow[ty * cols + tx];
    let bx = -1;
    let by = -1;
    for (const [dx, dy] of FLOW_DIRS) {
      const nx = tx + dx;
      const ny = ty + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nd = state.flow[ny * cols + nx];
      if (
        nd > bestD &&
        (dx === 0 || dy === 0 || (state.walkGrid[ty * cols + nx] && state.walkGrid[ny * cols + tx]))
      ) {
        bestD = nd;
        bx = nx;
        by = ny;
      }
    }
    if (bx >= 0) {
      const vx = (bx + 0.5) * TILE - entity.x;
      const vy = (by + 0.5) * TILE - entity.y;
      const len = Math.hypot(vx, vy) || 1;
      return { x: vx / len, y: vy / len };
    }
  }
  const vx = entity.x - state.player.x;
  const vy = entity.y - state.player.y;
  const len = Math.hypot(vx, vy) || 1;
  return { x: vx / len, y: vy / len };
}

function stateRand(state: GameState, salt: number): number {
  state.seed++;
  return ((Math.imul(state.seed + salt, 0x9e3779b1) >>> 0) % 10000) / 10000;
}

function hurtPlayer(
  state: GameState,
  dmg: number,
  sx: number,
  sy: number,
  knock = 14,
  color = '#ff9a8a'
) {
  const p = state.player;
  if (p.down > 0 || p.invuln > 0) return;
  const scaled = Math.max(1, Math.round(dmg * Math.min(2, 1 + 0.05 * (state.wave - 1))));
  p.hp = Math.max(0, p.hp - scaled);
  p.hurt = 0.2;
  addPopup(state, p.x, p.y - 40, `-${scaled}`, color);
  const dx = p.x - sx;
  const dy = p.y - sy;
  state.events.push({ type: 'impact', target: p, dx, dy });
  if (p.hp <= 0) {
    p.lives = Math.max(0, p.lives - 1);
    p.down = 1.6;
    p.action = 0;
    p.burning = 0;
    p.kx = 0;
    p.ky = 0;
    addPopup(
      state,
      p.x,
      p.y - 60,
      p.lives > 0 ? `${p.name} is down` : 'no lives left',
      '#ffd0bd'
    );
    state.events.push({ type: 'down' });
    return;
  }
  state.events.push({ type: 'hurt' });
  if (knock <= 0) return;
  const dist = Math.hypot(dx, dy) || 1;
  p.kx += (dx / dist) * knock * 12;
  p.ky += (dy / dist) * knock * 12;
}

function ignitePlayer(state: GameState) {
  const p = state.player;
  if (p.down > 0 || p.invuln > 0) return;
  if (p.burning <= 0) p.burnTick = 0.5;
  p.burning = 3;
}

function defeatHostile(state: GameState, e: Hostile, creditKill: boolean, dropLoot: boolean) {
  if (creditKill) {
    const gold = e.kind === 'chief' ? 8 : 2;
    state.defeated++;
    state.kills[e.kind]++;
    state.player.bag.gold += gold;
    addPopup(state, e.x, e.y - (e.kind === 'chief' ? 154 : 96), `+${gold} gold`, '#ffd76e');
    state.events.push({ type: 'kill', kind: e.kind, x: e.x, y: e.y });
  }
  if (dropLoot) {
    const skullScale =
      e.kind === 'chief'
        ? 1.4
        : e.kind === 'torch' || e.kind === 'bomber' || e.kind === 'keg'
          ? 0.8
          : 0.9;
    addFx(state, 'skull', e.x, e.y, skullScale, e.facing < 0);
    const meatCount =
      e.kind === 'chief' ? 3 : stateRand(state, 71) < ENEMY_STATS[e.kind].meat ? 1 : 0;
    for (let i = 0; i < meatCount; i++) {
      const ang = (i / Math.max(1, meatCount)) * Math.PI * 2 + e.phase;
      const dist = meatCount > 1 ? 36 : 0;
      let mx = e.x + Math.cos(ang) * dist;
      let my = e.y + Math.sin(ang) * dist * 0.6;
      if (!state.map.walkable(mx, my)) {
        mx = e.x;
        my = e.y;
      }
      if (state.meats.length >= 16) state.meats.shift();
      state.meats.push({ x: mx, y: my, life: 22, heal: 14, phase: stateRand(state, 3) });
      if (state.meats.length > 14) state.meats.shift();
    }
  }
  resetHostileMode(e);
  e.hurt = 0;
  e.action = 0;
  if (e.kind === 'chief') {
    e.hp = 0;
    e.respawn = Infinity;
    state.chiefsDown++;
    addFx(state, 'bigBoom', e.x, e.y - 30, 1.3);
    addPopup(state, e.x, e.y - 130, 'the goblin chief is slain', '#ffe08a');
    return;
  }
  e.respawn = 16;
  e.maxHp = enemyHpForWave(e.kind, state.wave);
  e.hp = e.maxHp;
  if (creditKill) addPopup(state, e.x, e.y - 72, 'defeated', '#d7f0c0');
}

function triggerExplosion(
  state: GameState,
  x: number,
  y: number,
  radius: number,
  playerDmg: number,
  enemyDmg: number,
  source: Hostile | null,
  style: 'small' | 'big' | 'fire'
) {
  const scale = radius / 80;
  addFx(
    state,
    style === 'small' ? 'boom' : style === 'big' ? 'bigBoom' : 'fireRing',
    x,
    y,
    scale
  );
  if (!state.map.isLand(Math.floor(x / TILE), Math.floor(y / TILE)) && !state.map.isBridge(x, y)) {
    addFx(state, 'splash', x, y, scale);
  }
  const p = state.player;
  if (Math.hypot(p.x - x, p.y - y) < radius + 12 && p.down <= 0 && p.invuln <= 0) {
    hurtPlayer(state, playerDmg, x, y, 40);
    if (style === 'fire') ignitePlayer(state);
  }
  for (const h of state.hostiles) {
    if (h === source || h.respawn > 0 || enemyDmg <= 0 || Math.hypot(h.x - x, h.y - y) > radius + 10) {
      continue;
    }
    if (h.kind === 'keg') {
      if (h.mode === 'fuse') {
        h.timer = Math.min(h.timer, 0.3);
      } else {
        h.mode = 'fuse';
        h.timer = 0.3;
        h.alerted = true;
        addPopup(state, h.x, h.y - 70, '!', '#ffb36b');
      }
      continue;
    }
    hurtHostile(state, h, enemyDmg, x, y);
  }
}

function detonateKeg(state: GameState, e: Hostile, creditKill: boolean) {
  const { x, y } = e;
  defeatHostile(state, e, creditKill, false);
  triggerExplosion(state, x, y, 96, 22, 45, e, 'big');
}

function hurtHostile(
  state: GameState,
  e: Hostile,
  dmg: number,
  sx: number,
  sy: number,
  push = 0
): boolean {
  if (e.respawn > 0) return false;
  e.hp -= dmg;
  e.hurt = 0.2;
  addPopup(state, e.x, e.y - 56 * sizeScale(e), `${dmg}`, '#ffe6a3');
  if (e.kind === 'keg' && isKegHidden(e)) {
    e.mode = 'popping';
    e.timer = 0.5;
    addFx(state, 'dust', e.x, e.y, 0.8);
  }
  const dx = e.x - sx;
  const dy = e.y - sy;
  let pushed = 0;
  if (e.hp > 0 && push && e.kind !== 'chief' && e.mode !== 'charge') {
    const ox = e.x;
    const oy = e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const px = (dx / dist) * push;
    const py = (dy / dist) * push;
    if (
      state.map.walkable(e.x + px, e.y + py) &&
      state.canStand(e.x + px, e.y + py) &&
      state.map.canStep(e.x, e.y, e.x + px, e.y + py)
    ) {
      e.x += px;
      e.y += py;
    }
    pushed = Math.hypot(e.x - ox, e.y - oy);
  }
  state.events.push({ type: 'impact', target: e, dx, dy, pushed });
  if (e.hp > 0) return false;
  if (e.kind === 'keg' && e.mode === 'fuse') {
    detonateKeg(state, e, true);
  } else {
    defeatHostile(state, e, true, true);
  }
  return true;
}

function hurtTurret(state: GameState, t: Turret, dmg: number) {
  if (t.team !== 'red' || t.dead) return;
  t.hp = Math.max(0, t.hp - dmg);
  t.action = 0;
  state.events.push({
    type: 'impact',
    target: t,
    dx: t.x - state.player.x,
    dy: t.y - state.player.y,
  });
  addPopup(state, t.x, t.y - 142, `${dmg}`, '#ffe6a3');
  if (t.hp <= 0) {
    t.dead = true;
    state.towersDown++;
    state.player.bag.gold += 4;
    state.events.push({ type: 'tower', index: t.building });
    addPopup(state, t.x, t.y - 168, 'tower archer defeated', '#d7f0c0');
    addPopup(state, t.x, t.y - 192, '+4 gold', '#ffd76e');
  }
}

function getSmithStatus(state: GameState): SmithStatus {
  const p = state.player;
  const near = distToBuilding(state.map.smith, p.x, p.y) <= 84;
  if (p.weapon < MAX_WEAPON) {
    const cost = UPGRADE_COSTS[p.weapon] ?? null;
    return {
      near,
      item: 'weapon',
      cost,
      canAfford: cost !== null && p.bag.gold >= cost,
      weapon: p.weapon,
    };
  }
  if (p.lives < 5) {
    return {
      near,
      item: 'life',
      cost: 8,
      canAfford: p.bag.gold >= 8,
      weapon: p.weapon,
    };
  }
  return { near, item: null, cost: null, canAfford: false, weapon: p.weapon };
}

function nearestSheep(state: GameState): Sheep | null {
  const p = state.player;
  let best: Sheep | null = null;
  let bestDist = 78;
  for (const s of state.sheep) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

function isSheepWalkable(state: GameState, x: number, y: number): boolean {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  return (
    state.map.reachable(tx, ty) &&
    state.map.isLand(tx, ty) &&
    state.map.elevAt(x, y) === 0 &&
    !state.map.buildings.some((b) => insideBuilding(b, x, y))
  );
}

// ---------------------------------------------------------------------------
// Audio Synth
// ---------------------------------------------------------------------------

function createAudioEngine() {
  let muted = false;
  let audio: { ctx: AudioContext; master: GainNode } | null = null;
  let lastType = '';
  let lastTime = 0;

  const ensureCtx = () => {
    if (!audio) {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.18;
      master.connect(ctx.destination);
      audio = { ctx, master };
    }
    if (audio.ctx.state === 'suspended') {
      void audio.ctx.resume();
    }
    return audio;
  };

  const tone = (
    type: OscillatorType,
    f0: number,
    f1: number,
    delay: number,
    dur: number,
    gain: number
  ) => {
    const { ctx, master } = ensureCtx();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  };

  return {
    play(ev: GameEvent) {
      if (muted) return;
      const now = performance.now();
      if (ev.type === lastType && now - lastTime < 45) return;
      lastType = ev.type;
      lastTime = now;
      switch (ev.type) {
        case 'swing':
          tone('triangle', 420, 260, 0, 0.06, 0.25);
          break;
        case 'hit':
          tone('square', 220, 110, 0, 0.08, 1);
          break;
        case 'mine':
          tone('triangle', 880, 880, 0, 0.06, 1);
          tone('triangle', 1320, 1320, 0.06, 0.06, 1);
          break;
        case 'tower':
          tone('square', 140, 60, 0, 0.25, 1);
          break;
        case 'kill':
          tone('square', 330, 660, 0, 0.1, 1);
          break;
        case 'hurt':
          tone('sawtooth', 160, 80, 0, 0.15, 1);
          break;
        case 'down':
          tone('sawtooth', 300, 60, 0, 0.5, 1);
          break;
        case 'wave':
          tone('square', 196, 196, 0, 0.18, 1);
          tone('square', 262, 262, 0.18, 0.18, 1);
          break;
        case 'buy':
          tone('triangle', 523, 523, 0, 0.07, 1);
          tone('triangle', 659, 659, 0.07, 0.07, 1);
          tone('triangle', 784, 784, 0.14, 0.07, 1);
          break;
        case 'heal':
          tone('sine', 660, 990, 0, 0.12, 1);
          break;
        case 'sheepHurt':
          tone('triangle', 700, 500, 0, 0.12, 0.5);
          break;
        case 'sheepLost':
          tone('sine', 500, 200, 0, 0.4, 1);
          break;
      }
    },
    setMuted(m: boolean) {
      muted = m;
      if (audio) {
        audio.master.gain.setValueAtTime(m ? 0 : 0.18, audio.ctx.currentTime);
      }
    },
    dispose() {
      void audio?.ctx.close();
      audio = null;
    },
  };
}

// ---------------------------------------------------------------------------
// Canvas Drawing Helpers & Caches
// ---------------------------------------------------------------------------

const impactMap = new WeakMap<
  object,
  { at: number; dx: number; dy: number; x: number; y: number; flash: number }
>();
const goldAnimMap = new WeakMap<Player, { value: number; at: number }>();
const waterPatternMap = new WeakMap<HTMLImageElement, CanvasPattern>();
const overviewMapCache = new WeakMap<IslandMap, HTMLCanvasElement>();
const chunkMapCache = new WeakMap<
  Map<string, HTMLImageElement>,
  WeakMap<IslandMap, Map<number, HTMLCanvasElement>>
>();
const bridgeTileCache = new WeakMap<
  IslandMap,
  { tiles: Set<number>; horizontal: Set<number> }
>();
const shadowGradCache = new WeakMap<
  CanvasRenderingContext2D,
  { east: CanvasGradient; south: CanvasGradient }
>();
const deadTowerCache = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
const turretByBuildingCache = new WeakMap<Turret[], Map<number, Turret>>();
const textWidthCache = new Map<string, number>();
function cachedTextWidth(ctx: CanvasRenderingContext2D, font: string, text: string): number {
  const key = `${font}|${text}`;
  const hit = textWidthCache.get(key);
  if (hit !== undefined) return hit;
  ctx.font = font;
  const w = ctx.measureText(text).width;
  if (textWidthCache.size > 512) textWidthCache.clear();
  textWidthCache.set(key, w);
  return w;
}
const reusableHiddenProps = new Set<number>();
const reusableActiveTiles: number[] = [];

const renderCtxState = { low: false, calm: false, time: 0 };
const zeroImpact = { x: 0, y: 0, flash: 0 };

let tintCanvas: HTMLCanvasElement | null = null;
let tintCtx: CanvasRenderingContext2D | null = null;

function drawSpriteFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  spec: SpriteSpec,
  x: number,
  y: number,
  scale: number,
  flip: boolean
) {
  const w = spec.pitch * scale;
  const h = spec.height * scale;
  const top = y + spec.anchorY * scale - h;
  if (flip) {
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, spec.pitch, spec.height, -w / 2, top, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(img, sx, sy, spec.pitch, spec.height, x - w / 2, top, w, h);
  }
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  bank: Map<string, HTMLImageElement>,
  spec: SpriteSpec,
  frame: number,
  x: number,
  y: number,
  scale: number,
  flip = false
) {
  const img = bank.get(spec.src);
  if (!img) return;
  const f = ((frame % spec.frames) + spec.frames) % spec.frames;
  drawSpriteFrame(ctx, img, f * spec.pitch, spec.row * spec.height, spec, x, y, scale, flip);
}

function drawTintedSprite(
  ctx: CanvasRenderingContext2D,
  bank: Map<string, HTMLImageElement>,
  spec: SpriteSpec,
  frame: number,
  x: number,
  y: number,
  scale: number,
  flip: boolean,
  color: string,
  alpha: number
) {
  if (alpha <= 0.01) return;
  const img = bank.get(spec.src);
  if (!img) return;
  if (!tintCanvas) {
    tintCanvas = document.createElement('canvas');
    tintCanvas.width = 320;
    tintCanvas.height = 320;
    tintCtx = tintCanvas.getContext('2d');
  }
  const tc = tintCtx;
  if (!tc || !tintCanvas) return;
  const f = ((frame % spec.frames) + spec.frames) % spec.frames;
  tc.imageSmoothingEnabled = false;
  tc.globalCompositeOperation = 'source-over';
  tc.clearRect(0, 0, spec.pitch, spec.height);
  tc.drawImage(img, f * spec.pitch, spec.row * spec.height, spec.pitch, spec.height, 0, 0, spec.pitch, spec.height);
  tc.globalCompositeOperation = 'source-in';
  tc.fillStyle = color;
  tc.fillRect(0, 0, spec.pitch, spec.height);
  tc.globalCompositeOperation = 'source-over';
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * Math.min(1, alpha);
  drawSpriteFrame(ctx, tintCanvas as unknown as HTMLImageElement, 0, 0, spec, x, y, scale, flip);
  ctx.globalAlpha = prev;
}

const loopFrame = (spec: SpriteSpec, t: number, fps = spec.fps) =>
  spec.frames > 1 ? Math.floor(t * fps) % spec.frames : 0;

const actionFrame = (spec: SpriteSpec, rem: number, total: number) =>
  total <= 0 || spec.frames <= 1
    ? 0
    : Math.min(spec.frames - 1, Math.max(0, Math.floor((1 - rem / total) * spec.frames)));

function getImpact(target: object | undefined) {
  const rec = target && impactMap.get(target);
  if (!rec) return zeroImpact;
  const dt = renderCtxState.time - rec.at;
  if (dt < 0 || dt >= 0.12) return zeroImpact;
  const k = renderCtxState.calm ? 0 : (1 - dt / 0.12) ** 2;
  rec.x = rec.dx * k;
  rec.y = rec.dy * k;
  rec.flash = Math.max(0, 1 - dt / 0.032);
  return rec;
}

function drawShadow(
  ctx: CanvasRenderingContext2D,
  bank: Map<string, HTMLImageElement>,
  x: number,
  y: number,
  w: number,
  alpha: number
) {
  if (renderCtxState.low) return;
  const img = bank.get(PROPS_SPRITES.shadow.src);
  if (!img) return;
  const size = 0.62 * w * 3;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, 0, 0, 192, 192, x - size / 2, y - size / 2 + 0.16 * w, size, size);
  ctx.globalAlpha = 1;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

const UI_FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

function drawTelegraph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  progress: number,
  t: number
) {
  const p = Math.max(0, Math.min(1, progress));
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(214, 48, 36, ${0.1 + 0.1 * p})`;
  ctx.fill();
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = -(40 * t);
  ctx.lineWidth = 3;
  ctx.strokeStyle = `rgba(255, 86, 64, ${0.55 + 0.4 * p})`;
  ctx.stroke();
  ctx.setLineDash([]);
  if (p > 0) {
    ctx.beginPath();
    ctx.arc(x, y, r * p, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 70, 46, ${0.16 + 0.14 * p})`;
    ctx.fill();
  }
  ctx.restore();
}

const CLOUD_FIELD = (() => {
  const rng = lcg(7919);
  return Array.from({ length: 26 }, (_, i) => ({
    sprite: CLOUDS[i % CLOUDS.length],
    x: rng(),
    y: rng(),
    speed: 12 + 20 * rng(),
    scale: 0.8 + 0.7 * rng(),
    alpha: 0.5 + 0.3 * rng(),
  }));
})();

// ---------------------------------------------------------------------------
// Enemy Guide & Portraits
// ---------------------------------------------------------------------------

const ENEMY_GUIDE: { kind: EnemyKind; tip: string }[] = [
  { kind: 'warrior', tip: 'Swings a sword up close. Three sword hits see one off.' },
  { kind: 'archer', tip: 'Shoots from a distance, even across water. Close in, or answer with the bow.' },
  { kind: 'torch', tip: 'Fast and fragile. Its torch sets you alight for a moment; the burn goes out by itself.' },
  { kind: 'bomber', tip: 'Lobs dynamite, then backs away. Step out of the red circle before the stick lands.' },
  { kind: 'lancer', tip: 'Braces, then charges down the red lane. Sidestep, then strike while it gets its breath back.' },
  { kind: 'keg', tip: 'Hides as a barrel. Come close and it runs at you and blows up: hit it before its fuse is lit, or run.' },
  { kind: 'monk', tip: 'Never fights, but heals the raiders around it and runs from you. Take it out first.' },
  { kind: 'chief', tip: 'Comes every fifth wave and hunts you down. His torch burns, and he slams the ground in a ring of fire. Kite him with the bow, or lead him to the blue towers.' },
];

const PORTRAIT_SPECS: Record<
  EnemyKind,
  { sprite: SpriteSpec; cx: number; cy: number; size: number }
> = {
  warrior: { sprite: WARRIOR_SPRITES.black.idle, cx: 101, cy: 92, size: 96 },
  archer: { sprite: ARCHER_SPRITES.black.idle, cx: 92, cy: 88, size: 92 },
  torch: { sprite: TORCH_RED.idle, cx: 89, cy: 86, size: 92 },
  bomber: { sprite: TNT_GOBLIN.idle, cx: 101, cy: 98, size: 96 },
  keg: { sprite: KEG_SPRITES.peek, cx: 64, cy: 58, size: 86 },
  lancer: { sprite: LANCER_BLACK.idle, cx: 149, cy: 160, size: 96 },
  monk: { sprite: MONK_SPRITES.idle, cx: 96, cy: 98, size: 80 },
  chief: { sprite: TORCH_YELLOW.idle, cx: 89, cy: 86, size: 92 },
};

function EnemyPortrait({
  kind,
  bank,
}: {
  kind: EnemyKind;
  bank: Map<string, HTMLImageElement> | null;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !bank) return;
    const spec = PORTRAIT_SPECS[kind];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const img = bank.get(spec.sprite.src);
    if (img) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        spec.cx - spec.size / 2,
        spec.sprite.row * spec.sprite.height + spec.cy - spec.size / 2,
        spec.size,
        spec.size,
        0,
        0,
        canvas.width,
        canvas.height
      );
    }
  }, [kind, bank]);

  return (
    <canvas
      ref={ref}
      className="enemyPortrait"
      width={96}
      height={96}
      aria-hidden="true"
    />
  );
}

// ---------------------------------------------------------------------------
// Sub-UI Components
// ---------------------------------------------------------------------------

function VolumeIcon({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M22 22L2 2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d="M17 10C17.6296 10.7667 18 11.7054 18 12.7195C18 13.1635 17.929 13.593 17.7963 14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d="M20 8C21.2508 9.22951 22 10.7952 22 12.5C22 13.9164 21.4829 15.2367 20.5906 16.348" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d="M14 14C14 17.1452 14 19.5313 13.074 19.9227C12.1481 20.3141 11.0583 19.2021 8.8787 16.9781C7.7499 15.8264 7.106 15.5713 5.5 15.5713C4.3879 15.5713 3.02749 15.7187 2.33706 14.6643C2 14.1496 2 13.4331 2 12C2 10.5669 2 9.85038 2.33706 9.33566C3.02749 8.28131 4.3879 8.42869 5.5 8.42869C6.60725 8.42869 7.3569 8.43869 7.96 7.96M14 9.5C14 6.3548 14.026 4.46866 13.1 4.0773C12.3292 3.75147 11.5323 4.46765 10 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14 14.8135V9.18646C14 6.04126 14 4.46866 13.0747 4.0773C12.1494 3.68593 11.0603 4.79793 8.88232 7.02192C7.75439 8.17365 7.11085 8.42869 5.50604 8.42869C4.10257 8.42869 3.40084 8.42869 2.89675 8.77262C1.85035 9.48655 2.00852 10.882 2.00852 12C2.00852 13.118 1.85035 14.5134 2.89675 15.2274C3.40084 15.5713 4.10257 15.5713 5.50604 15.5713C7.11085 15.5713 7.75439 15.8264 8.88232 16.9781C11.0603 19.2021 12.1494 20.3141 13.0747 19.9227C14 19.5313 14 17.9587 14 14.8135Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      <path d="M17 9C17.6254 9.81968 18 10.8634 18 12C18 13.1366 17.6254 14.1803 17 15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      <path d="M20 7C21.2508 8.36613 22 10.1057 22 12C22 13.8943 21.2508 15.6339 20 17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

const calcScore = (r: RunStats) => r.defeated + 3 * r.towers + 10 * r.chiefs + 2 * r.sheep;
const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const BEST_STORAGE_KEY = 'portfolio-island:best';
const MUTED_STORAGE_KEY = 'portfolio-island:muted';
const GH_CACHE_PREFIX = 'pixel-islands:gh-days:';
const GH_USERNAME = 'krreeshhh';

const CONTROLS_LIST = [
  { keys: 'W A S D  /  ARROWS', does: 'Walk' },
  { keys: 'SPACE  /  J  /  Q', does: 'Swing: fight, mine gold, destroy enemy towers' },
  { keys: 'E  /  ENTER', does: 'Upgrade your weapon at the goldsmith, or pat a sheep' },
  { keys: 'MOUSE WHEEL  /  + −', does: 'Zoom' },
  { keys: 'O  /  F', does: 'Overview of the whole island / follow the captain' },
  { keys: 'DRAG', does: 'Pan the camera' },
  { keys: 'P', does: 'Pause (or the pause button, top right)' },
  { keys: 'M', does: 'Sound on or off' },
  { keys: 'R', does: 'Restart the island' },
  { keys: '?  /  H', does: 'Show this list' },
  { keys: 'ESC', does: 'Close' },
];

const KEY_TO_DIR: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  w: 'up',
  ArrowUp: 'up',
  s: 'down',
  ArrowDown: 'down',
  a: 'left',
  ArrowLeft: 'left',
  d: 'right',
  ArrowRight: 'right',
};

const SWING_KEYS = [' ', 'j', 'q'];
const ACT_KEYS = ['e', 'Enter'];
const HELP_KEYS = ['?', 'h'];
const normKey = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
const isInteractiveTarget = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest("button, a, input, textarea, select, [role='dialog']");

function TouchControls({
  stickRef,
  attackHeldRef,
  canUse,
  onAct,
  onSwing,
}: {
  stickRef: RefObject<{ dx: number; dy: number }>;
  attackHeldRef: RefObject<string | null>;
  canUse: boolean;
  onAct: () => void;
  onSwing: (pointerType?: string) => void;
}) {
  const baseRef = useRef<HTMLSpanElement>(null);
  const originRef = useRef({ x: 0, y: 0, radius: 0 });
  const capturesRef = useRef(
    new Map<HTMLElement, { id: number; release: () => void }>()
  );

  const releasePointer = useCallback((pointerId?: number) => {
    for (const [el, entry] of capturesRef.current) {
      if (pointerId === undefined || pointerId === entry.id) {
        capturesRef.current.delete(el);
        entry.release();
        if (el.hasPointerCapture(entry.id)) el.releasePointerCapture(entry.id);
      }
    }
  }, []);

  useEffect(() => {
    const onBlur = () => releasePointer();
    const onVis = () => {
      if (document.hidden) onBlur();
    };
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis);
      onBlur();
    };
  }, [releasePointer]);

  const acquire = (e: React.PointerEvent<HTMLElement>, release: () => void) => {
    const el = e.currentTarget;
    if (e.button !== 0 || capturesRef.current.has(el)) return false;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    capturesRef.current.set(el, { id: e.pointerId, release });
    return true;
  };

  const onEnd = (e: React.PointerEvent<HTMLElement>) => releasePointer(e.pointerId);

  return (
    <div
      className="touchControls"
      onPointerUp={onEnd}
      onPointerCancel={onEnd}
      onLostPointerCapture={onEnd}
      onContextMenu={(e) => e.preventDefault()}
    >
      <button
        type="button"
        className="stickZone"
        aria-label="Movement joystick"
        tabIndex={-1}
        onPointerDown={(e) => {
          const zone = e.currentTarget;
          const base = baseRef.current;
          if (
            !base ||
            !acquire(e, () => {
              stickRef.current = { dx: 0, dy: 0 };
              delete zone.dataset.active;
              zone.removeAttribute('style');
            })
          ) {
            return;
          }
          const rect = zone.getBoundingClientRect();
          originRef.current = {
            x: e.clientX,
            y: e.clientY,
            radius: base.offsetWidth / 2,
          };
          zone.style.setProperty('--stick-x', `${e.clientX - rect.left}px`);
          zone.style.setProperty('--stick-y', `${e.clientY - rect.top}px`);
          zone.dataset.active = '';
        }}
        onPointerMove={(e) => {
          const zone = e.currentTarget;
          if (capturesRef.current.get(zone)?.id !== e.pointerId) return;
          const { x, y, radius } = originRef.current;
          const rx = e.clientX - x;
          const ry = e.clientY - y;
          const dist = Math.hypot(rx, ry);
          if (dist === 0) {
            zone.style.setProperty('--knob-x', '0px');
            zone.style.setProperty('--knob-y', '0px');
            stickRef.current = { dx: 0, dy: 0 };
            return;
          }
          const clamped = Math.min(dist, radius);
          const mag = Math.max(0, (clamped / radius - 0.15) / 0.85);
          const nx = rx / dist;
          const ny = ry / dist;
          zone.style.setProperty('--knob-x', `${nx * clamped}px`);
          zone.style.setProperty('--knob-y', `${ny * clamped}px`);
          stickRef.current = { dx: nx * mag, dy: ny * mag };
        }}
      >
        <span ref={baseRef} className="stickBase">
          <span className="stickKnob" />
        </span>
      </button>

      <div className="actionPad">
        <button
          type="button"
          className="actionBtn actionRead"
          disabled={!canUse}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onAct}
        >
          USE
        </button>
        <button
          type="button"
          className="actionBtn actionSwing"
          onPointerDown={(e) => {
            const btn = e.currentTarget;
            if (
              acquire(e, () => {
                delete btn.dataset.held;
                attackHeldRef.current = null;
              })
            ) {
              btn.dataset.held = '';
              attackHeldRef.current = e.pointerType;
              onSwing(e.pointerType);
            }
          }}
          onClick={(e) => {
            if (e.detail === 0) onSwing();
          }}
        >
          SWING
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main IslandGame Component
// ---------------------------------------------------------------------------

export function IslandGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const actionsRef = useRef<{
    overview: () => void;
    follow: () => void;
    zoom: (factor: number) => void;
    act: () => void;
    swing: (via?: string) => void;
  } | null>(null);

  const heldKeysRef = useRef(new Set<string>());
  const stickRef = useRef({ dx: 0, dy: 0 });
  const attackHeldRef = useRef<string | null>(null);
  const swingTapRef = useRef<string | null>(null);
  const pausedFlagRef = useRef(false);
  const helpDialogRef = useRef<HTMLDivElement>(null);
  const helpCloseRef = useRef<HTMLButtonElement>(null);
  const bossBarRef = useRef<HTMLDivElement>(null);

  const toggleHelpRef = useRef<() => void>(() => {});
  const togglePauseRef = useRef<() => void>(() => {});
  const pauseRef = useRef<() => void>(() => {});
  const escapeRef = useRef<() => void>(() => {});
  const restartRef = useRef<() => void>(() => {});
  const toggleMuteRef = useRef<() => void>(() => {});

  const spotsMapRef = useRef(new Map<number, Spot>());
  const audioRef = useRef<ReturnType<typeof createAudioEngine> | null>(null);
  const mutedRef = useRef(false);

  const [camMode, setCamMode] = useState<'follow' | 'overview' | 'explore'>('follow');
  const [spritesLoaded, setSpritesLoaded] = useState(false);
  const [spriteBank, setSpriteBank] = useState<Map<string, HTMLImageElement> | null>(null);
  const spriteBankRef = useRef<Map<string, HTMLImageElement> | null>(null);
  const [missingSprites, setMissingSprites] = useState<string[]>([]);
  const [smithStatus, setSmithStatus] = useState<SmithStatus | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [sheepNear, setSheepNear] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [overResult, setOverResult] = useState<GameOverResult | null>(null);
  const [bossHud, setBossHud] = useState<{ ratio: number; level: number } | null>(null);
  const [liveStatus, setLiveStatus] = useState('');
  const [wave, setWave] = useState(1);
  const [nextWaveSec, setNextWaveSec] = useState(60);
  const [activeSpot, setActiveSpot] = useState<Spot | null>(null);
  const [dayCommits, setDayCommits] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [islandChoice, setIslandChoice] = useState<'graph' | 'default'>('graph');
  const [graphAvailable, setGraphAvailable] = useState(true);
  const [runSeed, setRunSeed] = useState(0);
  const [loadedSource, setLoadedSource] = useState<{
    kind: 'graph' | 'default';
    grid: number[][] | null;
  } | null>(null);

  const allSpriteUrls = useMemo(() => {
    const urls = new Set<string>();
    const add = (s: SpriteSpec) => urls.add(s.src);
    add(TILESET);
    for (const s of Object.values(PROPS_SPRITES)) add(s);
    for (const k of Object.keys(BUILDING_ANCHORS) as BuildingKind[]) {
      add(buildingSprite(k, 'blue'));
      add(buildingSprite(k, 'red'));
    }
    for (const c of ['blue', 'red', 'black', 'yellow'] as const) {
      for (const s of Object.values(WARRIOR_SPRITES[c])) add(s);
    }
    for (const c of ['blue', 'red', 'black'] as const) {
      for (const s of Object.values(ARCHER_SPRITES[c])) add(s);
    }
    for (const s of CLOUDS) add(s);
    for (const s of Object.values(LANCER_BLUE)) add(s);
    for (const sheet of [TORCH_RED, TORCH_YELLOW, TNT_GOBLIN, KEG_SPRITES, MONK_SPRITES, FX_SPRITES]) {
      for (const s of Object.values(sheet)) add(s);
    }
    add(LANCER_BLACK.idle);
    add(LANCER_BLACK.run);
    for (const s of [...Object.values(LANCER_BLACK.attack), ...Object.values(LANCER_BLACK.brace)]) {
      add(s);
    }
    add(DYNAMITE_SPRITE);
    add(MEAT_SPRITE);
    add(ARROW_SPRITE);
    add(UI_SPRITES.hammer);
    add(UI_SPRITES.gold);
    add(UI_SPRITES.ribbon);
    return [...urls];
  }, []);

  const islandMap = useMemo(() => {
    if (!loadedSource) return null;
    if (loadedSource.kind === 'graph' && loadedSource.grid) {
      return buildGraphIsland(loadedSource.grid);
    }
    return buildDefaultIsland();
  }, [loadedSource]);

  const isLoading = !spritesLoaded || !islandMap;

  const spotsMap = useMemo(() => {
    if (!islandMap) return new Map<number, Spot>();
    const nonInfo = ['tower', 'goldsmith'];
    const sorted = islandMap.buildings
      .map((b, index) => ({
        b,
        index,
        dist: Math.hypot(b.x - islandMap.spawns.blue.x, b.y - islandMap.spawns.blue.y),
      }))
      .filter(({ b }) => !nonInfo.includes(b.kind))
      .sort((a, b) => a.dist - b.dist);

    const out = new Map<number, Spot>();
    const home = sorted.find((s) => s.b.kind === 'castle') ?? sorted[0];
    if (!home) return out;
    out.set(home.index, ABOUT_SPOT);
    const others = sorted.filter((s) => s !== home);
    const projSpots = ISLAND_SPOTS.slice(1, -1);
    others.slice(0, projSpots.length).forEach((s, idx) => out.set(s.index, projSpots[idx]));
    const rest = others.slice(projSpots.length);
    const far = rest[rest.length - 1];
    if (far) out.set(far.index, CONTACT_SPOT);
    return out;
  }, [islandMap]);

  useEffect(() => {
    spotsMapRef.current = spotsMap;
  }, [spotsMap]);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(MUTED_STORAGE_KEY) === '1') {
        mutedRef.current = true;
        setMuted(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    audioRef.current?.setMuted(next);
    try {
      window.localStorage.setItem(MUTED_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    toggleHelpRef.current = () => setHelpOpen((v) => !v);
    togglePauseRef.current = () => {
      if (!helpOpen && !gameOver) setPaused((v) => !v);
    };
    pauseRef.current = () => {
      if (!helpOpen && !gameOver) setPaused(true);
    };
    escapeRef.current = () => {
      if (helpOpen) setHelpOpen(false);
      else setPaused(false);
    };
    restartRef.current = () => setRunSeed((n) => n + 1);
    toggleMuteRef.current = toggleMute;
  }, [helpOpen, gameOver, toggleMute]);

  // Fetch GitHub contributions graph with 12h cache
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (islandChoice === 'graph') {
        const days = await (async (username: string) => {
          if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(username)) return null;
          try {
            const raw = window.localStorage.getItem(GH_CACHE_PREFIX + username);
            if (raw) {
              const parsed = JSON.parse(raw) as { days?: { date: string; count: number }[]; fetchedAt?: number };
              if (
                Array.isArray(parsed.days) &&
                typeof parsed.fetchedAt === 'number' &&
                Date.now() - parsed.fetchedAt <= 432e5
              ) {
                return parsed.days;
              }
            }
          } catch {
            // ignore
          }
          try {
            const res = await fetch(
              `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`
            );
            if (!res.ok) return null;
            const json = (await res.json()) as {
              contributions?: { date: string; count: number }[];
            };
            const list = (json.contributions ?? []).map((c) => ({
              date: c.date,
              count: c.count,
            }));
            if (list.length === 0) return null;
            try {
              window.localStorage.setItem(
                GH_CACHE_PREFIX + username,
                JSON.stringify({ days: list, fetchedAt: Date.now() })
              );
            } catch {
              // ignore
            }
            return list;
          } catch {
            return null;
          }
        })(GH_USERNAME);

        if (cancelled) return;
        if (!days) {
          setGraphAvailable(false);
          setIslandChoice('default');
          return;
        }

        const parsed = days
          .map((d) => {
            const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.date);
            if (!m) return null;
            const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
            return Number.isFinite(t)
              ? { t, count: Math.max(0, Math.floor(Number(d.count) || 0)) }
              : null;
          })
          .filter((x): x is { t: number; count: number } => x !== null)
          .sort((a, b) => a.t - b.t);

        const grid = Array.from({ length: WEEKS }, () => Array<number>(DAYS).fill(0));
        if (parsed.length > 0) {
          const lastT = parsed[parsed.length - 1].t;
          const lastWeekStart = lastT - 864e5 * new Date(lastT).getUTCDay();
          for (const item of parsed) {
            const itemWeekStart = item.t - 864e5 * new Date(item.t).getUTCDay();
            const weeksAgo = Math.floor((lastWeekStart - itemWeekStart) / 6048e5);
            const col = WEEKS - 1 - weeksAgo;
            if (col >= 0 && col < WEEKS) {
              grid[col][new Date(item.t).getUTCDay()] = item.count;
            }
          }
        }
        setLoadedSource({ kind: 'graph', grid });
        return;
      }

      setLoadedSource({ kind: 'default', grid: null });
    })();

    return () => {
      cancelled = true;
    };
  }, [islandChoice, runSeed]);

  // Preload sprites
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      allSpriteUrls.map(
        (url) =>
          new Promise<HTMLImageElement | null>((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = url;
          })
      )
    ).then((imgs) => {
      if (cancelled) return;
      const bank = new Map<string, HTMLImageElement>();
      const missing: string[] = [];
      imgs.forEach((img, idx) => {
        if (img) bank.set(allSpriteUrls[idx], img);
        else missing.push(allSpriteUrls[idx]);
      });
      spriteBankRef.current = bank;
      setSpriteBank(bank);
      setMissingSprites(missing);
      setSpritesLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [allSpriteUrls]);

  useEffect(() => {
    if (helpOpen) {
      heldKeysRef.current.clear();
      swingTapRef.current = null;
      helpCloseRef.current?.focus();
    } else {
      canvasRef.current?.focus({ preventScroll: true });
    }
  }, [helpOpen]);

  useEffect(() => {
    pausedFlagRef.current = helpOpen || paused;
    if (pausedFlagRef.current) {
      heldKeysRef.current.clear();
      swingTapRef.current = null;
    }
  }, [helpOpen, paused]);

  // Main game engine effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !islandMap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Initialize game state
    const map = islandMap;
    const player: Player = {
      id: 'p1',
      team: 'blue',
      name: SITE_PROFILE.name,
      x: map.spawns.blue.x,
      y: map.spawns.blue.y,
      facing: 1,
      moving: false,
      anim: 0,
      hp: 100,
      bag: { gold: 0 },
      weapon: 0,
      lives: 3,
      patHeal: 0,
      cooldown: 0,
      action: 0,
      actionTotal: 0,
      down: 0,
      invuln: 0,
      distance: 0,
      hurt: 0,
      burning: 0,
      burnTick: 0,
      kx: 0,
      ky: 0,
      vx: 0,
      vy: 0,
    };

    const nodes: GoldNode[] = [];
    const solidProps: SolidProp[] = [];
    map.props.forEach((p, idx) => {
      if (p.solid > 0) {
        solidProps.push({ index: idx, x: p.x, y: p.y, r: p.solid + 14 });
      }
      if (p.kind.startsWith('gold')) {
        nodes.push({
          propIndex: idx,
          kind: 'gold',
          reward: 2,
          x: p.x,
          y: p.y,
          hp: 60,
          maxHp: 60,
          dead: false,
          fall: 0,
        });
      }
    });

    const turrets: Turret[] = [];
    map.buildings.forEach((b, idx) => {
      if (b.kind !== 'tower') return;
      const ti = turrets.length;
      turrets.push({
        building: idx,
        x: b.x,
        y: b.y,
        hw: b.hw,
        hh: b.hh,
        team: b.team,
        hp: 130,
        dead: false,
        cooldown: 0.4 * ti,
        action: 0,
        actionTotal: 0,
        facing: 1,
        anim: 0.3 * ti,
      });
    });

    const state: GameState = {
      map,
      player,
      hostiles: [],
      turrets,
      nodes,
      sheep: map.sheep.map((s) => ({ ...s, hp: 30, hurt: 0, scared: 0 })),
      sheepLost: 0,
      popups: [],
      arrows: [],
      bombs: [],
      meats: [],
      fx: [],
      swings: [],
      defeated: 0,
      kills: {
        warrior: 0,
        archer: 0,
        torch: 0,
        bomber: 0,
        keg: 0,
        lancer: 0,
        monk: 0,
        chief: 0,
      },
      chiefsDown: 0,
      pats: 0,
      meatsEaten: 0,
      towersDown: 0,
      time: 0,
      wave: 1,
      events: [],
      over: false,
      solidProps,
      felled: new Set(),
      goldRegrows: 3 * nodes.length < UPGRADE_COSTS.reduce((a, b) => a + b, 0),
      regrow: [],
      treeCells: new Array(map.cols * map.rows),
      buildingCells: new Array(map.cols * map.rows),
      flow: new Int16Array(map.cols * map.rows).fill(-1),
      flowTile: -1,
      flowVersion: -1,
      walkGrid: new Uint8Array(map.cols * map.rows),
      walkVersion: -1,
      canStand: () => true,
      seed: 20240,
    };

    const insertRect = <T,>(
      grid: (T[] | undefined)[],
      item: T,
      x0: number,
      y0: number,
      x1: number,
      y1: number
    ) => {
      const tx0 = Math.max(0, Math.floor(x0 / TILE));
      const tx1 = Math.min(map.cols - 1, Math.floor(x1 / TILE));
      const ty0 = Math.max(0, Math.floor(y0 / TILE));
      const ty1 = Math.min(map.rows - 1, Math.floor(y1 / TILE));
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          const ci = ty * map.cols + tx;
          let arr = grid[ci];
          if (!arr) {
            arr = [];
            grid[ci] = arr;
          }
          arr.push(item);
        }
      }
    };

    for (const spItem of state.solidProps) {
      insertRect(
        state.treeCells,
        spItem,
        spItem.x - spItem.r,
        spItem.y - spItem.r,
        spItem.x + spItem.r,
        spItem.y + spItem.r
      );
    }
    for (const b of map.buildings) {
      const box = buildingBox(b);
      insertRect(
        state.buildingCells,
        b,
        box.cx - box.hw,
        box.cy - box.hh,
        box.cx + box.hw,
        box.cy + box.hh
      );
    }

    for (let i = 0; i < BASE_WAVE_ENEMIES.length; i++) {
      const pos = randomSpawnPoint(state, 900 + 977 * i, true);
      state.hostiles.push(createHostile(BASE_WAVE_ENEMIES[i], pos.x, pos.y, 1, i));
    }
    ensureWalkGrid(state);

    setSmithStatus(null);
    setSheepNear(false);
    setGameOver(false);
    setPaused(false);
    setOverResult(null);
    setBossHud(null);
    setActiveSpot(null);
    setDayCommits(null);

    const audio = createAudioEngine();
    audio.setMuted(mutedRef.current);
    audioRef.current = audio;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coins = Array.from({ length: 8 }, () => ({ x: 0, y: 0, start: -Infinity }));
    let coinIdx = 0;
    const fxState = {
      time: 0,
      showSheep: true,
      calmMotion: reducedMotion.matches,
      coins: {
        collect(ev: GameEvent, st: GameState) {
          const slot = coins[coinIdx];
          if (ev.type === 'mine') {
            const p = st.map.props[ev.node];
            slot.x = p.x;
            slot.y = p.y - 18;
          } else if (ev.type === 'tower') {
            const b = st.map.buildings[ev.index];
            slot.x = b.x;
            slot.y = b.y - 92;
          } else if (ev.type === 'kill') {
            slot.x = ev.x;
            slot.y = ev.y - 28;
          } else {
            return;
          }
          slot.start = st.time;
          coinIdx = (coinIdx + 1) % coins.length;
        },
        draw(c: CanvasRenderingContext2D, bank: Map<string, HTMLImageElement>, st: GameState) {
          const img = bank.get(UI_SPRITES.gold.src);
          if (!img) return;
          for (const slot of coins) {
            const p = (st.time - slot.start) / 0.32;
            if (p < 0 || p >= 1) continue;
            const cx = slot.x + (st.player.x - slot.x) * p;
            const cy = slot.y + (st.player.y - 28 - slot.y) * p - 64 * p * (1 - p);
            c.drawImage(img, Math.round(cx - 8), Math.round(cy - 8), 16, 16);
          }
        },
      },
    };

    let lastShakeAt = -Infinity;
    setToast(null);

    // Camera controller
    const bounds = map.bounds;
    const bw = bounds.x1 - bounds.x0;
    const bh = bounds.y1 - bounds.y0;
    const view = { w: 1, h: 1, dpr: 1, touchInset: 0 };
    let minZoom = 0.05;
    let maxZoom = 3.2;
    let defaultZoom = 1;
    let mode: 'follow' | 'overview' | 'explore' = 'follow';
    let curZoom = 1;
    let targetZoom = 1;
    const cam = { x: player.x, y: player.y, zoom: 1 };
    const camTarget = { x: cam.x, y: cam.y };
    const lookAhead = { x: 0, y: 0 };
    const prevPlayerPos = { x: player.x, y: player.y };

    const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

    const setMode = (m: 'follow' | 'overview' | 'explore') => {
      mode = m;
      setCamMode(m);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      view.w = Math.max(1, rect.width);
      view.h = Math.max(1, rect.height);
      view.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(view.w * view.dpr);
      canvas.height = Math.round(view.h * view.dpr);
      ctx.imageSmoothingEnabled = false;
      minZoom = Math.min((view.w - 24) / bw, (view.h - 24) / bh);
      maxZoom = Math.max(1.6 * minZoom, 1.9);
      defaultZoom = clamp(Math.min(view.w / 900, view.h / 620), 0.7, 1.1);
      if (mode === 'overview') {
        curZoom = targetZoom = minZoom;
        cam.x = camTarget.x = (bounds.x0 + bounds.x1) / 2;
        cam.y = camTarget.y = (bounds.y0 + bounds.y1) / 2;
      } else if (mode === 'follow') {
        targetZoom = defaultZoom;
      } else {
        targetZoom = clamp(curZoom, minZoom, maxZoom);
      }
      view.touchInset =
        window.matchMedia('(pointer: coarse), (max-width: 850px)').matches ? 230 : 0;
    };

    resize();
    targetZoom = curZoom = defaultZoom;

    const camera = {
      zoomAt(factor: number, sx = view.w / 2, sy = view.h / 2) {
        const wx = cam.x + (sx - view.w / 2) / cam.zoom;
        const wy = cam.y + (sy - view.h / 2) / cam.zoom;
        curZoom = targetZoom = clamp(targetZoom * factor, minZoom, maxZoom);
        cam.x = wx - (sx - view.w / 2) / curZoom;
        cam.y = wy - (sy - view.h / 2) / curZoom;
        camTarget.x = cam.x;
        camTarget.y = cam.y;
        setMode('explore');
      },
      pan(dx: number, dy: number) {
        cam.x -= dx / cam.zoom;
        cam.y -= dy / cam.zoom;
        camTarget.x = cam.x;
        camTarget.y = cam.y;
        setMode('explore');
      },
      overview() {
        setMode('overview');
        targetZoom = minZoom;
        camTarget.x = (bounds.x0 + bounds.x1) / 2;
        camTarget.y = (bounds.y0 + bounds.y1) / 2;
      },
      follow(resetZoom: boolean) {
        setMode('follow');
        if (resetZoom) targetZoom = defaultZoom;
      },
      update(dt: number, p: Player) {
        const vx = dt > 0 ? (p.x - prevPlayerPos.x) / dt : 0;
        const vy = dt > 0 ? (p.y - prevPlayerPos.y) / dt : 0;
        prevPlayerPos.x = p.x;
        prevPlayerPos.y = p.y;
        const spd = Math.hypot(vx, vy);
        const lead = spd > 40 && spd < 2000 ? 44 / spd : 0;
        lookAhead.x += (vx * lead - lookAhead.x) * Math.min(1, 1.6 * dt);
        lookAhead.y += (vy * lead - lookAhead.y) * Math.min(1, 1.6 * dt);
        if (mode === 'follow') {
          camTarget.x = p.x + lookAhead.x;
          camTarget.y = p.y + lookAhead.y;
        }
        cam.zoom = curZoom += (targetZoom - curZoom) * Math.min(1, 6 * dt);
        cam.x += (camTarget.x - cam.x) * Math.min(1, 5 * dt);
        cam.y += (camTarget.y - cam.y) * Math.min(1, 5 * dt);
        const hw = view.w / (2 * cam.zoom);
        const hh = view.h / (2 * cam.zoom);
        cam.x = 2 * hw < bw ? clamp(cam.x, bounds.x0 + hw, bounds.x1 - hw) : (bounds.x0 + bounds.x1) / 2;
        cam.y = 2 * hh < bh ? clamp(cam.y, bounds.y0 + hh, bounds.y1 - hh) : (bounds.y0 + bounds.y1) / 2;
      },
    };

    let toastTimer = 0;
    const showToast = (msg: string, ms = 6000) => {
      setToast(msg);
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setToast(null), ms);
    };

    const doAct = () => {
      if (state.over) return;
      const smith = getSmithStatus(state);
      let outcome = 'nothing';
      if (smith.near) {
        if (player.down > 0) {
          outcome = 'down';
        } else if (smith.cost === null) {
          addPopup(state, player.x, player.y - 64, 'nothing left to buy', '#bfe6ff');
          outcome = 'max';
        } else if (smith.canAfford) {
          player.bag.gold -= smith.cost;
          if (smith.item === 'life') {
            player.lives++;
            addPopup(state, player.x, player.y - 64, '+1 life', '#ff9fb0');
            state.events.push({ type: 'buy' });
            outcome = 'life';
          } else {
            player.weapon++;
            addPopup(state, player.x, player.y - 64, WEAPONS[Math.min(MAX_WEAPON, player.weapon)].name, '#ffe08a');
            state.events.push({ type: 'buy' });
            outcome = 'upgraded';
          }
        } else {
          addPopup(state, player.x, player.y - 64, `need ${smith.cost} gold`, '#ffd0bd');
          outcome = 'poor';
        }
      } else {
        const s = nearestSheep(state);
        if (s && s.pet <= 0 && player.down <= 0) {
          s.pet = 2.6;
          s.state = 'idle';
          s.wait = 2.6;
          s.flip = player.x < s.x;
          state.pats++;
          let called = 0;
          for (const other of state.sheep) {
            if (other !== s && Math.hypot(other.x - player.x, other.y - player.y) <= 900) {
              other.follow = 30;
              other.wait = 1.2;
              called++;
            }
          }
          if (called > 0) addPopup(state, player.x, player.y - 84, 'the flock comes', '#fff1b0');
          const heal = player.patHeal <= 0 ? Math.min(6, 100 - player.hp) : 0;
          if (heal > 0) {
            player.hp += heal;
            player.patHeal = 12;
            state.events.push({ type: 'heal' });
          }
          addPopup(state, s.x, s.y - 70, heal > 0 ? `+${heal} hp` : 'baa', heal > 0 ? '#c9e79a' : '#fff1b0');
          outcome = 'patted';
        }
      }

      if (outcome === 'upgraded') {
        const w = player.weapon;
        showToast(
          `${WEAPONS[Math.min(MAX_WEAPON, w)].name}! ${w >= MAX_WEAPON ? 'Your weapon is fully upgraded.' : 'Hits harder, and the look changes.'}`,
          4500
        );
      } else if (outcome === 'life') {
        showToast(`An extra life. You have ${player.lives} now.`, 4000);
      } else if (outcome === 'max') {
        showToast('The goldsmith has nothing left to sell.', 3000);
      } else if (outcome === 'poor') {
        showToast('Not enough gold yet. Mine the yellow rocks or beat raiders.', 3000);
      } else if (outcome === 'nothing') {
        showToast('Walk up to the goldsmith to upgrade, or to a sheep to pat it.', 3000);
      }
    };

    const doSwing = (via = 'keyboard') => {
      swingTapRef.current = via;
    };

    actionsRef.current = {
      overview: () => camera.overview(),
      follow: () => camera.follow(true),
      zoom: (f: number) => camera.zoomAt(f),
      act: doAct,
      swing: doSwing,
    };

    // Input listeners
    const held = heldKeysRef.current;
    const onKeyDown = (e: KeyboardEvent) => {
      const k = normKey(e);
      if (k === 'Escape') {
        escapeRef.current();
        return;
      }
      if (HELP_KEYS.includes(k) && !isInteractiveTarget(e.target) && !e.repeat) {
        toggleHelpRef.current();
        return;
      }
      if (k === 'p' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        togglePauseRef.current();
        return;
      }
      if (k === 'm' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        toggleMuteRef.current();
        return;
      }
      if (pausedFlagRef.current) return;
      const interactive = isInteractiveTarget(e.target);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', '+', '-', '='].includes(k)) {
        e.preventDefault();
      }
      if (k === ' ' && !interactive) e.preventDefault();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k in KEY_TO_DIR) {
        held.add(k);
      } else if (SWING_KEYS.includes(k)) {
        if (!interactive && !e.repeat) doSwing();
      } else if (ACT_KEYS.includes(k)) {
        if (!interactive && !e.repeat) doAct();
      } else if (!e.repeat) {
        if (k === 'o') actionsRef.current?.overview();
        else if (k === 'f') actionsRef.current?.follow();
        else if (k === '+' || k === '=') camera.zoomAt(1.3);
        else if (k === '-') camera.zoomAt(1 / 1.3);
        else if (k === 'r') restartRef.current();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      held.delete(normKey(e));
    };

    const onBlur = () => {
      held.clear();
      pauseRef.current();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    const pointers = new Map<number, { x: number; y: number }>();
    let pinchDist = 0;

    const onPointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [p0, p1] = [...pointers.values()];
        pinchDist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [p0, p1] = [...pointers.values()];
        const dist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
        const rect = canvas.getBoundingClientRect();
        if (pinchDist > 0) {
          camera.zoomAt(
            dist / pinchDist,
            (p0.x + p1.x) / 2 - rect.left,
            (p0.y + p1.y) / 2 - rect.top
          );
        }
        pinchDist = dist;
        return;
      }
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      if (dx !== 0 || dy !== 0) camera.pan(dx, dy);
    };

    const onPointerUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      pinchDist = 0;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      camera.zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - rect.left, e.clientY - rect.top);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', resize);

    // Simulation + render loop state
    let disposed = false;
    let active = true;
    let rafId = 0;
    let frameCount = 0;
    let lastNow = performance.now();
    let totalElapsed = 0;
    let activeElapsed = 0;
    let hintStart = -1;
    let prevSmithKey = '';
    let prevHudWave = 1;
    let prevNextSec = 60;
    let prevSheepNear = false;
    let prevBossKey = '';
    let prevLiveKey = '';
    let prevWave = state.wave;
    let prevChiefsDown = state.chiefsDown;
    let prevOver = state.over;
    let prevSpotKey = '';
    let prevDayCommits: number | null = null;
    let prevAffordKey = '';
    let sheepWarned = false;
    let bossBarOffset = 0;

    const inputState = { dx: 0, dy: 0, attack: false };

    // Simulation step
    const stepSimulation = (dt: number) => {
      state.canStand = (x, y) => canStandAt(state, x, y);
      if (state.over) return;

      const p = state.player;
      const ox = p.x;
      const oy = p.y;
      p.cooldown = Math.max(0, p.cooldown - dt);
      p.patHeal = Math.max(0, p.patHeal - dt);
      p.action = Math.max(0, p.action - dt);
      p.invuln = Math.max(0, p.invuln - dt);
      p.hurt = Math.max(0, p.hurt - dt);

      if (p.down > 0) {
        p.down -= dt;
        p.moving = false;
        if (p.down <= 0) {
          if (p.lives > 0) {
            const spPos = state.map.spawns.blue;
            p.x = spPos.x;
            p.y = spPos.y;
            p.hp = 100;
            p.down = 0;
            p.action = 0;
            p.invuln = 2.5;
            p.hurt = 0;
            p.burning = 0;
            p.kx = 0;
            p.ky = 0;
            for (const h of state.hostiles) {
              if (h.respawn > 0 || Math.hypot(h.x - spPos.x, h.y - spPos.y) > 260) continue;
              const np = randomSpawnPoint(state, 5300 + Math.floor(13 * state.seed++), true);
              h.x = np.x;
              h.y = np.y;
              resetHostileMode(h);
            }
            addPopup(state, p.x, p.y - 60, `${p.name} returns`, '#bfe6ff');
          } else {
            state.over = true;
            p.down = 1.6;
          }
        }
      } else {
        // Player attack
        if (inputState.attack && p.cooldown <= 0) {
          const w = WEAPONS[Math.min(MAX_WEAPON, p.weapon)];
          p.cooldown = w.cooldown;
          p.action = 0.5;
          p.actionTotal = 0.5;
          state.swings.push({ x: p.x, y: p.y, facing: p.facing, life: 0.22 });
          state.events.push({ type: 'swing' });

          let mined = false;
          for (const node of state.nodes) {
            if (node.dead) continue;
            const dx = node.x - p.x;
            if (
              Math.hypot(dx, node.y - p.y) > w.reach + 16 ||
              (p.facing === 1 && dx < -18) ||
              (p.facing === -1 && dx > 18)
            ) {
              continue;
            }
            node.hp -= w.damage;
            mined = true;
            addPopup(state, node.x, node.y - 50, 'mine', '#ffe08a');
            if (node.hp <= 0 && !node.dead) {
              node.dead = true;
              node.fall = 0.5;
              state.felled.add(node.propIndex);
              p.bag.gold += node.reward;
              addPopup(state, node.x, node.y - 66, `+${node.reward} gold`, '#ffd76e');
              state.events.push({ type: 'mine', node: node.propIndex });
            }
          }

          let hitSomething = false;
          if (w.range > 0) {
            const lineHits: Hostile[] = [];
            let farthest: Hostile | null = null;
            let maxD = -1;
            for (const h of state.hostiles) {
              if (h.respawn > 0 || isKegHidden(h)) continue;
              const dx = h.x - p.x;
              if (dx * p.facing < 0 || Math.abs(h.y - p.y) > 70 * sizeScale(h)) continue;
              const d = Math.hypot(dx, h.y - p.y);
              if (d <= w.range) {
                lineHits.push(h);
                if (d > maxD) {
                  maxD = d;
                  farthest = h;
                }
              }
            }
            let closestTower: Turret | null = null;
            let minTD = w.range;
            for (const t of state.turrets) {
              if (t.team !== 'red' || t.dead) continue;
              const dx = t.x - p.x;
              if (dx * p.facing < 0 || Math.abs(t.y - p.y) > 90) continue;
              const d = Math.hypot(dx, t.y - p.y);
              if (d < minTD) {
                minTD = d;
                closestTower = t;
              }
            }
            const ax = p.x + 24 * p.facing;
            const ay = p.y - 34;
            if (farthest) {
              state.arrows.push({
                x: ax,
                y: ay,
                tx: farthest.x,
                ty: farthest.y - 30 * sizeScale(farthest),
                life: 0.28,
              });
              for (const h of lineHits) hurtHostile(state, h, w.damage, p.x, p.y);
              hitSomething = true;
            } else if (closestTower) {
              state.arrows.push({
                x: ax,
                y: ay,
                tx: closestTower.x,
                ty: closestTower.y - 60,
                life: 0.28,
              });
              hurtTurret(state, closestTower, w.damage);
              hitSomething = true;
            } else {
              state.arrows.push({
                x: ax,
                y: ay,
                tx: p.x + p.facing * w.range,
                ty: ay,
                life: 0.28,
              });
            }
          } else {
            let hitHostile = false;
            for (const h of state.hostiles) {
              if (h.respawn > 0) continue;
              const dx = h.x - p.x;
              if (
                Math.hypot(dx, h.y - p.y) > w.reach + (sizeScale(h) - 1) * 40 ||
                (p.facing === 1 && dx < -12) ||
                (p.facing === -1 && dx > 12)
              ) {
                continue;
              }
              hitHostile = true;
              hurtHostile(state, h, w.damage, p.x, p.y, 12);
            }
            let hitTurret = false;
            for (const t of state.turrets) {
              if (t.team !== 'red' || t.dead || distToBuilding(t, p.x, p.y) > w.reach - 8) continue;
              const dx = t.x - p.x;
              if ((p.facing === 1 && dx < -t.hw) || (p.facing === -1 && dx > t.hw)) continue;
              hurtTurret(state, t, w.damage);
              hitTurret = true;
            }
            hitSomething = hitHostile || hitTurret;
          }

          if (mined || hitSomething) state.events.push({ type: 'hit' });
        }

        // Player movement
        const mag = Math.hypot(inputState.dx, inputState.dy);
        const speed = 340 * Math.min(1, mag);
        p.moving = mag > 0 && p.action <= 0;
        if (p.moving) {
          const nx = inputState.dx / mag;
          const ny = inputState.dy / mag;
          const step = speed * dt;
          const mx = p.x + nx * step;
          if (canStandAt(state, mx, p.y) && state.map.canStep(p.x, p.y, mx, p.y)) p.x = mx;
          const my = p.y + ny * step;
          if (canStandAt(state, p.x, my) && state.map.canStep(p.x, p.y, p.x, my)) p.y = my;
          const prevDist = p.distance;
          p.distance += Math.hypot(p.x - ox, p.y - oy);
          if (
            Math.floor(prevDist / 120) !== Math.floor(p.distance / 120) &&
            state.map.isLand(Math.floor(p.x / TILE), Math.floor(p.y / TILE))
          ) {
            addFx(state, 'dust', p.x, p.y, 0.4);
          }
          if (Math.abs(nx) > 0.01) p.facing = nx > 0 ? 1 : -1;
          p.anim += dt;
        } else {
          p.anim += 0.5 * dt;
        }

        // Knockback decay
        if (p.kx !== 0 || p.ky !== 0) {
          const canKx = (x: number, y: number) =>
            state.map.walkable(x, y) && canStandAt(state, x, y) && state.map.canStep(p.x, p.y, x, y);
          const kx = p.kx * dt;
          const ky = p.ky * dt;
          if (canKx(p.x + kx, p.y)) p.x += kx;
          if (canKx(p.x, p.y + ky)) p.y += ky;
          const decay = Math.exp(-12 * dt);
          p.kx *= decay;
          p.ky *= decay;
          if (Math.abs(p.kx) < 5 && Math.abs(p.ky) < 5) {
            p.kx = 0;
            p.ky = 0;
          }
        }

        // Burn damage
        if (p.burning > 0) {
          p.burnTick -= dt;
          if (p.burnTick <= 0) {
            p.burnTick += 0.5;
            p.burning--;
            hurtPlayer(state, 2, p.x, p.y, 0, '#ffb36b');
          }
        }
      }

      const moved = Math.hypot(p.x - ox, p.y - oy);
      p.vx = dt > 0 && moved < 60 ? (p.x - ox) / dt : 0;
      p.vy = dt > 0 && moved < 60 ? (p.y - oy) / dt : 0;

      // Wave progression
      state.time += dt;
      const targetWave = 1 + Math.floor(state.time / 60);
      while (state.wave < targetWave) {
        state.wave++;
        const waveList =
          WAVE_SPAWNS[state.wave] ??
          Array.from({ length: 3 }, (_, i) => CYCLIC_ENEMIES[((3 * state.wave) % CYCLIC_ENEMIES.length + i) % CYCLIC_ENEMIES.length]);

        const nonChiefCount = () => state.hostiles.reduce((s, h) => s + (h.kind !== 'chief' ? 1 : 0), 0);
        for (let i = 0; i < 3; i++) {
          if (nonChiefCount() >= 18) {
            let cull = state.hostiles.find((h) => h.kind !== 'chief' && h.respawn > 0) ?? null;
            if (!cull) {
              let farD = -1;
              for (const h of state.hostiles) {
                if (h.kind === 'chief' || h.alerted) continue;
                const d = Math.hypot(h.x - p.x, h.y - p.y);
                if (d > farD) {
                  farD = d;
                  cull = h;
                }
              }
            }
            if (!cull) break;
            for (const h of state.hostiles) if (h.ward === cull) h.ward = null;
            state.fx = state.fx.filter((f) => f.on !== cull);
            state.hostiles.splice(state.hostiles.indexOf(cull), 1);
          }

          const kind = waveList[i % waveList.length];
          const idx = state.hostiles.length;
          let pos = randomSpawnPoint(state, 6100 + 7919 * idx, true);
          for (let attempt = 1; attempt < 30 && Math.hypot(pos.x - p.x, pos.y - p.y) < 650; attempt++) {
            pos = randomSpawnPoint(state, 6100 + 7919 * idx + 104729 * attempt, true);
          }
          state.hostiles.push(createHostile(kind, pos.x, pos.y, state.wave, idx));
          if (kind !== 'keg') addFx(state, 'dust', pos.x, pos.y);
        }

        if (state.wave % 5 === 0 && !state.hostiles.some((h) => h.kind === 'chief' && h.respawn <= 0)) {
          updateFlowField(state);
          let bestPos = { x: state.map.spawns.blue.x, y: state.map.spawns.blue.y };
          let bestScore = Infinity;
          for (let attempt = 0; attempt < 48; attempt++) {
            const cand = randomSpawnPoint(state, 8800 + 131 * state.wave + 104729 * attempt, true);
            const d = Math.hypot(cand.x - p.x, cand.y - p.y);
            const fl = state.flow[Math.floor(cand.y / TILE) * state.map.cols + Math.floor(cand.x / TILE)];
            const score =
              10000 * (fl === -1 ? 1 : 0) +
              (d < 700 ? (700 - d) * 3 : d > 1500 ? d - 1500 : 0);
            if (score === 0) {
              bestPos = cand;
              break;
            }
            if (score < bestScore) {
              bestScore = score;
              bestPos = cand;
            }
          }
          let chief = state.hostiles.find((h) => h.kind === 'chief');
          if (chief) {
            chief.x = bestPos.x;
            chief.y = bestPos.y;
            chief.respawn = 0;
            chief.level = state.wave;
            chief.maxHp = enemyHpForWave('chief', state.wave);
            chief.hp = chief.maxHp;
            chief.cooldown = 0;
            chief.action = 0;
            chief.actionTotal = 0;
            chief.hurt = 0;
            chief.moving = false;
            chief.struck = false;
            chief.special = initialSpecial('chief', Math.floor(chief.phase));
            resetHostileMode(chief);
          } else {
            chief = createHostile('chief', bestPos.x, bestPos.y, state.wave, state.hostiles.length);
            state.hostiles.push(chief);
          }
          chief.alerted = true;
          addFx(state, 'dust', bestPos.x, bestPos.y, 1.5);
          addPopup(state, p.x, p.y - 120, 'the goblin chief is coming', '#ffb36b');
        }

        addPopup(state, p.x, p.y - 96, `wave ${state.wave}`, '#ffd0bd');
        state.events.push({ type: 'wave', wave: state.wave });
      }

      // Hostile AI
      updateFlowField(state);
      const hostileSpeed = (h: Hostile) =>
        Math.min(320, 215 * ENEMY_STATS[h.kind].speed * Math.min(1.35, 1 + 0.04 * (state.wave - 1)));

      const moveEntity = (e: Hostile, dx: number, dy: number, spd: number) => {
        const step = spd * dt;
        let movedAny = false;
        if (canStepTo(state, e, e.x + dx * step, e.y)) {
          e.x += dx * step;
          movedAny = true;
        }
        if (canStepTo(state, e, e.x, e.y + dy * step)) {
          e.y += dy * step;
          movedAny = true;
        }
        return movedAny;
      };

      const wander = (e: Hostile) => {
        e.turn -= dt;
        if (e.turn <= 0) {
          const ang = stateRand(state, Math.floor(1000 * e.phase)) * Math.PI * 2;
          const idle = stateRand(state, 17) < 0.25;
          e.hx = idle ? 0 : Math.cos(ang);
          e.hy = idle ? 0 : Math.sin(ang);
          e.turn = 1.2 + 2.4 * stateRand(state, 5);
        }
        if (e.hx === 0 && e.hy === 0) return { wantsMove: false, engaged: false };
        e.moving = moveEntity(e, e.hx, e.hy, 0.4 * hostileSpeed(e));
        if (Math.abs(e.hx) > 0.2) e.facing = e.hx > 0 ? 1 : -1;
        if (!e.moving) e.turn = 0;
        return { wantsMove: true, engaged: false };
      };

      for (const h of state.hostiles) {
        if (h.respawn > 0) {
          h.respawn -= dt;
          if (h.respawn <= 0) {
            let pos = randomSpawnPoint(state, 4200 + Math.floor(7919 * state.seed++), true);
            for (let attempt = 0; attempt < 20 && Math.hypot(pos.x - p.x, pos.y - p.y) < 650; attempt++) {
              pos = randomSpawnPoint(state, 4200 + Math.floor(7919 * state.seed++), true);
            }
            h.x = pos.x;
            h.y = pos.y;
            h.respawn = 0;
            h.level = state.wave;
            h.maxHp = enemyHpForWave(h.kind, state.wave);
            h.hp = h.maxHp;
            h.cooldown = 0;
            h.action = 0;
            h.actionTotal = 0;
            h.hurt = 0;
            h.moving = false;
            h.struck = false;
            h.special = initialSpecial(h.kind, Math.floor(h.phase));
            resetHostileMode(h);
            if (h.kind !== 'keg') addFx(state, 'dust', pos.x, pos.y);
          }
          continue;
        }

        h.cooldown = Math.max(0, h.cooldown - dt);
        h.action = Math.max(0, h.action - dt);
        h.hurt = Math.max(0, h.hurt - dt);
        h.special = Math.max(0, h.special - dt);
        h.anim += dt;
        h.moving = false;

        let status = { wantsMove: false, engaged: false };

        if (h.kind === 'keg') {
          const dist = Math.hypot(p.x - h.x, p.y - h.y);
          if (h.mode === 'hidden') {
            if (h.special <= 0) h.special = 3 + 4 * stateRand(state, 61);
            if (p.down <= 0 && p.invuln <= 0 && dist < ENEMY_STATS.keg.aggro && flowNextStep(state, h.x, h.y) !== null) {
              h.mode = 'popping';
              h.timer = 0.5;
              addFx(state, 'dust', h.x, h.y, 0.8);
            }
            status = { wantsMove: false, engaged: false };
          } else if (h.mode === 'popping' || h.mode === 'hiding') {
            h.timer -= dt;
            if (h.timer <= 0) {
              if (h.mode === 'popping') {
                h.mode = 'chase';
                h.alerted = true;
              } else {
                h.mode = 'hidden';
                h.alerted = false;
                h.special = 2 + 3 * stateRand(state, 67);
              }
            }
            status = { wantsMove: false, engaged: true };
          } else if (h.mode === 'fuse') {
            h.timer -= dt;
            if (h.timer <= 0) {
              detonateKeg(state, h, false);
              status = { wantsMove: false, engaged: true };
            } else {
              if (p.down <= 0 && dist > 24) {
                const next = flowNextStep(state, h.x, h.y);
                if (next) {
                  const dx = next.x - h.x;
                  const dy = next.y - h.y;
                  const len = Math.hypot(dx, dy) || 1;
                  h.moving = moveEntity(h, dx / len, dy / len, 0.45 * hostileSpeed(h));
                }
              }
              if (Math.abs(p.x - h.x) > 4) h.facing = p.x > h.x ? 1 : -1;
              status = { wantsMove: false, engaged: true };
            }
          } else {
            if (p.down > 0 || dist > ENEMY_STATS.keg.leash) {
              h.mode = 'hiding';
              h.timer = 0.5;
              status = { wantsMove: false, engaged: true };
            } else if (dist <= 58) {
              h.mode = 'fuse';
              h.timer = 0.85;
              h.alerted = true;
              addPopup(state, h.x, h.y - 70, '!', '#ffb36b');
              status = { wantsMove: false, engaged: true };
            } else {
              const next = flowNextStep(state, h.x, h.y);
              if (!next) {
                h.mode = 'hiding';
                h.timer = 0.5;
                status = { wantsMove: false, engaged: true };
              } else {
                const dx = next.x - h.x;
                const dy = next.y - h.y;
                const len = Math.hypot(dx, dy) || 1;
                h.moving = moveEntity(h, dx / len, dy / len, hostileSpeed(h));
                if (Math.abs(dx) > 2) h.facing = dx > 0 ? 1 : -1;
                status = { wantsMove: true, engaged: true };
              }
            }
          }
        } else if (h.kind === 'monk') {
          if (h.mode === 'pray') {
            h.timer -= dt;
            const w = h.ward;
            if (!w || w.respawn > 0) {
              h.mode = '';
              h.ward = null;
              h.action = 0;
            } else {
              h.facing = w.x >= h.x ? 1 : -1;
              if (h.timer <= 0) {
                h.mode = '';
                h.ward = null;
                h.special = 3.4;
                if (Math.hypot(w.x - h.x, w.y - h.y) <= 280) {
                  const heal = Math.min(w.maxHp - w.hp, Math.max(18, Math.min(60, Math.round(0.3 * w.maxHp))));
                  if (heal > 0) {
                    w.hp += heal;
                    addFx(state, 'heal', w.x, w.y, sizeScale(w), false, w);
                    addPopup(state, w.x, w.y - 60 * sizeScale(w), `+${heal}`, '#9be38a');
                  }
                }
              }
            }
            status = { wantsMove: false, engaged: true };
          } else {
            const dist = Math.hypot(p.x - h.x, p.y - h.y);
            if (p.down <= 0 && dist < (h.alerted ? ENEMY_STATS.monk.aggro + 80 : ENEMY_STATS.monk.aggro)) {
              h.alerted = true;
              const fv = fleeVector(state, h);
              h.moving = moveEntity(h, fv.x, fv.y, hostileSpeed(h));
              if (Math.abs(fv.x) > 0.2) h.facing = fv.x > 0 ? 1 : -1;
              status = { wantsMove: true, engaged: true };
            } else {
              h.alerted = false;
              let patient: Hostile | null = null;
              let minRatio = 0.9;
              for (const ally of state.hostiles) {
                if (ally === h || ally.respawn > 0 || isKegHidden(ally)) continue;
                const r = ally.hp / ally.maxHp;
                if (r < minRatio && Math.hypot(ally.x - h.x, ally.y - h.y) <= 320) {
                  minRatio = r;
                  patient = ally;
                }
              }
              if (!patient) {
                status = wander(h);
              } else {
                const dx = patient.x - h.x;
                const dy = patient.y - h.y;
                const d = Math.hypot(dx, dy) || 1;
                h.facing = dx >= 0 ? 1 : -1;
                if (d <= 190) {
                  if (h.special <= 0) {
                    h.mode = 'pray';
                    h.timer = 0.9;
                    h.ward = patient;
                    h.action = 0.9;
                    h.actionTotal = 0.9;
                  }
                  status = { wantsMove: false, engaged: true };
                } else {
                  h.moving = moveEntity(h, dx / d, dy / d, hostileSpeed(h));
                  status = { wantsMove: true, engaged: false };
                }
              }
            }
          }
        } else {
          // Standard enemies (warrior, archer, torch, bomber, lancer, chief)
          if (h.mode === 'brace' || h.mode === 'charge' || h.mode === 'recover') {
            h.timer -= dt;
            if (h.mode === 'brace') {
              if (h.timer <= 0) {
                h.mode = 'charge';
                h.timer = h.run / 780 + 0.2;
                addFx(state, 'dust', h.x - 20 * h.aimX, h.y, 0.9, h.aimX > 0);
              }
            } else if (h.mode === 'charge') {
              let rem = Math.min(h.run, 780 * dt);
              let hitWall = false;
              while (rem > 0.01) {
                const step = Math.min(12, rem);
                const nx = h.x + h.aimX * step;
                const ny = h.y + h.aimY * step;
                if (!canStepTo(state, h, nx, ny)) {
                  hitWall = true;
                  break;
                }
                h.x = nx;
                h.y = ny;
                h.run -= step;
                rem -= step;
                if (!h.struck && p.down <= 0 && Math.hypot(p.x - h.x, p.y - h.y) < 46) {
                  h.struck = true;
                  hurtPlayer(state, 16, h.x - 40 * h.aimX, h.y - 40 * h.aimY, 46);
                }
              }
              h.moving = true;
              if (hitWall || h.run <= 0.5 || h.timer <= 0) {
                h.mode = 'recover';
                h.timer = 0.9 + (hitWall ? 0.4 : 0);
                h.special = 4.5;
                h.moving = false;
                if (hitWall) addFx(state, 'dust', h.x + 16 * h.aimX, h.y, 0.9);
              }
            } else if (h.timer <= 0) {
              h.mode = '';
            }
            status = { wantsMove: false, engaged: true };
          } else if (h.mode === 'slam') {
            h.timer -= dt;
            if (h.timer <= 0) {
              h.mode = '';
              h.special = 6.5;
              h.cooldown = Math.max(h.cooldown, 0.6);
              h.aimX = 0;
              h.aimY = 1;
              h.action = 0.45;
              h.actionTotal = 0.45;
              triggerExplosion(state, h.x, h.y, 150, 18, 0, h, 'fire');
            }
            status = { wantsMove: false, engaged: true };
          } else {
            const stats = ENEMY_STATS[h.kind];
            const dist = Math.hypot(p.x - h.x, p.y - h.y);
            const isChief = h.kind === 'chief';
            let alerted = p.down <= 0 && (isChief || dist < (h.alerted ? stats.leash : stats.aggro));
            let next: ReturnType<typeof flowNextStep> = null;
            if (alerted) {
              next = flowNextStep(state, h.x, h.y);
              if (!isChief && next && next.pathTiles > Math.ceil(stats.leash / TILE) + 4) {
                alerted = false;
              }
            }
            h.alerted = alerted;

            if (!alerted) {
              let prey: Sheep | null = null;
              if (h.kind === 'warrior' || h.kind === 'torch' || h.kind === 'lancer') {
                let minD = stats.aggro;
                for (const s of state.sheep) {
                  const sd = Math.hypot(s.x - h.x, s.y - h.y);
                  if (sd < minD) {
                    minD = sd;
                    prey = s;
                  }
                }
              }
              if (prey) {
                const dx = prey.x - h.x;
                const dy = prey.y - h.y;
                const d = Math.hypot(dx, dy) || 1;
                if (Math.abs(dx) > 6) h.facing = dx > 0 ? 1 : -1;
                if (d > 46) {
                  h.moving = moveEntity(h, dx / d, dy / d, 0.8 * hostileSpeed(h));
                } else if (h.cooldown <= 0) {
                  h.cooldown = 1.3;
                  h.action = 0.4;
                  h.actionTotal = 0.4;
                  prey.hp -= 10;
                  prey.hurt = 0.2;
                  prey.scared = 1.5;
                  addPopup(state, prey.x, prey.y - 70, 'baa!', '#ff9a8a');
                  state.events.push({ type: 'sheepHurt' });
                  if (prey.hp <= 0) {
                    state.sheep.splice(state.sheep.indexOf(prey), 1);
                    state.sheepLost++;
                    addFx(state, 'dust', prey.x, prey.y);
                    addPopup(state, prey.x, prey.y - 90, 'a sheep was taken', '#ffd0bd');
                    state.events.push({ type: 'sheepLost' });
                  } else {
                    prey.follow = 0;
                    prey.pet = 0;
                    const fx = prey.x - h.x;
                    const fy = prey.y - h.y;
                    const fl = Math.hypot(fx, fy) || 1;
                    const tx = prey.x + (fx / fl) * 140;
                    const ty = prey.y + (fy / fl) * 140;
                    if (isSheepWalkable(state, tx, ty)) {
                      prey.tx = tx;
                      prey.ty = ty;
                      prey.state = 'walk';
                    }
                  }
                }
                status = { wantsMove: true, engaged: false };
              } else {
                status = wander(h);
              }
            } else {
              const dx = p.x - h.x;
              const dy = p.y - h.y;
              const d = dist || 1;
              if (Math.abs(dx) > 6) h.facing = dx > 0 ? 1 : -1;

              let wantsMove = false;
              if (h.kind === 'bomber' && d < 170) {
                wantsMove = true;
                const fv = fleeVector(state, h);
                h.moving = moveEntity(h, fv.x, fv.y, 0.85 * hostileSpeed(h));
              } else if (next && d > stats.keep) {
                wantsMove = true;
                const nx = next.x - h.x;
                const ny = next.y - h.y;
                const nl = Math.hypot(nx, ny) || 1;
                h.moving = moveEntity(h, nx / nl, ny / nl, hostileSpeed(h));
              }

              const ready = h.cooldown <= 0;
              if (h.kind === 'warrior' && ready && d <= 46) {
                h.cooldown = 1.3;
                h.action = 0.4;
                h.actionTotal = 0.4;
                hurtPlayer(state, 6, h.x, h.y);
              } else if (h.kind === 'archer' && ready && d <= 215) {
                h.cooldown = 1.9;
                h.action = 0.5;
                h.actionTotal = 0.5;
                state.arrows.push({ x: h.x, y: h.y - 30, tx: p.x, ty: p.y - 24, life: 0.28 });
                hurtPlayer(state, 5, h.x, h.y);
              } else if (h.kind === 'torch' && ready && d <= 50) {
                h.cooldown = 1.15;
                h.aimX = dx / d;
                h.aimY = dy / d;
                h.action = 0.42;
                h.actionTotal = 0.42;
                hurtPlayer(state, 2, h.x, h.y);
                ignitePlayer(state);
              } else if (h.kind === 'bomber' && ready && d <= 400 && d > 92) {
                h.cooldown = 2.8;
                h.action = 0.58;
                h.actionTotal = 0.58;
                let tx = p.x + 0.35 * p.vx;
                let ty = p.y + 0.35 * p.vy;
                const bdx = tx - h.x;
                const bdy = ty - h.y;
                const bd = Math.hypot(bdx, bdy);
                if (bd > 400) {
                  tx = h.x + (bdx / bd) * 400;
                  ty = h.y + (bdy / bd) * 400;
                }
                state.bombs.push({ x0: h.x + 14 * h.facing, y0: h.y, tx, ty, t: 0, flight: 0.9 });
                if (state.bombs.length > 24) state.bombs.shift();
              } else if (h.kind === 'lancer') {
                if (ready && d <= 58) {
                  h.cooldown = 1.5;
                  h.aimX = dx / d;
                  h.aimY = dy / d;
                  h.action = 0.4;
                  h.actionTotal = 0.4;
                  hurtPlayer(state, 7, h.x, h.y, 20);
                } else if (h.special <= 0 && d >= 120 && d <= 330) {
                  const steps = Math.ceil(Math.hypot(p.x - h.x, p.y - h.y) / 16);
                  let clear = true;
                  let lx = h.x;
                  let ly = h.y;
                  for (let i = 1; i <= steps; i++) {
                    const cx = h.x + ((p.x - h.x) * i) / steps;
                    const cy = h.y + ((p.y - h.y) * i) / steps;
                    if (!state.map.walkable(cx, cy) || !canStandAt(state, cx, cy) || !state.map.canStep(lx, ly, cx, cy)) {
                      clear = false;
                      break;
                    }
                    lx = cx;
                    ly = cy;
                  }
                  if (clear) {
                    h.mode = 'brace';
                    h.timer = 0.7;
                    h.aimX = dx / d;
                    h.aimY = dy / d;
                    h.run = Math.min(460, d + 140);
                    h.struck = false;
                    h.facing = dx >= 0 ? 1 : -1;
                  } else {
                    h.special = 0.35;
                  }
                }
              } else if (h.kind === 'chief') {
                if (h.special <= 0 && d < 230) {
                  h.mode = 'slam';
                  h.timer = 1;
                } else if (ready && d <= 84) {
                  h.cooldown = 1.25;
                  h.aimX = dx / d;
                  h.aimY = dy / d;
                  h.action = 0.45;
                  h.actionTotal = 0.45;
                  hurtPlayer(state, 11, h.x, h.y, 24);
                  ignitePlayer(state);
                }
              }

              status = { wantsMove, engaged: true };
            }
          }
        }

        if (h.respawn <= 0) {
          if (!h.moving && !canStandAt(state, h.x, h.y)) {
            const np = randomSpawnPoint(state, 9100 + Math.floor(17 * state.seed++), true);
            h.x = np.x;
            h.y = np.y;
            resetHostileMode(h);
          }
          if (status.wantsMove && !h.moving) {
            h.stuck += dt;
            if (h.stuck > 5 && !status.engaged) {
              const np = randomSpawnPoint(state, 7000 + Math.floor(31 * state.seed++), true);
              h.x = np.x;
              h.y = np.y;
              h.stuck = 0;
            }
          } else {
            h.stuck = 0;
          }
        }
      }

      // Bombs
      for (let i = state.bombs.length - 1; i >= 0; i--) {
        const b = state.bombs[i];
        b.t += dt;
        if (b.t >= b.flight) {
          state.bombs.splice(i, 1);
          triggerExplosion(state, b.tx, b.ty, 80, 13, 26, null, 'small');
        }
      }

      // Turrets
      for (const t of state.turrets) {
        t.cooldown = Math.max(0, t.cooldown - dt);
        t.action = Math.max(0, t.action - dt);
        t.anim += dt;
        if (t.dead) continue;
        const ax = t.x;
        const ay = t.y - 122;
        if (t.team === 'blue') {
          let target: Hostile | null = null;
          let minD = 360;
          for (const h of state.hostiles) {
            if (h.respawn > 0 || isKegHidden(h)) continue;
            const d = Math.hypot(h.x - t.x, h.y - t.y);
            if (d < minD) {
              minD = d;
              target = h;
            }
          }
          if (!target) continue;
          t.facing = target.x >= t.x ? 1 : -1;
          if (t.cooldown > 0) continue;
          t.cooldown = 1.6;
          t.action = 0.5;
          t.actionTotal = 0.5;
          state.arrows.push({ x: ax, y: ay, tx: target.x, ty: target.y - 30 * sizeScale(target), life: 0.28 });
          hurtHostile(state, target, 22, t.x, t.y);
        } else {
          if (p.down > 0 || Math.hypot(p.x - t.x, p.y - t.y) > 420) continue;
          t.facing = p.x >= t.x ? 1 : -1;
          if (t.cooldown > 0) continue;
          t.cooldown = 2.2;
          t.action = 0.5;
          t.actionTotal = 0.5;
          state.arrows.push({ x: ax, y: ay, tx: p.x, ty: p.y - 24, life: 0.28 });
          hurtPlayer(state, 5, t.x, t.y);
        }
      }

      // Sheep
      for (const s of state.sheep) {
        s.wait -= dt;
        s.hurt = Math.max(0, s.hurt - dt);
        s.scared = Math.max(0, s.scared - dt);
        if (s.pet > 0) {
          s.pet = Math.max(0, s.pet - dt);
          continue;
        }
        if (s.follow > 0) {
          s.follow = Math.max(0, s.follow - dt);
          const dx = p.x - s.x;
          if (Math.hypot(dx, p.y - s.y) <= 62 + ((1000 * s.phase) % 40)) {
            s.state = 'idle';
            s.flip = dx < 0;
            s.wait = 1.2;
          } else {
            const next = flowNextStep(state, s.x, s.y, true);
            if (!next) {
              s.follow = 0;
              s.state = 'idle';
              s.wait = 1;
              continue;
            }
            const ndx = next.x - s.x;
            const ndy = next.y - s.y;
            const len = Math.hypot(ndx, ndy) || 1;
            const sx = (ndx / len) * 60 * dt;
            const sy = (ndy / len) * 60 * dt;
            let movedS = false;
            if (isSheepWalkable(state, s.x + sx, s.y)) {
              s.x += sx;
              movedS = true;
            }
            if (isSheepWalkable(state, s.x, s.y + sy)) {
              s.y += sy;
              movedS = true;
            }
            s.state = movedS ? 'walk' : 'idle';
            if (Math.abs(ndx) > 2) s.flip = ndx < 0;
            if (movedS) s.wait = 1.2;
            else if (s.wait <= 0) s.follow = 0;
          }
          if (s.follow <= 0) {
            s.state = 'idle';
            s.wait = 1 + ((3 * s.phase) % 2);
          }
          continue;
        }

        if (s.state === 'walk') {
          const dx = s.tx - s.x;
          const dy = s.ty - s.y;
          const d = Math.hypot(dx, dy);
          if (d < 4) {
            s.state = 'idle';
            s.wait = 1.5 + ((7 * s.phase) % 3);
            continue;
          }
          const spd = s.scared > 0 ? 78 : 26;
          const nx = s.x + (dx / d) * spd * dt;
          const ny = s.y + (dy / d) * spd * dt;
          if (!isSheepWalkable(state, nx, ny)) {
            s.state = 'idle';
            s.wait = 1;
            continue;
          }
          s.x = nx;
          s.y = ny;
          if (Math.abs(dx) > 2) s.flip = dx < 0;
        } else if (s.wait <= 0) {
          state.seed++;
          const r = ((Math.imul(state.seed, 0x9e3779b1) >>> 0) % 10000) / 10000;
          if (r < 0.45) {
            s.state = 'graze';
            s.wait = 2.5 + 4 * r;
          } else if (r < 0.8) {
            const ang = 40 * r;
            s.tx = s.x + 120 * Math.cos(ang);
            s.ty = s.y + 80 * Math.sin(ang);
            s.state = isSheepWalkable(state, s.tx, s.ty) ? 'walk' : 'idle';
            s.wait = s.state !== 'walk' ? 1.2 : 0;
          } else {
            s.state = 'idle';
            s.wait = 2 + 2 * r;
          }
        }
      }

      // Meat pickups
      for (let i = state.meats.length - 1; i >= 0; i--) {
        const m = state.meats[i];
        m.life -= dt;
        if (m.life <= 0) {
          state.meats.splice(i, 1);
          continue;
        }
        if (p.down > 0 || p.hp >= 100 || Math.hypot(m.x - p.x, m.y - p.y) > 46) continue;
        const heal = Math.min(m.heal, 100 - p.hp);
        p.hp += heal;
        state.meatsEaten++;
        state.events.push({ type: 'heal' });
        addPopup(state, p.x, p.y - 64, `+${heal} hp`, '#c9e79a');
        state.meats.splice(i, 1);
      }

      // FX & Nodes & Popups
      for (let i = state.fx.length - 1; i >= 0; i--) {
        const f = state.fx[i];
        f.t += dt;
        if (f.on && f.on.respawn <= 0) {
          f.x = f.on.x;
          f.y = f.on.y;
        }
        if (f.t >= f.life) state.fx.splice(i, 1);
      }
      for (let i = state.nodes.length - 1; i >= 0; i--) {
        const n = state.nodes[i];
        if (n.dead) {
          n.fall -= dt;
          if (n.fall <= 0) {
            state.nodes.splice(i, 1);
            if (state.goldRegrows) {
              state.regrow.push({ propIndex: n.propIndex, at: state.time + 40 });
            }
          }
        }
      }
      for (let i = state.regrow.length - 1; i >= 0; i--) {
        const r = state.regrow[i];
        if (r.at > state.time) continue;
        state.regrow.splice(i, 1);
        const prop = state.map.props[r.propIndex];
        if (prop && prop.kind.startsWith('gold')) {
          state.felled.delete(r.propIndex);
          state.nodes.push({
            propIndex: r.propIndex,
            kind: 'gold',
            reward: 2,
            x: prop.x,
            y: prop.y,
            hp: 60,
            maxHp: 60,
            dead: false,
            fall: 0,
          });
          addFx(state, 'dust', prop.x, prop.y);
        }
      }
      for (let i = state.popups.length - 1; i >= 0; i--) {
        state.popups[i].life -= dt;
        if (state.popups[i].life <= 0) state.popups.splice(i, 1);
      }
      for (let i = state.arrows.length - 1; i >= 0; i--) {
        state.arrows[i].life -= dt;
        if (state.arrows[i].life <= 0) state.arrows.splice(i, 1);
      }
      for (let i = state.swings.length - 1; i >= 0; i--) {
        state.swings[i].life -= dt;
        if (state.swings[i].life <= 0) state.swings.splice(i, 1);
      }
    };

    // Rendering helpers
    const drawWaterBg = (
      c: CanvasRenderingContext2D,
      bank: Map<string, HTMLImageElement>
    ) => {
      const img = bank.get(PROPS_SPRITES.waterBg.src);
      if (!img) return;
      let pat = waterPatternMap.get(img);
      if (!pat) {
        pat = c.createPattern(img, 'repeat') ?? undefined;
        if (pat) waterPatternMap.set(img, pat);
      }
      if (!pat) return;
      const hw = view.w / (2 * cam.zoom) + TILE;
      const hh = view.h / (2 * cam.zoom) + TILE;
      c.fillStyle = pat;
      c.fillRect(cam.x - hw, cam.y - hh, 2 * hw, 2 * hh);
    };

    const drawWaterTiles = (
      c: CanvasRenderingContext2D,
      bank: Map<string, HTMLImageElement>,
      x0: number,
      y0: number,
      x1: number,
      y1: number
    ) => {
      const img = bank.get(PROPS_SPRITES.waterBg.src);
      if (!img) return;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          c.drawImage(img, 0, 0, 64, 64, x * TILE, y * TILE, TILE, TILE);
        }
      }
    };

    const getShadowGrads = (c: CanvasRenderingContext2D) => {
      let g = shadowGradCache.get(c);
      if (!g) {
        const east = c.createLinearGradient(0, 0, 22, 0);
        east.addColorStop(0, 'rgba(14, 40, 34, 0.3)');
        east.addColorStop(1, 'rgba(14, 40, 34, 0)');
        const south = c.createLinearGradient(0, 0, 0, 26);
        south.addColorStop(0, 'rgba(14, 40, 34, 0.38)');
        south.addColorStop(1, 'rgba(14, 40, 34, 0)');
        g = { east, south };
        shadowGradCache.set(c, g);
      }
      return g;
    };

    const drawLandTiles = (
      c: CanvasRenderingContext2D,
      bank: Map<string, HTMLImageElement>,
      m: IslandMap,
      x0: number,
      y0: number,
      x1: number,
      y1: number
    ) => {
      const ts = bank.get(TILESET.src);
      if (!ts) return;
      const elevAtTile = (x: number, y: number) =>
        x < 0 || y < 0 || x >= m.cols || y >= m.rows ? ELEV_GROUND : m.elev[y * m.cols + x];
      const isElevated = (x: number, y: number) => elevAtTile(x, y) !== ELEV_GROUND;

      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          if (!m.isLand(x, y)) continue;
          const up = !m.isLand(x, y - 1);
          const dn = !m.isLand(x, y + 1);
          const lf = !m.isLand(x - 1, y);
          const rt = !m.isLand(x + 1, y);
          const col = lf && rt ? 3 : lf ? 0 : rt ? 2 : 1;
          const row = up && dn ? 3 : up ? 0 : dn ? 2 : 1;
          c.drawImage(ts, 64 * col, 64 * row, 64, 64, x * TILE, y * TILE, TILE, TILE);
        }
      }

      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          if (!m.isLand(x, y)) continue;
          const el = elevAtTile(x, y);
          if (el === ELEV_GROUND) continue;
          const lf = !isElevated(x - 1, y);
          const rt = !isElevated(x + 1, y);
          const col = lf && rt ? 8 : lf ? 5 : rt ? 7 : 6;
          const below = elevAtTile(x, y + 1);
          const row =
            el === ELEV_CLIFF || el === ELEV_STAIR
              ? 4
              : below === ELEV_CLIFF
                ? 3
                : isElevated(x, y - 1)
                  ? 1
                  : 0;
          c.drawImage(ts, 64 * col, 64 * row, 64, 64, x * TILE, y * TILE, TILE, TILE);
          if (el === ELEV_STAIR) {
            const sx = x * TILE;
            const sy = y * TILE;
            c.fillStyle = '#35585c';
            c.fillRect(sx, sy, TILE, TILE);
            const stepH = TILE / 4;
            for (let i = 0; i < 4; i++) {
              const ry = sy + i * stepH;
              c.fillStyle = '#5f8e90';
              c.fillRect(sx + 2, ry, TILE - 4, stepH);
              c.fillStyle = '#4a7377';
              c.fillRect(sx + 2, ry + stepH - 5, TILE - 4, 5);
              c.fillStyle = '#c4dcd2';
              c.fillRect(sx + 2, ry, TILE - 4, 6);
              c.fillStyle = '#e4efe2';
              c.fillRect(sx + 2, ry, TILE - 4, 2);
            }
            c.fillStyle = 'rgba(14, 40, 44, 0.45)';
            c.fillRect(sx, sy, 3, TILE);
            c.fillRect(sx + TILE - 3, sy, 3, TILE);
          }
        }
      }

      const grads = getShadowGrads(c);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          if (elevAtTile(x, y) === ELEV_PLATEAU) {
            c.fillStyle = 'rgba(255, 250, 170, 0.07)';
            c.fillRect(x * TILE, y * TILE, TILE, TILE);
            if (!isElevated(x + 1, y) && m.isLand(x + 1, y)) {
              c.save();
              c.translate((x + 1) * TILE, y * TILE);
              c.fillStyle = grads.east;
              c.fillRect(0, 0, 22, TILE);
              c.restore();
            }
          }
        }
      }
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const el = elevAtTile(x, y);
          if ((el === ELEV_CLIFF || el === ELEV_STAIR) && elevAtTile(x, y + 1) === ELEV_GROUND && m.isLand(x, y + 1)) {
            c.save();
            c.translate(x * TILE, (y + 1) * TILE);
            c.fillStyle = grads.south;
            c.fillRect(0, 0, TILE, 26);
            c.restore();
          }
        }
      }
    };

    const drawBridges = (
      c: CanvasRenderingContext2D,
      m: IslandMap,
      x0: number,
      x1: number,
      y0: number,
      y1: number,
      t: number
    ) => {
      let bc = bridgeTileCache.get(m);
      if (!bc) {
        const tiles = new Set<number>();
        const horizontal = new Set<number>();
        for (const b of m.bridges) {
          const horiz = b.w > b.h;
          for (let ty = Math.floor(b.y / TILE); ty <= Math.floor((b.y + b.h) / TILE); ty++) {
            for (let tx = Math.floor(b.x / TILE); tx <= Math.floor((b.x + b.w) / TILE); tx++) {
              if (m.isLand(tx, ty) || !m.isBridge((tx + 0.5) * TILE, (ty + 0.5) * TILE)) continue;
              const ti = ty * m.cols + tx;
              tiles.add(ti);
              if (horiz) horizontal.add(ti);
            }
          }
        }
        bc = { tiles, horizontal };
        bridgeTileCache.set(m, bc);
      }

      const activeTiles = reusableActiveTiles;
      activeTiles.length = 0;
      const hasTile = (tx: number, ty: number) => bc.tiles.has(ty * m.cols + tx);
      const isWaterTile = (tx: number, ty: number) => !hasTile(tx, ty) && !m.isLand(tx, ty);

      for (let ty = y0; ty < y1; ty++) {
        for (let tx = x0; tx < x1; tx++) {
          if (!hasTile(tx, ty)) continue;
          activeTiles.push(ty * m.cols + tx);
          const bob = 1.5 * Math.sin(1.6 * t + 0.7 * tx);
          c.fillStyle = 'rgba(8, 44, 56, 0.4)';
          c.fillRect(tx * TILE + 3, ty * TILE + 14 + bob, TILE, TILE);
        }
      }

      const plank = TILE / 4;
      for (const ti of activeTiles) {
        const tx = ti % m.cols;
        const ty = Math.floor(ti / m.cols);
        const wx = tx * TILE;
        const wy = ty * TILE;
        const horiz = bc.horizontal.has(ti);
        for (let i = 0; i < 4; i++) {
          let h = (Math.imul(4 * tx + i + 31, 0x165667b1) + Math.imul(ty + 17, 0x27d4eb2f)) | 0;
          h = Math.imul(h ^ (h >>> 13), 0x4bf19f61);
          const v = ((h ^ (h >>> 16)) >>> 0) / 0x100000000;
          c.fillStyle = v < 0.34 ? '#c9995a' : v < 0.68 ? '#b88649' : '#a8773e';
          if (horiz) c.fillRect(wx + i * plank, wy, plank, TILE);
          else c.fillRect(wx, wy + i * plank, TILE, plank);
          c.fillStyle = '#6b4426';
          if (horiz) c.fillRect(wx + i * plank + plank - 2, wy, 2, TILE);
          else c.fillRect(wx, wy + i * plank + plank - 2, TILE, 2);
          c.fillStyle = '#3d2a17';
          if (horiz) {
            c.fillRect(wx + i * plank + 6, wy + 6, 3, 3);
            c.fillRect(wx + i * plank + 6, wy + TILE - 9, 3, 3);
          } else {
            c.fillRect(wx + 6, wy + i * plank + 6, 3, 3);
            c.fillRect(wx + TILE - 9, wy + i * plank + 6, 3, 3);
          }
        }
      }

      const rail = (x: number, y: number, w: number, h: number) => {
        c.fillStyle = '#4a2f18';
        c.fillRect(x, y, w, h);
        c.fillStyle = '#7a4e26';
        c.fillRect(x + 1, y + 1, w - 2, h - 2);
        c.fillStyle = '#b0793c';
        if (w > h) c.fillRect(x + 1, y + 1, w - 2, 2);
        else c.fillRect(x + 1, y + 1, 2, h - 2);
      };
      const post = (x: number, y: number) => {
        c.fillStyle = '#4a2f18';
        c.fillRect(x - 5, y - 14, 10, 24);
        c.fillStyle = '#7a4e26';
        c.fillRect(x - 4, y - 13, 8, 22);
        c.fillStyle = '#b0793c';
        c.fillRect(x - 4, y - 13, 3, 22);
        c.fillStyle = '#4a2f18';
        c.fillRect(x - 6, y - 17, 12, 5);
        c.fillStyle = '#b0793c';
        c.fillRect(x - 5, y - 16, 10, 2);
      };

      for (const ti of activeTiles) {
        const tx = ti % m.cols;
        const ty = Math.floor(ti / m.cols);
        const wx = tx * TILE;
        const wy = ty * TILE;
        if (bc.horizontal.has(ti)) {
          if (isWaterTile(tx, ty - 1)) {
            rail(wx, wy - 2, TILE, 8);
            if (tx % 2 === 0) post(wx + 4, wy + 2);
          }
          if (isWaterTile(tx, ty + 1)) {
            rail(wx, wy + TILE - 6, TILE, 8);
            if (tx % 2 === 0) post(wx + 4, wy + TILE + 2);
          }
        } else {
          if (isWaterTile(tx - 1, ty)) {
            rail(wx - 2, wy, 8, TILE);
            if (ty % 2 === 0) post(wx + 2, wy + 6);
          }
          if (isWaterTile(tx + 1, ty)) {
            rail(wx + TILE - 6, wy, 8, TILE);
            if (ty % 2 === 0) post(wx + TILE + 2, wy + 6);
          }
        }
      }
    };

    const drawChunk = (
      c: CanvasRenderingContext2D,
      bank: Map<string, HTMLImageElement>,
      m: IslandMap,
      cx: number,
      cy: number
    ) => {
      const tx0 = Math.max(0, 8 * cx - 1);
      const ty0 = Math.max(0, 8 * cy - 1);
      const tx1 = Math.min(m.cols, (cx + 1) * 8 + 1);
      const ty1 = Math.min(m.rows, (cy + 1) * 8 + 1);
      drawWaterTiles(c, bank, tx0, ty0, tx1, ty1);
      drawLandTiles(c, bank, m, tx0, ty0, tx1, ty1);
    };

    const renderWorld = (bank: Map<string, HTMLImageElement>) => {
      const smith = getSmithStatus(state);
      renderCtxState.low = cam.zoom < 0.4;
      renderCtxState.time = state.time;
      renderCtxState.calm = fxState.calmMotion;

      const x0 = Math.max(0, Math.floor((cam.x - view.w / (2 * cam.zoom)) / TILE) - 1);
      const x1 = Math.min(map.cols, Math.ceil((cam.x + view.w / (2 * cam.zoom)) / TILE) + 1);
      const y0 = Math.max(0, Math.floor((cam.y - view.h / (2 * cam.zoom)) / TILE) - 1);
      const y1 = Math.min(map.rows, Math.ceil((cam.y + view.h / (2 * cam.zoom)) / TILE) + 1);

      if (renderCtxState.low) {
        let ov = overviewMapCache.get(map);
        if (!ov) {
          ov = document.createElement('canvas');
          ov.width = Math.ceil(0.25 * map.worldW);
          ov.height = Math.ceil(0.25 * map.worldH);
          const oc = ov.getContext('2d');
          if (oc) {
            oc.scale(0.25, 0.25);
            oc.imageSmoothingEnabled = true;
            drawWaterTiles(oc, bank, -1, -1, map.cols + 1, map.rows + 1);
            drawLandTiles(oc, bank, map, 0, 0, map.cols, map.rows);
            drawBridges(oc, map, 0, map.cols, 0, map.rows, 0);
            overviewMapCache.set(map, ov);
          }
        }
        drawWaterBg(ctx, bank);
        if (ov) ctx.drawImage(ov, 0, 0, ov.width, ov.height, 0, 0, map.worldW, map.worldH);
      } else {
        const hw = view.w / (2 * cam.zoom);
        const hh = view.h / (2 * cam.zoom);
        const vx0 = cam.x - hw;
        const vx1 = cam.x + hw;
        const vy0 = cam.y - hh;
        const vy1 = cam.y + hh;
        if (vx0 < 0 || vy0 < 0 || vx1 > map.worldW || vy1 > map.worldH) {
          drawWaterBg(ctx, bank);
        }
        const chunkW = 8 * TILE;
        const cx0 = Math.max(0, Math.floor(x0 / 8) - 1);
        const cx1 = Math.min(Math.ceil(map.cols / 8), Math.ceil(x1 / 8) + 1);
        const cy0 = Math.max(0, Math.floor(y0 / 8) - 1);
        const cy1 = Math.min(Math.ceil(map.rows / 8), Math.ceil(y1 / 8) + 1);

        let byMap = chunkMapCache.get(bank);
        if (!byMap) {
          byMap = new WeakMap();
          chunkMapCache.set(bank, byMap);
        }
        let chunks = byMap.get(map);
        if (!chunks) {
          chunks = new Map();
          byMap.set(map, chunks);
        }

        for (let cy = cy0; cy < cy1; cy++) {
          for (let cx = cx0; cx < cx1; cx++) {
            const key = cy * Math.ceil(map.cols / 8) + cx;
            let ch = chunks.get(key);
            if (ch) {
              chunks.delete(key);
              chunks.set(key, ch);
            } else if (bank.get(TILESET.src) && bank.get(PROPS_SPRITES.waterBg.src)) {
              ch = document.createElement('canvas');
              ch.width = chunkW + 4;
              ch.height = chunkW + 4;
              const cc = ch.getContext('2d');
              if (cc) {
                cc.imageSmoothingEnabled = false;
                cc.translate(2 - cx * chunkW, 2 - cy * chunkW);
                drawChunk(cc, bank, map, cx, cy);
                chunks.set(key, ch);
                if (chunks.size > 64) {
                  const first = chunks.keys().next().value;
                  if (first !== undefined) chunks.delete(first);
                }
              }
            }
            const gx = cx * chunkW - 2;
            const gy = cy * chunkW - 2;
            const dx0 = Math.max(gx, Math.floor(vx0));
            const dy0 = Math.max(gy, Math.floor(vy0));
            const dx1 = Math.min(gx + chunkW + 4, Math.ceil(vx1));
            const dy1 = Math.min(gy + chunkW + 4, Math.ceil(vy1));
            if (dx1 <= dx0 || dy1 <= dy0) continue;
            if (ch) {
              ctx.drawImage(ch, dx0 - gx, dy0 - gy, dx1 - dx0, dy1 - dy0, dx0, dy0, dx1 - dx0, dy1 - dy0);
            } else {
              drawChunk(ctx, bank, map, cx, cy);
            }
          }
        }
        drawBridges(ctx, map, x0, x1, y0, y1, fxState.time);
      }

      // Ground telegraphs
      for (const b of state.bombs) {
        drawTelegraph(ctx, b.tx, b.ty, 92, b.t / b.flight, fxState.time);
      }
      for (const h of state.hostiles) {
        if (h.respawn > 0) continue;
        if (h.kind === 'keg' && h.mode === 'fuse') {
          drawTelegraph(ctx, h.x, h.y, 108, 1 - h.timer / 0.85, fxState.time);
        } else if (h.kind === 'lancer' && h.mode === 'brace') {
          const p = Math.max(0, Math.min(1, 1 - h.timer / 0.7));
          ctx.save();
          ctx.translate(h.x, h.y);
          ctx.rotate(Math.atan2(h.aimY, h.aimX));
          ctx.fillStyle = `rgba(214, 48, 36, ${0.12 + 0.2 * p})`;
          ctx.fillRect(0, -46, h.run, 92);
          ctx.lineWidth = 2;
          ctx.strokeStyle = `rgba(255, 86, 64, ${0.45 + 0.45 * p})`;
          ctx.strokeRect(0, -46, h.run, 92);
          ctx.beginPath();
          ctx.moveTo(h.run, -58);
          ctx.lineTo(h.run + 34, 0);
          ctx.lineTo(h.run, 58);
          ctx.closePath();
          ctx.fillStyle = `rgba(255, 86, 64, ${0.35 + 0.45 * p})`;
          ctx.fill();
          ctx.restore();
        } else if (h.kind === 'chief' && h.mode === 'slam') {
          drawTelegraph(ctx, h.x, h.y, 162, 1 - h.timer / 1, fxState.time);
        }
      }

      const inView = (x: number, y: number, pad: number) =>
        x > x0 * TILE - pad && x < x1 * TILE + pad && y > y0 * TILE - pad && y < y1 * TILE + pad;

      const drawQueue: { y: number; draw: () => void }[] = [];
      const hudQueue: { y: number; draw: () => void }[] = [];

      const queueRibbon = (
        x: number,
        y: number,
        title: string,
        ratio: number,
        zoom: number,
        level = 1,
        ribbonRow = 2
      ) => {
        hudQueue.push({
          y,
          draw: () => {
            if (renderCtxState.low) return;
            const s = Math.max(0.85, Math.min(1.6, 1 / Math.max(zoom, 0.05)));
            const label = level > 1 ? `${title}  LV${level}` : title;
            ctx.save();
            const font = `700 ${9 * s}px ${UI_FONT}`;
            ctx.font = font;
            const tw = cachedTextWidth(ctx, font, label);
            const rh = 30 * s;
            const rw = Math.max(84 * s, tw + 62 * s);
            const ry = y - rh - 8 * s;
            const rib = bank.get(UI_SPRITES.ribbon.src);
            if (rib) {
              const sy = 64 * ribbonRow;
              const cap = Math.min(rh, rw / 2);
              const rx = x - rw / 2;
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(rib, 128, sy, 64, 64, rx + cap - 1, ry, rw - 2 * cap + 2, rh);
              ctx.drawImage(rib, 0, sy, 64, 64, rx, ry, cap, rh);
              ctx.drawImage(rib, 256, sy, 64, 64, rx + rw - cap, ry, cap, rh);
            }
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(60, 14, 20, 0.85)';
            ctx.fillText(label, x, ry + 0.5 * rh + s);
            ctx.fillStyle = '#fff1e6';
            ctx.fillText(label, x, ry + 0.5 * rh);

            const bwBar = Math.min(rw - 26 * s, 70 * s);
            const bhBar = 6 * s;
            const bx = x - bwBar / 2;
            const by = ry + rh - 2 * s;
            const rClamped = Math.max(0, Math.min(1, ratio));
            roundRectPath(ctx, bx - 1.5 * s, by - 1.5 * s, bwBar + 3 * s, bhBar + 3 * s, (bhBar + 3 * s) / 2);
            ctx.fillStyle = 'rgba(24, 20, 24, 0.9)';
            ctx.fill();
            if (rClamped > 0) {
              ctx.save();
              roundRectPath(ctx, bx, by, bwBar, bhBar, bhBar / 2);
              ctx.clip();
              ctx.fillStyle = rClamped > 0.5 ? '#e9805f' : rClamped > 0.25 ? '#f0a85e' : '#f06a5a';
              ctx.fillRect(bx, by, bwBar * rClamped, bhBar);
              ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
              ctx.fillRect(bx, by, bwBar * rClamped, 0.38 * bhBar);
              ctx.restore();
            }
            ctx.restore();
          },
        });
      };

      // Props
      const hiddenProps = reusableHiddenProps;
      hiddenProps.clear();
      for (const n of state.nodes) hiddenProps.add(n.propIndex);
      for (const f of state.felled) hiddenProps.add(f);

      for (let idx = 0; idx < map.props.length; idx++) {
        const prop = map.props[idx];
        if (hiddenProps.has(idx) || !inView(prop.x, prop.y, 160)) continue;
        const spec = PROPS_SPRITES[prop.kind];
        if (!spec) continue;
        const isTree = prop.kind.startsWith('tree');
        const scale = isTree ? 0.8 : 1;
        const w = spec.pitch * scale;
        const frame = spec.frames > 1 ? Math.floor((fxState.time * spec.fps + prop.phase * spec.frames) % spec.frames) : 0;
        drawQueue.push({
          y: prop.y,
          draw: () => {
            if (isTree || spec.height >= 128) drawShadow(ctx, bank, prop.x, prop.y, 0.66 * w, 0.24);
            drawSprite(ctx, bank, spec, frame, prop.x, prop.y, scale);
          },
        });
      }

      // Buildings & Turrets
      let turretMap = turretByBuildingCache.get(state.turrets);
      if (!turretMap) {
        turretMap = new Map(state.turrets.map((t) => [t.building, t]));
        turretByBuildingCache.set(state.turrets, turretMap);
      }

      for (const [bIdx, b] of map.buildings.entries()) {
        if (!inView(b.x, b.y, 320)) continue;
        const turret = b.kind === 'tower' ? turretMap.get(bIdx) : undefined;
        const spec = buildingSprite(b.kind, b.team);
        const deadTower = b.kind === 'tower' && !!turret?.dead;
        drawQueue.push({
          y: b.y,
          draw: () => {
            const imp = getImpact(turret);
            const bx = b.x + imp.x;
            const by = b.y + imp.y;
            drawShadow(ctx, bank, b.x, b.y, 0.75 * spec.pitch * 0.62, 0.3);

            if (b.kind === 'goldsmith' && smith.near) {
              ctx.globalAlpha = 0.2 + 0.1 * Math.sin(5 * fxState.time);
              ctx.fillStyle = smith.canAfford ? '#ffe9a0' : '#fff1b0';
              ctx.beginPath();
              ctx.ellipse(b.x, b.y - 0.1 * b.hh, b.hw + 50.4, 0.9 * b.hh + 33.6, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            }

            if (deadTower) {
              const img = bank.get(spec.src);
              if (img) {
                let gray = deadTowerCache.get(img);
                if (!gray) {
                  gray = document.createElement('canvas');
                  gray.width = img.naturalWidth;
                  gray.height = img.naturalHeight;
                  const gc = gray.getContext('2d');
                  if (gc) {
                    gc.drawImage(img, 0, 0);
                    const idata = gc.getImageData(0, 0, gray.width, gray.height);
                    const d = idata.data;
                    for (let i = 0; i < d.length; i += 4) {
                      const l = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * 0.62;
                      d[i] = l;
                      d[i + 1] = l;
                      d[i + 2] = l;
                    }
                    gc.putImageData(idata, 0, 0);
                    deadTowerCache.set(img, gray);
                  }
                }
                if (gray) {
                  drawSpriteFrame(ctx, gray as unknown as HTMLImageElement, 0, 0, spec, bx, by, 0.75, false);
                }
              }
            } else {
              drawSprite(ctx, bank, spec, 0, bx, by, 0.75);
            }

            if (imp.flash) {
              drawTintedSprite(ctx, bank, spec, 0, bx, by, 0.75, false, '#fff4cf', 0.65 * imp.flash);
            }

            if (b.kind === 'goldsmith') {
              const topY = b.y - (spec.height - spec.anchorY) * 0.75;
              const afford = smith.canAfford;
              const bob = Math.sin(fxState.time * (afford ? 5 : 2.4)) * (afford ? 5 : 2.5);
              const hSize = afford ? 56 : 46;
              const hx = b.x;
              const hy = topY - 8 + bob;
              const hammerImg = bank.get(UI_SPRITES.hammer.src);
              if (hammerImg) {
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(hammerImg, hx - hSize / 2, hy - hSize / 2, hSize, hSize);
              }
              if (smith.cost !== null) {
                const goldImg = bank.get(UI_SPRITES.gold.src);
                ctx.font = '900 15px ui-monospace, monospace';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                const txt = `${smith.cost}`;
                const pillW = 20 + ctx.measureText(txt).width + 14;
                const pillX = hx - pillW / 2;
                const pillY = hy - hSize / 2 - 22;
                ctx.fillStyle = afford ? 'rgba(255, 214, 110, 0.95)' : 'rgba(19, 48, 45, 0.82)';
                ctx.fillRect(pillX, pillY - 11, pillW, 22);
                ctx.strokeStyle = '#1b2f2c';
                ctx.lineWidth = 2;
                ctx.strokeRect(pillX, pillY - 11, pillW, 22);
                if (goldImg) ctx.drawImage(goldImg, pillX + 2, pillY - 10, 20, 20);
                ctx.fillStyle = afford ? '#1b2f2c' : '#ffe08a';
                ctx.fillText(txt, pillX + 24, pillY + 1);
                ctx.textBaseline = 'alphabetic';
              }
            } else if (b.kind === 'tower' && turret) {
              if (deadTower) {
                for (let i = 0; i < 4; i++) {
                  const p = (0.35 * fxState.time + i / 4) % 1;
                  ctx.globalAlpha = 0.5 * (1 - p);
                  ctx.fillStyle = '#6b7378';
                  ctx.beginPath();
                  ctx.arc(b.x + 8 * Math.sin(1.3 * fxState.time + 2 * i), b.y - 82 - 56 * p, 7 + 11 * p, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.globalAlpha = 1;
              } else {
                const aSet = ARCHER_SPRITES[turret.team];
                const aSpec = turret.action > 0 ? aSet.shoot : aSet.idle;
                const aFrame = turret.action > 0 ? actionFrame(aSpec, turret.action, turret.actionTotal) : loopFrame(aSpec, turret.anim);
                ctx.save();
                ctx.beginPath();
                ctx.rect(bx - 120, by - 420, 240, 334);
                ctx.clip();
                drawSprite(ctx, bank, aSpec, aFrame, bx, by - 92, 0.496, turret.facing < 0);
                if (imp.flash) {
                  drawTintedSprite(ctx, bank, aSpec, aFrame, bx, by - 92, 0.496, turret.facing < 0, '#fff4cf', 0.65 * imp.flash);
                }
                ctx.restore();
                if (turret.team === 'red') {
                  queueRibbon(b.x, b.y - 158, 'ARCHER TOWER', turret.hp / 130, cam.zoom);
                }
              }
            }
          },
        });
      }

      // Sheep
      if (fxState.showSheep) {
        for (const s of state.sheep) {
          if (!inView(s.x, s.y, 128)) continue;
          const spec =
            s.state === 'walk'
              ? PROPS_SPRITES.sheepMove
              : s.state === 'graze'
                ? PROPS_SPRITES.sheepGraze
                : PROPS_SPRITES.sheepIdle;
          const frame =
            spec.frames > 1
              ? Math.floor((fxState.time * spec.fps + s.phase * spec.frames) % spec.frames)
              : 0;
          drawQueue.push({
            y: s.y,
            draw: () => {
              drawShadow(ctx, bank, s.x, s.y, 0.7 * spec.pitch * 0.55, 0.22);
              drawSprite(ctx, bank, spec, frame, s.x, s.y, 0.7, s.flip);
              if (s.hurt > 0) {
                drawTintedSprite(ctx, bank, spec, frame, s.x, s.y, 0.7, s.flip, '#ffffff', (0.85 * s.hurt) / 0.2);
              }
              if (s.hp < 30 && !renderCtxState.low) {
                const hy = s.y - 64;
                ctx.fillStyle = 'rgba(12,26,24,0.78)';
                ctx.fillRect(s.x - 19, hy - 1, 38, 6);
                ctx.fillStyle = '#9be38a';
                ctx.fillRect(s.x - 18, hy, 36 * (s.hp / 30), 4);
              }
              if (s.pet > 0) {
                for (let i = 0; i < 3; i++) {
                  const p = (0.9 * fxState.time + i / 3) % 1;
                  const hx = s.x + (i - 1) * 16 + 4 * Math.sin(4 * fxState.time + i);
                  const hy = s.y - 58 - 34 * p;
                  const r = 7 - 2 * p;
                  ctx.globalAlpha = Math.min(1, s.pet) * (1 - 0.7 * p);
                  ctx.fillStyle = '#ff7a8e';
                  ctx.strokeStyle = '#7a1f33';
                  ctx.lineWidth = 2;
                  ctx.beginPath();
                  ctx.moveTo(hx, hy + 0.9 * r);
                  ctx.bezierCurveTo(hx - 1.4 * r, hy - 0.1 * r, hx - 0.6 * r, hy - 1.1 * r, hx, hy - 0.3 * r);
                  ctx.bezierCurveTo(hx + 0.6 * r, hy - 1.1 * r, hx + 1.4 * r, hy - 0.1 * r, hx, hy + 0.9 * r);
                  ctx.closePath();
                  ctx.fill();
                  ctx.stroke();
                  ctx.globalAlpha = 1;
                }
              }
            },
          });
        }
      }

      // Hostiles
      const shadowSizes: Record<EnemyKind, { card: number; shadow: number }> = {
        warrior: { card: 92, shadow: 70 },
        archer: { card: 92, shadow: 70 },
        torch: { card: 80, shadow: 52 },
        bomber: { card: 76, shadow: 52 },
        keg: { card: 66, shadow: 44 },
        lancer: { card: 96, shadow: 70 },
        monk: { card: 84, shadow: 64 },
        chief: { card: 126, shadow: 96 },
      };

      const resolveHostileSprite = (h: Hostile): { sprite: SpriteSpec; frame: number; flip: boolean; scale: number } => {
        const sc = 0.8 * sizeScale(h);
        const flip = h.facing < 0;
        const acting = h.action > 0;
        const act = (s: SpriteSpec) => ({ sprite: s, frame: actionFrame(s, h.action, h.actionTotal), flip, scale: sc });
        const lp = (s: SpriteSpec) => ({ sprite: s, frame: loopFrame(s, h.anim), flip, scale: sc });

        switch (h.kind) {
          case 'warrior':
            return acting ? act(WARRIOR_SPRITES.black.attack) : lp(h.moving ? WARRIOR_SPRITES.black.run : WARRIOR_SPRITES.black.idle);
          case 'archer':
            return acting ? act(ARCHER_SPRITES.black.shoot) : lp(h.moving ? ARCHER_SPRITES.black.run : ARCHER_SPRITES.black.idle);
          case 'torch':
          case 'chief': {
            const sheet = h.kind === 'chief' ? TORCH_YELLOW : TORCH_RED;
            if (h.mode === 'slam') {
              return { sprite: sheet.side, frame: Math.min(2, Math.floor((1 - h.timer) * 3)), flip, scale: sc };
            }
            if (acting) {
              const vert = Math.abs(h.aimY) > Math.abs(h.aimX);
              const s = vert ? (h.aimY > 0 ? sheet.down : sheet.up) : sheet.side;
              return { sprite: s, frame: actionFrame(s, h.action, h.actionTotal), flip: vert ? flip : h.aimX < 0, scale: sc };
            }
            return lp(h.moving ? sheet.run : sheet.idle);
          }
          case 'bomber':
            return acting ? act(TNT_GOBLIN.throw) : lp(h.moving ? TNT_GOBLIN.run : TNT_GOBLIN.idle);
          case 'keg':
            if (h.mode === 'hidden') return { sprite: h.special > 0 && h.special < 0.5 ? KEG_SPRITES.peek : KEG_SPRITES.hidden, frame: 0, flip, scale: sc };
            if (h.mode === 'popping') return { sprite: KEG_SPRITES.pop, frame: actionFrame(KEG_SPRITES.pop, h.timer, 0.5), flip, scale: sc };
            if (h.mode === 'hiding') return { sprite: KEG_SPRITES.hide, frame: actionFrame(KEG_SPRITES.hide, h.timer, 0.5), flip, scale: sc };
            if (h.mode === 'fuse') return { sprite: KEG_SPRITES.lit, frame: loopFrame(KEG_SPRITES.lit, fxState.time), flip, scale: sc };
            return lp(KEG_SPRITES.run);
          case 'lancer': {
            const deg = (180 * Math.atan2(h.aimY, Math.abs(h.aimX))) / Math.PI;
            const dir: LancerDir =
              deg < -67.5 ? 'up' : deg < -22.5 ? 'upright' : deg <= 22.5 ? 'right' : deg <= 67.5 ? 'downright' : 'down';
            const lFlip = h.aimX < 0;
            if (h.mode === 'brace' || h.mode === 'charge') {
              const s = LANCER_BLACK.brace[dir];
              return { sprite: s, frame: loopFrame(s, h.anim, h.mode === 'charge' ? 16 : s.fps), flip: lFlip, scale: sc };
            }
            if (acting) {
              const s = LANCER_BLACK.attack[dir];
              return { sprite: s, frame: actionFrame(s, h.action, h.actionTotal), flip: lFlip, scale: sc };
            }
            return lp(h.moving ? LANCER_BLACK.run : LANCER_BLACK.idle);
          }
          case 'monk':
            return h.mode === 'pray' ? act(MONK_SPRITES.heal) : lp(h.moving ? MONK_SPRITES.run : MONK_SPRITES.idle);
        }
      };

      for (const h of state.hostiles) {
        if ((h.respawn > 0 && !getImpact(h).flash) || !inView(h.x, h.y, 200)) continue;
        const vis = resolveHostileSprite(h);
        const dim = shadowSizes[h.kind];
        drawQueue.push({
          y: h.y,
          draw: () => {
            const imp = getImpact(h);
            const hx = h.x + imp.x;
            const hy = h.y + imp.y;
            drawShadow(ctx, bank, h.x, h.y, dim.shadow, 0.3);
            drawSprite(ctx, bank, vis.sprite, vis.frame, hx, hy, vis.scale, vis.flip);
            if (imp.flash) {
              drawTintedSprite(ctx, bank, vis.sprite, vis.frame, hx, hy, vis.scale, vis.flip, '#fff4cf', 0.65 * imp.flash);
            }
            if (h.kind === 'keg' && h.mode === 'fuse' && Math.floor(fxState.time * (h.timer < 0.3 ? 16 : 8)) % 2 === 0) {
              drawTintedSprite(ctx, bank, vis.sprite, vis.frame, hx, hy, vis.scale, vis.flip, '#fff6d0', 0.75);
            }
            if (h.mode === 'slam') {
              drawTintedSprite(ctx, bank, vis.sprite, vis.frame, hx, hy, vis.scale, vis.flip, '#ffd27a', 0.55 * (1 - h.timer));
            }
            if (h.respawn <= 0 && !isKegHidden(h)) {
              queueRibbon(h.x, h.y - dim.card, ENEMY_STATS[h.kind].title, h.hp / h.maxHp, cam.zoom, h.level, h.kind === 'chief' ? 4 : 2);
            }
          },
        });
      }

      // Meats
      for (const m of state.meats) {
        if (!inView(m.x, m.y, 100)) continue;
        drawQueue.push({
          y: m.y,
          draw: () => {
            if (m.life < 4 && Math.floor(8 * fxState.time) % 2 === 0) return;
            ctx.fillStyle = 'rgba(12, 32, 28, 0.25)';
            ctx.beginPath();
            ctx.ellipse(m.x, m.y + 2, 15, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            drawSprite(ctx, bank, MEAT_SPRITE, 0, m.x, m.y - 4 + 3 * Math.sin(3 * fxState.time + 6 * m.phase), 0.75);
          },
        });
      }

      // Grounded FX (skull, dust)
      for (const f of state.fx) {
        if (!inView(f.x, f.y, 200) || (f.kind !== 'skull' && f.kind !== 'dust')) continue;
        drawQueue.push({
          y: f.y,
          draw: () => {
            if (f.kind === 'skull') {
              const fr = Math.min(13, Math.floor(f.t * FX_SPRITES.skull.fps));
              drawSprite(ctx, bank, fr < 7 ? FX_SPRITES.skull : SKULL_ROW2, fr % 7, f.x, f.y, 0.8 * f.scale, f.flip);
            } else {
              const fr = Math.min(FX_SPRITES.dust.frames - 1, Math.floor(f.t * FX_SPRITES.dust.fps));
              drawSprite(ctx, bank, FX_SPRITES.dust, fr, f.x, f.y + 4, 1.1 * f.scale, f.flip);
            }
          },
        });
      }

      // Player
      if (inView(player.x, player.y, 200)) {
        const wSet =
          player.weapon === 1
            ? LANCER_BLUE
            : player.weapon === 2
              ? { idle: ARCHER_SPRITES.blue.idle, run: ARCHER_SPRITES.blue.run, attack: ARCHER_SPRITES.blue.shoot }
              : player.weapon === 3
                ? WARRIOR_SPRITES.yellow
                : WARRIOR_SPRITES.blue;
        const pSpec = player.action > 0 ? wSet.attack : player.moving ? wSet.run : wSet.idle;
        const pFrame = player.action > 0 ? actionFrame(pSpec, player.action, player.actionTotal) : loopFrame(pSpec, player.anim);
        drawQueue.push({
          y: player.y,
          draw: () => {
            const imp = getImpact(player);
            const px = player.x + imp.x;
            const py = player.y + imp.y;
            drawShadow(ctx, bank, player.x, player.y, 0.46 * 192 * 0.8, 0.34);
            if (player.down > 0) ctx.globalAlpha = 0.4;
            else if (player.invuln > 0) ctx.globalAlpha = 0.45 + 0.35 * Math.abs(Math.sin(14 * player.invuln));
            drawSprite(ctx, bank, pSpec, pFrame, px, py, 0.8, player.facing < 0);
            if (imp.flash) {
              drawTintedSprite(ctx, bank, pSpec, pFrame, px, py, 0.8, player.facing < 0, '#ff9a8a', 0.6 * imp.flash);
            }
            if (player.burning > 0 && player.down <= 0) {
              for (const [ox, oy, ph] of [[-14, -16, 0], [12, -30, 0.25], [2, -2, 0.5]] as const) {
                drawSprite(ctx, bank, FX_SPRITES.flame, loopFrame(FX_SPRITES.flame, fxState.time + ph), px + ox, py + oy, 0.34);
              }
            }
            ctx.globalAlpha = 1;

            // Player overhead card
            hudQueue.push({
              y: player.y,
              draw: () => {
                if (renderCtxState.low) return;
                const s = 1.15 * Math.max(0.85, Math.min(1.7, 1 / Math.max(cam.zoom, 0.05)));
                const nameLabel = player.name.toUpperCase().split('').join('\u200a');
                const weaponLabel = WEAPONS[Math.min(MAX_WEAPON, player.weapon)].name;
                const iconS = 13 * s;
                ctx.save();
                const nameFont = `700 ${10.5 * s}px ${UI_FONT}`;
                const weaponFont = `600 ${8.6 * s}px ${UI_FONT}`;
                const nameW = cachedTextWidth(ctx, nameFont, nameLabel);
                const waveW = state.wave > 1 ? 26 * s : 0;
                const goldW = cachedTextWidth(ctx, nameFont, String(player.bag.gold));
                const weaponW = cachedTextWidth(ctx, weaponFont, weaponLabel);
                const bottomRowW = 8 * s + iconS + 3 * s + goldW + 10 * s + iconS + 2 * s + weaponW + 8 * s;
                const cw = Math.max(120 * s, nameW + waveW * 2 + 22 * s, bottomRowW);
                const ch = 62 * s;
                const cx = player.x - cw / 2;
                const cy = player.y - 86 - ch;
                ctx.globalAlpha = player.down > 0 ? 0.45 : 1;
                roundRectPath(ctx, cx, cy, cw, ch, 9 * s);
                ctx.fillStyle = 'rgba(14, 33, 31, 0.84)';
                ctx.fill();
                ctx.lineWidth = 1.5 * s;
                ctx.strokeStyle = 'rgba(232, 201, 125, 0.75)';
                ctx.stroke();

                const hr = 5.2 * s;
                const maxHearts = Math.max(3, player.lives);
                for (let i = 0; i < maxHearts; i++) {
                  const hx = player.x + (i - (maxHearts - 1) / 2) * 15 * s;
                  const hy = cy + 11.5 * s;
                  const alive = i < player.lives;
                  ctx.beginPath();
                  ctx.moveTo(hx, hy + 0.85 * hr);
                  ctx.bezierCurveTo(hx - 1.3 * hr, hy - 0.05 * hr, hx - 0.6 * hr, hy - hr, hx, hy - 0.28 * hr);
                  ctx.bezierCurveTo(hx + 0.6 * hr, hy - hr, hx + 1.3 * hr, hy - 0.05 * hr, hx, hy + 0.85 * hr);
                  ctx.closePath();
                  if (alive) {
                    ctx.fillStyle = '#ff6d85';
                    ctx.fill();
                    ctx.strokeStyle = '#7a1f33';
                    ctx.lineWidth = Math.max(1, 0.18 * hr);
                  } else {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
                    ctx.lineWidth = Math.max(1, 0.14 * hr);
                  }
                  ctx.stroke();
                }

                ctx.textBaseline = 'middle';
                ctx.textAlign = 'center';
                ctx.font = `700 ${10.5 * s}px ${UI_FONT}`;
                ctx.fillStyle = '#f6ead0';
                ctx.fillText(nameLabel, player.x, cy + 25 * s);
                if (state.wave > 1) {
                  ctx.font = `700 ${8 * s}px ${UI_FONT}`;
                  ctx.textAlign = 'right';
                  ctx.fillStyle = '#ffb28a';
                  ctx.fillText(`W${state.wave}`, cx + cw - 7 * s, cy + 25 * s);
                }

                const hpW = Math.max(80 * s, cw - 24 * s);
                const hpH = 6.5 * s;
                const hpX = player.x - hpW / 2;
                const hpY = cy + 33 * s;
                const hpR = Math.max(0, Math.min(1, player.hp / 100));
                roundRectPath(ctx, hpX, hpY, hpW, hpH, hpH / 2);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
                ctx.fill();
                if (hpR > 0) {
                  ctx.save();
                  roundRectPath(ctx, hpX, hpY, hpW, hpH, hpH / 2);
                  ctx.clip();
                  ctx.fillStyle = hpR > 0.5 ? '#6fd39a' : hpR > 0.25 ? '#f0c75e' : '#e2705f';
                  ctx.fillRect(hpX, hpY, hpW * hpR, hpH);
                  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
                  ctx.fillRect(hpX, hpY, hpW * hpR, 0.38 * hpH);
                  ctx.restore();
                }

                const rowY = cy + 50 * s;
                const goldImg = bank.get(UI_SPRITES.gold.src);
                const hammerImg = bank.get(UI_SPRITES.hammer.src);
                ctx.imageSmoothingEnabled = false;
                if (goldImg) ctx.drawImage(goldImg, cx + 8 * s, rowY - iconS / 2, iconS, iconS);
                ctx.textAlign = 'left';
                let ga = goldAnimMap.get(player);
                if (!ga) {
                  ga = { value: player.bag.gold, at: -Infinity };
                  goldAnimMap.set(player, ga);
                } else if (ga.value !== player.bag.gold) {
                  ga.value = player.bag.gold;
                  ga.at = renderCtxState.calm ? -Infinity : renderCtxState.time;
                }
                const gp = Math.min(1, (renderCtxState.time - ga.at) / 0.24);
                const gScale = renderCtxState.calm ? 1 : 1 + 0.08 * Math.sin(Math.PI * gp);
                ctx.font = `700 ${10.5 * s * gScale}px ${UI_FONT}`;
                ctx.fillStyle = '#ffe08a';
                ctx.fillText(String(player.bag.gold), cx + 8 * s + iconS + 3 * s, rowY + 0.5 * s);
                const weaponX = cx + cw - 8 * s - weaponW - iconS - 2 * s;
                if (hammerImg) ctx.drawImage(hammerImg, weaponX, rowY - iconS / 2, iconS, iconS);
                ctx.font = `600 ${8.6 * s}px ${UI_FONT}`;
                ctx.fillStyle = '#cfe9f2';
                ctx.fillText(weaponLabel, weaponX + iconS + 2 * s, rowY + 0.5 * s);
                ctx.restore();
              },
            });
          },
        });
      }

      // Gold nodes
      for (const n of state.nodes) {
        if (n.dead || !inView(n.x, n.y, 200)) continue;
        const prop = map.props[n.propIndex];
        if (!prop) continue;
        const spec = PROPS_SPRITES[prop.kind];
        if (!spec) continue;
        const frame = spec.frames > 1 ? Math.floor((fxState.time * spec.fps + prop.phase * spec.frames) % spec.frames) : 0;
        const dmgRatio = 1 - n.hp / n.maxHp;
        drawQueue.push({
          y: n.y,
          draw: () => {
            drawShadow(ctx, bank, n.x, n.y, 0.66 * spec.pitch, 0.24);
            const shake = dmgRatio > 0 ? Math.sin(26 * fxState.time) * dmgRatio * 2.4 : 0;
            drawSprite(ctx, bank, spec, frame, n.x + shake, n.y, 1);
            if (dmgRatio > 0) {
              const bwBar = 26;
              const byBar = n.y - 0.66 * spec.pitch;
              ctx.fillStyle = 'rgba(12,26,24,0.78)';
              ctx.fillRect(n.x - bwBar / 2 - 1, byBar - 1, bwBar + 2, 8);
              ctx.fillStyle = '#ffd76e';
              ctx.fillRect(n.x - bwBar / 2, byBar, bwBar * Math.max(0, Math.min(1, n.hp / n.maxHp)), 6);
              ctx.globalAlpha = 0.28;
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(n.x, n.y - 7, 14, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            }
          },
        });
      }

      drawQueue.sort((a, b) => a.y - b.y);
      for (const item of drawQueue) item.draw();

      // Bombs in flight
      for (const b of state.bombs) {
        const p = Math.max(0, Math.min(1, b.t / b.flight));
        const bx = b.x0 + (b.tx - b.x0) * p;
        const by = b.y0 + (b.ty - b.y0) * p;
        const arc = Math.sin(p * Math.PI) * (50 + 0.25 * Math.hypot(b.tx - b.x0, b.ty - b.y0)) + (1 - p) * 28;
        ctx.fillStyle = 'rgba(12, 32, 28, 0.3)';
        ctx.beginPath();
        ctx.ellipse(bx, by, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(bx, by - arc);
        ctx.rotate(p * Math.PI * 4);
        drawSprite(ctx, bank, DYNAMITE_SPRITE, Math.floor(b.t * DYNAMITE_SPRITE.fps), 0, 0, 0.8);
        ctx.restore();
      }

      // Airborne FX
      for (const f of state.fx) {
        const fr = (spSpec: SpriteSpec) => Math.min(spSpec.frames - 1, Math.floor(f.t * spSpec.fps));
        if (f.kind === 'boom') {
          drawSprite(ctx, bank, FX_SPRITES.boom, fr(FX_SPRITES.boom), f.x, f.y, 2.4 * f.scale);
        } else if (f.kind === 'bigBoom') {
          drawSprite(ctx, bank, FX_SPRITES.bigBoom, fr(FX_SPRITES.bigBoom), f.x, f.y, 1.6 * f.scale);
        } else if (f.kind === 'fireRing') {
          const cf = fr(FX_SPRITES.fire);
          const rad = 80 * f.scale;
          for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2;
            drawSprite(ctx, bank, FX_SPRITES.fire, cf, f.x + Math.cos(ang) * rad, f.y + Math.sin(ang) * rad, 1.3);
          }
          drawSprite(ctx, bank, FX_SPRITES.bigBoom, fr(FX_SPRITES.bigBoom), f.x, f.y, 1.4);
        } else if (f.kind === 'heal') {
          drawSprite(ctx, bank, FX_SPRITES.heal, fr(FX_SPRITES.heal), f.x, f.y, 0.8 * f.scale);
        } else if (f.kind === 'splash') {
          drawSprite(ctx, bank, FX_SPRITES.splash, fr(FX_SPRITES.splash), f.x, f.y, 1.1 * f.scale);
        }
      }

      if (!renderCtxState.calm) fxState.coins.draw(ctx, bank, state);

      hudQueue.sort((a, b) => a.y - b.y);
      for (const hItem of hudQueue) hItem.draw();

      // Swing arcs
      for (const sw of state.swings) {
        const p = 1 - sw.life / 0.22;
        ctx.globalAlpha = Math.max(0, 0.75 - 0.75 * p);
        ctx.strokeStyle = '#fff4cf';
        ctx.lineWidth = 5;
        ctx.beginPath();
        const dir = sw.facing === 1 ? 1 : -1;
        ctx.arc(
          sw.x,
          sw.y - 26,
          WEAPONS[Math.min(MAX_WEAPON, state.player.weapon)].reach * (0.45 + 0.55 * p),
          dir === 1 ? -0.9 : Math.PI - 0.9,
          dir === 1 ? 0.9 : Math.PI + 0.9
        );
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Arrows
      const arrowImg = bank.get(ARROW_SPRITE.src);
      for (const a of state.arrows) {
        const p = 1 - a.life / 0.28;
        const ax = a.x + (a.tx - a.x) * p;
        const ay = a.y + (a.ty - a.y) * p;
        const ang = Math.atan2(a.ty - a.y, a.tx - a.x);
        if (arrowImg) {
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(ang);
          ctx.drawImage(arrowImg, -32, -32, 64, 64);
          ctx.restore();
        } else {
          ctx.strokeStyle = '#f4e6c0';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(ax - 14 * Math.cos(ang), ay - 14 * Math.sin(ang));
          ctx.lineTo(ax, ay);
          ctx.stroke();
        }
      }

      // Popups
      ctx.textAlign = 'center';
      for (const pop of state.popups) {
        const p = 1 - pop.life / 1.1;
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.font = `900 ${Math.round(15 / Math.max(0.55, Math.min(1, cam.zoom)))}px ui-monospace, monospace`;
        const py = pop.y - 26 * p;
        ctx.fillStyle = '#12211f';
        ctx.fillText(pop.text, pop.x + 1, py + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, py);
        ctx.globalAlpha = 1;
      }

      // Drifting clouds
      const hw = view.w / (2 * cam.zoom);
      const hh = view.h / (2 * cam.zoom);
      const cloudSpan = map.worldW + 1600;
      for (const cl of CLOUD_FIELD) {
        const img = bank.get(cl.sprite.src);
        if (!img) continue;
        const cx = ((cl.x * cloudSpan + fxState.time * cl.speed) % cloudSpan) - 800;
        const cy = cl.y * map.worldH;
        const cw = cl.sprite.pitch * cl.scale;
        const ch = cl.sprite.height * cl.scale;
        if (cx + cw / 2 < cam.x - hw || cx - cw / 2 > cam.x + hw || cy + ch / 2 < cam.y - hh || cy - ch / 2 > cam.y + hh) {
          continue;
        }
        const pad = 1.5 * TILE;
        let landHits = 0;
        for (let ix = 0; ix < 11; ix++) {
          const tx = cx - cw / 2 - pad + ((cw + 2 * pad) * ix) / 10;
          for (let iy = 0; iy < 6; iy++) {
            const ty = cy - ch / 2 - pad + ((ch + 2 * pad) * iy) / 5;
            if (map.isLand(Math.floor(tx / TILE), Math.floor(ty / TILE))) landHits++;
          }
        }
        const alpha = cl.alpha * Math.max(0, 1 - (landHits / 66) * 12);
        if (alpha > 0.02) {
          ctx.globalAlpha = alpha;
          ctx.drawImage(img, 0, 0, cl.sprite.pitch, cl.sprite.height, cx - cw / 2, cy - ch / 2, cw, ch);
        }
      }
      ctx.globalAlpha = 1;
    };

    const drawChiefIndicator = () => {
      const chief = state.hostiles.find((h) => h.kind === 'chief' && h.respawn <= 0);
      if (!chief) return;
      const sx = (chief.x - cam.x) * cam.zoom + view.w / 2;
      const sy = (chief.y - 60 - cam.y) * cam.zoom + view.h / 2;
      const top = Math.max(34, bossBarOffset + 14);
      const bot = Math.max(view.h - 34 - view.touchInset, Math.min(view.h - 34, top + 120));
      if (sx > 34 && sx < view.w - 34 && sy > top && sy < bot) return;
      const mx = view.w / 2;
      const my = (top + bot) / 2;
      const dx = sx - mx;
      const dy = sy - my;
      const t = Math.min(
        (view.w / 2 - 34) / Math.max(1e-6, Math.abs(dx)),
        (bot - top) / 2 / Math.max(1e-6, Math.abs(dy))
      );
      const px = mx + dx * t;
      const py = my + dy * t;
      const ang = Math.atan2(dy, dx);
      const pulse = 1 + 0.12 * Math.sin(6 * totalElapsed);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-10, -13);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, 13);
      ctx.closePath();
      ctx.fillStyle = '#ffcf5a';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#5a1a14';
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.font = `700 11px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lx = px - 34 * Math.cos(ang);
      const ly = py - 26 * Math.sin(ang);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(40, 10, 8, 0.85)';
      ctx.strokeText('CHIEF', lx, ly);
      ctx.fillStyle = '#ffe6a3';
      ctx.fillText('CHIEF', lx, ly);
      ctx.restore();
    };

    const tick = (now: number) => {
      if (disposed || !active) return;
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      totalElapsed += dt;
      if (!pausedFlagRef.current) activeElapsed += dt;
      frameCount++;

      fxState.calmMotion = reducedMotion.matches;

      if (!pausedFlagRef.current) {
        if (held.size === 0) {
          inputState.dx = stickRef.current.dx;
          inputState.dy = stickRef.current.dy;
        } else {
          let kx = 0;
          let ky = 0;
          for (const k of held) {
            const dir = KEY_TO_DIR[k];
            if (dir === 'up') ky -= 1;
            else if (dir === 'down') ky += 1;
            else if (dir === 'left') kx -= 1;
            else if (dir === 'right') kx += 1;
          }
          kx = clamp(kx, -1, 1);
          ky = clamp(ky, -1, 1);
          const mag = Math.max(1, Math.hypot(kx, ky));
          inputState.dx = kx / mag;
          inputState.dy = ky / mag;
        }

        const swingSource = attackHeldRef.current ?? swingTapRef.current;
        swingTapRef.current = null;
        inputState.attack = swingSource !== null;

        stepSimulation(dt);

        for (const ev of state.events) {
          if (ev.type === 'impact') {
            const mag = Math.hypot(ev.dx, ev.dy);
            const strength = ('building' in ev.target ? 2 : 3) - (ev.pushed ?? 0);
            impactMap.set(ev.target, {
              at: state.time,
              dx: mag ? (ev.dx / mag) * strength : 0,
              dy: mag ? (ev.dy / mag) * strength : strength,
              x: 0,
              y: 0,
              flash: 0,
            });
            const shakeTrigger =
              'id' in ev.target ||
              ('kind' in ev.target && (ev.target as Hostile).kind === 'chief') ||
              ('building' in ev.target && (ev.target as Turret).dead);
            if (shakeTrigger && !fxState.calmMotion) lastShakeAt = state.time;
            continue;
          }
          if (!fxState.calmMotion) fxState.coins.collect(ev, state);
          audio.play(ev);
          if (ev.type === 'hit' && swingSource === 'touch') {
            navigator.vibrate?.(8);
          }
          if (ev.type === 'sheepHurt' && !sheepWarned) {
            sheepWarned = true;
            showToast('Raiders are going after the sheep. Keep them safe.', 6000);
          }
        }
        state.events.length = 0;

        if (mode !== 'follow' && player.moving) camera.follow(mode === 'overview');

        if (state.wave !== prevWave) {
          prevWave = state.wave;
          const note =
            WAVE_NOTES[state.wave] ??
            (state.wave % 5 === 0
              ? 'The goblin chief is coming for you again, tougher than before.'
              : 'More raiders are landing.');
          showToast(`Wave ${state.wave}: ${note}`, WAVE_NOTES[state.wave] ? 8000 : 5000);
        }
        if (state.chiefsDown !== prevChiefsDown) {
          prevChiefsDown = state.chiefsDown;
          if (state.chiefsDown > 0) {
            showToast('The goblin chief is slain! He dropped a feast: walk over the meat to heal.', 6000);
          }
        }
      }

      camera.update(dt, player);
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      ctx.fillStyle = '#2b8f9b';
      ctx.fillRect(0, 0, view.w, view.h);

      const bank = spriteBankRef.current;
      if (bank) {
        if (hintStart < 0) hintStart = activeElapsed;
        const hintAge = activeElapsed - hintStart;
        const hintAlpha = clamp(Math.min(hintAge / 0.8, (13.3 - hintAge) / 2.5), 0, 1);
        if (hintRef.current) hintRef.current.style.opacity = String(hintAlpha);

        ctx.imageSmoothingEnabled = cam.zoom < 0.65;
        ctx.imageSmoothingQuality = 'low';
        ctx.save();
        const shakeAge = state.time - lastShakeAt;
        const shake =
          fxState.calmMotion || pausedFlagRef.current || state.over || shakeAge < 0 || shakeAge >= 0.12
            ? 0
            : 3 * (1 - shakeAge / 0.12) ** 2 * Math.cos((shakeAge / 0.12) * Math.PI * 2);
        ctx.translate(view.w / 2 + 0.8 * shake, view.h / 2 + 0.6 * shake);
        ctx.scale(cam.zoom, cam.zoom);
        ctx.translate(-cam.x, -cam.y);
        fxState.time = totalElapsed;
        renderWorld(bank);
        ctx.restore();
        drawChiefIndicator();
      }

      if (frameCount % 6 === 0) {
        if (bossBarRef.current && bossBarOffset === 0) {
          bossBarOffset = bossBarRef.current.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top;
        } else if (!bossBarRef.current) {
          bossBarOffset = 0;
        }
        const smith = getSmithStatus(state);
        if (state.wave !== prevHudWave) {
          prevHudWave = state.wave;
          setWave(state.wave);
        }
        const nextSec = Math.ceil(60 - (state.time % 60));
        if (nextSec !== prevNextSec) {
          prevNextSec = nextSec;
          setNextWaveSec(nextSec);
        }

        const smithKey = `${smith.near}|${smith.cost}|${smith.canAfford}|${smith.weapon}`;
        if (smithKey !== prevSmithKey) {
          prevSmithKey = smithKey;
          setSmithStatus(smith);
        }
        const nearSheepNow = !!nearestSheep(state) && !state.over;
        if (nearSheepNow !== prevSheepNear) {
          prevSheepNear = nearSheepNow;
          setSheepNear(nearSheepNow);
        }

        if (state.over !== prevOver) {
          prevOver = state.over;
          if (state.over) {
            const run: RunStats = {
              time: state.time,
              wave: state.wave,
              defeated: state.defeated,
              towers: state.towersDown,
              chiefs: state.chiefsDown,
              sheep: state.sheep.length,
            };
            let best: RunStats | null = null;
            try {
              const raw = window.localStorage.getItem(BEST_STORAGE_KEY);
              if (raw) {
                const parsed = JSON.parse(raw) as Record<string, unknown>;
                const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
                const t = num(parsed.time);
                const w = num(parsed.wave);
                const d = num(parsed.defeated);
                if (t !== null && w !== null && d !== null) {
                  best = {
                    time: t,
                    wave: w,
                    defeated: d,
                    towers: num(parsed.towers) ?? 0,
                    chiefs: num(parsed.chiefs) ?? 0,
                    sheep: num(parsed.sheep) ?? 0,
                  };
                }
              }
            } catch {
              best = null;
            }
            const isBest = !best || calcScore(run) > calcScore(best);
            if (isBest) {
              try {
                window.localStorage.setItem(BEST_STORAGE_KEY, JSON.stringify(run));
              } catch {
                // ignore
              }
            }
            setOverResult({ run, best, isBest });
          }
          setGameOver(state.over);
        }

        const chief = state.hostiles.find((h) => h.kind === 'chief' && h.respawn <= 0);
        const bossKey = chief ? `${Math.ceil((chief.hp / chief.maxHp) * 100)}|${chief.level}` : '';
        if (bossKey !== prevBossKey) {
          prevBossKey = bossKey;
          setBossHud(chief ? { ratio: Math.max(0, chief.hp / chief.maxHp), level: chief.level } : null);
        }

        const liveKey = `${WEAPONS[Math.min(MAX_WEAPON, player.weapon)].name}, ${player.lives} ${player.lives === 1 ? 'life' : 'lives'}, wave ${state.wave}${chief ? ', the goblin chief is on the island' : ''}`;
        if (liveKey !== prevLiveKey) {
          prevLiveKey = liveKey;
          setLiveStatus(liveKey);
        }

        const affordKey = `${smith.item}|${smith.weapon}|${player.lives}`;
        if (smith.canAfford && prevAffordKey !== affordKey) {
          prevAffordKey = affordKey;
          showToast(
            smith.item === 'life'
              ? `You have ${smith.cost} gold. The goldsmith sells an extra life.`
              : `You have ${smith.cost} gold. Visit the goldsmith and press E to upgrade your weapon.`
          );
        }

        const commits = map.commitsAt(player.x, player.y);
        if (commits !== prevDayCommits) {
          prevDayCommits = commits;
          setDayCommits(commits);
        }

        let nearSpot: Spot | null = null;
        let minSpotDist = Infinity;
        for (const [bIdx, spot] of spotsMapRef.current) {
          const d = distToBuilding(map.buildings[bIdx], player.x, player.y);
          if (d <= 124 && d < minSpotDist) {
            minSpotDist = d;
            nearSpot = spot;
          }
        }
        const spotKey = nearSpot ? nearSpot.key : '';
        if (spotKey !== prevSpotKey) {
          prevSpotKey = spotKey;
          setActiveSpot(nearSpot);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    let inViewport = true;
    let docVisible = !document.hidden;
    const syncActive = () => {
      const shouldRun = inViewport && docVisible && !disposed;
      if (shouldRun !== active) {
        active = shouldRun;
        if (active) {
          lastNow = performance.now();
          rafId = requestAnimationFrame(tick);
        } else {
          cancelAnimationFrame(rafId);
          held.clear();
        }
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries.some((e) => e.isIntersecting);
        syncActive();
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const onVisibility = () => {
      docVisible = !document.hidden;
      if (document.hidden) pauseRef.current();
      syncActive();
    };
    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearTimeout(toastTimer);
      cancelAnimationFrame(rafId);
      actionsRef.current = null;
      audioRef.current = null;
      audio.dispose();
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [islandMap]);

  const nearSmithPrompt = !!smithStatus?.near && !helpOpen;
  const activeIslandKind = loadedSource?.kind ?? islandChoice;
  const closeHelp = () => setHelpOpen(false);

  return (
    <main className="game">
      <canvas
        ref={canvasRef}
        className="world"
        tabIndex={-1}
        aria-label="Playable pixel-art island. Walk with WASD, swing with space, upgrade your weapon at the goldsmith with E, pause with P."
      />

      {!isLoading && !paused && !helpOpen && !gameOver && (
        <TouchControls
          key={`${activeIslandKind}-${runSeed}`}
          stickRef={stickRef}
          attackHeldRef={attackHeldRef}
          canUse={smithStatus?.near ? smithStatus.canAfford : sheepNear}
          onAct={() => actionsRef.current?.act()}
          onSwing={(via) => actionsRef.current?.swing(via)}
        />
      )}

      {/* Contextual Action Prompt */}
      {nearSmithPrompt && smithStatus && smithStatus.cost !== null ? (
        <button
          className={smithStatus.canAfford ? 'prompt' : 'prompt prompt-dim'}
          disabled={!smithStatus.canAfford}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => actionsRef.current?.act()}
        >
          {smithStatus.canAfford ? (
            <>
              <kbd>E</kbd>{' '}
              {smithStatus.item === 'life' ? 'Buy an extra life' : 'Upgrade weapon'} ·{' '}
              {smithStatus.cost} gold
            </>
          ) : (
            <>
              {smithStatus.item === 'life'
                ? 'Goldsmith: an extra life costs'
                : 'Goldsmith: next upgrade costs'}{' '}
              {smithStatus.cost} gold
            </>
          )}
        </button>
      ) : nearSmithPrompt && smithStatus && smithStatus.cost === null ? (
        <div className="prompt prompt-dim">Nothing left to buy</div>
      ) : sheepNear && !helpOpen ? (
        <button
          className="prompt"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => actionsRef.current?.act()}
        >
          <kbd>E</kbd> Pat the sheep
        </button>
      ) : null}

      {/* Boss Bar */}
      {bossHud && (
        <div className="bossBar" aria-hidden="true" ref={bossBarRef}>
          <span className="bossName">
            {ENEMY_STATS.chief.title}
            {bossHud.level > 1 ? ` · LV${bossHud.level}` : ''}
          </span>
          <span className="bossTrack">
            <span
              className="bossFill"
              style={{ transform: `scaleX(${bossHud.ratio})` }}
            />
          </span>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={bossHud ? 'toast toastLow' : 'toast'} role="status">
          {toast}
        </div>
      )}

      {/* Top Left HUD */}
      <nav className="topLeft">
        <Link prefetch={false} href="/" className="homeLink">
          ← Back to site
        </Link>
        {!isLoading && (
          <span className={nextWaveSec <= 5 ? 'waveClock waveClock-soon' : 'waveClock'}>
            Wave {wave} · next in {fmtClock(nextWaveSec)}
          </span>
        )}
        {dayCommits !== null && dayCommits >= 1 && (
          <span className="waveClock dayCount">
            {dayCommits} commit{dayCommits === 1 ? '' : 's'} this day
          </span>
        )}
      </nav>

      {/* Fading Controls Hint */}
      <p ref={hintRef} className="controlsHint" aria-hidden="true">
        <span>WASD / arrows move</span>
        <span>Space swing</span>
        <span>E upgrade at 6 gold</span>
      </p>

      {/* Top Right Buttons */}
      <div className="topRight">
        <button
          className="helpBtn"
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
          onMouseDown={(e) => e.preventDefault()}
          onClick={toggleMute}
        >
          <VolumeIcon muted={muted} />
        </button>
        <button
          className="helpBtn"
          aria-label="How to play and island choice"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setHelpOpen(true)}
        >
          ?
        </button>
        <button
          className="helpBtn"
          aria-label="Pause"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => togglePauseRef.current()}
        >
          II
        </button>
      </div>

      {/* Screen Reader Status */}
      <span className="srOnly" aria-live="polite">
        {liveStatus}
      </span>
      <span className="srOnly">Camera: {camMode}</span>

      {/* Paused Scrim */}
      {paused && !helpOpen && !gameOver && (
        <div className="pausedScrim" role="dialog" aria-modal="true" aria-label="Paused">
          <span className="pausedTitle">Paused</span>
          <span className="pausedHint">
            Press <kbd>P</kbd> to carry on.
          </span>
          <div className="pausedActions">
            <button className="overBtn" onClick={() => setPaused(false)} autoFocus>
              Carry on
            </button>
            <button className="overBtn" onClick={() => restartRef.current()}>
              Restart
            </button>
          </div>
        </div>
      )}

      {/* Game Over Dialog */}
      {gameOver && (
        <div className="scrim gameOver" role="alertdialog" aria-labelledby="over-title">
          <div className="dialog">
            <div className="spotKicker">Out of lives</div>
            <h2 id="over-title" className="spotTitle">
              Game over
            </h2>
            <p>
              The raiders won this round. The island is just as you found it, so you can go again.
            </p>
            {overResult && (
              <>
                <dl className="overStats">
                  <div>
                    <dt>Score</dt>
                    <dd>{calcScore(overResult.run)}</dd>
                  </div>
                  <div>
                    <dt>Held out</dt>
                    <dd>{fmtClock(overResult.run.time)}</dd>
                  </div>
                  <div>
                    <dt>Wave</dt>
                    <dd>{overResult.run.wave}</dd>
                  </div>
                  <div>
                    <dt>Defeated</dt>
                    <dd>{overResult.run.defeated}</dd>
                  </div>
                  <div>
                    <dt>Towers</dt>
                    <dd>{overResult.run.towers}</dd>
                  </div>
                  {overResult.run.chiefs > 0 && (
                    <div>
                      <dt>Chiefs</dt>
                      <dd>{overResult.run.chiefs}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Sheep left</dt>
                    <dd>{overResult.run.sheep}</dd>
                  </div>
                </dl>
                <p className="overNote">
                  One point per raider, three per red tower, ten per chief, two per sheep still alive.
                </p>
                <p className="overBest">
                  {overResult.isBest
                    ? overResult.best
                      ? `A new best: ${calcScore(overResult.run)} points.`
                      : 'Your first stand on the island. Can you beat it?'
                    : overResult.best
                      ? `Best so far: ${calcScore(overResult.best)} points, wave ${overResult.best.wave}.`
                      : null}
                </p>
              </>
            )}
            <button className="overBtn" onClick={() => restartRef.current()} autoFocus>
              TRY AGAIN <kbd>R</kbd>
            </button>
          </div>
        </div>
      )}

      {/* Portfolio Spot Panel */}
      {activeSpot && !helpOpen && !gameOver && (
        <aside key={activeSpot.key} className="spotPanel" aria-live="polite">
          <div className="spotKicker">{activeSpot.kicker}</div>
          <h2 className="spotTitle">{activeSpot.title}</h2>
          {activeSpot.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {activeSpot.links && (
            <div className="spotLinks">
              {activeSpot.links.map((l) => {
                const isMail = l.href.startsWith('mailto:');
                return (
                  <a
                    key={l.href}
                    href={l.href}
                    target={isMail ? undefined : '_blank'}
                    rel={isMail ? undefined : 'noreferrer'}
                  >
                    {l.label}
                  </a>
                );
              })}
            </div>
          )}
        </aside>
      )}

      {/* Help & Enemy Guide Dialog */}
      {helpOpen && (
        <div
          className="scrim"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeHelp();
          }}
        >
          <div
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            ref={helpDialogRef}
            onKeyDown={(e) => {
              if (e.key !== 'Tab' || !helpDialogRef.current) return;
              const focusables = helpDialogRef.current.querySelectorAll<HTMLElement>(
                'a[href], button:not([disabled])'
              );
              if (focusables.length === 0) return;
              const first = focusables[0];
              const last = focusables[focusables.length - 1];
              if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
              } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
              }
            }}
          >
            <button
              className="dialogClose"
              ref={helpCloseRef}
              onClick={closeHelp}
              aria-label="Close"
            >
              ESC ✕
            </button>
            <div className="spotKicker">How to play</div>
            <h2 id="help-title" className="spotTitle">
              Controls
            </h2>
            <div className="islandChoice">
              <span className="islandChoiceLabel">Island</span>
              <div className="islandToggle" role="group" aria-label="Which island to play">
                <button
                  aria-pressed={activeIslandKind === 'graph'}
                  disabled={!graphAvailable}
                  title={
                    graphAvailable
                      ? `${GH_USERNAME}'s GitHub graph`
                      : 'The GitHub graph could not be loaded'
                  }
                  onClick={() => {
                    setIslandChoice('graph');
                    closeHelp();
                  }}
                >
                  GITHUB GRAPH
                </button>
                <button
                  aria-pressed={activeIslandKind === 'default'}
                  title="The default landscape"
                  onClick={() => {
                    setIslandChoice('default');
                    closeHelp();
                  }}
                >
                  DEFAULT
                </button>
              </div>
            </div>
            <p>
              The GitHub island is {SITE_PROFILE.name}&apos;s contribution graph: a day with no
              commits is sea, a day with commits is land, ten or more commits raise a plateau you
              climb by the stairs, and a very busy day can get a palace. Over your head you can see
              your lives, your health, your gold and your weapon. Houses and palaces hold pages from{' '}
              {SITE_PROFILE.name}&apos;s portfolio: walk up to one to read it.
            </p>
            <ul className="helpList">
              {CONTROLS_LIST.map((item) => (
                <li key={item.keys}>
                  <kbd>{item.keys}</kbd>
                  <span>{item.does}</span>
                </li>
              ))}
            </ul>
            <p>
              Mine yellow rocks and beat raiders for gold: 1 gold a raider, 5 for the goblin chief.
              The goldsmith (the house with the hammer) sells a spear, then a bow that hits every
              raider in a line, then the golden blade. After that it sells an extra life for 8 gold,
              up to 5 lives. A wave arrives every 60 seconds, tougher each time, and every fifth wave
              brings the goblin chief. Red towers shoot you, but destroying one pays 2 gold. Patting
              a sheep heals you once every 12 seconds. Raiders who are not chasing you go after the
              sheep; every sheep still alive at the end is worth two points. You have 3 lives; lose
              them all and the game ends.
            </p>

            <h3 className="guideTitle">Know your enemies</h3>
            <ul className="enemyGuide">
              {ENEMY_GUIDE.map((entry) => (
                <li key={entry.kind}>
                  <EnemyPortrait kind={entry.kind} bank={spriteBank} />
                  <div>
                    <b>{ENEMY_STATS[entry.kind].title}</b>
                    <span>{entry.tip}</span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="guideNote">
              Red marks on the ground show where an attack is about to land: step out of them.
              Fallen enemies sometimes drop meat: walk over it to heal.
            </p>
          </div>
        </div>
      )}

      {/* Text Fallback for Screen Readers */}
      <section className="srOnly" aria-label={`${SITE_PROFILE.name} portfolio (text version)`}>
        <h1>{SITE_PROFILE.name}: portfolio</h1>
        <p>{SITE_PROFILE.role}</p>
        {ISLAND_SPOTS.map((spot) => (
          <article key={spot.key}>
            <h2>{spot.title}</h2>
            {spot.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            {spot.links?.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </article>
        ))}
      </section>

      {isLoading && <div className="overlay">LOADING THE ISLAND…</div>}
      {missingSprites.length > 0 && (
        <div className="overlay overlay-error">
          {missingSprites.length} sprite{missingSprites.length === 1 ? '' : 's'} missing:{' '}
          {missingSprites.slice(0, 4).join(', ')}
          {missingSprites.length > 4 ? '…' : ''}
        </div>
      )}
    </main>
  );
}

export default IslandGame;
