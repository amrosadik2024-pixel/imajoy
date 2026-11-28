import type {
  KingdomWarBattalion,
  KingdomWarColorId,
  KingdomWarCornerSlot,
  KingdomWarPlayerState,
  KingdomWarPoint,
  KingdomWarStrategicPoint,
  KingdomWarUnitType,
} from '../types/game.ts';

export const KINGDOM_MAP_HALF = 60; // 120m × 120m open terrain (-60..+60)
export const KINGDOM_STARTING_RIAL = 200;
export const KINGDOM_PREP_DURATION_MS = 120_000; // 2 minutes preparation timer
export const KINGDOM_CASTLE_MAX_HP = 1800;

export const KINGDOM_COLORS: KingdomWarColorId[] = [
  'red',
  'blue',
  'green',
  'amber',
  'purple',
  'teal',
];

export const KINGDOM_COLOR_THEME: Record<
  KingdomWarColorId,
  {
    hex: string;
    darkHex: string;
    lightHex: string;
    bannerHex: string;
    bgClass: string;
    borderClass: string;
    textClass: string;
  }
> = {
  red: {
    hex: '#C83E4D',
    darkHex: '#8E222F',
    lightHex: '#FBECEE',
    bannerHex: '#E11D48',
    bgClass: 'bg-rose-700',
    borderClass: 'border-rose-300',
    textClass: 'text-rose-800',
  },
  blue: {
    hex: '#2B6CB0',
    darkHex: '#1D497A',
    lightHex: '#E8F1FB',
    bannerHex: '#2563EB',
    bgClass: 'bg-blue-700',
    borderClass: 'border-blue-300',
    textClass: 'text-blue-800',
  },
  green: {
    hex: '#2E8B57',
    darkHex: '#1E5E3A',
    lightHex: '#E8F5EE',
    bannerHex: '#16A34A',
    bgClass: 'bg-emerald-700',
    borderClass: 'border-emerald-300',
    textClass: 'text-emerald-800',
  },
  amber: {
    hex: '#D49A1A',
    darkHex: '#946809',
    lightHex: '#FDF5DF',
    bannerHex: '#D97706',
    bgClass: 'bg-amber-600',
    borderClass: 'border-amber-300',
    textClass: 'text-amber-800',
  },
  purple: {
    hex: '#7C3AED',
    darkHex: '#5B21B6',
    lightHex: '#F3EEFE',
    bannerHex: '#8B5CF6',
    bgClass: 'bg-violet-700',
    borderClass: 'border-violet-300',
    textClass: 'text-violet-800',
  },
  teal: {
    hex: '#0D9488',
    darkHex: '#115E59',
    lightHex: '#E6F7F5',
    bannerHex: '#14B8A6',
    bgClass: 'bg-teal-700',
    borderClass: 'border-teal-300',
    textClass: 'text-teal-800',
  },
};

export interface KingdomUnitSpec {
  type: KingdomWarUnitType;
  fullCount: number;
  halfCount: number;
  fullCost: number;
  halfCost: number;
  hpPerUnit: number;
  damagePerUnit: number;
  attackIntervalMs: number;
  rangeMeters: number;
  minRangeMeters: number;
  splashRadiusMeters: number;
  speedMetersPerSec: number;
  castleDamageMult: number;
  arrowResist: number; // 0..1 reduction vs arrows
}

export const KINGDOM_UNIT_SPECS: Record<KingdomWarUnitType, KingdomUnitSpec> = {
  warrior: {
    type: 'warrior',
    fullCount: 20,
    halfCount: 10,
    fullCost: 15,
    halfCost: 7.5,
    hpPerUnit: 80,
    damagePerUnit: 1.5,
    attackIntervalMs: 850,
    rangeMeters: 2.8,
    minRangeMeters: 0,
    splashRadiusMeters: 0,
    speedMetersPerSec: 6.8,
    castleDamageMult: 1.0,
    arrowResist: 0,
  },
  armored: {
    type: 'armored',
    fullCount: 20,
    halfCount: 10,
    fullCost: 25,
    halfCost: 12.5,
    hpPerUnit: 175,
    damagePerUnit: 2.5,
    attackIntervalMs: 1000,
    rangeMeters: 3.0,
    minRangeMeters: 0,
    splashRadiusMeters: 0,
    speedMetersPerSec: 4.6,
    castleDamageMult: 1.35,
    arrowResist: 0.38,
  },
  archer: {
    type: 'archer',
    fullCount: 20,
    halfCount: 10,
    fullCost: 20,
    halfCost: 10,
    hpPerUnit: 55,
    damagePerUnit: 1.4,
    attackIntervalMs: 1050,
    rangeMeters: 10.0,
    minRangeMeters: 0,
    splashRadiusMeters: 0,
    speedMetersPerSec: 5.5,
    castleDamageMult: 0.75,
    arrowResist: 0,
  },
  catapult: {
    type: 'catapult',
    fullCount: 5,
    halfCount: 3,
    fullCost: 30,
    halfCost: 15,
    hpPerUnit: 360,
    damagePerUnit: 20.0,
    attackIntervalMs: 2600,
    rangeMeters: 20.0,
    minRangeMeters: 4.5,
    splashRadiusMeters: 3.6,
    speedMetersPerSec: 3.1,
    castleDamageMult: 2.2,
    arrowResist: 0.25,
  },
};

export interface KingdomCornerZone {
  slot: KingdomWarCornerSlot;
  castleX: number;
  castleZ: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  rallyX: number;
  rallyZ: number;
}

export const KINGDOM_CORNER_ZONES: Record<
  KingdomWarCornerSlot,
  KingdomCornerZone
> = {
  0: {
    slot: 0,
    castleX: -46,
    castleZ: -46,
    minX: -58,
    maxX: -24,
    minZ: -58,
    maxZ: -24,
    rallyX: -36,
    rallyZ: -36,
  },
  1: {
    slot: 1,
    castleX: 46,
    castleZ: -46,
    minX: 24,
    maxX: 58,
    minZ: -58,
    maxZ: -24,
    rallyX: 36,
    rallyZ: -36,
  },
  2: {
    slot: 2,
    castleX: 46,
    castleZ: 46,
    minX: 24,
    maxX: 58,
    minZ: 24,
    maxZ: 58,
    rallyX: 36,
    rallyZ: 36,
  },
  3: {
    slot: 3,
    castleX: -46,
    castleZ: 46,
    minX: -58,
    maxX: -24,
    minZ: 24,
    maxZ: 58,
    rallyX: -36,
    rallyZ: 36,
  },
};

export const KINGDOM_BRIDGES = [
  { id: 'bridge-west', x: -26, halfWidth: 4.4 },
  { id: 'bridge-center', x: 0, halfWidth: 5.4 },
  { id: 'bridge-east', x: 26, halfWidth: 4.4 },
] as const;

export const KINGDOM_HILLS = [
  { id: 'watchtower', x: 0, z: -26, radius: 11.5, peak: 3.4 },
  { id: 'bastion', x: 0, z: 26, radius: 11.5, peak: 3.4 },
  { id: 'knoll-west', x: -31, z: 6, radius: 8.5, peak: 2.5 },
  { id: 'oasis', x: 31, z: -6, radius: 8.5, peak: 2.2 },
] as const;

export function getRiverCenterZ(x: number): number {
  return -x * 0.2 + Math.sin(x * 0.09) * 5.0;
}

export function isOnBridge(x: number, z: number): boolean {
  const rz = getRiverCenterZ(x);
  if (Math.abs(z - rz) > 5.2) return false;
  return KINGDOM_BRIDGES.some((b) => Math.abs(x - b.x) <= b.halfWidth);
}

export function isInRiverWater(x: number, z: number): boolean {
  if (isOnBridge(x, z)) return false;
  const rz = getRiverCenterZ(x);
  return Math.abs(z - rz) < 3.4;
}

export function getKingdomTerrainHeight(x: number, z: number): number {
  // Flat corner castle plateaus
  if (Math.abs(x) >= 24 && Math.abs(z) >= 24) {
    return 0.15;
  }

  let h = 0.15;

  // Smooth hills in the Land of Fight
  for (const hill of KINGDOM_HILLS) {
    const d = Math.hypot(x - hill.x, z - hill.z);
    if (d < hill.radius) {
      const t = 1 - d / hill.radius;
      // Smooth bell curve plateau
      const smooth = t * t * (3 - 2 * t);
      h += hill.peak * smooth;
    }
  }

  // Gentle micro-undulation outside hills & river
  h += Math.sin(x * 0.12) * Math.cos(z * 0.12) * 0.16;

  // Carve river channel (bridges sit above water)
  const rz = getRiverCenterZ(x);
  const riverDist = Math.abs(z - rz);
  if (riverDist < 4.8) {
    const channelT = 1 - riverDist / 4.8;
    const dip = channelT * channelT * 1.45;
    if (isOnBridge(x, z)) {
      const bridgeBump = Math.cos(((z - rz) / 5.2) * (Math.PI / 2)) * 0.72;
      return Math.max(h, 0.78 + Math.max(0, bridgeBump));
    }
    h -= dip;
  }

  return h;
}

export function isPointOnHill(x: number, z: number): boolean {
  return getKingdomTerrainHeight(x, z) >= 1.45;
}

export function createInitialStrategicPoints(): KingdomWarStrategicPoint[] {
  return [
    {
      id: 'watchtower',
      nameKey: 'watchtower',
      x: 0,
      z: -26,
      radius: 7.5,
      controlledByTeamId: null,
      controlledColor: null,
    },
    {
      id: 'bridge',
      nameKey: 'bridge',
      x: 0,
      z: getRiverCenterZ(0),
      radius: 6.5,
      controlledByTeamId: null,
      controlledColor: null,
    },
    {
      id: 'bastion',
      nameKey: 'bastion',
      x: 0,
      z: 26,
      radius: 7.5,
      controlledByTeamId: null,
      controlledColor: null,
    },
    {
      id: 'oasis',
      nameKey: 'oasis',
      x: 31,
      z: -6,
      radius: 7.2,
      controlledByTeamId: null,
      controlledColor: null,
    },
  ];
}

export function getDefaultKingdomColors(playerCount: number): KingdomWarColorId[] {
  if (playerCount <= 2) return ['red', 'blue'];
  return ['red', 'blue', 'green', 'amber'];
}

export function getAssignedCornerSlots(playerCount: number): KingdomWarCornerSlot[] {
  if (playerCount <= 2) return [0, 2]; // Opposite corners across the middle battlefield
  return [0, 1, 2, 3];
}

export function clampPointToMap(p: KingdomWarPoint): KingdomWarPoint {
  return {
    x: Math.max(-KINGDOM_MAP_HALF + 2, Math.min(KINGDOM_MAP_HALF - 2, p.x)),
    z: Math.max(-KINGDOM_MAP_HALF + 2, Math.min(KINGDOM_MAP_HALF - 2, p.z)),
  };
}

export function clampPointToAllowedPrepZones(
  p: KingdomWarPoint,
  player: KingdomWarPlayerState,
  allPlayers: KingdomWarPlayerState[],
): KingdomWarPoint {
  const allowedSlots: KingdomWarCornerSlot[] = [player.cornerSlot];
  if (player.allyId) {
    const ally = allPlayers.find((a) => a.id === player.allyId);
    if (ally) allowedSlots.push(ally.cornerSlot);
  }

  // Pick nearest allowed zone center
  let bestSlot = allowedSlots[0];
  let bestDist = Infinity;
  for (const s of allowedSlots) {
    const z = KINGDOM_CORNER_ZONES[s];
    const cx = (z.minX + z.maxX) / 2;
    const cz = (z.minZ + z.maxZ) / 2;
    const d = Math.hypot(p.x - cx, p.z - cz);
    if (d < bestDist) {
      bestDist = d;
      bestSlot = s;
    }
  }

  const zone = KINGDOM_CORNER_ZONES[bestSlot];
  return {
    x: Math.max(zone.minX + 1.5, Math.min(zone.maxX - 1.5, p.x)),
    z: Math.max(zone.minZ + 1.5, Math.min(zone.maxZ - 1.5, p.z)),
  };
}

export function ensurePointOutsideCastleKeep(
  p: KingdomWarPoint,
  player: KingdomWarPlayerState,
  allPlayers: KingdomWarPlayerState[],
): KingdomWarPoint {
  let x = p.x;
  let z = p.z;
  const minKeepDist = 4.8;
  for (const kp of allPlayers) {
    if (kp.teamId !== player.teamId) continue;
    const dx = x - kp.castleX;
    const dz = z - kp.castleZ;
    const d = Math.hypot(dx, dz);
    if (d < minKeepDist) {
      if (d < 0.05) {
        const dirX = kp.castleX < 0 ? 1 : -1;
        const dirZ = kp.castleZ < 0 ? 1 : -1;
        x = kp.castleX + dirX * minKeepDist;
        z = kp.castleZ + dirZ * minKeepDist;
      } else {
        x = kp.castleX + (dx / d) * minKeepDist;
        z = kp.castleZ + (dz / d) * minKeepDist;
      }
    }
  }
  return clampPointToAllowedPrepZones({ x, z }, player, allPlayers);
}

export function getSpawnPositionInZone(
  zoneSlot: KingdomWarCornerSlot,
  existingIndex: number,
): KingdomWarPoint {
  const zone = KINGDOM_CORNER_ZONES[zoneSlot];
  const dirX = zone.castleX < 0 ? 1 : -1;
  const dirZ = zone.castleZ < 0 ? 1 : -1;
  const col = existingIndex % 3;
  const row = Math.floor(existingIndex / 3) % 3;
  return {
    x: zone.castleX + dirX * (8 + col * 5.5),
    z: zone.castleZ + dirZ * (8 + row * 5.5),
  };
}

export function formatRialAmount(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

/**
 * Computes unit effective combat range & stats factoring hills & strategic zones.
 */
export function getEffectiveBattalionStats(
  bat: KingdomWarBattalion,
  strategicPoints: KingdomWarStrategicPoint[],
) {
  const spec = KINGDOM_UNIT_SPECS[bat.unitType];
  const hillBonus = bat.onHill ? 1 : 0;
  const controlsWatchtower = strategicPoints.some(
    (sp) => sp.id === 'watchtower' && sp.controlledByTeamId === bat.teamId,
  );
  const controlsBastion = strategicPoints.some(
    (sp) => sp.id === 'bastion' && sp.controlledByTeamId === bat.teamId,
  );

  const rangeMult =
    (hillBonus ? 1.2 : 1.0) * (controlsWatchtower && spec.rangeMeters > 5 ? 1.15 : 1.0);
  const dmgMult = hillBonus ? 1.15 : 1.0;
  const defenseMult = controlsBastion ? 0.85 : 1.0;

  return {
    spec,
    rangeMeters: spec.rangeMeters * rangeMult,
    damagePerShot: spec.damagePerUnit * bat.count * dmgMult,
    defenseMult,
  };
}

/**
 * Downsamples a player-drawn polyline on the 3D terrain into clean spaced waypoints.
 */
export function simplifyWaypoints(
  rawPoints: KingdomWarPoint[],
  maxPoints = 18,
): KingdomWarPoint[] {
  if (rawPoints.length === 0) return [];
  const out: KingdomWarPoint[] = [clampPointToMap(rawPoints[0])];
  for (let i = 1; i < rawPoints.length; i++) {
    const prev = out[out.length - 1];
    const cur = clampPointToMap(rawPoints[i]);
    if (Math.hypot(cur.x - prev.x, cur.z - prev.z) >= 2.8) {
      out.push(cur);
    }
  }
  const last = clampPointToMap(rawPoints[rawPoints.length - 1]);
  const prevEnd = out[out.length - 1];
  if (Math.hypot(last.x - prevEnd.x, last.z - prevEnd.z) > 0.6) {
    out.push(last);
  }
  if (out.length <= maxPoints) return out;
  const stride = Math.ceil(out.length / maxPoints);
  const sampled = out.filter((_, i) => i === 0 || i % stride === 0);
  if (sampled[sampled.length - 1] !== out[out.length - 1]) {
    sampled.push(out[out.length - 1]);
  }
  return sampled;
}
