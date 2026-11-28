import type {
  LudoColorId,
  LudoDifficulty,
  LudoPlayerState,
} from '../types/game.ts';

export const LUDO_COLORS: LudoColorId[] = ['red', 'green', 'yellow', 'blue'];

export const LUDO_COLOR_THEME: Record<
  LudoColorId,
  {
    hex: string;
    darkHex: string;
    lightHex: string;
    ringClass: string;
    bgClass: string;
    softBgClass: string;
    borderClass: string;
    textClass: string;
  }
> = {
  red: {
    hex: '#C83E4D',
    darkHex: '#9A2533',
    lightHex: '#FBECEE',
    ringClass: 'ring-rose-700',
    bgClass: 'bg-rose-700',
    softBgClass: 'bg-rose-50',
    borderClass: 'border-rose-300',
    textClass: 'text-rose-800',
  },
  green: {
    hex: '#2E8B57',
    darkHex: '#1F633D',
    lightHex: '#E8F5EE',
    ringClass: 'ring-emerald-700',
    bgClass: 'bg-emerald-700',
    softBgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-300',
    textClass: 'text-emerald-800',
  },
  yellow: {
    hex: '#D49A1A',
    darkHex: '#9E700B',
    lightHex: '#FDF5DF',
    ringClass: 'ring-amber-600',
    bgClass: 'bg-amber-600',
    softBgClass: 'bg-amber-50',
    borderClass: 'border-amber-300',
    textClass: 'text-amber-800',
  },
  blue: {
    hex: '#2B6CB0',
    darkHex: '#1E4E8C',
    lightHex: '#E8F1FB',
    ringClass: 'ring-blue-700',
    bgClass: 'bg-blue-700',
    softBgClass: 'bg-blue-50',
    borderClass: 'border-blue-300',
    textClass: 'text-blue-800',
  },
};

export interface LudoGridPoint {
  row: number;
  col: number;
}

/**
 * Classic 52-square clockwise Ludo outer track on a 15×15 board (row 0..14, col 0..14).
 * Starts at Red's entry (6, 1) and loops back to (6, 0).
 */
export const LUDO_TRACK_COORDS: LudoGridPoint[] = [
  // 0..4: Left arm top row moving right (Red start = 0 at (6,1))
  { row: 6, col: 1 },
  { row: 6, col: 2 },
  { row: 6, col: 3 },
  { row: 6, col: 4 },
  { row: 6, col: 5 },
  // 5..10: Top arm left col moving up (Star safe = 8 at (2,6))
  { row: 5, col: 6 },
  { row: 4, col: 6 },
  { row: 3, col: 6 },
  { row: 2, col: 6 },
  { row: 1, col: 6 },
  { row: 0, col: 6 },
  // 11: Top bridge
  { row: 0, col: 7 },
  // 12..17: Top arm right col moving down (Green start = 13 at (1,8))
  { row: 0, col: 8 },
  { row: 1, col: 8 },
  { row: 2, col: 8 },
  { row: 3, col: 8 },
  { row: 4, col: 8 },
  { row: 5, col: 8 },
  // 18..23: Right arm top row moving right (Star safe = 21 at (6,12))
  { row: 6, col: 9 },
  { row: 6, col: 10 },
  { row: 6, col: 11 },
  { row: 6, col: 12 },
  { row: 6, col: 13 },
  { row: 6, col: 14 },
  // 24: Right bridge
  { row: 7, col: 14 },
  // 25..30: Right arm bottom row moving left (Yellow start = 26 at (8,13))
  { row: 8, col: 14 },
  { row: 8, col: 13 },
  { row: 8, col: 12 },
  { row: 8, col: 11 },
  { row: 8, col: 10 },
  { row: 8, col: 9 },
  // 31..36: Bottom arm right col moving down (Star safe = 34 at (12,8))
  { row: 9, col: 8 },
  { row: 10, col: 8 },
  { row: 11, col: 8 },
  { row: 12, col: 8 },
  { row: 13, col: 8 },
  { row: 14, col: 8 },
  // 37: Bottom bridge
  { row: 14, col: 7 },
  // 38..43: Bottom arm left col moving up (Blue start = 39 at (13,6))
  { row: 14, col: 6 },
  { row: 13, col: 6 },
  { row: 12, col: 6 },
  { row: 11, col: 6 },
  { row: 10, col: 6 },
  { row: 9, col: 6 },
  // 44..49: Left arm bottom row moving left (Star safe = 47 at (8,2))
  { row: 8, col: 5 },
  { row: 8, col: 4 },
  { row: 8, col: 3 },
  { row: 8, col: 2 },
  { row: 8, col: 1 },
  { row: 8, col: 0 },
  // 50..51: Left bridge & wrap
  { row: 7, col: 0 },
  { row: 6, col: 0 },
];

export const LUDO_START_TRACK_INDEX: Record<LudoColorId, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

/** 4 colored start squares + 4 classic star squares */
export const LUDO_SAFE_GLOBAL_INDICES = new Set<number>([
  0, 8, 13, 21, 26, 34, 39, 47,
]);

export const LUDO_STAR_GLOBAL_INDICES = new Set<number>([8, 21, 34, 47]);

export const LUDO_HOME_COLUMNS: Record<LudoColorId, LudoGridPoint[]> = {
  red: [
    { row: 7, col: 1 },
    { row: 7, col: 2 },
    { row: 7, col: 3 },
    { row: 7, col: 4 },
    { row: 7, col: 5 },
  ],
  green: [
    { row: 1, col: 7 },
    { row: 2, col: 7 },
    { row: 3, col: 7 },
    { row: 4, col: 7 },
    { row: 5, col: 7 },
  ],
  yellow: [
    { row: 7, col: 13 },
    { row: 7, col: 12 },
    { row: 7, col: 11 },
    { row: 7, col: 10 },
    { row: 7, col: 9 },
  ],
  blue: [
    { row: 13, col: 7 },
    { row: 12, col: 7 },
    { row: 11, col: 7 },
    { row: 10, col: 7 },
    { row: 9, col: 7 },
  ],
};

export const LUDO_YARD_SLOTS: Record<LudoColorId, LudoGridPoint[]> = {
  red: [
    { row: 1.7, col: 1.7 },
    { row: 1.7, col: 3.3 },
    { row: 3.3, col: 1.7 },
    { row: 3.3, col: 3.3 },
  ],
  green: [
    { row: 1.7, col: 10.7 },
    { row: 1.7, col: 12.3 },
    { row: 3.3, col: 10.7 },
    { row: 3.3, col: 12.3 },
  ],
  yellow: [
    { row: 10.7, col: 10.7 },
    { row: 10.7, col: 12.3 },
    { row: 12.3, col: 10.7 },
    { row: 12.3, col: 12.3 },
  ],
  blue: [
    { row: 10.7, col: 1.7 },
    { row: 10.7, col: 3.3 },
    { row: 12.3, col: 1.7 },
    { row: 12.3, col: 3.3 },
  ],
};

export const LUDO_HOME_CENTER_SLOTS: Record<LudoColorId, LudoGridPoint> = {
  red: { row: 7, col: 6.15 },
  green: { row: 6.15, col: 7 },
  yellow: { row: 7, col: 7.85 },
  blue: { row: 7.85, col: 7 },
};

export function getGlobalTrackIndex(
  color: LudoColorId,
  progress: number,
): number | null {
  if (progress < 0 || progress > 50) return null;
  return (LUDO_START_TRACK_INDEX[color] + progress) % 52;
}

export function isSafeGlobalTrackIndex(globalIdx: number | null): boolean {
  if (globalIdx === null) return false;
  return LUDO_SAFE_GLOBAL_INDICES.has(globalIdx);
}

export function getTokenBoardCoord(
  color: LudoColorId,
  progress: number,
  tokenIndex: number,
): LudoGridPoint {
  if (progress < 0) {
    return LUDO_YARD_SLOTS[color][tokenIndex % 4];
  }
  if (progress <= 50) {
    const idx = getGlobalTrackIndex(color, progress)!;
    return LUDO_TRACK_COORDS[idx];
  }
  if (progress <= 55) {
    return LUDO_HOME_COLUMNS[color][progress - 51];
  }
  return LUDO_HOME_CENTER_SLOTS[color];
}

export function getDefaultLudoColors(playerCount: number): LudoColorId[] {
  if (playerCount <= 2) return ['red', 'yellow'];
  if (playerCount === 3) return ['red', 'green', 'yellow'];
  return ['red', 'green', 'yellow', 'blue'];
}

export function getMovableTokenIndices(
  player: LudoPlayerState,
  cardValue: number,
): number[] {
  const movable: number[] = [];
  for (let i = 0; i < player.tokens.length; i++) {
    const t = player.tokens[i];
    if (t.progress === -1) {
      if (cardValue === 6) movable.push(i);
    } else if (t.progress >= 0 && t.progress < 56) {
      if (t.progress + cardValue <= 56) movable.push(i);
    }
  }
  return movable;
}

/**
 * Generates 4 random values from 1..6 (shuffled subset of [1,2,3,4,5,6])
 * so every turn offers 4 distinct random values with uniform 1/6 odds per card.
 */
export function generateFourRandomCardValues(): number[] {
  const pool = [1, 2, 3, 4, 5, 6];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 4);
}

/**
 * Returns a shuffled [0,1,2,3] visual position mapping guaranteed to change positions
 * from the previous visual order so cards visibly jump to different spots.
 */
export function shuffleVisualPositions(prevPositions: number[]): number[] {
  const next = [0, 1, 2, 3];
  for (let attempt = 0; attempt < 6; attempt++) {
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    const changed = next.some((v, idx) => v !== prevPositions[idx]);
    if (changed) return next;
  }
  return [1, 3, 0, 2];
}

export function chooseBotLudoToken(
  botPlayer: LudoPlayerState,
  allPlayers: LudoPlayerState[],
  cardValue: number,
  difficulty: LudoDifficulty,
): number | null {
  const movable = getMovableTokenIndices(botPlayer, cardValue);
  if (movable.length === 0) return null;
  if (movable.length === 1) return movable[0];

  if (difficulty === 'easy') {
    return movable[Math.floor(Math.random() * movable.length)];
  }

  let bestIdx = movable[0];
  let bestScore = -Infinity;

  for (const idx of movable) {
    const tok = botPlayer.tokens[idx];
    let score = 0;

    if (tok.progress === -1 && cardValue === 6) {
      // Bring token out of yard onto start square
      score += 55;
    } else {
      const nextProgress = tok.progress + cardValue;
      if (nextProgress === 56) {
        score += 120; // Exact home finish!
      } else if (nextProgress >= 51) {
        score += 70 + nextProgress * 0.6; // Entering safe home stretch
      } else {
        const nextGlobal = getGlobalTrackIndex(botPlayer.color, nextProgress);
        const currGlobal = getGlobalTrackIndex(botPlayer.color, tok.progress);
        const landsOnSafe = isSafeGlobalTrackIndex(nextGlobal);
        const leavesSafe = isSafeGlobalTrackIndex(currGlobal);

        // Check if landing captures an enemy token
        let captureCount = 0;
        if (nextGlobal !== null && !landsOnSafe) {
          for (const opp of allPlayers) {
            if (opp.id === botPlayer.id) continue;
            for (const ot of opp.tokens) {
              if (getGlobalTrackIndex(opp.color, ot.progress) === nextGlobal) {
                captureCount += 1;
              }
            }
          }
        }
        if (captureCount > 0) {
          score += 110 * captureCount;
        }
        if (landsOnSafe) score += 35;
        if (leavesSafe && difficulty === 'hard') score -= 12;

        // Danger evaluation in hard mode: check enemies 1..6 steps behind nextGlobal
        if (difficulty === 'hard' && nextGlobal !== null && !landsOnSafe) {
          for (const opp of allPlayers) {
            if (opp.id === botPlayer.id) continue;
            for (const ot of opp.tokens) {
              const og = getGlobalTrackIndex(opp.color, ot.progress);
              if (og === null) continue;
              const dist = (nextGlobal - og + 52) % 52;
              if (dist >= 1 && dist <= 6) {
                score -= 22;
              }
            }
          }
        }

        score += nextProgress * 0.8;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }

  return bestIdx;
}
