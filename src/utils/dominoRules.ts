import type { DominoTile, DominoDifficulty } from '../types/game.ts';

export function createDominoSet(): DominoTile[] {
  const tiles: DominoTile[] = [];
  let idCounter = 1;
  for (let l = 0; l <= 6; l++) {
    for (let r = l; r <= 6; r++) {
      tiles.push({
        id: `dom-${idCounter++}-${l}-${r}`,
        left: l,
        right: r,
      });
    }
  }
  return tiles;
}

export function shuffleDominoTiles(tiles: DominoTile[]): DominoTile[] {
  const arr = [...tiles];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getTilePipSum(tile: DominoTile): number {
  return tile.left + tile.right;
}

export function getHandPipSum(hand: DominoTile[]): number {
  return hand.reduce((sum, t) => sum + getTilePipSum(t), 0);
}

export interface PlayableTileInfo {
  tile: DominoTile;
  canLeft: boolean;
  canRight: boolean;
  flippedLeft: boolean;
  flippedRight: boolean;
}

export function getPlayableMovesForTile(
  tile: DominoTile,
  leftEnd: number | null,
  rightEnd: number | null,
): { canPlay: boolean; canLeft: boolean; canRight: boolean; flippedLeft: boolean; flippedRight: boolean } {
  if (leftEnd === null || rightEnd === null) {
    // Empty board: any tile can be played (left=left, right=right)
    return { canPlay: true, canLeft: true, canRight: true, flippedLeft: false, flippedRight: false };
  }

  let canLeft = false;
  let canRight = false;
  let flippedLeft = false;
  let flippedRight = false;

  // Check left end matching
  if (tile.right === leftEnd) {
    canLeft = true;
    flippedLeft = false; // tile is placed such that its right connects to leftEnd, so new leftEnd becomes tile.left
  } else if (tile.left === leftEnd) {
    canLeft = true;
    flippedLeft = true; // tile is flipped so left connects to leftEnd, new leftEnd becomes tile.right
  }

  // Check right end matching
  if (tile.left === rightEnd) {
    canRight = true;
    flippedRight = false; // tile's left connects to rightEnd, new rightEnd becomes tile.right
  } else if (tile.right === rightEnd) {
    canRight = true;
    flippedRight = true; // tile's right connects to rightEnd, new rightEnd becomes tile.left
  }

  return {
    canPlay: canLeft || canRight,
    canLeft,
    canRight,
    flippedLeft,
    flippedRight,
  };
}

export function getPlayableHandMoves(
  hand: DominoTile[],
  leftEnd: number | null,
  rightEnd: number | null,
): Array<{ tile: DominoTile; canLeft: boolean; canRight: boolean; flippedLeft: boolean; flippedRight: boolean }> {
  const moves: Array<{ tile: DominoTile; canLeft: boolean; canRight: boolean; flippedLeft: boolean; flippedRight: boolean }> = [];
  for (const t of hand) {
    const res = getPlayableMovesForTile(t, leftEnd, rightEnd);
    if (res.canPlay) {
      moves.push({ tile: t, ...res });
    }
  }
  return moves;
}

export interface BotDominoDecision {
  tileId: string;
  side: 'left' | 'right';
}

export function chooseBotDominoMove(
  hand: DominoTile[],
  leftEnd: number | null,
  rightEnd: number | null,
  difficulty: DominoDifficulty,
): BotDominoDecision | null {
  const playable = getPlayableHandMoves(hand, leftEnd, rightEnd);
  if (playable.length === 0) return null;

  if (difficulty === 'easy') {
    // Pick random playable move
    const p = playable[Math.floor(Math.random() * playable.length)];
    const side = p.canLeft && p.canRight ? (Math.random() < 0.5 ? 'left' : 'right') : p.canLeft ? 'left' : 'right';
    return { tileId: p.tile.id, side };
  }

  // Medium / Hard: prefer playing double tiles or high-pip tiles to shed points quickly
  // Sort by pip sum descending
  playable.sort((a, b) => getTilePipSum(b.tile) - getTilePipSum(a.tile));

  // Hard: check if any move keeps matching ends open or blocks opponent
  const p = playable[0];
  const side = p.canLeft && p.canRight ? (p.tile.left === p.tile.right ? 'left' : 'right') : p.canLeft ? 'left' : 'right';
  return { tileId: p.tile.id, side };
}
