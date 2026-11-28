import type {
  ButtleColorId,
  ButtleCornerSlot,
  ButtleGateDir,
  ButtleGridSize,
} from '../types/game.ts';

export const BUTTLE_CONFIG = {
  GRID_SIZE: 6 as ButtleGridSize,
  INITIAL_SOLDIERS: 15,
  INITIAL_CAPACITY: 15,
  PRODUCTION_INTERVAL_MS: 750, // 1 soldier every 0.75s
  TICK_INTERVAL_MS: 120,
  MOVE_STEP_MS: 380, // ~0.38s per tile step
  CLASH_DURATION_MS: 1600, // 1.6s fire/smoke battle animation when fighting occupied enemy tiles
  CASTLE_DESTROY_DELAY_MS: 5000, // 5 seconds burning castle animation before match ends
  CAPTURE_NEUTRAL_COST: 5,
  CAPTURE_NEUTRAL_REWARD: 1,
  CAPTURE_ENEMY_COST: 8,
  CAPTURE_ENEMY_REWARD: 2,
  CASTLE_BURN_SACRIFICE: 50,
  BLACK_CASTLE_MAX_HP: 50,
  BLACK_CASTLE_REGEN_MS: 2000, // +1 HP every 2 seconds
  BLACK_CASTLE_REGEN_AMOUNT: 1,
  UPGRADE_COST_STEP: 5, // L1=5, L2=10, L3=15, L4=20, L5=25...
  UPGRADE_CAP_STEP: 5, // L1=+5 (20), L2=+10 (30), L3=+15 (45), L4=+20 (65), L5=+25 (90)...
  MAX_UPGRADE_LEVEL: 10,
  LANDMINE_COST: 5,
  LANDMINE_MAX_KILLS: 5,
  FORTIFICATION_COST: 10,
  FORTIFICATION_MAX_KILLS: 10,
  FORT_SIEGE_DURATION_MS: 1500,
  BOT_ACTION_COOLDOWN_MS: {
    easy: 3400,
    medium: 2000,
    hard: 1250,
  },
} as const;

export interface ButtleColorOption {
  id: ButtleColorId;
  hex: string;
  softHex: string;
  borderHex: string;
  textHex: string;
  isImajoyMain?: boolean;
}

export const BUTTLE_COLOR_PALETTE: ButtleColorOption[] = [
  {
    id: 'emerald',
    hex: '#10B981',
    softHex: '#ECFDF5',
    borderHex: '#34D399',
    textHex: '#065F46',
    isImajoyMain: true,
  },
  {
    id: 'pink',
    hex: '#EC4899',
    softHex: '#FDF2F8',
    borderHex: '#F472B6',
    textHex: '#9D174D',
    isImajoyMain: true,
  },
  {
    id: 'sky',
    hex: '#0EA5E9',
    softHex: '#F0F9FF',
    borderHex: '#38BDF8',
    textHex: '#075985',
    isImajoyMain: true,
  },
  {
    id: 'red',
    hex: '#DC2626',
    softHex: '#FEF2F2',
    borderHex: '#F87171',
    textHex: '#991B1B',
  },
  {
    id: 'yellow',
    hex: '#EAB308',
    softHex: '#FEFCE8',
    borderHex: '#FACC15',
    textHex: '#854D0E',
  },
  {
    id: 'purple',
    hex: '#9333EA',
    softHex: '#FAF5FF',
    borderHex: '#C084FC',
    textHex: '#6B21A8',
  },
  {
    id: 'orange',
    hex: '#EA580C',
    softHex: '#FFF7ED',
    borderHex: '#FB923C',
    textHex: '#9A3412',
  },
  {
    id: 'teal',
    hex: '#0D9488',
    softHex: '#F0FDFA',
    borderHex: '#2DD4BF',
    textHex: '#115E59',
  },
];

export function getButtleColorOption(colorId: ButtleColorId | null): ButtleColorOption {
  return (
    BUTTLE_COLOR_PALETTE.find((c) => c.id === colorId) || BUTTLE_COLOR_PALETTE[0]
  );
}

export interface CornerCastleConfig {
  slot: ButtleCornerSlot;
  castleRow: number;
  castleCol: number;
  gateRow: number;
  gateCol: number;
  gateDir: ButtleGateDir;
  doorRow: number;
  doorCol: number;
  defaultColor: ButtleColorId;
}

export function getCornerCastles(
  gridSize: ButtleGridSize = 6,
): Record<ButtleCornerSlot, CornerCastleConfig> {
  const max = gridSize - 1;
  const lo = Math.floor((gridSize - 1) / 2);
  const hi = Math.ceil((gridSize - 1) / 2);
  return {
    0: {
      slot: 0, // Top-Left -> Gate Right
      castleRow: 0,
      castleCol: 0,
      gateRow: 0,
      gateCol: 1,
      gateDir: 'right',
      doorRow: lo,
      doorCol: lo,
      defaultColor: 'emerald',
    },
    1: {
      slot: 1, // Top-Right -> Gate Down
      castleRow: 0,
      castleCol: max,
      gateRow: 1,
      gateCol: max,
      gateDir: 'down',
      doorRow: lo,
      doorCol: hi,
      defaultColor: 'sky',
    },
    2: {
      slot: 2, // Bottom-Right -> Gate Left
      castleRow: max,
      castleCol: max,
      gateRow: max,
      gateCol: max - 1,
      gateDir: 'left',
      doorRow: hi,
      doorCol: hi,
      defaultColor: 'pink',
    },
    3: {
      slot: 3, // Bottom-Left -> Gate Up
      castleRow: max,
      castleCol: 0,
      gateRow: max - 1,
      gateCol: 0,
      gateDir: 'up',
      doorRow: hi,
      doorCol: lo,
      defaultColor: 'yellow',
    },
  };
}

export const CORNER_CASTLES: Record<ButtleCornerSlot, CornerCastleConfig> =
  getCornerCastles(6);

export function getUpgradeCost(currentLevel: number): number {
  return (currentLevel + 1) * BUTTLE_CONFIG.UPGRADE_COST_STEP;
}

export function getUpgradeCapBonus(currentLevel: number): number {
  return (currentLevel + 1) * BUTTLE_CONFIG.UPGRADE_CAP_STEP;
}
