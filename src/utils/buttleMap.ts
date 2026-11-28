import type {
  ButtleCornerSlot,
  ButtleGridSize,
  ButtlePlayerMode,
  ButtlePlayerState,
  ButtleTileState,
} from '../types/game.ts';
import { BUTTLE_CONFIG, getCornerCastles } from './buttleConfig.ts';

export function inferGridSize(tiles: ButtleTileState[]): number {
  const n = Math.round(Math.sqrt(tiles.length));
  return n >= 2 ? n : BUTTLE_CONFIG.GRID_SIZE;
}

export function tileIndex(
  row: number,
  col: number,
  gridSize: number = BUTTLE_CONFIG.GRID_SIZE,
): number {
  return row * gridSize + col;
}

export function getTileAt(
  tiles: ButtleTileState[],
  row: number,
  col: number,
): ButtleTileState | undefined {
  const size = inferGridSize(tiles);
  if (row < 0 || row >= size || col < 0 || col >= size) {
    return undefined;
  }
  return tiles[tileIndex(row, col, size)];
}

export function isOrthogonalNeighbor(
  a: { row: number; col: number },
  b: { row: number; col: number },
): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr + dc === 1;
}

export function buildButtleMap(
  players: ButtlePlayerState[],
  playerMode: ButtlePlayerMode,
  gridSize: ButtleGridSize = BUTTLE_CONFIG.GRID_SIZE,
): ButtleTileState[] {
  const tiles: ButtleTileState[] = [];
  const corners = getCornerCastles(gridSize);
  const lo = Math.floor((gridSize - 1) / 2);
  const hi = Math.ceil((gridSize - 1) / 2);

  const chokepointKeys = new Set<string>([
    `1,${lo}`,
    `${hi},${gridSize - 2}`,
    `${gridSize - 2},${hi}`,
    `${lo},1`,
  ]);

  const activeBySlot = new Map<ButtleCornerSlot, ButtlePlayerState>();
  for (const p of players) {
    activeBySlot.set(p.slot, p);
  }

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const key = `${r},${c}`;
      const tile: ButtleTileState = {
        row: r,
        col: c,
        type: 'empty',
        ownerId: null,
        garrison: 0,
      };

      const castleCfg = Object.values(corners).find(
        (cfg) => cfg.castleRow === r && cfg.castleCol === c,
      );
      if (castleCfg) {
        const owner = activeBySlot.get(castleCfg.slot);
        if (owner) {
          tile.type = 'castle';
          tile.ownerId = owner.id;
          tile.castleSlot = castleCfg.slot;
          tile.gateDir = castleCfg.gateDir;
        }
        tiles.push(tile);
        continue;
      }

      if ((r === lo || r === hi) && (c === lo || c === hi)) {
        tile.type = 'chokepoint';
        tiles.push(tile);
        continue;
      }

      if (chokepointKeys.has(key)) {
        tile.type = 'chokepoint';
      }

      tiles.push(tile);
    }
  }

  return tiles;
}

export function validateButtlePath(
  tiles: ButtleTileState[],
  players: ButtlePlayerState[],
  playerId: string,
  path: Array<{ row: number; col: number }>,
): string | null {
  if (!Array.isArray(path) || path.length < 2) {
    return 'Pilih minimal 1 langkah tujuan di jalur yang terhubung.';
  }

  const player = players.find((p) => p.id === playerId);
  if (!player || !player.alive) {
    return 'Pemain tidak aktif.';
  }

  const start = path[0];
  const startTile = getTileAt(tiles, start.row, start.col);
  if (!startTile) return 'Titik awal tidak valid.';

  if (startTile.type === 'castle') {
    if (startTile.ownerId !== playerId) {
      return 'Hanya bisa mengirim pasukan dari kastilmu sendiri.';
    }
    const firstStep = path[1];
    if (firstStep.row !== player.gateRow || firstStep.col !== player.gateCol) {
      return 'Pasukan harus keluar lewat arah gerbang kastil terlebih dahulu.';
    }
  } else {
    if (startTile.ownerId !== playerId || startTile.garrison <= 0) {
      return 'Pilih kastilmu atau petak milikmu yang memiliki pasukan bertahan.';
    }
  }

  const visited = new Set<string>([`${start.row},${start.col}`]);
  const size = inferGridSize(tiles);

  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1];
    const curr = path[i];
    const currTile = getTileAt(tiles, curr.row, curr.col);
    if (!currTile) return `Langkah keluar dari peta ${size}×${size}.`;

    if (!isOrthogonalNeighbor(prev, curr)) {
      return 'Gerakan hanya boleh mendatar atau tegak lurus (tanpa diagonal atau lompat).';
    }

    const key = `${curr.row},${curr.col}`;
    if (visited.has(key)) {
      return 'Jalur tidak boleh memutar kembali ke petak yang sama.';
    }
    visited.add(key);

    if (currTile.type === 'blocked') {
      return 'Tidak bisa melewati petak penghalang yang terkunci.';
    }

    if (currTile.type === 'castle' && currTile.ownerId && currTile.ownerId !== playerId) {
      if (i !== path.length - 1) {
        return 'Kastil lawan harus menjadi titik akhir serangan.';
      }
    }
  }

  return null;
}

export function findShortestPathBfs(
  tiles: ButtleTileState[],
  players: ButtlePlayerState[],
  playerId: string,
  from: { row: number; col: number },
  to: { row: number; col: number },
): Array<{ row: number; col: number }> | null {
  const player = players.find((p) => p.id === playerId);
  if (!player) return null;

  const startTile = getTileAt(tiles, from.row, from.col);
  if (!startTile) return null;

  const queue: Array<Array<{ row: number; col: number }>> = [];
  const seen = new Set<string>([`${from.row},${from.col}`]);

  if (startTile.type === 'castle') {
    const gate = getTileAt(tiles, player.gateRow, player.gateCol);
    if (!gate || gate.type === 'blocked') return null;
    queue.push([from, { row: player.gateRow, col: player.gateCol }]);
    seen.add(`${player.gateRow},${player.gateCol}`);
  } else {
    queue.push([from]);
  }

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  while (queue.length > 0) {
    const currPath = queue.shift()!;
    const head = currPath[currPath.length - 1];
    if (head.row === to.row && head.col === to.col) {
      return currPath;
    }

    // Cannot pass *through* enemy castle
    const headTile = getTileAt(tiles, head.row, head.col);
    if (
      currPath.length > 1 &&
      headTile?.type === 'castle' &&
      headTile.ownerId !== playerId
    ) {
      continue;
    }

    for (const [dr, dc] of dirs) {
      const nr = head.row + dr;
      const nc = head.col + dc;
      const key = `${nr},${nc}`;
      if (seen.has(key)) continue;
      const nt = getTileAt(tiles, nr, nc);
      if (!nt || nt.type === 'blocked') continue;

      seen.add(key);
      queue.push([...currPath, { row: nr, col: nc }]);
    }
  }

  return null;
}
