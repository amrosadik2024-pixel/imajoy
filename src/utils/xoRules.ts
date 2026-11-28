import type { XoMode } from '../types/game.ts';

export function getXoDimensions(mode: XoMode): {
  gridSize: 3 | 5;
  winLength: 3 | 4;
} {
  if (mode === 'mega') {
    return { gridSize: 5, winLength: 4 };
  }
  return { gridSize: 3, winLength: 3 };
}

export function findXoWinningLine(
  board: Array<string | null>,
  gridSize: 3 | 5,
  winLength: 3 | 4,
): { winnerId: string; line: number[] } | null {
  const dirs = [
    [0, 1], // horizontal
    [1, 0], // vertical
    [1, 1], // diag down-right
    [1, -1], // diag down-left
  ];

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const startIdx = r * gridSize + c;
      const owner = board[startIdx];
      if (!owner) continue;

      for (const [dr, dc] of dirs) {
        const endR = r + dr * (winLength - 1);
        const endC = c + dc * (winLength - 1);
        if (endR < 0 || endR >= gridSize || endC < 0 || endC >= gridSize) {
          continue;
        }
        const indices: number[] = [startIdx];
        let match = true;
        for (let k = 1; k < winLength; k++) {
          const idx = (r + dr * k) * gridSize + (c + dc * k);
          if (board[idx] !== owner) {
            match = false;
            break;
          }
          indices.push(idx);
        }
        if (match) {
          return { winnerId: owner, line: indices };
        }
      }
    }
  }
  return null;
}

export function simulateXoMove(
  board: Array<string | null>,
  queues: Record<string, number[]>,
  mode: XoMode,
  playerId: string,
  cellIndex: number,
): {
  board: Array<string | null>;
  queues: Record<string, number[]>;
  removedIndex: number | null;
} {
  const nextBoard = [...board];
  const nextQueues: Record<string, number[]> = {};
  for (const [k, q] of Object.entries(queues)) {
    nextQueues[k] = [...q];
  }
  const myQueue = nextQueues[playerId] || [];
  let removedIndex: number | null = null;

  if (mode === 'infinite' && myQueue.length >= 3) {
    const oldest = myQueue.shift();
    if (typeof oldest === 'number') {
      nextBoard[oldest] = null;
      removedIndex = oldest;
    }
  }

  nextBoard[cellIndex] = playerId;
  myQueue.push(cellIndex);
  nextQueues[playerId] = myQueue;

  return { board: nextBoard, queues: nextQueues, removedIndex };
}

function evaluateBoardHeuristic(
  board: Array<string | null>,
  gridSize: 3 | 5,
  winLength: 3 | 4,
  botId: string,
  humanId: string,
): number {
  const win = findXoWinningLine(board, gridSize, winLength);
  if (win?.winnerId === botId) return 10000;
  if (win?.winnerId === humanId) return -10000;

  let score = 0;
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      for (const [dr, dc] of dirs) {
        const endR = r + dr * (winLength - 1);
        const endC = c + dc * (winLength - 1);
        if (endR < 0 || endR >= gridSize || endC < 0 || endC >= gridSize) {
          continue;
        }
        let botCount = 0;
        let humanCount = 0;
        for (let k = 0; k < winLength; k++) {
          const val = board[(r + dr * k) * gridSize + (c + dc * k)];
          if (val === botId) botCount++;
          else if (val === humanId) humanCount++;
        }
        if (botCount > 0 && humanCount === 0) {
          score += Math.pow(6, botCount);
        } else if (humanCount > 0 && botCount === 0) {
          score -= Math.pow(6.5, humanCount);
        }
      }
    }
  }

  const center = Math.floor(gridSize / 2);
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const val = board[r * gridSize + c];
      const dist = Math.abs(r - center) + Math.abs(c - center);
      if (val === botId) score += (gridSize - dist) * 2;
      else if (val === humanId) score -= (gridSize - dist) * 2;
    }
  }

  return score;
}

function minimax3x3(
  board: Array<string | null>,
  queues: Record<string, number[]>,
  mode: XoMode,
  isBotTurn: boolean,
  botId: string,
  humanId: string,
  depth: number,
  maxDepth: number,
  alpha: number,
  beta: number,
): number {
  const win = findXoWinningLine(board, 3, 3);
  if (win?.winnerId === botId) return 1000 - depth;
  if (win?.winnerId === humanId) return -1000 + depth;

  const emptyCells: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (!board[i]) emptyCells.push(i);
  }
  if (emptyCells.length === 0) return 0;
  if (depth >= maxDepth) {
    return evaluateBoardHeuristic(board, 3, 3, botId, humanId);
  }

  const actorId = isBotTurn ? botId : humanId;
  if (isBotTurn) {
    let best = -Infinity;
    for (const idx of emptyCells) {
      const sim = simulateXoMove(board, queues, mode, actorId, idx);
      const val = minimax3x3(
        sim.board,
        sim.queues,
        mode,
        false,
        botId,
        humanId,
        depth + 1,
        maxDepth,
        alpha,
        beta,
      );
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const idx of emptyCells) {
    const sim = simulateXoMove(board, queues, mode, actorId, idx);
    const val = minimax3x3(
      sim.board,
      sim.queues,
      mode,
      true,
      botId,
      humanId,
      depth + 1,
      maxDepth,
      alpha,
      beta,
    );
    if (val < best) best = val;
    if (best < beta) beta = best;
    if (beta <= alpha) break;
  }
  return best;
}

export function chooseBotXoMove(
  board: Array<string | null>,
  queues: Record<string, number[]>,
  mode: XoMode,
  botId: string,
  humanId: string,
): number | null {
  const { gridSize, winLength } = getXoDimensions(mode);
  const emptyCells: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (!board[i]) emptyCells.push(i);
  }
  if (emptyCells.length === 0) return null;

  // 1. Immediate win
  for (const idx of emptyCells) {
    const sim = simulateXoMove(board, queues, mode, botId, idx);
    if (findXoWinningLine(sim.board, gridSize, winLength)?.winnerId === botId) {
      return idx;
    }
  }

  // 2. Immediate block
  for (const idx of emptyCells) {
    const sim = simulateXoMove(board, queues, mode, humanId, idx);
    if (findXoWinningLine(sim.board, gridSize, winLength)?.winnerId === humanId) {
      return idx;
    }
  }

  if (gridSize === 3) {
    const maxDepth = mode === 'infinite' ? 5 : 9;
    let bestScore = -Infinity;
    let bestIndices: number[] = [];
    for (const idx of emptyCells) {
      const sim = simulateXoMove(board, queues, mode, botId, idx);
      const val = minimax3x3(
        sim.board,
        sim.queues,
        mode,
        false,
        botId,
        humanId,
        1,
        maxDepth,
        -Infinity,
        Infinity,
      );
      if (val > bestScore) {
        bestScore = val;
        bestIndices = [idx];
      } else if (val === bestScore) {
        bestIndices.push(idx);
      }
    }
    return bestIndices[Math.floor(Math.random() * bestIndices.length)] ?? emptyCells[0];
  }

  // Mega 5x5 (4 in a row): 2-ply heuristic search
  let bestScore = -Infinity;
  let bestIndices: number[] = [];
  for (const idx of emptyCells) {
    const simBot = simulateXoMove(board, queues, mode, botId, idx);
    let worstReply = Infinity;
    for (let j = 0; j < simBot.board.length; j++) {
      if (simBot.board[j]) continue;
      const simHuman = simulateXoMove(
        simBot.board,
        simBot.queues,
        mode,
        humanId,
        j,
      );
      const score = evaluateBoardHeuristic(
        simHuman.board,
        5,
        4,
        botId,
        humanId,
      );
      if (score < worstReply) worstReply = score;
    }
    const finalScore =
      worstReply === Infinity
        ? evaluateBoardHeuristic(simBot.board, 5, 4, botId, humanId)
        : worstReply;

    if (finalScore > bestScore) {
      bestScore = finalScore;
      bestIndices = [idx];
    } else if (finalScore === bestScore) {
      bestIndices.push(idx);
    }
  }
  return bestIndices[Math.floor(Math.random() * bestIndices.length)] ?? emptyCells[0];
}
