import type { Connect4BoardVariant, Connect4Difficulty } from '../types/game.ts';

export function getConnect4Dimensions(variant: Connect4BoardVariant): {
  cols: number;
  rows: number;
  winLength: number;
} {
  if (variant === 'wide') {
    return { cols: 8, rows: 7, winLength: 4 };
  }
  return { cols: 7, rows: 6, winLength: 4 };
}

export function getDropRow(
  board: Array<string | null>,
  cols: number,
  rows: number,
  col: number,
): number | null {
  if (!Number.isInteger(col) || col < 0 || col >= cols) return null;
  for (let r = rows - 1; r >= 0; r--) {
    if (board[r * cols + col] === null) {
      return r;
    }
  }
  return null;
}

export function isConnect4BoardFull(
  board: Array<string | null>,
  cols: number,
): boolean {
  for (let c = 0; c < cols; c++) {
    if (board[c] === null) return false;
  }
  return true;
}

export function findConnect4WinningLine(
  board: Array<string | null>,
  cols: number,
  rows: number,
  winLength = 4,
): { winnerId: string; line: number[] } | null {
  const dirs = [
    [0, 1], // horizontal
    [1, 0], // vertical
    [1, 1], // diagonal down-right
    [1, -1], // diagonal down-left
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const startIdx = r * cols + c;
      const owner = board[startIdx];
      if (!owner) continue;

      for (const [dr, dc] of dirs) {
        const endR = r + dr * (winLength - 1);
        const endC = c + dc * (winLength - 1);
        if (endR < 0 || endR >= rows || endC < 0 || endC >= cols) {
          continue;
        }
        const indices: number[] = [startIdx];
        let matched = true;
        for (let k = 1; k < winLength; k++) {
          const idx = (r + dr * k) * cols + (c + dc * k);
          if (board[idx] !== owner) {
            matched = false;
            break;
          }
          indices.push(idx);
        }
        if (matched) {
          return { winnerId: owner, line: indices };
        }
      }
    }
  }
  return null;
}

function getCenterOrderedCols(cols: number): number[] {
  const center = Math.floor(cols / 2);
  const order: number[] = [center];
  for (let offset = 1; offset <= cols; offset++) {
    if (center - offset >= 0) order.push(center - offset);
    if (center + offset < cols) order.push(center + offset);
  }
  return order;
}

function scoreWindow(
  windowVals: Array<string | null>,
  botId: string,
  humanId: string,
): number {
  let botCount = 0;
  let humanCount = 0;
  let emptyCount = 0;
  for (const val of windowVals) {
    if (val === botId) botCount++;
    else if (val === humanId) humanCount++;
    else emptyCount++;
  }

  if (botCount === 4) return 10000;
  if (humanCount === 4) return -10000;
  if (botCount === 3 && emptyCount === 1) return 45;
  if (botCount === 2 && emptyCount === 2) return 8;
  if (humanCount === 3 && emptyCount === 1) return -55;
  if (humanCount === 2 && emptyCount === 2) return -9;
  return 0;
}

function evaluateConnect4Board(
  board: Array<string | null>,
  cols: number,
  rows: number,
  botId: string,
  humanId: string,
): number {
  let score = 0;

  // Center column preference
  const centerCol = Math.floor(cols / 2);
  let centerBot = 0;
  let centerHuman = 0;
  for (let r = 0; r < rows; r++) {
    const val = board[r * cols + centerCol];
    if (val === botId) centerBot++;
    else if (val === humanId) centerHuman++;
  }
  score += centerBot * 6 - centerHuman * 5;

  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (const [dr, dc] of dirs) {
        const endR = r + dr * 3;
        const endC = c + dc * 3;
        if (endR < 0 || endR >= rows || endC < 0 || endC >= cols) continue;
        score += scoreWindow(
          [
            board[r * cols + c],
            board[(r + dr) * cols + (c + dc)],
            board[(r + dr * 2) * cols + (c + dc * 2)],
            board[(r + dr * 3) * cols + (c + dc * 3)],
          ],
          botId,
          humanId,
        );
      }
    }
  }

  return score;
}

function alphabeta(
  board: Array<string | null>,
  cols: number,
  rows: number,
  colOrder: number[],
  depth: number,
  alpha: number,
  beta: number,
  maximizingBot: boolean,
  botId: string,
  humanId: string,
): number {
  const win = findConnect4WinningLine(board, cols, rows, 4);
  if (win?.winnerId === botId) return 100000 + depth;
  if (win?.winnerId === humanId) return -100000 - depth;

  const validCols: number[] = [];
  for (const c of colOrder) {
    if (board[c] === null) validCols.push(c);
  }
  if (validCols.length === 0) return 0;
  if (depth <= 0) {
    return evaluateConnect4Board(board, cols, rows, botId, humanId);
  }

  if (maximizingBot) {
    let best = -Infinity;
    for (const c of validCols) {
      const r = getDropRow(board, cols, rows, c);
      if (r === null) continue;
      const idx = r * cols + c;
      board[idx] = botId;
      const val = alphabeta(
        board,
        cols,
        rows,
        colOrder,
        depth - 1,
        alpha,
        beta,
        false,
        botId,
        humanId,
      );
      board[idx] = null;
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  let best = Infinity;
  for (const c of validCols) {
    const r = getDropRow(board, cols, rows, c);
    if (r === null) continue;
    const idx = r * cols + c;
    board[idx] = humanId;
    const val = alphabeta(
      board,
      cols,
      rows,
      colOrder,
      depth - 1,
      alpha,
      beta,
      true,
      botId,
      humanId,
    );
    board[idx] = null;
    if (val < best) best = val;
    if (best < beta) beta = best;
    if (alpha >= beta) break;
  }
  return best;
}

export function chooseBotConnect4Move(
  board: Array<string | null>,
  cols: number,
  rows: number,
  botId: string,
  humanId: string,
  difficulty: Connect4Difficulty = 'medium',
): number | null {
  const colOrder = getCenterOrderedCols(cols);
  const validCols = colOrder.filter((c) => board[c] === null);
  if (validCols.length === 0) return null;

  const work = [...board];

  // 1. Immediate win
  for (const c of validCols) {
    const r = getDropRow(work, cols, rows, c);
    if (r === null) continue;
    work[r * cols + c] = botId;
    const win = findConnect4WinningLine(work, cols, rows, 4);
    work[r * cols + c] = null;
    if (win?.winnerId === botId) return c;
  }

  // 2. Immediate block
  for (const c of validCols) {
    const r = getDropRow(work, cols, rows, c);
    if (r === null) continue;
    work[r * cols + c] = humanId;
    const win = findConnect4WinningLine(work, cols, rows, 4);
    work[r * cols + c] = null;
    if (win?.winnerId === humanId) return c;
  }

  if (difficulty === 'easy' && Math.random() < 0.4) {
    return validCols[Math.floor(Math.random() * validCols.length)];
  }

  const maxDepth = difficulty === 'hard' ? 5 : difficulty === 'medium' ? 3 : 1;

  let bestScore = -Infinity;
  let bestCols: number[] = [];

  for (const c of validCols) {
    const r = getDropRow(work, cols, rows, c);
    if (r === null) continue;
    const idx = r * cols + c;
    work[idx] = botId;
    const val = alphabeta(
      work,
      cols,
      rows,
      colOrder,
      maxDepth - 1,
      -Infinity,
      Infinity,
      false,
      botId,
      humanId,
    );
    work[idx] = null;

    if (val > bestScore) {
      bestScore = val;
      bestCols = [c];
    } else if (val === bestScore) {
      bestCols.push(c);
    }
  }

  return bestCols[Math.floor(Math.random() * bestCols.length)] ?? validCols[0];
}
