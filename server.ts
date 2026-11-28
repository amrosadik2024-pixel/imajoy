import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import {
  getApp as getAdminApp,
  getApps as getAdminApps,
  initializeApp as initializeAdminApp,
} from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import {
  AccountStore,
  SESSION_COOKIE_NAME,
  isSmtpConfigured,
  isValidEmail,
  normalizeEmail,
  sanitizeName,
  sendVerificationEmail,
} from './src/utils/accountStore.ts';
import type { UserAccountSummary } from './src/types/game.ts';
import type {
  BoardPiece,
  BoardSize,
  ButtleColorId,
  ButtleDifficulty,
  ButtleGridSize,
  ButtlePlayerMode,
  ButtleTrapKind,
  CardScoreBreakdown,
  CardsLastAction,
  CardTableGroup,
  Connect4BoardVariant,
  Connect4Difficulty,
  GameId,
  GameInvite,
  GroupInviteState,
  LiveCompetitionEntry,
  LiveCompetitionPastGame,
  LobbyPlayer,
  MatchHistoryEntry,
  MatchPlayerState,
  MatchRoom,
  PlayerLeaderboardStat,
  PlayerScoreSummary,
  PlayingCard,
  RoundCount,
  UnoCard,
  UnoColor,
  UnoLastAction,
  UnoScoreBreakdown,
  XoMode,
  DominoMode,
  DominoDifficulty,
  DominoTargetScore,
  DominoTile,
  DominoPlacedTile,
  DominoLastAction,
  DominoScoreBreakdown,
} from './src/types/game.ts';
import {
  createDominoSet,
  shuffleDominoTiles,
  getTilePipSum,
  getHandPipSum,
  getPlayableMovesForTile,
  getPlayableHandMoves,
  chooseBotDominoMove,
} from './src/utils/dominoRules.ts';
import {
  calculateCassinoBreakdown,
  canCaptureGroups,
  canPlayerTrail,
  chooseBotCardMove,
  computeBuildTarget,
  createShuffledDeck,
} from './src/utils/cassinoRules.ts';
import {
  calculateUnoScoreBreakdown,
  chooseBestUnoColor,
  chooseBotUnoCard,
  createShuffledUnoDeck,
  hasMatchingUnoColor,
  isUnoCardPlayable,
  UNO_COLORS,
} from './src/utils/unoRules.ts';
import {
  chooseBotXoMove,
  findXoWinningLine,
  getXoDimensions,
  simulateXoMove,
} from './src/utils/xoRules.ts';
import {
  chooseBotConnect4Move,
  findConnect4WinningLine,
  getConnect4Dimensions,
  getDropRow,
  isConnect4BoardFull,
} from './src/utils/connect4Rules.ts';
import {
  BUTTLE_COLOR_PALETTE,
  BUTTLE_CONFIG,
} from './src/utils/buttleConfig.ts';
import {
  buildFreshButtleMatch,
  createInitialButtleLobbyState,
  dispatchButtleArmy,
  placeButtleDefense,
  rebuildButtleCastle,
  serializeButtleState,
  type ServerButtleState,
  stepButtleSimulation,
  upgradeButtleCastle,
} from './src/utils/buttleEngine.ts';
import type {
  LudoCardSlot,
  LudoColorId,
  LudoDifficulty,
  LudoLastAction,
  LudoPlayerState,
} from './src/types/game.ts';
import {
  LUDO_COLORS,
  chooseBotLudoToken,
  generateFourRandomCardValues,
  getDefaultLudoColors,
  getGlobalTrackIndex,
  getMovableTokenIndices,
  isSafeGlobalTrackIndex,
  shuffleVisualPositions,
} from './src/utils/ludoRules.ts';
import type {
  KingdomWarColorId,
  KingdomWarDifficulty,
  KingdomWarPoint,
  KingdomWarUnitType,
} from './src/types/game.ts';
import { KINGDOM_COLORS } from './src/utils/kingdomWarRules.ts';
import {
  type ServerKingdomWarState,
  buyKingdomWarUnit,
  createInitialKingdomWarLobbyState,
  mergeKingdomWarBattalions,
  moveKingdomWarArmy,
  offerKingdomWarCollab,
  rebuildKingdomWarLobbyPlayers,
  respondKingdomWarCollab,
  serializeKingdomWarState,
  setKingdomWarStaging,
  startKingdomWarPrep,
  stepKingdomWarSimulation,
  toggleKingdomWarReady,
} from './src/utils/kingdomWarEngine.ts';
import type {
  LombaClientState,
  LombaColorId,
  LombaTrackId,
} from './src/types/game.ts';
import { LOMBA_COLORS, LOMBA_TRACKS } from './src/utils/lombaConfig.ts';
import {
  createInitialLombaState,
  stepLombaSimulation,
} from './src/utils/lombaEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.join(__dirname, 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

function ensureHistoryFile(): MatchHistoryEntry[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(HISTORY_FILE)) {
      fs.writeFileSync(HISTORY_FILE, JSON.stringify([], null, 2), 'utf8');
      return [];
    }
    const raw = fs.readFileSync(HISTORY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

let matchHistory: MatchHistoryEntry[] = ensureHistoryFile();
const accountStore = new AccountStore(DATA_DIR);

function saveMatchHistory(entry: MatchHistoryEntry): void {
  matchHistory = [entry, ...matchHistory].slice(0, 100);
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(matchHistory, null, 2), 'utf8');
  } catch (err) {
    console.error('Gagal menyimpan riwayat pertandingan:', err);
  }

  const connectedEmailsByName = new Map<string, string>();
  for (const p of players.values()) {
    if (p.accountEmail) {
      connectedEmailsByName.set(p.name.trim().toLowerCase(), p.accountEmail);
    }
  }
  accountStore.backupMatchForAccounts(entry, connectedEmailsByName);
  for (const p of players.values()) {
    if (p.accountEmail && p.ws && p.ws.readyState === WebSocket.OPEN) {
      const updated = accountStore.getVerifiedAccount(p.accountEmail);
      if (updated) {
        sendToWs(p.ws, { type: 'account:sync', account: updated });
      }
    }
  }
}

function buildLeaderboard(history: MatchHistoryEntry[]): PlayerLeaderboardStat[] {
  const map = new Map<string, PlayerLeaderboardStat>();

  const ensure = (name: string): PlayerLeaderboardStat => {
    const key = name.trim().toLowerCase();
    let existing = map.get(key);
    if (!existing) {
      existing = {
        name: name.trim(),
        matchesWon: 0,
        matchesPlayed: 0,
        roundsWon: 0,
      };
      map.set(key, existing);
    }
    return existing;
  };

  for (const h of history) {
    const kingKey = h.kingName.trim().toLowerCase();
    if (h.playersSummary && h.playersSummary.length > 0) {
      for (const ps of h.playersSummary) {
        const stat = ensure(ps.name);
        stat.matchesPlayed += 1;
        stat.roundsWon += ps.score;
        if (kingKey === ps.name.trim().toLowerCase()) {
          stat.matchesWon += 1;
        }
      }
    } else {
      const p1 = ensure(h.player1Name);
      const p2 = ensure(h.player2Name);
      p1.matchesPlayed += 1;
      p2.matchesPlayed += 1;
      p1.roundsWon += h.player1Score;
      p2.roundsWon += h.player2Score;
      if (kingKey === h.player1Name.trim().toLowerCase()) {
        p1.matchesWon += 1;
      } else if (kingKey === h.player2Name.trim().toLowerCase()) {
        p2.matchesWon += 1;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.matchesWon !== a.matchesWon) return b.matchesWon - a.matchesWon;
    if (b.roundsWon !== a.roundsWon) return b.roundsWon - a.roundsWon;
    return b.matchesPlayed - a.matchesPlayed;
  });
}

interface ConnectedClient {
  ws: WebSocket;
  playerId: string | null;
  accountEmail: string | null;
}

interface PlayerSession {
  id: string;
  name: string;
  accountEmail: string | null;
  status: 'waiting' | 'in_match';
  matchId: string | null;
  joinedAt: number;
  ws: WebSocket | null;
  disconnectTimer: ReturnType<typeof setTimeout> | null;
}

interface ServerCardsState {
  deck: PlayingCard[];
  dealNumber: number;
  tableGroups: CardTableGroup[];
  hands: Record<string, PlayingCard[]>;
  captured: Record<string, PlayingCard[]>;
  sweeps: Record<string, number>;
  lastCapturerId: string | null;
  lastAction: CardsLastAction | null;
  scoreBreakdown: Record<string, CardScoreBreakdown> | null;
}

interface ServerUnoState {
  deck: UnoCard[];
  discardPile: UnoCard[];
  hands: Record<string, UnoCard[]>;
  activeColor: UnoColor;
  playDirection: 1 | -1;
  awaitingColorChoiceBy: string | null;
  pendingDrawnCard: { playerId: string; card: UnoCard } | null;
  pendingWd4: {
    playedById: string;
    targetId: string;
    previousColor: UnoColor;
    wasIllegalBluff: boolean;
  } | null;
  unoCalledBy: Set<string>;
  unoVulnerablePlayerId: string | null;
  lastAction: UnoLastAction | null;
  scoreBreakdown: UnoScoreBreakdown | null;
}

interface ServerXoState {
  mode: XoMode;
  gridSize: 3 | 5;
  winLength: 3 | 4;
  board: Array<string | null>;
  markQueues: Record<string, number[]>;
  winningIndices: number[];
  isDraw: boolean;
  lastPlayedIndex: number | null;
}

interface ServerConnect4State {
  variant: Connect4BoardVariant;
  cols: number;
  rows: number;
  board: Array<string | null>;
  winningIndices: number[];
  isDraw: boolean;
  lastMove: { col: number; row: number; playerId: string } | null;
  difficulty: Connect4Difficulty;
}

interface ServerDominoState {
  mode: DominoMode;
  difficulty: DominoDifficulty;
  targetScore: DominoTargetScore;
  deck: DominoTile[];
  boardChain: DominoPlacedTile[];
  leftEnd: number | null;
  rightEnd: number | null;
  hands: Record<string, DominoTile[]>;
  passStreak: number;
  lastAction: DominoLastAction | null;
  scoreBreakdown: DominoScoreBreakdown | null;
}

interface ServerLudoState {
  players: LudoPlayerState[];
  selectedColors: Record<string, LudoColorId>;
  phaseStep: 'draw' | 'move';
  secretValues: number[]; // length 4, values in 1..6
  visualPositions: number[]; // length 4, permutation of 0..3
  flippedSlot: number | null;
  drawnValue: number | null;
  movableTokenIndices: number[];
  consecutiveSixes: number;
  shuffleNonce: number;
  difficulty: LudoDifficulty;
  lastAction: LudoLastAction | null;
  winnerId: string | null;
}

const players = new Map<string, PlayerSession>();
const matchmakingQueue: string[] = [];
const invites = new Map<string, GameInvite>();
const groupInvites = new Map<string, GroupInviteState>();
const matches = new Map<string, MatchRoom>();
const serverCardsStates = new Map<string, ServerCardsState>();
const serverUnoStates = new Map<string, ServerUnoState>();
const serverXoStates = new Map<string, ServerXoState>();
const serverConnect4States = new Map<string, ServerConnect4State>();
const serverButtleStates = new Map<string, ServerButtleState>();
const serverDominoStates = new Map<string, ServerDominoState>();
const serverLudoStates = new Map<string, ServerLudoState>();
const serverKingdomStates = new Map<string, ServerKingdomWarState>();
const serverLombaStates = new Map<string, LombaClientState>();
const clientMap = new Map<WebSocket, ConnectedClient>();
const botTimers = new Map<string, ReturnType<typeof setTimeout>>();
const buttleTickTimers = new Map<string, ReturnType<typeof setInterval>>();
const ludoTurnTimers = new Map<string, ReturnType<typeof setTimeout>>();
const kingdomTickTimers = new Map<string, ReturnType<typeof setInterval>>();
const lombaTickTimers = new Map<string, ReturnType<typeof setInterval>>();

const MULTI_PLAYER_ALLOWED_GAMES: GameId[] = [
  'cards',
  'uno',
  'imajoy-buttle',
  'domino',
  'ludo',
  'kingdom-war',
  'lomba-imajoy',
];
const GROUP_COLOR_ROLES: Array<'green' | 'pink' | 'sky' | 'amber'> = [
  'green',
  'pink',
  'sky',
  'amber',
];

function getNextPlayerInMatch(
  match: MatchRoom,
  currentId: string,
  direction: 1 | -1 = 1,
  steps = 1,
): MatchPlayerState {
  const n = match.players.length;
  const idx = match.players.findIndex((p) => p.id === currentId);
  if (idx === -1 || n === 0) return match.players[0];
  const nextIdx = (((idx + direction * steps) % n) + n) % n;
  return match.players[nextIdx];
}

const BOT_PLAYER_ID = 'imajoy-bot-partner';
const BOT_PLAYER_NAME = 'Bot IMAJOY';
const BOT_OBJECT_IDS = [
  'mahkota',
  'kristal-hijau',
  'roket-biru',
  'berlian-pink',
  'benteng-catur',
  'bintang-kejora',
  'lentera-kubah',
  'piala-juara',
  'kompas-pelaut',
  'teratai-mekar',
];

function clearBotTimer(matchId: string): void {
  const existing = botTimers.get(matchId);
  if (existing) {
    clearTimeout(existing);
    botTimers.delete(matchId);
  }
}

function clearButtleTimer(matchId: string): void {
  const existing = buttleTickTimers.get(matchId);
  if (existing) {
    clearInterval(existing);
    buttleTickTimers.delete(matchId);
  }
}

function clearLudoTurnTimer(matchId: string): void {
  const existing = ludoTurnTimers.get(matchId);
  if (existing) {
    clearTimeout(existing);
    ludoTurnTimers.delete(matchId);
  }
}

function clearKingdomTimer(matchId: string): void {
  const existing = kingdomTickTimers.get(matchId);
  if (existing) {
    clearInterval(existing);
    kingdomTickTimers.delete(matchId);
  }
}

function clearLombaTimer(matchId: string): void {
  const existing = lombaTickTimers.get(matchId);
  if (existing) {
    clearInterval(existing);
    lombaTickTimers.delete(matchId);
  }
}

function sendToWs(ws: WebSocket | null, payload: unknown): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(payload));
}

function sendToPlayer(playerId: string, payload: unknown): void {
  const player = players.get(playerId);
  if (player?.ws) {
    sendToWs(player.ws, payload);
  }
}

function getWaitingPlayersList(): LobbyPlayer[] {
  const list: LobbyPlayer[] = [];
  for (const p of players.values()) {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      list.push({
        id: p.id,
        name: p.name,
        status: p.status,
        joinedAt: p.joinedAt,
      });
    }
  }
  list.sort((a, b) => b.joinedAt - a.joinedAt);
  list.push({
    id: BOT_PLAYER_ID,
    name: BOT_PLAYER_NAME,
    status: 'waiting',
    joinedAt: 0,
    isBot: true,
  });
  return list;
}

function broadcastLobby(): void {
  const list = getWaitingPlayersList();
  const payload = { type: 'lobby:update', players: list };
  for (const p of players.values()) {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      sendToWs(p.ws, payload);
    }
  }
}

function applyLivePlayerRename(playerId: string, newName: string): void {
  const session = players.get(playerId);
  if (!session) return;
  session.name = newName;

  if (session.ws && session.ws.readyState === WebSocket.OPEN) {
    sendToWs(session.ws, {
      type: 'player:welcome',
      player: {
        id: session.id,
        name: session.name,
        status: session.status,
        joinedAt: session.joinedAt,
      },
    });
  }

  if (session.matchId && matches.has(session.matchId)) {
    const activeMatch = matches.get(session.matchId)!;
    const mp = activeMatch.players.find((p) => p.id === session.id);
    if (mp) {
      mp.name = newName;
      broadcastMatch(activeMatch);
      broadcastLiveCompetitions();
    }
  }

  broadcastLobby();
}

function serializeMatchForPlayer(match: MatchRoom, viewerId: string): MatchRoom {
  const other = match.players.find((p) => p.id !== viewerId) || match.players[1] || match.players[0];

  if (match.selectedGame === 'cards') {
    const state = serverCardsStates.get(match.id);
    if (!state) return match;

    return {
      ...match,
      cardsState: {
        deckCount: state.deck.length,
        dealNumber: state.dealNumber,
        tableGroups: state.tableGroups,
        myHand: state.hands[viewerId] || [],
        opponentHandCount: (state.hands[other.id] || []).length,
        myCapturedCount: (state.captured[viewerId] || []).length,
        opponentCapturedCount: (state.captured[other.id] || []).length,
        mySweeps: state.sweeps[viewerId] || 0,
        opponentSweeps: state.sweeps[other.id] || 0,
        playersMeta: match.players.map((p) => ({
          id: p.id,
          handCount: (state.hands[p.id] || []).length,
          capturedCount: (state.captured[p.id] || []).length,
          sweeps: state.sweeps[p.id] || 0,
        })),
        lastCapturerId: state.lastCapturerId,
        lastAction: state.lastAction,
        scoreBreakdown: state.scoreBreakdown,
      },
    };
  }

  if (match.selectedGame === 'uno') {
    const state = serverUnoStates.get(match.id);
    if (!state) return match;

    return {
      ...match,
      unoState: {
        deckCount: state.deck.length,
        discardTop: state.discardPile[state.discardPile.length - 1],
        activeColor: state.activeColor,
        playDirection: state.playDirection,
        awaitingColorChoiceBy: state.awaitingColorChoiceBy,
        pendingDrawnCard:
          state.pendingDrawnCard && state.pendingDrawnCard.playerId === viewerId
            ? state.pendingDrawnCard.card
            : null,
        pendingWd4: state.pendingWd4
          ? {
              playedById: state.pendingWd4.playedById,
              targetId: state.pendingWd4.targetId,
              previousColor: state.pendingWd4.previousColor,
            }
          : null,
        myHand: state.hands[viewerId] || [],
        opponentHandCount: (state.hands[other.id] || []).length,
        playersMeta: match.players.map((p) => ({
          id: p.id,
          handCount: (state.hands[p.id] || []).length,
        })),
        unoCalledBy: Array.from(state.unoCalledBy),
        unoVulnerablePlayerId: state.unoVulnerablePlayerId,
        lastAction: state.lastAction,
        scoreBreakdown: state.scoreBreakdown,
      },
    };
  }

  if (match.selectedGame === 'xo') {
    const state = serverXoStates.get(match.id);
    if (!state) return match;
    return {
      ...match,
      xoState: {
        mode: state.mode,
        gridSize: state.gridSize,
        winLength: state.winLength,
        board: state.board,
        markQueues: state.markQueues,
        winningIndices: state.winningIndices,
        isDraw: state.isDraw,
        lastPlayedIndex: state.lastPlayedIndex,
      },
    };
  }

  if (match.selectedGame === 'imajoy-buttle') {
    const state = serverButtleStates.get(match.id);
    if (!state) return match;
    return {
      ...match,
      buttleState: serializeButtleState(state, viewerId),
    };
  }

  if (match.selectedGame === 'connect4') {
    const state = serverConnect4States.get(match.id);
    if (!state) return match;
    return {
      ...match,
      connect4State: {
        variant: state.variant,
        cols: state.cols,
        rows: state.rows,
        board: state.board,
        winningIndices: state.winningIndices,
        isDraw: state.isDraw,
        lastMove: state.lastMove,
        difficulty: state.difficulty,
      },
    };
  }

  if (match.selectedGame === 'domino') {
    const state = serverDominoStates.get(match.id);
    if (!state) return match;
    return {
      ...match,
      dominoState: {
        mode: state.mode,
        difficulty: state.difficulty,
        targetScore: state.targetScore,
        boneyardCount: state.deck.length,
        leftEnd: state.leftEnd,
        rightEnd: state.rightEnd,
        boardChain: state.boardChain,
        myHand: state.hands[viewerId] || [],
        opponentHandCount: (state.hands[other.id] || []).length,
        playersMeta: match.players.map((p) => ({
          id: p.id,
          handCount: (state.hands[p.id] || []).length,
        })),
        lastAction: state.lastAction,
        scoreBreakdown: state.scoreBreakdown,
        passStreak: state.passStreak,
      },
    };
  }

  if (match.selectedGame === 'ludo') {
    const state = serverLudoStates.get(match.id);
    if (!state) return match;
    const cards: LudoCardSlot[] = [0, 1, 2, 3].map((slotIndex) => {
      const flipped = state.flippedSlot === slotIndex;
      return {
        cardId: `ludo-card-${slotIndex}`,
        slotIndex,
        visualPos: state.visualPositions[slotIndex] ?? slotIndex,
        value: flipped ? state.secretValues[slotIndex] : null,
        flipped,
      };
    });
    return {
      ...match,
      ludoState: {
        players: state.players,
        phaseStep: state.phaseStep,
        cards,
        drawnValue: state.drawnValue,
        drawnSlotIndex: state.flippedSlot,
        movableTokenIndices: state.movableTokenIndices,
        consecutiveSixes: state.consecutiveSixes,
        shuffleNonce: state.shuffleNonce,
        difficulty: state.difficulty,
        lastAction: state.lastAction,
        winnerId: state.winnerId,
      },
    };
  }

  if (match.selectedGame === 'kingdom-war') {
    const state = serverKingdomStates.get(match.id);
    if (!state) return match;
    return {
      ...match,
      kingdomWarState: serializeKingdomWarState(state, viewerId),
    };
  }

  if (match.selectedGame === 'lomba-imajoy') {
    const state = serverLombaStates.get(match.id);
    if (!state) return match;
    return {
      ...match,
      lombaState: state,
    };
  }

  return match;
}

function initXoSetupState(match: MatchRoom, mode: XoMode = 'infinite'): void {
  const [p1, p2] = match.players;
  const { gridSize, winLength } = getXoDimensions(mode);
  serverXoStates.set(match.id, {
    mode,
    gridSize,
    winLength,
    board: Array(gridSize * gridSize).fill(null),
    markQueues: { [p1.id]: [], [p2.id]: [] },
    winningIndices: [],
    isDraw: false,
    lastPlayedIndex: null,
  });
  match.phase = 'SETUP';
  match.currentRound = 1;
  match.maxRounds = 3;
  p1.score = 0;
  p2.score = 0;
  match.roundResults = [];
  match.lastRoundWinnerId = null;
  match.lastWinningCells = [];
  match.kingId = null;
  match.turnPlayerId = p1.id;
}

function startXoRound(match: MatchRoom, roundNumber: number): void {
  const [p1, p2] = match.players;
  const existing = serverXoStates.get(match.id);
  const mode: XoMode = existing?.mode || 'infinite';
  const { gridSize, winLength } = getXoDimensions(mode);
  serverXoStates.set(match.id, {
    mode,
    gridSize,
    winLength,
    board: Array(gridSize * gridSize).fill(null),
    markQueues: { [p1.id]: [], [p2.id]: [] },
    winningIndices: [],
    isDraw: false,
    lastPlayedIndex: null,
  });
  match.currentRound = roundNumber;
  match.phase = 'PLAYING';
  match.lastRoundWinnerId = null;
  match.lastWinningCells = [];
  const starter = match.players[(roundNumber - 1) % 2];
  match.turnPlayerId = starter.id;
}

function applyXoMove(
  match: MatchRoom,
  playerId: string,
  cellIndex: number,
): string | null {
  if (match.selectedGame !== 'xo' || match.phase !== 'PLAYING') {
    return 'Permainan tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) return 'Belum giliranmu.';
  const state = serverXoStates.get(match.id);
  if (!state) return 'Status XO tidak ditemukan.';
  if (
    !Number.isInteger(cellIndex) ||
    cellIndex < 0 ||
    cellIndex >= state.board.length
  ) {
    return 'Kotak tidak valid.';
  }
  if (state.board[cellIndex] !== null) {
    return 'Kotak sudah terisi.';
  }

  const sim = simulateXoMove(
    state.board,
    state.markQueues,
    state.mode,
    playerId,
    cellIndex,
  );
  state.board = sim.board;
  state.markQueues = sim.queues;
  state.lastPlayedIndex = cellIndex;

  const win = findXoWinningLine(state.board, state.gridSize, state.winLength);
  if (win) {
    const winner = match.players.find((p) => p.id === win.winnerId)!;
    winner.score += 1;
    state.winningIndices = win.line;
    state.isDraw = false;
    match.lastRoundWinnerId = winner.id;
    match.lastWinningCells = win.line.map((idx) => ({
      row: Math.floor(idx / state.gridSize),
      col: idx % state.gridSize,
    }));
    match.roundResults.push({
      round: match.currentRound,
      winnerId: winner.id,
      winnerName: winner.name,
      winningCells: match.lastWinningCells,
    });

    const winsNeeded = Math.ceil(match.maxRounds / 2);
    if (winner.score >= winsNeeded || match.currentRound >= match.maxRounds) {
      const [p1, p2] = match.players;
      const king =
        p1.score > p2.score ? p1 : p2.score > p1.score ? p2 : null;
      match.kingId = king?.id || null;
      match.phase = 'MATCH_OVER';

      const entry: MatchHistoryEntry = {
        id: crypto.randomUUID(),
        playedAt: new Date().toISOString(),
        gameName: 'XO',
        boardSize: state.gridSize,
        player1Name: p1.name,
        player1ObjectId: 'xo-x',
        player1Score: p1.score,
        player2Name: p2.name,
        player2ObjectId: 'xo-o',
        player2Score: p2.score,
        kingName: king?.name || 'Seri',
        totalRoundsPlayed: match.roundResults.length,
      };
      saveMatchHistory(entry);
      broadcastHistory();
    } else {
      match.phase = 'ROUND_OVER';
    }
    broadcastMatch(match);
    return null;
  }

  const boardFull = state.board.every((cell) => cell !== null);
  if (boardFull) {
    state.isDraw = true;
    state.winningIndices = [];
    match.lastRoundWinnerId = null;
    match.roundResults.push({
      round: match.currentRound,
      winnerId: '',
      winnerName: 'Seri',
      winningCells: [],
    });

    if (match.currentRound >= match.maxRounds) {
      const [p1, p2] = match.players;
      const king =
        p1.score > p2.score ? p1 : p2.score > p1.score ? p2 : null;
      match.kingId = king?.id || null;
      match.phase = 'MATCH_OVER';

      const entry: MatchHistoryEntry = {
        id: crypto.randomUUID(),
        playedAt: new Date().toISOString(),
        gameName: 'XO',
        boardSize: state.gridSize,
        player1Name: p1.name,
        player1ObjectId: 'xo-x',
        player1Score: p1.score,
        player2Name: p2.name,
        player2ObjectId: 'xo-o',
        player2Score: p2.score,
        kingName: king?.name || 'Seri',
        totalRoundsPlayed: match.roundResults.length,
      };
      saveMatchHistory(entry);
      broadcastHistory();
    } else {
      match.phase = 'ROUND_OVER';
    }
    broadcastMatch(match);
    return null;
  }

  const other = match.players.find((p) => p.id !== playerId)!;
  match.turnPlayerId = other.id;
  broadcastMatch(match);
  if (other.isBot) {
    scheduleBotXoMove(match.id);
  }
  return null;
}

function scheduleBotXoMove(matchId: string): void {
  clearBotTimer(matchId);
  const timer = setTimeout(() => {
    botTimers.delete(matchId);
    const match = matches.get(matchId);
    if (
      !match ||
      match.selectedGame !== 'xo' ||
      match.phase !== 'PLAYING' ||
      match.turnPlayerId !== BOT_PLAYER_ID
    ) {
      return;
    }
    const state = serverXoStates.get(matchId);
    if (!state) return;
    const human = match.players.find((p) => !p.isBot);
    if (!human) return;
    const moveIdx = chooseBotXoMove(
      state.board,
      state.markQueues,
      state.mode,
      BOT_PLAYER_ID,
      human.id,
    );
    if (moveIdx === null) return;
    applyXoMove(match, BOT_PLAYER_ID, moveIdx);
  }, 520);
  botTimers.set(matchId, timer);
}

function initConnect4SetupState(
  match: MatchRoom,
  variant: Connect4BoardVariant = 'classic',
  difficulty: Connect4Difficulty = 'medium',
): void {
  const [p1, p2] = match.players;
  const { cols, rows } = getConnect4Dimensions(variant);
  serverConnect4States.set(match.id, {
    variant,
    cols,
    rows,
    board: Array(cols * rows).fill(null),
    winningIndices: [],
    isDraw: false,
    lastMove: null,
    difficulty,
  });
  match.phase = 'SETUP';
  match.currentRound = 1;
  match.maxRounds = 3;
  p1.score = 0;
  p2.score = 0;
  match.roundResults = [];
  match.lastRoundWinnerId = null;
  match.lastWinningCells = [];
  match.kingId = null;
  match.turnPlayerId = p1.id;
}

function startConnect4Round(match: MatchRoom, roundNumber: number): void {
  const existing = serverConnect4States.get(match.id);
  const variant: Connect4BoardVariant = existing?.variant || 'classic';
  const difficulty: Connect4Difficulty = existing?.difficulty || 'medium';
  const { cols, rows } = getConnect4Dimensions(variant);
  serverConnect4States.set(match.id, {
    variant,
    cols,
    rows,
    board: Array(cols * rows).fill(null),
    winningIndices: [],
    isDraw: false,
    lastMove: null,
    difficulty,
  });
  match.currentRound = roundNumber;
  match.phase = 'PLAYING';
  match.lastRoundWinnerId = null;
  match.lastWinningCells = [];
  const starter = match.players[(roundNumber - 1) % 2];
  match.turnPlayerId = starter.id;
}

function applyConnect4Drop(
  match: MatchRoom,
  playerId: string,
  col: number,
): string | null {
  if (match.selectedGame !== 'connect4' || match.phase !== 'PLAYING') {
    return 'Permainan tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) return 'Belum giliranmu.';
  const state = serverConnect4States.get(match.id);
  if (!state) return 'Status Connect 4 tidak ditemukan.';
  const row = getDropRow(state.board, state.cols, state.rows, col);
  if (row === null) {
    return 'Kolom penuh atau tidak valid.';
  }

  state.board[row * state.cols + col] = playerId;
  state.lastMove = { col, row, playerId };

  const win = findConnect4WinningLine(state.board, state.cols, state.rows, 4);
  if (win) {
    const winner = match.players.find((p) => p.id === win.winnerId)!;
    winner.score += 1;
    state.winningIndices = win.line;
    state.isDraw = false;
    match.lastRoundWinnerId = winner.id;
    match.lastWinningCells = win.line.map((idx) => ({
      row: Math.floor(idx / state.cols),
      col: idx % state.cols,
    }));
    match.roundResults.push({
      round: match.currentRound,
      winnerId: winner.id,
      winnerName: winner.name,
      winningCells: match.lastWinningCells,
    });

    const winsNeeded = Math.ceil(match.maxRounds / 2);
    if (winner.score >= winsNeeded || match.currentRound >= match.maxRounds) {
      const [p1, p2] = match.players;
      const king = p1.score > p2.score ? p1 : p2.score > p1.score ? p2 : null;
      match.kingId = king?.id || null;
      match.phase = 'MATCH_OVER';

      const entry: MatchHistoryEntry = {
        id: crypto.randomUUID(),
        playedAt: new Date().toISOString(),
        gameName: 'Connect 4',
        boardSize: state.cols as BoardSize | ButtleGridSize,
        player1Name: p1.name,
        player1ObjectId: 'connect4-red',
        player1Score: p1.score,
        player2Name: p2.name,
        player2ObjectId: 'connect4-yellow',
        player2Score: p2.score,
        kingName: king?.name || 'Seri',
        totalRoundsPlayed: match.roundResults.length,
      };
      saveMatchHistory(entry);
      broadcastHistory();
    } else {
      match.phase = 'ROUND_OVER';
    }
    broadcastMatch(match);
    return null;
  }

  if (isConnect4BoardFull(state.board, state.cols)) {
    state.isDraw = true;
    state.winningIndices = [];
    match.lastRoundWinnerId = null;
    match.roundResults.push({
      round: match.currentRound,
      winnerId: '',
      winnerName: 'Seri',
      winningCells: [],
    });

    if (match.currentRound >= match.maxRounds) {
      const [p1, p2] = match.players;
      const king = p1.score > p2.score ? p1 : p2.score > p1.score ? p2 : null;
      match.kingId = king?.id || null;
      match.phase = 'MATCH_OVER';

      const entry: MatchHistoryEntry = {
        id: crypto.randomUUID(),
        playedAt: new Date().toISOString(),
        gameName: 'Connect 4',
        boardSize: state.cols as BoardSize | ButtleGridSize,
        player1Name: p1.name,
        player1ObjectId: 'connect4-red',
        player1Score: p1.score,
        player2Name: p2.name,
        player2ObjectId: 'connect4-yellow',
        player2Score: p2.score,
        kingName: king?.name || 'Seri',
        totalRoundsPlayed: match.roundResults.length,
      };
      saveMatchHistory(entry);
      broadcastHistory();
    } else {
      match.phase = 'ROUND_OVER';
    }
    broadcastMatch(match);
    return null;
  }

  const other = match.players.find((p) => p.id !== playerId)!;
  match.turnPlayerId = other.id;
  broadcastMatch(match);
  if (other.isBot) {
    scheduleBotConnect4Move(match.id);
  }
  return null;
}

function scheduleBotConnect4Move(matchId: string): void {
  clearBotTimer(matchId);
  const timer = setTimeout(() => {
    botTimers.delete(matchId);
    const match = matches.get(matchId);
    if (
      !match ||
      match.selectedGame !== 'connect4' ||
      match.phase !== 'PLAYING' ||
      match.turnPlayerId !== BOT_PLAYER_ID
    ) {
      return;
    }
    const state = serverConnect4States.get(matchId);
    if (!state) return;
    const human = match.players.find((p) => !p.isBot);
    if (!human) return;
    const col = chooseBotConnect4Move(
      state.board,
      state.cols,
      state.rows,
      BOT_PLAYER_ID,
      human.id,
      state.difficulty,
    );
    if (col === null) return;
    applyConnect4Drop(match, BOT_PLAYER_ID, col);
  }, 540);
  botTimers.set(matchId, timer);
}

function finishButtleGame(match: MatchRoom, state: ServerButtleState): void {
  clearButtleTimer(match.id);
  const winnerPlayer = state.players.find((p) => p.id === state.winnerId);

  let maxLoserScore = 0;
  for (const mp of match.players) {
    const bp = state.players.find((p) => p.id === mp.id);
    mp.score =
      (bp?.stats.tilesCaptured || 0) + (bp?.stats.castlesDestroyed || 0) * 10;
    if (mp.id !== state.winnerId && mp.score > maxLoserScore) {
      maxLoserScore = mp.score;
    }
  }
  const winnerMatchPlayer = match.players.find((p) => p.id === state.winnerId);
  if (winnerMatchPlayer) {
    winnerMatchPlayer.score = Math.max(winnerMatchPlayer.score, maxLoserScore + 5);
  }

  match.kingId = state.winnerId;
  match.phase = 'MATCH_OVER';

  const [p1, p2] = match.players;
  const bP1 = state.players.find((p) => p.id === p1.id);
  const bP2 = state.players.find((p) => p.id === p2.id);

  const entry: MatchHistoryEntry = {
    id: crypto.randomUUID(),
    playedAt: new Date().toISOString(),
    gameName: 'IMAJOY Buttle',
    boardSize: state.gridSize,
    player1Name: p1.name,
    player1ObjectId: `buttle-${bP1?.colorId || 'emerald'}`,
    player1Score: p1.score,
    player2Name: p2.name,
    player2ObjectId: `buttle-${bP2?.colorId || 'pink'}`,
    player2Score: p2.score,
    kingName: winnerPlayer?.name || 'Seri',
    totalRoundsPlayed: 1,
    playersSummary: match.players.map((mp) => {
      const bp = state.players.find((p) => p.id === mp.id);
      return {
        name: mp.name,
        score: mp.score,
        objectId: `buttle-${bp?.colorId || 'emerald'}`,
        isBot: mp.isBot,
      };
    }),
  };
  saveMatchHistory(entry);
  broadcastHistory();
  broadcastMatch(match);
}

function startButtleLoop(matchId: string): void {
  clearButtleTimer(matchId);
  let lastTick = Date.now();
  const interval = setInterval(() => {
    const match = matches.get(matchId);
    const state = serverButtleStates.get(matchId);
    if (
      !match ||
      !state ||
      match.selectedGame !== 'imajoy-buttle' ||
      match.phase !== 'PLAYING'
    ) {
      clearButtleTimer(matchId);
      return;
    }

    const now = Date.now();
    const dtMs = Math.min(400, Math.max(40, now - lastTick));
    lastTick = now;

    const changed = stepButtleSimulation(state, dtMs);
    if (state.winnerId && state.finishDelayMs <= 0) {
      finishButtleGame(match, state);
      return;
    }
    if (changed) {
      for (const mp of match.players) {
        if (mp.isBot) continue;
        sendToPlayer(mp.id, {
          type: 'match:state',
          match: serializeMatchForPlayer(match, mp.id),
        });
      }
    }
  }, BUTTLE_CONFIG.TICK_INTERVAL_MS);
  buttleTickTimers.set(matchId, interval);
}

function finishKingdomWarGame(
  match: MatchRoom,
  state: ServerKingdomWarState,
): void {
  clearKingdomTimer(match.id);
  const winners = state.players.filter((p) => p.teamId === state.winnerTeamId);
  const leadWinner = winners[0] || state.players[0];

  for (const mp of match.players) {
    const kp = state.players.find((p) => p.id === mp.id);
    mp.score = kp
      ? kp.kills + Math.round(kp.damageDealt / 100) + (kp.teamId === state.winnerTeamId ? 10 : 0)
      : 0;
  }

  match.kingId = leadWinner?.id || null;
  match.phase = 'MATCH_OVER';

  const [p1, p2] = match.players;
  const kp1 = state.players.find((p) => p.id === p1.id);
  const kp2 = state.players.find((p) => p.id === p2.id);

  const entry: MatchHistoryEntry = {
    id: crypto.randomUUID(),
    playedAt: new Date().toISOString(),
    gameName: 'Perang Kerajaan',
    boardSize: 0,
    player1Name: p1.name,
    player1ObjectId: `kw-${kp1?.color || 'red'}`,
    player1Score: p1.score,
    player2Name: p2.name,
    player2ObjectId: `kw-${kp2?.color || 'blue'}`,
    player2Score: p2.score,
    kingName:
      state.winnerNames.length > 0
        ? state.winnerNames.join(' & ')
        : leadWinner?.name || 'Seri',
    totalRoundsPlayed: 1,
    playersSummary: match.players.map((mp) => {
      const kp = state.players.find((p) => p.id === mp.id);
      return {
        name: mp.name,
        score: mp.score,
        objectId: `kw-${kp?.color || 'red'}`,
        isBot: mp.isBot,
      };
    }),
  };
  saveMatchHistory(entry);
  broadcastHistory();
  broadcastMatch(match);
}

function startKingdomWarLoop(matchId: string): void {
  clearKingdomTimer(matchId);
  let lastTick = Date.now();
  const interval = setInterval(() => {
    const match = matches.get(matchId);
    const state = serverKingdomStates.get(matchId);
    if (
      !match ||
      !state ||
      match.selectedGame !== 'kingdom-war' ||
      match.phase !== 'PLAYING'
    ) {
      clearKingdomTimer(matchId);
      return;
    }

    const now = Date.now();
    const dtMs = Math.min(400, Math.max(40, now - lastTick));
    lastTick = now;

    const res = stepKingdomWarSimulation(state, dtMs);
    if (res.winnerTeamId && state.finishDelayMs <= 0) {
      finishKingdomWarGame(match, state);
      return;
    }

    if (res.stateChanged || res.openedBorders) {
      for (const mp of match.players) {
        if (mp.isBot) continue;
        sendToPlayer(mp.id, {
          type: 'match:state',
          match: serializeMatchForPlayer(match, mp.id),
        });
      }
      if (res.openedBorders) {
        broadcastLiveCompetitions();
      }
    }
  }, 120);
  kingdomTickTimers.set(matchId, interval);
}

const LOMBA_DEFAULT_COLORS: LombaColorId[] = ['red', 'blue', 'green', 'pink'];

function initLombaSetupState(
  match: MatchRoom,
  trackId: LombaTrackId = 1,
  prevColors?: Record<string, LombaColorId>,
): void {
  const playerConfigs = match.players.map((mp, idx) => ({
    id: mp.id,
    name: mp.name,
    isBot: Boolean(mp.isBot),
    color:
      (prevColors && prevColors[mp.id]) ||
      LOMBA_DEFAULT_COLORS[idx % LOMBA_DEFAULT_COLORS.length],
  }));

  const state = createInitialLombaState(trackId, playerConfigs);
  serverLombaStates.set(match.id, state);
  match.phase = 'SETUP';
  for (const mp of match.players) {
    mp.score = 0;
  }
  match.kingId = null;
}

function finishLombaGame(match: MatchRoom, state: LombaClientState): void {
  clearLombaTimer(match.id);
  state.phaseStep = 'finished';

  const rankPoints = [10, 6, 3, 1];
  for (const mp of match.players) {
    const lp = state.players.find((p) => p.id === mp.id);
    mp.score = lp ? rankPoints[(lp.rank - 1) % rankPoints.length] || 1 : 0;
  }

  const winner =
    state.players.find((p) => p.id === state.winnerId) ||
    state.players.slice().sort((a, b) => a.rank - b.rank)[0];

  match.kingId = winner?.id || null;
  match.phase = 'MATCH_OVER';

  const [p1, p2] = match.players;
  const lp1 = state.players.find((p) => p.id === p1.id);
  const lp2 = state.players.find((p) => p.id === p2.id);

  const entry: MatchHistoryEntry = {
    id: crypto.randomUUID(),
    playedAt: new Date().toISOString(),
    gameName: 'Lomba IMAJOY',
    boardSize: 0,
    player1Name: p1.name,
    player1ObjectId: `lomba-${lp1?.color || 'red'}`,
    player1Score: p1.score,
    player2Name: p2.name,
    player2ObjectId: `lomba-${lp2?.color || 'blue'}`,
    player2Score: p2.score,
    kingName: winner?.name || 'Seri',
    totalRoundsPlayed: 1,
    playersSummary: match.players.map((mp) => {
      const lp = state.players.find((p) => p.id === mp.id);
      return {
        name: mp.name,
        score: mp.score,
        objectId: `lomba-${lp?.color || 'red'}`,
        isBot: mp.isBot,
      };
    }),
  };

  saveMatchHistory(entry);
  broadcastHistory();
  broadcastMatch(match);
  broadcastLiveCompetitions();
}

function startLombaLoop(matchId: string): void {
  clearLombaTimer(matchId);
  let lastTick = Date.now();
  const interval = setInterval(() => {
    const match = matches.get(matchId);
    const state = serverLombaStates.get(matchId);
    if (
      !match ||
      !state ||
      match.selectedGame !== 'lomba-imajoy' ||
      match.phase !== 'PLAYING'
    ) {
      clearLombaTimer(matchId);
      return;
    }

    const now = Date.now();
    const deltaSec = Math.min(0.2, Math.max(0.03, (now - lastTick) / 1000));
    lastTick = now;

    stepLombaSimulation(state, deltaSec, now);

    // Finish match once everyone finishes OR 1.5 seconds after winner crosses finish line
    const winnerPlayer = state.winnerId
      ? state.players.find((p) => p.id === state.winnerId)
      : null;
    const winnerGraceElapsed =
      winnerPlayer &&
      winnerPlayer.finishTimeMs !== null &&
      state.raceElapsedMs >= winnerPlayer.finishTimeMs + 1500;

    if (state.phaseStep === 'finished' || winnerGraceElapsed) {
      finishLombaGame(match, state);
      return;
    }

    for (const mp of match.players) {
      if (mp.isBot) continue;
      sendToPlayer(mp.id, {
        type: 'match:state',
        match: serializeMatchForPlayer(match, mp.id),
      });
    }
  }, 100);
  lombaTickTimers.set(matchId, interval);
}

function initCardsMatchState(match: MatchRoom): void {
  const deck = createShuffledDeck();
  const hands: Record<string, PlayingCard[]> = {};
  const captured: Record<string, PlayingCard[]> = {};
  const sweeps: Record<string, number> = {};

  for (const mp of match.players) {
    hands[mp.id] = deck.splice(0, 4);
    captured[mp.id] = [];
    sweeps[mp.id] = 0;
    mp.score = 0;
  }

  const tableCards = deck.splice(0, 4);
  const tableGroups: CardTableGroup[] = tableCards.map((c) => ({
    id: crypto.randomUUID(),
    cards: [c],
    buildValue: null,
    ownerId: null,
  }));

  serverCardsStates.set(match.id, {
    deck,
    dealNumber: 1,
    tableGroups,
    hands,
    captured,
    sweeps,
    lastCapturerId: null,
    lastAction: null,
    scoreBreakdown: null,
  });

  match.phase = 'PLAYING';
  match.currentRound = 1;
  match.maxRounds = 3;
  match.kingId = null;
  match.turnPlayerId = match.players[0].id;
  match.ruleNotice = null;
  match.ruleNoticeData = null;
  match.pieces = [];
  match.lastMove = null;
}

function drawUnoCards(state: ServerUnoState, count: number): UnoCard[] {
  const drawn: UnoCard[] = [];
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      if (state.discardPile.length <= 1) break;
      const top = state.discardPile[state.discardPile.length - 1];
      const recycled = state.discardPile.slice(0, -1);
      for (let k = recycled.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [recycled[k], recycled[j]] = [recycled[j], recycled[k]];
      }
      state.deck = recycled;
      state.discardPile = [top];
    }
    const next = state.deck.shift();
    if (next) drawn.push(next);
  }
  return drawn;
}

function initUnoMatchState(match: MatchRoom): void {
  const deck = createShuffledUnoDeck();
  const hands: Record<string, UnoCard[]> = {};
  for (const mp of match.players) {
    hands[mp.id] = deck.splice(0, 7);
    mp.score = 0;
  }

  // Official Mattel rule: Wild Draw Four cannot be the first card; put back and reshuffle.
  let startCard = deck.shift()!;
  while (startCard.value === 'wild4') {
    deck.push(startCard);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    startCard = deck.shift()!;
  }

  const p1 = match.players[0];
  const p2 = match.players[1] || p1;

  const state: ServerUnoState = {
    deck,
    discardPile: [startCard],
    hands,
    activeColor: startCard.color === 'wild' ? 'red' : startCard.color,
    playDirection: 1,
    awaitingColorChoiceBy: startCard.value === 'wild' ? p1.id : null,
    pendingDrawnCard: null,
    pendingWd4: null,
    unoCalledBy: new Set<string>(),
    unoVulnerablePlayerId: null,
    lastAction: null,
    scoreBreakdown: null,
  };

  let firstTurnId = p1.id;
  if (startCard.value === 'skip') {
    firstTurnId = p2.id;
  } else if (startCard.value === 'reverse') {
    if (match.players.length === 2) {
      firstTurnId = p2.id;
    } else {
      state.playDirection = -1;
      firstTurnId = match.players[match.players.length - 1].id;
    }
  } else if (startCard.value === 'draw2') {
    const pen = drawUnoCards(state, 2);
    state.hands[p1.id].push(...pen);
    firstTurnId = p2.id;
  }

  serverUnoStates.set(match.id, state);

  match.phase = 'PLAYING';
  match.currentRound = 1;
  match.maxRounds = 3;
  match.kingId = null;
  match.turnPlayerId = firstTurnId;
  match.ruleNotice = null;
  match.ruleNoticeData = null;
  match.pieces = [];
  match.lastMove = null;
}

function finishUnoGame(
  match: MatchRoom,
  state: ServerUnoState,
  winnerId: string,
): void {
  clearBotTimer(match.id);
  const winner = match.players.find((p) => p.id === winnerId) || match.players[0];
  const allLoserCards = match.players
    .filter((p) => p.id !== winner.id)
    .flatMap((p) => state.hands[p.id] || []);

  const breakdown = calculateUnoScoreBreakdown(
    winner.id,
    winner.name,
    allLoserCards,
  );
  state.scoreBreakdown = breakdown;
  for (const mp of match.players) {
    mp.score = mp.id === winner.id ? breakdown.totalPoints : 0;
  }
  match.kingId = winner.id;
  match.phase = 'MATCH_OVER';

  const [p1, p2] = match.players;
  const entry: MatchHistoryEntry = {
    id: crypto.randomUUID(),
    playedAt: new Date().toISOString(),
    gameName: 'UNO',
    boardSize: 0,
    player1Name: p1.name,
    player1ObjectId: 'uno-red',
    player1Score: p1.score,
    player2Name: p2.name,
    player2ObjectId: 'uno-blue',
    player2Score: p2.score,
    kingName: winner.name,
    totalRoundsPlayed: 1,
    playersSummary: match.players.map((mp, idx) => ({
      name: mp.name,
      score: mp.score,
      objectId: idx === 0 ? 'uno-red' : 'uno-blue',
      isBot: mp.isBot,
    })),
  };
  saveMatchHistory(entry);
  broadcastHistory();
  broadcastMatch(match);
}

function isValidUnoColor(val: unknown): val is UnoColor {
  return val === 'red' || val === 'yellow' || val === 'green' || val === 'blue';
}

function applyUnoPickColor(
  match: MatchRoom,
  playerId: string,
  color: UnoColor,
): string | null {
  if (match.selectedGame !== 'uno' || match.phase !== 'PLAYING') return 'Permainan tidak aktif.';
  const state = serverUnoStates.get(match.id);
  if (!state) return 'Status UNO tidak ditemukan.';
  if (state.awaitingColorChoiceBy !== playerId) return 'Tidak sedang memilih warna awal.';

  const actor = match.players.find((p) => p.id === playerId);
  state.activeColor = color;
  state.awaitingColorChoiceBy = null;
  state.lastAction = {
    playerId,
    playerName: actor?.name || 'Pemain',
    type: 'start_color',
    chosenColor: color,
  };

  broadcastMatch(match);
  if (match.turnPlayerId === BOT_PLAYER_ID) {
    scheduleBotUnoMove(match.id);
  }
  return null;
}

function applyUnoPlayCard(
  match: MatchRoom,
  playerId: string,
  cardId: string,
  chosenColor?: UnoColor,
): string | null {
  if (match.selectedGame !== 'uno' || match.phase !== 'PLAYING') {
    return 'Permainan tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) {
    return 'Bukan giliranmu.';
  }
  const state = serverUnoStates.get(match.id);
  if (!state) return 'Status UNO tidak ditemukan.';
  if (state.awaitingColorChoiceBy) {
    return 'Pilih warna awal terlebih dahulu.';
  }
  if (state.pendingWd4) {
    return 'Selesaikan aksi +4 terlebih dahulu.';
  }

  const hand = state.hands[playerId] || [];
  let card: UnoCard | undefined;
  if (state.pendingDrawnCard) {
    if (state.pendingDrawnCard.playerId !== playerId || state.pendingDrawnCard.card.id !== cardId) {
      return 'Kamu hanya bisa memainkan kartu yang baru saja diambil atau tekan Lewati.';
    }
    card = hand.find((c) => c.id === cardId);
  } else {
    card = hand.find((c) => c.id === cardId);
  }
  if (!card) return 'Kartu tidak ditemukan di tangan.';

  const discardTop = state.discardPile[state.discardPile.length - 1];
  if (!isUnoCardPlayable(card, discardTop, state.activeColor)) {
    return 'Kartu tidak cocok dengan warna, angka, atau simbol meja.';
  }

  if (card.color === 'wild' && !isValidUnoColor(chosenColor)) {
    return 'Pilih warna aktif untuk kartu Wild.';
  }

  const actor = match.players.find((p) => p.id === playerId)!;
  const nextInOrder = getNextPlayerInMatch(match, playerId, state.playDirection, 1);
  const previousColor = state.activeColor;
  const wasIllegalBluff =
    card.value === 'wild4'
      ? hasMatchingUnoColor(hand, previousColor, card.id)
      : false;

  state.pendingDrawnCard = null;
  state.unoVulnerablePlayerId = null;
  state.hands[playerId] = hand.filter((c) => c.id !== card.id);
  state.discardPile.push(card);

  const remaining = state.hands[playerId];
  if (remaining.length > 1) {
    state.unoCalledBy.delete(playerId);
  } else if (remaining.length === 1) {
    if (!state.unoCalledBy.has(playerId)) {
      state.unoVulnerablePlayerId = playerId;
    }
  } else {
    state.unoCalledBy.delete(playerId);
  }

  state.activeColor = card.color === 'wild' ? chosenColor! : card.color;
  state.lastAction = {
    playerId,
    playerName: actor.name,
    type: 'play',
    card,
    chosenColor: card.color === 'wild' ? chosenColor : undefined,
  };

  if (card.value === 'wild4') {
    state.pendingWd4 = {
      playedById: playerId,
      targetId: nextInOrder.id,
      previousColor,
      wasIllegalBluff,
    };
    match.turnPlayerId = nextInOrder.id;
    broadcastMatch(match);
    if (nextInOrder.isBot) {
      scheduleBotUnoMove(match.id);
    }
    return null;
  }

  if (card.value === 'draw2') {
    const drawn = drawUnoCards(state, 2);
    state.hands[nextInOrder.id].push(...drawn);
    state.unoCalledBy.delete(nextInOrder.id);
    if (state.unoVulnerablePlayerId === nextInOrder.id) {
      state.unoVulnerablePlayerId = null;
    }
  }

  if (remaining.length === 0) {
    finishUnoGame(match, state, playerId);
    return null;
  }

  const isTwoPlayers = match.players.length === 2;
  let nextTurnPlayer: MatchPlayerState;
  if (isTwoPlayers) {
    // Official 2-player UNO rule: Reverse acts identically to Skip, Draw2 also skips opponent
    if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2') {
      nextTurnPlayer = actor;
    } else {
      nextTurnPlayer = nextInOrder;
    }
  } else {
    if (card.value === 'reverse') {
      state.playDirection = (state.playDirection * -1) as 1 | -1;
      nextTurnPlayer = getNextPlayerInMatch(match, playerId, state.playDirection, 1);
    } else if (card.value === 'skip' || card.value === 'draw2') {
      nextTurnPlayer = getNextPlayerInMatch(match, playerId, state.playDirection, 2);
    } else {
      nextTurnPlayer = nextInOrder;
    }
  }

  match.turnPlayerId = nextTurnPlayer.id;

  broadcastMatch(match);
  if (nextTurnPlayer.isBot) {
    scheduleBotUnoMove(match.id);
  }
  return null;
}

function applyUnoDrawCard(match: MatchRoom, playerId: string): string | null {
  if (match.selectedGame !== 'uno' || match.phase !== 'PLAYING') {
    return 'Permainan tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) return 'Bukan giliranmu.';
  const state = serverUnoStates.get(match.id);
  if (!state) return 'Status UNO tidak ditemukan.';
  if (state.awaitingColorChoiceBy) return 'Pilih warna awal terlebih dahulu.';
  if (state.pendingWd4) return 'Selesaikan aksi +4 terlebih dahulu.';
  if (state.pendingDrawnCard) return 'Mainkan kartu yang diambil atau tekan Lewati.';

  const actor = match.players.find((p) => p.id === playerId)!;
  const nextPlayer = getNextPlayerInMatch(match, playerId, state.playDirection, 1);

  state.unoVulnerablePlayerId = null;
  const drawn = drawUnoCards(state, 1);
  if (drawn.length === 0) {
    state.lastAction = {
      playerId,
      playerName: actor.name,
      type: 'pass',
    };
    match.turnPlayerId = nextPlayer.id;
    broadcastMatch(match);
    if (nextPlayer.isBot) scheduleBotUnoMove(match.id);
    return null;
  }

  const card = drawn[0];
  state.hands[playerId].push(card);
  state.unoCalledBy.delete(playerId);
  state.lastAction = {
    playerId,
    playerName: actor.name,
    type: 'draw',
  };

  const discardTop = state.discardPile[state.discardPile.length - 1];
  if (isUnoCardPlayable(card, discardTop, state.activeColor)) {
    state.pendingDrawnCard = { playerId, card };
    match.turnPlayerId = playerId;
  } else {
    match.turnPlayerId = nextPlayer.id;
  }

  broadcastMatch(match);
  if (match.turnPlayerId === BOT_PLAYER_ID) {
    scheduleBotUnoMove(match.id);
  }
  return null;
}

function applyUnoPassTurn(match: MatchRoom, playerId: string): string | null {
  if (match.selectedGame !== 'uno' || match.phase !== 'PLAYING') {
    return 'Permainan tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) return 'Bukan giliranmu.';
  const state = serverUnoStates.get(match.id);
  if (!state) return 'Status UNO tidak ditemukan.';
  if (!state.pendingDrawnCard || state.pendingDrawnCard.playerId !== playerId) {
    return 'Kamu harus mengambil 1 kartu dulu sebelum lewat.';
  }

  const actor = match.players.find((p) => p.id === playerId)!;
  const nextPlayer = getNextPlayerInMatch(match, playerId, state.playDirection, 1);

  state.pendingDrawnCard = null;
  state.lastAction = {
    playerId,
    playerName: actor.name,
    type: 'pass',
  };
  match.turnPlayerId = nextPlayer.id;

  broadcastMatch(match);
  if (nextPlayer.isBot) {
    scheduleBotUnoMove(match.id);
  }
  return null;
}

function applyUnoShout(match: MatchRoom, playerId: string): string | null {
  if (match.selectedGame !== 'uno' || match.phase !== 'PLAYING') {
    return 'Permainan tidak aktif.';
  }
  const state = serverUnoStates.get(match.id);
  if (!state) return 'Status UNO tidak ditemukan.';
  const hand = state.hands[playerId] || [];
  if (hand.length > 2) {
    return 'UNO! hanya bisa ditekan saat tersisa 2 atau 1 kartu.';
  }

  const actor = match.players.find((p) => p.id === playerId)!;
  state.unoCalledBy.add(playerId);
  if (state.unoVulnerablePlayerId === playerId) {
    state.unoVulnerablePlayerId = null;
  }
  state.lastAction = {
    playerId,
    playerName: actor.name,
    type: 'uno',
  };
  broadcastMatch(match);
  return null;
}

function applyUnoCatch(match: MatchRoom, playerId: string): string | null {
  if (match.selectedGame !== 'uno' || match.phase !== 'PLAYING') {
    return 'Permainan tidak aktif.';
  }
  const state = serverUnoStates.get(match.id);
  if (!state) return 'Status UNO tidak ditemukan.';
  const vulnerableTarget = match.players.find(
    (p) => p.id !== playerId && p.id === state.unoVulnerablePlayerId,
  );
  if (!vulnerableTarget) {
    return 'Lawan sudah aman atau tidak dalam status lupa UNO.';
  }

  const actor = match.players.find((p) => p.id === playerId)!;
  const penalty = drawUnoCards(state, 2);
  state.hands[vulnerableTarget.id].push(...penalty);
  state.unoVulnerablePlayerId = null;
  state.unoCalledBy.delete(vulnerableTarget.id);
  state.lastAction = {
    playerId,
    playerName: actor.name,
    type: 'catch',
  };
  broadcastMatch(match);
  return null;
}

function applyUnoRespondWd4(
  match: MatchRoom,
  playerId: string,
  choice: 'accept' | 'challenge',
): string | null {
  if (match.selectedGame !== 'uno' || match.phase !== 'PLAYING') {
    return 'Permainan tidak aktif.';
  }
  const state = serverUnoStates.get(match.id);
  if (!state || !state.pendingWd4) return 'Tidak ada tantangan +4 aktif.';
  if (state.pendingWd4.targetId !== playerId) return 'Bukan target kartu +4.';

  const actor = match.players.find((p) => p.id === playerId)!;
  const { playedById, wasIllegalBluff } = state.pendingWd4;
  state.pendingWd4 = null;

  const nextAfterTarget =
    match.players.length === 2
      ? playedById
      : getNextPlayerInMatch(match, playerId, state.playDirection, 1).id;

  if (choice === 'accept') {
    const drawn = drawUnoCards(state, 4);
    state.hands[playerId].push(...drawn);
    state.unoCalledBy.delete(playerId);
    if ((state.hands[playedById] || []).length === 0) {
      finishUnoGame(match, state, playedById);
      return null;
    }
    state.lastAction = {
      playerId,
      playerName: actor.name,
      type: 'wd4_accept',
    };
    match.turnPlayerId = nextAfterTarget;
  } else if (wasIllegalBluff) {
    const drawn = drawUnoCards(state, 4);
    state.hands[playedById].push(...drawn);
    state.unoCalledBy.delete(playedById);
    if (state.unoVulnerablePlayerId === playedById) {
      state.unoVulnerablePlayerId = null;
    }
    state.lastAction = {
      playerId,
      playerName: actor.name,
      type: 'wd4_challenge_win',
    };
    match.turnPlayerId = playerId;
  } else {
    const drawn = drawUnoCards(state, 6);
    state.hands[playerId].push(...drawn);
    state.unoCalledBy.delete(playerId);
    if ((state.hands[playedById] || []).length === 0) {
      finishUnoGame(match, state, playedById);
      return null;
    }
    state.lastAction = {
      playerId,
      playerName: actor.name,
      type: 'wd4_challenge_lose',
    };
    match.turnPlayerId = nextAfterTarget;
  }

  broadcastMatch(match);
  if (match.turnPlayerId === BOT_PLAYER_ID) {
    scheduleBotUnoMove(match.id);
  }
  return null;
}

function scheduleBotUnoMove(matchId: string): void {
  clearBotTimer(matchId);
  const timer = setTimeout(() => {
    botTimers.delete(matchId);
    const match = matches.get(matchId);
    if (!match || match.selectedGame !== 'uno' || match.phase !== 'PLAYING') {
      return;
    }
    const state = serverUnoStates.get(matchId);
    if (!state) return;

    const botHand = state.hands[BOT_PLAYER_ID] || [];

    if (state.awaitingColorChoiceBy === BOT_PLAYER_ID) {
      applyUnoPickColor(match, BOT_PLAYER_ID, chooseBestUnoColor(botHand));
      return;
    }

    if (state.pendingWd4 && state.pendingWd4.targetId === BOT_PLAYER_ID) {
      const choice = Math.random() < 0.35 ? 'challenge' : 'accept';
      applyUnoRespondWd4(match, BOT_PLAYER_ID, choice);
      return;
    }

    if (match.turnPlayerId !== BOT_PLAYER_ID) return;

    // Catch forgetful player (~60% chance) before acting
    if (
      state.unoVulnerablePlayerId &&
      state.unoVulnerablePlayerId !== BOT_PLAYER_ID &&
      Math.random() < 0.6
    ) {
      applyUnoCatch(match, BOT_PLAYER_ID);
    }

    // Play or pass drawn card if pending
    if (state.pendingDrawnCard && state.pendingDrawnCard.playerId === BOT_PLAYER_ID) {
      const drawn = state.pendingDrawnCard.card;
      const remaining = botHand.filter((c) => c.id !== drawn.id);
      if (remaining.length === 1 && Math.random() < 0.8) {
        state.unoCalledBy.add(BOT_PLAYER_ID);
      }
      applyUnoPlayCard(
        match,
        BOT_PLAYER_ID,
        drawn.id,
        drawn.color === 'wild' ? chooseBestUnoColor(remaining) : undefined,
      );
      return;
    }

    const discardTop = state.discardPile[state.discardPile.length - 1];
    const move = chooseBotUnoCard(botHand, discardTop, state.activeColor);
    if (!move) {
      applyUnoDrawCard(match, BOT_PLAYER_ID);
      return;
    }

    // Bot remembers UNO ~80% of the time when dropping from 2 -> 1 card
    if (botHand.length === 2 && Math.random() < 0.8) {
      state.unoCalledBy.add(BOT_PLAYER_ID);
    }
    applyUnoPlayCard(match, BOT_PLAYER_ID, move.card.id, move.chosenColor);
  }, 750);
  botTimers.set(matchId, timer);
}

function initDominoSetupState(match: MatchRoom): void {
  const hands: Record<string, DominoTile[]> = {};
  for (const mp of match.players) {
    hands[mp.id] = [];
    mp.score = 0;
  }
  serverDominoStates.set(match.id, {
    mode: 'draw',
    difficulty: 'medium',
    targetScore: 100,
    deck: [],
    boardChain: [],
    leftEnd: null,
    rightEnd: null,
    hands,
    passStreak: 0,
    lastAction: null,
    scoreBreakdown: null,
  });
  match.phase = 'SETUP';
  match.currentRound = 1;
  match.maxRounds = 3;
  match.kingId = null;
  match.turnPlayerId = match.players[0].id;
  match.pieces = [];
  match.lastMove = null;
}

function startDominoRound(match: MatchRoom): void {
  const state = serverDominoStates.get(match.id);
  if (!state) return;
  const tiles = shuffleDominoTiles(createDominoSet());
  const hands: Record<string, DominoTile[]> = {};
  for (const mp of match.players) {
    hands[mp.id] = tiles.splice(0, 7);
  }
  state.deck = tiles;
  state.boardChain = [];
  state.leftEnd = null;
  state.rightEnd = null;
  state.hands = hands;
  state.passStreak = 0;
  state.lastAction = null;
  state.scoreBreakdown = null;

  match.phase = 'PLAYING';
  const starterIdx = (match.currentRound - 1) % match.players.length;
  match.turnPlayerId = match.players[starterIdx].id;
}

function finishDominoRound(
  match: MatchRoom,
  state: ServerDominoState,
  winnerId: string,
  _reason: 'empty_hand' | 'locked',
): void {
  clearBotTimer(match.id);
  const winner = match.players.find((p) => p.id === winnerId) || match.players[0];
  const opponents = match.players.filter((p) => p.id !== winner.id);
  const primaryLoser = opponents[0] || match.players[1] || winner;

  const opponentsBreakdown = opponents.map((opp) => {
    const remainingTiles = state.hands[opp.id] || [];
    return {
      id: opp.id,
      name: opp.name,
      remainingTiles,
      pipSum: getHandPipSum(remainingTiles),
    };
  });

  const totalPipSum = opponentsBreakdown.reduce((sum, item) => sum + item.pipSum, 0);
  const allLoserTiles = opponentsBreakdown.flatMap((item) => item.remainingTiles);

  winner.score += totalPipSum;
  state.scoreBreakdown = {
    winnerId: winner.id,
    winnerName: winner.name,
    loserId: primaryLoser.id,
    loserName: opponents.map((o) => o.name).join(', '),
    loserRemainingTiles: allLoserTiles,
    pipSum: totalPipSum,
    totalPointsAwarded: totalPipSum,
    opponentsBreakdown,
  };

  if (winner.score >= state.targetScore) {
    match.kingId = winner.id;
    match.phase = 'MATCH_OVER';

    const [p1, p2] = match.players;
    const entry: MatchHistoryEntry = {
      id: crypto.randomUUID(),
      playedAt: new Date().toISOString(),
      gameName: 'Domino',
      boardSize: 0,
      player1Name: p1.name,
      player1ObjectId: 'domino-tile',
      player1Score: p1.score,
      player2Name: p2.name,
      player2ObjectId: 'domino-tile',
      player2Score: p2.score,
      kingName: winner.name,
      totalRoundsPlayed: match.currentRound,
      playersSummary: match.players.map((mp) => ({
        name: mp.name,
        score: mp.score,
        objectId: 'domino-tile',
        isBot: mp.isBot,
      })),
    };
    saveMatchHistory(entry);
    broadcastHistory();
  } else {
    match.phase = 'ROUND_OVER';
  }

  broadcastMatch(match);
}

function applyDominoPlay(
  match: MatchRoom,
  playerId: string,
  tileId: string,
  side: 'left' | 'right',
): string | null {
  if (match.selectedGame !== 'domino' || match.phase !== 'PLAYING') {
    return 'Permainan sedang tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) return 'Bukan giliranmu.';
  const state = serverDominoStates.get(match.id);
  if (!state) return 'Status Domino tidak ditemukan.';

  const hand = state.hands[playerId] || [];
  const tileIdx = hand.findIndex((t) => t.id === tileId);
  if (tileIdx === -1) return 'Ubin tidak ada di tanganmu.';
  const tile = hand[tileIdx];

  const res = getPlayableMovesForTile(tile, state.leftEnd, state.rightEnd);
  if (!res.canPlay) return 'Ubin ini tidak dapat dimainkan di ujung meja.';

  if (side === 'left' && !res.canLeft) return 'Tidak dapat dimainkan di ujung kiri.';
  if (side === 'right' && !res.canRight) return 'Tidak dapat dimainkan di ujung kanan.';

  const actor = match.players.find((p) => p.id === playerId)!;
  const nextPlayer = getNextPlayerInMatch(match, playerId, 1, 1);

  hand.splice(tileIdx, 1);

  if (state.leftEnd === null && state.rightEnd === null) {
    state.boardChain.push({
      tile,
      leftVal: tile.left,
      rightVal: tile.right,
      flipped: false,
      playerId,
    });
    state.leftEnd = tile.left;
    state.rightEnd = tile.right;
  } else if (side === 'left') {
    const flipped = res.flippedLeft;
    const newLeftVal = flipped ? tile.right : tile.left;
    state.boardChain.unshift({
      tile,
      leftVal: newLeftVal,
      rightVal: state.leftEnd ?? 0,
      flipped,
      playerId,
    });
    state.leftEnd = newLeftVal;
  } else {
    const flipped = res.flippedRight;
    const newRightVal = flipped ? tile.left : tile.right;
    state.boardChain.push({
      tile,
      leftVal: state.rightEnd ?? 0,
      rightVal: newRightVal,
      flipped,
      playerId,
    });
    state.rightEnd = newRightVal;
  }

  state.passStreak = 0;
  state.lastAction = {
    playerId,
    playerName: actor.name,
    type: 'play',
    tile,
    side,
  };

  if (hand.length === 0) {
    finishDominoRound(match, state, playerId, 'empty_hand');
    return null;
  }

  match.turnPlayerId = nextPlayer.id;
  broadcastMatch(match);
  if (nextPlayer.isBot) {
    scheduleBotDominoMove(match.id);
  }
  return null;
}

function getLockedDominoWinnerId(match: MatchRoom, state: ServerDominoState): string {
  let bestPlayer = match.players[0];
  let bestSum = Infinity;
  for (const mp of match.players) {
    const sum = getHandPipSum(state.hands[mp.id] || []);
    if (sum < bestSum) {
      bestSum = sum;
      bestPlayer = mp;
    }
  }
  return bestPlayer.id;
}

function applyDominoDraw(match: MatchRoom, playerId: string): string | null {
  if (match.selectedGame !== 'domino' || match.phase !== 'PLAYING') {
    return 'Permainan sedang tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) return 'Bukan giliranmu.';
  const state = serverDominoStates.get(match.id);
  if (!state) return 'Status Domino tidak ditemukan.';
  if (state.mode !== 'draw') return 'Mode ini tidak mengizinkan pengambilan ubin.';

  const hand = state.hands[playerId] || [];
  const playable = getPlayableHandMoves(hand, state.leftEnd, state.rightEnd);
  if (playable.length > 0) return 'Kamu masih punya ubin yang bisa dimainkan.';
  if (state.deck.length === 0) return 'Boneyard sudah habis.';

  const actor = match.players.find((p) => p.id === playerId)!;
  const drawn = state.deck.shift()!;
  hand.push(drawn);

  state.lastAction = {
    playerId,
    playerName: actor.name,
    type: 'draw',
  };

  const newPlayable = getPlayableHandMoves(hand, state.leftEnd, state.rightEnd);
  if (newPlayable.length === 0 && state.deck.length === 0) {
    const nextPlayer = getNextPlayerInMatch(match, playerId, 1, 1);
    match.turnPlayerId = nextPlayer.id;
    state.passStreak += 1;
    if (state.passStreak >= match.players.length) {
      const roundWinnerId = getLockedDominoWinnerId(match, state);
      finishDominoRound(match, state, roundWinnerId, 'locked');
      return null;
    }
  }

  broadcastMatch(match);
  if (match.turnPlayerId === BOT_PLAYER_ID) {
    scheduleBotDominoMove(match.id);
  }
  return null;
}

function applyDominoPass(match: MatchRoom, playerId: string): string | null {
  if (match.selectedGame !== 'domino' || match.phase !== 'PLAYING') {
    return 'Permainan sedang tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) return 'Bukan giliranmu.';
  const state = serverDominoStates.get(match.id);
  if (!state) return 'Status Domino tidak ditemukan.';

  const hand = state.hands[playerId] || [];
  const playable = getPlayableHandMoves(hand, state.leftEnd, state.rightEnd);
  if (playable.length > 0 && (state.mode !== 'draw' || state.deck.length === 0)) {
    return 'Kamu masih punya ubin yang bisa dimainkan.';
  }

  const actor = match.players.find((p) => p.id === playerId)!;
  const nextPlayer = getNextPlayerInMatch(match, playerId, 1, 1);

  state.passStreak += 1;
  state.lastAction = {
    playerId,
    playerName: actor.name,
    type: 'pass',
  };

  if (state.passStreak >= match.players.length) {
    const roundWinnerId = getLockedDominoWinnerId(match, state);
    finishDominoRound(match, state, roundWinnerId, 'locked');
    return null;
  }

  match.turnPlayerId = nextPlayer.id;
  broadcastMatch(match);
  if (nextPlayer.isBot) {
    scheduleBotDominoMove(match.id);
  }
  return null;
}

function scheduleBotDominoMove(matchId: string): void {
  clearBotTimer(matchId);
  const timer = setTimeout(() => {
    botTimers.delete(matchId);
    const match = matches.get(matchId);
    if (!match || match.selectedGame !== 'domino' || match.phase !== 'PLAYING') return;
    const state = serverDominoStates.get(matchId);
    if (!state || match.turnPlayerId !== BOT_PLAYER_ID) return;

    const botHand = state.hands[BOT_PLAYER_ID] || [];
    const playable = getPlayableHandMoves(botHand, state.leftEnd, state.rightEnd);

    if (playable.length > 0) {
      const move = chooseBotDominoMove(botHand, state.leftEnd, state.rightEnd, state.difficulty);
      if (move) {
        applyDominoPlay(match, BOT_PLAYER_ID, move.tileId, move.side);
      }
    } else if (state.mode === 'draw' && state.deck.length > 0) {
      applyDominoDraw(match, BOT_PLAYER_ID);
      setTimeout(() => scheduleBotDominoMove(matchId), 400);
    } else {
      applyDominoPass(match, BOT_PLAYER_ID);
    }
  }, 750);
  botTimers.set(matchId, timer);
}

// ==========================================
// Halal Card LUDO 3D Logic
// ==========================================

function buildLudoPlayersFromColors(
  matchPlayers: MatchPlayerState[],
  selectedColors: Record<string, LudoColorId>,
): LudoPlayerState[] {
  const defaults = getDefaultLudoColors(matchPlayers.length);
  const used = new Set<LudoColorId>();
  return matchPlayers.map((mp, idx) => {
    let color = selectedColors[mp.id] || defaults[idx % defaults.length];
    if (used.has(color)) {
      color =
        LUDO_COLORS.find((c) => !used.has(c)) || defaults[idx % defaults.length];
    }
    used.add(color);
    selectedColors[mp.id] = color;
    return {
      id: mp.id,
      name: mp.name,
      isBot: Boolean(mp.isBot),
      color,
      tokens: [0, 1, 2, 3].map((tokenIndex) => ({
        id: `${mp.id}-tok-${tokenIndex}`,
        tokenIndex,
        color,
        progress: -1,
      })),
      finishedCount: 0,
      captures: 0,
    };
  });
}

function initLudoSetupState(
  match: MatchRoom,
  prevColors?: Record<string, LudoColorId>,
  prevDifficulty: LudoDifficulty = 'medium',
): void {
  const selectedColors: Record<string, LudoColorId> = { ...(prevColors || {}) };
  const ludoPlayers = buildLudoPlayersFromColors(match.players, selectedColors);
  serverLudoStates.set(match.id, {
    players: ludoPlayers,
    selectedColors,
    phaseStep: 'draw',
    secretValues: generateFourRandomCardValues(),
    visualPositions: [0, 1, 2, 3],
    flippedSlot: null,
    drawnValue: null,
    movableTokenIndices: [],
    consecutiveSixes: 0,
    shuffleNonce: 0,
    difficulty: prevDifficulty,
    lastAction: null,
    winnerId: null,
  });
  match.phase = 'SETUP';
  match.currentRound = 1;
  match.maxRounds = 3;
  for (const mp of match.players) mp.score = 0;
  match.kingId = null;
  match.turnPlayerId = match.players[0].id;
}

function startLudoMatch(match: MatchRoom): void {
  const prev = serverLudoStates.get(match.id);
  const selectedColors: Record<string, LudoColorId> = {
    ...(prev?.selectedColors || {}),
  };
  const ludoPlayers = buildLudoPlayersFromColors(match.players, selectedColors);
  serverLudoStates.set(match.id, {
    players: ludoPlayers,
    selectedColors,
    phaseStep: 'draw',
    secretValues: generateFourRandomCardValues(),
    visualPositions: shuffleVisualPositions([0, 1, 2, 3]),
    flippedSlot: null,
    drawnValue: null,
    movableTokenIndices: [],
    consecutiveSixes: 0,
    shuffleNonce: 1,
    difficulty: prev?.difficulty || 'medium',
    lastAction: null,
    winnerId: null,
  });
  match.phase = 'PLAYING';
  for (const mp of match.players) mp.score = 0;
  match.kingId = null;
  match.turnPlayerId = match.players[0].id;
}

function reshuffleLudoCards(state: ServerLudoState): void {
  state.secretValues = generateFourRandomCardValues();
  state.visualPositions = shuffleVisualPositions(state.visualPositions);
  state.flippedSlot = null;
  state.drawnValue = null;
  state.movableTokenIndices = [];
  state.phaseStep = 'draw';
  state.shuffleNonce += 1;
}

function finishLudoGame(
  match: MatchRoom,
  state: ServerLudoState,
  winner: LudoPlayerState,
): void {
  clearBotTimer(match.id);
  clearLudoTurnTimer(match.id);
  state.winnerId = winner.id;
  state.lastAction = {
    playerId: winner.id,
    playerName: winner.name,
    type: 'win',
  };
  match.kingId = winner.id;
  match.phase = 'MATCH_OVER';

  for (const mp of match.players) {
    const lp = state.players.find((p) => p.id === mp.id);
    mp.score = lp?.finishedCount || 0;
  }

  const [p1, p2] = match.players;
  const p1Color = state.players.find((p) => p.id === p1.id)?.color || 'red';
  const p2Color = state.players.find((p) => p.id === p2.id)?.color || 'yellow';

  const entry: MatchHistoryEntry = {
    id: crypto.randomUUID(),
    playedAt: new Date().toISOString(),
    gameName: 'Ludo 3D',
    boardSize: 0,
    player1Name: p1.name,
    player1ObjectId: `ludo-${p1Color}`,
    player1Score: p1.score,
    player2Name: p2.name,
    player2ObjectId: `ludo-${p2Color}`,
    player2Score: p2.score,
    kingName: winner.name,
    totalRoundsPlayed: 1,
    playersSummary: match.players.map((mp) => {
      const lp = state.players.find((p) => p.id === mp.id);
      return {
        name: mp.name,
        score: lp?.finishedCount || 0,
        objectId: `ludo-${lp?.color || 'red'}`,
        isBot: mp.isBot,
      };
    }),
  };
  saveMatchHistory(entry);
  broadcastHistory();
  broadcastMatch(match);
}

function applyLudoPickCard(
  match: MatchRoom,
  playerId: string,
  slotIndex: number,
): string | null {
  if (match.selectedGame !== 'ludo' || match.phase !== 'PLAYING') {
    return 'Permainan sedang tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) return 'Belum giliranmu.';
  const state = serverLudoStates.get(match.id);
  if (!state) return 'Data Ludo tidak ditemukan.';
  if (state.phaseStep !== 'draw') return 'Pilih bidakmu untuk melangkah.';
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex > 3) {
    return 'Kartu tidak valid.';
  }

  const activePlayer = state.players.find((p) => p.id === playerId);
  if (!activePlayer) return 'Pemain tidak ditemukan.';

  const value = state.secretValues[slotIndex] ?? 1;
  state.flippedSlot = slotIndex;
  state.drawnValue = value;

  // Classic rule: 3 consecutive 6s forfeit turn
  if (value === 6 && state.consecutiveSixes >= 2) {
    state.consecutiveSixes = 0;
    state.movableTokenIndices = [];
    state.lastAction = {
      playerId,
      playerName: activePlayer.name,
      type: 'three_sixes',
      cardValue: value,
    };
    broadcastMatch(match);

    clearLudoTurnTimer(match.id);
    const timer = setTimeout(() => {
      ludoTurnTimers.delete(match.id);
      const currMatch = matches.get(match.id);
      const currState = serverLudoStates.get(match.id);
      if (
        !currMatch ||
        !currState ||
        currMatch.selectedGame !== 'ludo' ||
        currMatch.phase !== 'PLAYING'
      ) {
        return;
      }
      reshuffleLudoCards(currState);
      const nextP = getNextPlayerInMatch(currMatch, playerId, 1, 1);
      currMatch.turnPlayerId = nextP.id;
      broadcastMatch(currMatch);
      if (nextP.isBot) scheduleBotLudoMove(currMatch.id);
    }, 950);
    ludoTurnTimers.set(match.id, timer);
    return null;
  }

  const movable = getMovableTokenIndices(activePlayer, value);
  if (movable.length === 0) {
    state.consecutiveSixes = 0;
    state.movableTokenIndices = [];
    state.lastAction = {
      playerId,
      playerName: activePlayer.name,
      type: 'no_moves',
      cardValue: value,
    };
    broadcastMatch(match);

    clearLudoTurnTimer(match.id);
    const timer = setTimeout(() => {
      ludoTurnTimers.delete(match.id);
      const currMatch = matches.get(match.id);
      const currState = serverLudoStates.get(match.id);
      if (
        !currMatch ||
        !currState ||
        currMatch.selectedGame !== 'ludo' ||
        currMatch.phase !== 'PLAYING'
      ) {
        return;
      }
      reshuffleLudoCards(currState);
      const nextP = getNextPlayerInMatch(currMatch, playerId, 1, 1);
      currMatch.turnPlayerId = nextP.id;
      broadcastMatch(currMatch);
      if (nextP.isBot) scheduleBotLudoMove(currMatch.id);
    }, 850);
    ludoTurnTimers.set(match.id, timer);
    return null;
  }

  state.phaseStep = 'move';
  state.movableTokenIndices = movable;
  state.lastAction = {
    playerId,
    playerName: activePlayer.name,
    type: 'draw',
    cardValue: value,
  };
  broadcastMatch(match);

  const onlyOneOnBoard =
    movable.length === 1 && activePlayer.tokens[movable[0]].progress >= 0;

  if (onlyOneOnBoard) {
    clearLudoTurnTimer(match.id);
    const singleTokenIdx = movable[0];
    const timer = setTimeout(() => {
      ludoTurnTimers.delete(match.id);
      const currMatch = matches.get(match.id);
      const currState = serverLudoStates.get(match.id);
      if (
        !currMatch ||
        !currState ||
        currMatch.selectedGame !== 'ludo' ||
        currMatch.phase !== 'PLAYING' ||
        currMatch.turnPlayerId !== playerId ||
        currState.phaseStep !== 'move'
      ) {
        return;
      }
      applyLudoMoveToken(currMatch, playerId, singleTokenIdx);
    }, 520);
    ludoTurnTimers.set(match.id, timer);
  } else if (activePlayer.isBot) {
    scheduleBotLudoMove(match.id);
  }
  return null;
}

function applyLudoMoveToken(
  match: MatchRoom,
  playerId: string,
  tokenIndex: number,
): string | null {
  if (match.selectedGame !== 'ludo' || match.phase !== 'PLAYING') {
    return 'Permainan sedang tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) return 'Belum giliranmu.';
  const state = serverLudoStates.get(match.id);
  if (!state) return 'Data Ludo tidak ditemukan.';
  if (state.phaseStep !== 'move' || state.drawnValue === null) {
    return 'Buka 1 kartu terlebih dahulu.';
  }
  if (!state.movableTokenIndices.includes(tokenIndex)) {
    return 'Bidak ini tidak dapat digerakkan dengan angka kartu ini.';
  }

  const activePlayer = state.players.find((p) => p.id === playerId);
  if (!activePlayer) return 'Pemain tidak ditemukan.';

  const tok = activePlayer.tokens[tokenIndex];
  const cardValue = state.drawnValue;

  if (tok.progress === -1) {
    tok.progress = 0;
  } else {
    tok.progress += cardValue;
  }

  const reachedHome = tok.progress === 56;
  const capturedNames: string[] = [];

  if (tok.progress >= 0 && tok.progress <= 50) {
    const targetGlobal = getGlobalTrackIndex(activePlayer.color, tok.progress);
    if (targetGlobal !== null && !isSafeGlobalTrackIndex(targetGlobal)) {
      for (const opp of state.players) {
        if (opp.id === activePlayer.id) continue;
        for (const oppTok of opp.tokens) {
          const oppGlobal = getGlobalTrackIndex(opp.color, oppTok.progress);
          if (oppGlobal === targetGlobal) {
            oppTok.progress = -1;
            activePlayer.captures += 1;
            if (!capturedNames.includes(opp.name)) {
              capturedNames.push(opp.name);
            }
          }
        }
      }
    }
  }

  activePlayer.finishedCount = activePlayer.tokens.filter(
    (t) => t.progress === 56,
  ).length;
  const matchP = match.players.find((p) => p.id === playerId);
  if (matchP) matchP.score = activePlayer.finishedCount;

  if (activePlayer.finishedCount >= 4) {
    finishLudoGame(match, state, activePlayer);
    return null;
  }

  const bonusTurn =
    cardValue === 6 || capturedNames.length > 0 || reachedHome;
  state.consecutiveSixes = cardValue === 6 ? state.consecutiveSixes + 1 : 0;
  if (!bonusTurn) {
    state.consecutiveSixes = 0;
  }

  state.lastAction = {
    playerId,
    playerName: activePlayer.name,
    type: 'move',
    cardValue,
    capturedNames: capturedNames.length > 0 ? capturedNames : undefined,
    reachedHome,
    bonusTurn,
  };

  // Reshuffle & randomize card values and visual positions back face-down after playing!
  reshuffleLudoCards(state);

  if (!bonusTurn) {
    const nextP = getNextPlayerInMatch(match, playerId, 1, 1);
    match.turnPlayerId = nextP.id;
  }

  broadcastMatch(match);
  const nextTurnPlayer = match.players.find((p) => p.id === match.turnPlayerId);
  if (nextTurnPlayer?.isBot) {
    scheduleBotLudoMove(match.id);
  }
  return null;
}

function scheduleBotLudoMove(matchId: string): void {
  clearBotTimer(matchId);
  const timer = setTimeout(() => {
    botTimers.delete(matchId);
    const match = matches.get(matchId);
    if (
      !match ||
      match.selectedGame !== 'ludo' ||
      match.phase !== 'PLAYING' ||
      match.turnPlayerId !== BOT_PLAYER_ID
    ) {
      return;
    }
    const state = serverLudoStates.get(matchId);
    if (!state) return;

    if (state.phaseStep === 'draw') {
      const randomSlot = Math.floor(Math.random() * 4);
      applyLudoPickCard(match, BOT_PLAYER_ID, randomSlot);
    } else if (state.phaseStep === 'move' && state.drawnValue !== null) {
      const botPlayer = state.players.find((p) => p.id === BOT_PLAYER_ID);
      if (!botPlayer) return;
      const chosenIdx = chooseBotLudoToken(
        botPlayer,
        state.players,
        state.drawnValue,
        state.difficulty,
      );
      if (chosenIdx !== null) {
        applyLudoMoveToken(match, BOT_PLAYER_ID, chosenIdx);
      }
    }
  }, 700);
  botTimers.set(matchId, timer);
}

function getLiveCompetitionsList(): LiveCompetitionEntry[] {
  const list: LiveCompetitionEntry[] = [];
  for (const match of matches.values()) {
    const [p1, p2] = match.players;
    const matchNameSet = new Set(match.players.map((mp) => mp.name.trim().toLowerCase()));

    const pastGames: LiveCompetitionPastGame[] = [];
    for (const h of matchHistory) {
      const historyNames = h.playersSummary?.length
        ? h.playersSummary.map((ps) => ps.name.trim().toLowerCase())
        : [h.player1Name.trim().toLowerCase(), h.player2Name.trim().toLowerCase()];
      const allMatch =
        historyNames.length === matchNameSet.size &&
        historyNames.every((n) => matchNameSet.has(n));
      if (allMatch) {
        pastGames.push({
          id: h.id,
          gameName: h.gameName,
          player1Name: h.player1Name,
          player1Score: h.player1Score,
          player2Name: h.player2Name,
          player2Score: h.player2Score,
          kingName: h.kingName,
          playedAt: h.playedAt,
          playersSummary: h.playersSummary,
        });
        if (pastGames.length >= 12) break;
      }
    }

    const cardsState =
      match.selectedGame === 'cards' ? serverCardsStates.get(match.id) : undefined;
    const unoState =
      match.selectedGame === 'uno' ? serverUnoStates.get(match.id) : undefined;
    const xoState =
      match.selectedGame === 'xo' ? serverXoStates.get(match.id) : undefined;
    const connect4State =
      match.selectedGame === 'connect4'
        ? serverConnect4States.get(match.id)
        : undefined;
    const buttleState =
      match.selectedGame === 'imajoy-buttle'
        ? serverButtleStates.get(match.id)
        : undefined;
    const dominoState =
      match.selectedGame === 'domino' ? serverDominoStates.get(match.id) : undefined;
    const kingdomState =
      match.selectedGame === 'kingdom-war'
        ? serverKingdomStates.get(match.id)
        : undefined;
    const turnPlayer = match.players.find((p) => p.id === match.turnPlayerId) || p1;

    let winnerName: string | null = null;
    if (match.phase === 'MATCH_OVER') {
      if (match.selectedGame === 'imajoy-buttle' && buttleState?.winnerId) {
        winnerName =
          buttleState.players.find((p) => p.id === buttleState.winnerId)?.name ||
          match.players.find((p) => p.id === match.kingId)?.name ||
          null;
      } else if (
        match.selectedGame === 'kingdom-war' &&
        kingdomState?.winnerNames.length
      ) {
        winnerName = kingdomState.winnerNames.join(' & ');
      } else {
        winnerName = match.kingId
          ? match.players.find((p) => p.id === match.kingId)?.name || null
          : 'Seri';
      }
    }

    const playersSummary: PlayerScoreSummary[] = match.players.map((mp) => ({
      name: mp.name,
      score: mp.score,
      isBot: mp.isBot,
      cardsLeft: unoState ? (unoState.hands[mp.id] || []).length : undefined,
      tilesLeft: dominoState ? (dominoState.hands[mp.id] || []).length : undefined,
    }));

    list.push({
      id: match.id,
      selectedGame: match.selectedGame,
      phase: match.phase,
      boardSize: match.boardSize,
      currentRound: match.currentRound,
      maxRounds: match.maxRounds,
      dealNumber: cardsState?.dealNumber,
      unoDeckCount: unoState?.deck.length,
      xoMode: xoState?.mode,
      connect4Variant: connect4State?.variant,
      buttleGridSize: buttleState?.gridSize,
      blackCastleHp: buttleState?.blackCastleHp,
      dominoMode: dominoState?.mode,
      dominoBoneyardCount: dominoState?.deck.length,
      player1Name: p1.name,
      player1Score: p1.score,
      player1IsBot: p1.isBot,
      player1CardsLeft: unoState ? (unoState.hands[p1.id] || []).length : undefined,
      player1TilesLeft: dominoState ? (dominoState.hands[p1.id] || []).length : undefined,
      player2Name: p2.name,
      player2Score: p2.score,
      player2IsBot: p2.isBot,
      player2CardsLeft: unoState ? (unoState.hands[p2.id] || []).length : undefined,
      player2TilesLeft: dominoState ? (dominoState.hands[p2.id] || []).length : undefined,
      playersSummary,
      turnPlayerName: turnPlayer.name,
      winnerName,
      createdAt: match.createdAt,
      pastGames,
    });
  }
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

function broadcastLiveCompetitions(): void {
  const payload = {
    type: 'competitions:update',
    competitions: getLiveCompetitionsList(),
  };
  for (const client of clientMap.keys()) {
    sendToWs(client, payload);
  }
}

function broadcastMatch(match: MatchRoom): void {
  for (const mp of match.players) {
    if (mp.isBot) continue;
    sendToPlayer(mp.id, {
      type: 'match:state',
      match: serializeMatchForPlayer(match, mp.id),
    });
  }
  broadcastLiveCompetitions();
}

function broadcastHistory(): void {
  const payload = {
    type: 'history:update',
    history: matchHistory,
    leaderboard: buildLeaderboard(matchHistory),
  };
  for (const client of clientMap.keys()) {
    sendToWs(client, payload);
  }
  broadcastLiveCompetitions();
}

function createInitialPieces(
  boardSize: BoardSize,
  p1Id: string,
  p2Id: string,
): BoardPiece[] {
  const pieces: BoardPiece[] = [];
  for (let col = 0; col < boardSize; col++) {
    pieces.push({
      id: `p1-${col}`,
      ownerId: p1Id,
      row: 0,
      col,
      hasMoved: false,
    });
    pieces.push({
      id: `p2-${col}`,
      ownerId: p2Id,
      row: boardSize - 1,
      col,
      hasMoved: false,
    });
  }
  return pieces;
}

function findStraightLine(
  pieces: BoardPiece[],
  ownerId: string,
  boardSize: BoardSize,
): Array<{ row: number; col: number }> | null {
  const owned = pieces.filter((p) => p.ownerId === ownerId);
  const occupied = new Set(owned.map((p) => `${p.row},${p.col}`));

  // Check horizontal rows
  for (let r = 0; r < boardSize; r++) {
    let fullRow = true;
    const cells: Array<{ row: number; col: number }> = [];
    for (let c = 0; c < boardSize; c++) {
      if (!occupied.has(`${r},${c}`)) {
        fullRow = false;
        break;
      }
      cells.push({ row: r, col: c });
    }
    if (fullRow) return cells;
  }

  // Check vertical columns
  for (let c = 0; c < boardSize; c++) {
    let fullCol = true;
    const cells: Array<{ row: number; col: number }> = [];
    for (let r = 0; r < boardSize; r++) {
      if (!occupied.has(`${r},${c}`)) {
        fullCol = false;
        break;
      }
      cells.push({ row: r, col: c });
    }
    if (fullCol) return cells;
  }

  return null;
}

function cleanupPlayerInvites(playerId: string, notifyPeers = false): void {
  for (const [invId, inv] of invites.entries()) {
    if (inv.fromId === playerId || inv.toId === playerId) {
      invites.delete(invId);
      if (notifyPeers) {
        const peerId = inv.fromId === playerId ? inv.toId : inv.fromId;
        sendToPlayer(peerId, { type: 'invite:cancelled', inviteId: invId });
      }
    }
  }

  const playerName = players.get(playerId)?.name || 'Pemain';
  for (const [gId, g] of groupInvites.entries()) {
    const isHost = g.hostId === playerId;
    const isMember = g.members.some((m) => m.id === playerId);
    if (isHost || isMember) {
      groupInvites.delete(gId);
      if (notifyPeers) {
        if (!isHost) {
          sendToPlayer(g.hostId, {
            type: 'invite:declined',
            inviteId: gId,
            byName: playerName,
          });
        }
        sendToPlayer(g.hostId, { type: 'group_invite:state', groupInvite: null });
        for (const m of g.members) {
          if (m.isBot || m.id === playerId) continue;
          sendToPlayer(m.id, { type: 'invite:cancelled', inviteId: gId });
          sendToPlayer(m.id, { type: 'group_invite:state', groupInvite: null });
        }
      }
    }
  }
}

function handlePlayerRemoved(playerId: string): void {
  const player = players.get(playerId);
  if (!player) return;

  if (player.matchId) {
    const match = matches.get(player.matchId);
    if (match) {
      clearBotTimer(match.id);
      clearButtleTimer(match.id);
      clearLudoTurnTimer(match.id);
      clearKingdomTimer(match.id);
      clearLombaTimer(match.id);
      for (const mp of match.players) {
        if (mp.id === playerId || mp.isBot) continue;
        const otherSession = players.get(mp.id);
        if (otherSession) {
          otherSession.status = 'waiting';
          otherSession.matchId = null;
        }
        sendToPlayer(mp.id, {
          type: 'match:opponent_left',
          message: `${player.name} keluar dari permainan.`,
        });
      }
      serverCardsStates.delete(match.id);
      serverUnoStates.delete(match.id);
      serverXoStates.delete(match.id);
      serverConnect4States.delete(match.id);
      serverButtleStates.delete(match.id);
      serverDominoStates.delete(match.id);
      serverLudoStates.delete(match.id);
      serverKingdomStates.delete(match.id);
      serverLombaStates.delete(match.id);
      matches.delete(match.id);
      broadcastLiveCompetitions();
    }
  }

  cleanupPlayerInvites(playerId, true);
  const qIdx = matchmakingQueue.indexOf(playerId);
  if (qIdx !== -1) matchmakingQueue.splice(qIdx, 1);
  players.delete(playerId);
  broadcastLobby();
}

function chooseBotMove(match: MatchRoom): {
  pieceId: string;
  toRow: number;
  toCol: number;
} | null {
  const size = match.boardSize;
  const botPieces = match.pieces.filter((p) => p.ownerId === BOT_PLAYER_ID);
  const humanPlayer = match.players.find((p) => !p.isBot);
  if (botPieces.length === 0 || !humanPlayer) return null;

  const occupiedSet = new Set(match.pieces.map((p) => `${p.row},${p.col}`));
  const emptyCells: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!occupiedSet.has(`${r},${c}`)) {
        emptyCells.push({ row: r, col: c });
      }
    }
  }
  if (emptyCells.length === 0) return null;

  const simulateMove = (
    pieceId: string,
    toRow: number,
    toCol: number,
  ): BoardPiece[] =>
    match.pieces.map((p) =>
      p.id === pieceId ? { ...p, row: toRow, col: toCol, hasMoved: true } : p,
    );

  // 1. Immediate winning move (straight line AND all bot pieces moved)
  for (const piece of botPieces) {
    for (const cell of emptyCells) {
      const sim = simulateMove(piece.id, cell.row, cell.col);
      const simBot = sim.filter((p) => p.ownerId === BOT_PLAYER_ID);
      if (
        simBot.every((p) => p.hasMoved) &&
        findStraightLine(sim, BOT_PLAYER_ID, size)
      ) {
        return { pieceId: piece.id, toRow: cell.row, toCol: cell.col };
      }
    }
  }

  // 2. Find cells where human can win on their next turn so bot can block
  const humanPieces = match.pieces.filter((p) => p.ownerId === humanPlayer.id);
  const blockingTargets = new Set<string>();
  for (const hPiece of humanPieces) {
    for (const cell of emptyCells) {
      const sim = match.pieces.map((p) =>
        p.id === hPiece.id ? { ...p, row: cell.row, col: cell.col, hasMoved: true } : p,
      );
      const simHuman = sim.filter((p) => p.ownerId === humanPlayer.id);
      if (
        simHuman.every((p) => p.hasMoved) &&
        findStraightLine(sim, humanPlayer.id, size)
      ) {
        blockingTargets.add(`${cell.row},${cell.col}`);
      }
    }
  }

  // 3. Score every legal move
  let bestScore = -Infinity;
  let bestMoves: Array<{ pieceId: string; toRow: number; toCol: number }> = [];

  for (const piece of botPieces) {
    for (const cell of emptyCells) {
      const sim = simulateMove(piece.id, cell.row, cell.col);
      let score = 0;

      // Strongly prioritize moving unmoved pieces so bot satisfies move-all rule
      if (!piece.hasMoved) score += 30;

      // Block human winning cell
      if (blockingTargets.has(`${cell.row},${cell.col}`)) score += 80;

      // Evaluate bot's line potential on the simulated board
      let maxLineStrength = 0;
      let formedLineEarly = false;
      if (findStraightLine(sim, BOT_PLAYER_ID, size)) {
        formedLineEarly = true;
      }

      for (let i = 0; i < size; i++) {
        let rowBot = 0;
        let rowHuman = 0;
        let colBot = 0;
        let colHuman = 0;
        for (let j = 0; j < size; j++) {
          const rPiece = sim.find((p) => p.row === i && p.col === j);
          if (rPiece?.ownerId === BOT_PLAYER_ID) rowBot += 1;
          else if (rPiece?.ownerId === humanPlayer.id) rowHuman += 1;

          const cPiece = sim.find((p) => p.row === j && p.col === i);
          if (cPiece?.ownerId === BOT_PLAYER_ID) colBot += 1;
          else if (cPiece?.ownerId === humanPlayer.id) colHuman += 1;
        }
        if (rowHuman === 0) maxLineStrength = Math.max(maxLineStrength, rowBot);
        if (colHuman === 0) maxLineStrength = Math.max(maxLineStrength, colBot);
      }

      score += maxLineStrength * 14;

      // Small preference for center cells
      const center = (size - 1) / 2;
      const dist = Math.abs(cell.row - center) + Math.abs(cell.col - center);
      score += (size - dist) * 1.5;

      // Avoid forming a full line before all pieces moved unless no other unmoved benefit
      if (formedLineEarly) score -= 12;

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [{ pieceId: piece.id, toRow: cell.row, toCol: cell.col }];
      } else if (score === bestScore) {
        bestMoves.push({ pieceId: piece.id, toRow: cell.row, toCol: cell.col });
      }
    }
  }

  if (bestMoves.length === 0) return null;
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

function scheduleBotMove(matchId: string): void {
  clearBotTimer(matchId);
  const timer = setTimeout(() => {
    botTimers.delete(matchId);
    const match = matches.get(matchId);
    if (!match || match.phase !== 'PLAYING' || match.turnPlayerId !== BOT_PLAYER_ID) {
      return;
    }
    const move = chooseBotMove(match);
    if (!move) return;
    applyMoveAndAdvance(match, BOT_PLAYER_ID, move.pieceId, move.toRow, move.toCol);
  }, 650);
  botTimers.set(matchId, timer);
}

function applyCardsAction(
  match: MatchRoom,
  playerId: string,
  action: 'capture' | 'build' | 'trail',
  cardId: string,
  targetGroupIds: string[],
): string | null {
  if (match.selectedGame !== 'cards' || match.phase !== 'PLAYING') {
    return 'Permainan sedang tidak aktif.';
  }
  if (match.turnPlayerId !== playerId) {
    return 'Belum giliranmu.';
  }
  const state = serverCardsStates.get(match.id);
  if (!state) return 'Data kartu tidak ditemukan.';

  const hand = state.hands[playerId] || [];
  const cardIdx = hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) return 'Kartu tidak ada di tanganmu.';

  const playedCard = hand[cardIdx];
  const actor = match.players.find((p) => p.id === playerId)!;
  const nextPlayer = getNextPlayerInMatch(match, playerId, 1, 1);
  const anyOtherHasCards = match.players.some(
    (p) => p.id !== playerId && (state.hands[p.id] || []).length > 0,
  );

  const uniqueTargetIds = Array.from(new Set(targetGroupIds));
  const selectedGroups = uniqueTargetIds
    .map((id) => state.tableGroups.find((g) => g.id === id))
    .filter((g): g is CardTableGroup => Boolean(g));

  if (selectedGroups.length !== uniqueTargetIds.length) {
    return 'Kartu di meja sudah tidak tersedia.';
  }

  if (action === 'capture') {
    if (!canCaptureGroups(playedCard, selectedGroups)) {
      return 'Kombinasi kartu tidak cocok untuk diambil.';
    }

    hand.splice(cardIdx, 1);
    const takenIds = new Set(uniqueTargetIds);
    state.tableGroups = state.tableGroups.filter((g) => !takenIds.has(g.id));

    const capturedCards = selectedGroups.flatMap((g) => g.cards);
    state.captured[playerId].push(playedCard, ...capturedCards);
    state.lastCapturerId = playerId;

    const hasMoreCardsInPlay =
      state.deck.length > 0 || hand.length > 0 || anyOtherHasCards;
    const isSweep = state.tableGroups.length === 0 && hasMoreCardsInPlay;
    if (isSweep) {
      state.sweeps[playerId] = (state.sweeps[playerId] || 0) + 1;
    }

    state.lastAction = {
      playerId,
      playerName: actor.name,
      action: isSweep ? 'sweep' : 'capture',
      playedCard,
      targetCards: capturedCards,
    };
  } else if (action === 'build') {
    const buildVal = computeBuildTarget(
      playedCard,
      selectedGroups,
      hand,
      state.tableGroups,
      playerId,
    );
    if (buildVal === null) {
      return 'Susunan tidak valid. Pastikan jumlah 2–10 dan kamu punya kartu penangkapnya di tangan.';
    }

    hand.splice(cardIdx, 1);
    const takenIds = new Set(uniqueTargetIds);
    state.tableGroups = state.tableGroups.filter((g) => !takenIds.has(g.id));

    const targetCards = selectedGroups.flatMap((g) => g.cards);
    state.tableGroups.push({
      id: crypto.randomUUID(),
      cards: [...targetCards, playedCard],
      buildValue: buildVal,
      ownerId: playerId,
    });

    state.lastAction = {
      playerId,
      playerName: actor.name,
      action: 'build',
      playedCard,
      targetCards,
      buildValue: buildVal,
    };
  } else {
    if (!canPlayerTrail(playerId, state.tableGroups)) {
      return 'Kamu punya susunan aktif di meja — ambil atau tambah susunan dulu.';
    }
    hand.splice(cardIdx, 1);
    state.tableGroups.push({
      id: crypto.randomUUID(),
      cards: [playedCard],
      buildValue: null,
      ownerId: null,
    });

    state.lastAction = {
      playerId,
      playerName: actor.name,
      action: 'trail',
      playedCard,
      targetCards: [],
    };
  }

  // Deal 4 more cards each if all players' hands are empty
  const allHandsEmpty = match.players.every(
    (mp) => (state.hands[mp.id] || []).length === 0,
  );
  if (allHandsEmpty) {
    const neededCards = 4 * match.players.length;
    if (state.deck.length >= neededCards) {
      for (const mp of match.players) {
        state.hands[mp.id] = state.deck.splice(0, 4);
      }
      state.dealNumber += 1;
    } else {
      // End of 52-card game: remaining table cards go to last capturer
      if (state.tableGroups.length > 0) {
        const collectorId = state.lastCapturerId || match.players[0].id;
        const leftover = state.tableGroups.flatMap((g) => g.cards);
        state.captured[collectorId].push(...leftover);
        state.tableGroups = [];
      }

      const breakdown = calculateCassinoBreakdown(
        match.players.map((mp) => ({
          id: mp.id,
          captured: state.captured[mp.id] || [],
          sweeps: state.sweeps[mp.id] || 0,
        })),
      );
      state.scoreBreakdown = breakdown;
      for (const mp of match.players) {
        mp.score = breakdown[mp.id]?.totalPoints || 0;
      }

      const maxScore = Math.max(...match.players.map((mp) => mp.score));
      const topPlayers = match.players.filter((mp) => mp.score === maxScore);
      const kingPlayer = topPlayers.length === 1 ? topPlayers[0] : null;
      match.kingId = kingPlayer ? kingPlayer.id : null;
      match.phase = 'MATCH_OVER';

      const winnerName = kingPlayer ? kingPlayer.name : 'Seri';
      const [p1, p2] = match.players;

      const entry: MatchHistoryEntry = {
        id: crypto.randomUUID(),
        playedAt: new Date().toISOString(),
        gameName: 'CARDS',
        boardSize: 0,
        player1Name: p1.name,
        player1ObjectId: 'cards-spades',
        player1Score: p1.score,
        player2Name: p2.name,
        player2ObjectId: 'cards-hearts',
        player2Score: p2.score,
        kingName: winnerName,
        totalRoundsPlayed: 1,
        playersSummary: match.players.map((mp, idx) => ({
          name: mp.name,
          score: mp.score,
          objectId: idx === 0 ? 'cards-spades' : 'cards-hearts',
          isBot: mp.isBot,
        })),
      };
      saveMatchHistory(entry);
      broadcastHistory();
      broadcastMatch(match);
      return null;
    }
  }

  match.turnPlayerId = nextPlayer.id;
  broadcastMatch(match);
  if (nextPlayer.isBot) {
    scheduleBotCardMove(match.id);
  }
  return null;
}

function scheduleBotCardMove(matchId: string): void {
  clearBotTimer(matchId);
  const timer = setTimeout(() => {
    botTimers.delete(matchId);
    const match = matches.get(matchId);
    if (
      !match ||
      match.selectedGame !== 'cards' ||
      match.phase !== 'PLAYING' ||
      match.turnPlayerId !== BOT_PLAYER_ID
    ) {
      return;
    }
    const state = serverCardsStates.get(matchId);
    if (!state) return;
    const botHand = state.hands[BOT_PLAYER_ID] || [];
    const move = chooseBotCardMove(BOT_PLAYER_ID, botHand, state.tableGroups);
    if (!move) return;
    applyCardsAction(
      match,
      BOT_PLAYER_ID,
      move.action,
      move.cardId,
      move.targetGroupIds,
    );
  }, 750);
  botTimers.set(matchId, timer);
}

function applyMoveAndAdvance(
  match: MatchRoom,
  playerId: string,
  pieceId: string,
  toRow: number,
  toCol: number,
): boolean {
  if (match.phase !== 'PLAYING' || match.turnPlayerId !== playerId) return false;
  if (toRow < 0 || toRow >= match.boardSize || toCol < 0 || toCol >= match.boardSize) {
    return false;
  }

  const piece = match.pieces.find(
    (p) => p.id === pieceId && p.ownerId === playerId,
  );
  if (!piece) return false;

  const occupied = match.pieces.some((p) => p.row === toRow && p.col === toCol);
  if (occupied) return false;

  const fromRow = piece.row;
  const fromCol = piece.col;
  piece.row = toRow;
  piece.col = toCol;
  piece.hasMoved = true;

  match.lastMove = {
    pieceId: piece.id,
    fromRow,
    fromCol,
    toRow,
    toCol,
    playerId,
  };
  match.ruleNotice = null;
  match.ruleNoticeData = null;

  const winningCells = findStraightLine(match.pieces, playerId, match.boardSize);
  const playerPieces = match.pieces.filter((p) => p.ownerId === playerId);
  const allMoved = playerPieces.every((p) => p.hasMoved);
  const movedCount = playerPieces.filter((p) => p.hasMoved).length;

  if (winningCells && !allMoved) {
    const mover = match.players.find((p) => p.id === playerId);
    match.ruleNotice = `${mover?.name || 'Pemain'} membentuk garis lurus, namun semua objek harus dipindahkan minimal 1 kali dulu (${movedCount}/${match.boardSize}).`;
    match.ruleNoticeData = {
      playerName: mover?.name || '',
      movedCount,
      totalCount: match.boardSize,
    };
    const nextPlayer = match.players.find((p) => p.id !== playerId);
    if (nextPlayer) match.turnPlayerId = nextPlayer.id;
    broadcastMatch(match);
    if (nextPlayer?.isBot) {
      scheduleBotMove(match.id);
    }
    return true;
  }

  if (winningCells && allMoved) {
    const winner = match.players.find((p) => p.id === playerId)!;
    winner.score += 1;
    match.lastRoundWinnerId = winner.id;
    match.lastWinningCells = winningCells;
    match.roundResults.push({
      round: match.currentRound,
      winnerId: winner.id,
      winnerName: winner.name,
      winningCells,
    });

    const winsNeeded = Math.ceil(match.maxRounds / 2);
    if (winner.score >= winsNeeded || match.currentRound >= match.maxRounds) {
      const [p1, p2] = match.players;
      const king = p1.score >= p2.score ? p1 : p2;
      match.kingId = king.id;
      match.phase = 'MATCH_OVER';

      const entry: MatchHistoryEntry = {
        id: crypto.randomUUID(),
        playedAt: new Date().toISOString(),
        gameName: 'The Square',
        boardSize: match.boardSize,
        player1Name: p1.name,
        player1ObjectId: p1.selectedObjectId || 'mahkota',
        player1Score: p1.score,
        player2Name: p2.name,
        player2ObjectId: p2.selectedObjectId || 'berlian-pink',
        player2Score: p2.score,
        kingName: king.name,
        totalRoundsPlayed: match.roundResults.length,
      };
      saveMatchHistory(entry);
      broadcastHistory();
    } else {
      match.phase = 'ROUND_OVER';
    }

    broadcastMatch(match);
    return true;
  }

  const nextPlayer = match.players.find((p) => p.id !== playerId);
  if (nextPlayer) match.turnPlayerId = nextPlayer.id;
  broadcastMatch(match);
  if (nextPlayer?.isBot) {
    scheduleBotMove(match.id);
  }
  return true;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isHttpsRequest(req: express.Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') {
    return true;
  }
  return false;
}

function setSessionCookie(
  req: express.Request,
  res: express.Response,
  email: string,
): void {
  const token = accountStore.createSessionToken(email);
  const maxAge = 30 * 24 * 60 * 60;
  const https = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'HttpOnly',
  ];
  if (https) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  const https = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
  ];
  if (https) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function getAuthenticatedAccount(req: express.Request): UserAccountSummary | null {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  const email = accountStore.verifySessionToken(token);
  if (!email) return null;
  return accountStore.getAccount(email);
}

function verifyMutationSecurity(
  req: express.Request,
  res: express.Response,
): boolean {
  const xrw = req.headers['x-requested-with'];
  if (xrw !== 'IMAJOY') {
    res.status(403).json({ ok: false, error: 'Missing required security header' });
    return false;
  }
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.trim()) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const expectedHost = String(
        req.headers['x-forwarded-host'] || req.headers.host || '',
      )
        .split(',')[0]
        .trim()
        .toLowerCase();
      if (expectedHost && originHost !== expectedHost) {
        res.status(403).json({ ok: false, error: 'Invalid request origin' });
        return false;
      }
    } catch {
      res.status(403).json({ ok: false, error: 'Malformed origin' });
      return false;
    }
  }
  return true;
}

function getPublicBaseUrl(req: express.Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (
    envUrl &&
    envUrl !== 'MY_APP_URL' &&
    (envUrl.startsWith('http://') || envUrl.startsWith('https://'))
  ) {
    return envUrl.replace(/\/+$/, '');
  }
  const proto = isHttpsRequest(req) ? 'https' : 'http';
  const host = String(
    req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`,
  )
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

function pushAccountSyncToEmail(email: string, payload: unknown): void {
  const target = normalizeEmail(email);
  for (const p of players.values()) {
    if (p.accountEmail === target && p.ws && p.ws.readyState === WebSocket.OPEN) {
      sendToWs(p.ws, payload);
    }
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));
  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'microphone=(self)');
    next();
  });

  app.get('/api/history', (_req, res) => {
    res.json({
      history: matchHistory,
      leaderboard: buildLeaderboard(matchHistory),
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/competitions', (_req, res) => {
    res.json({
      competitions: getLiveCompetitionsList(),
    });
  });

  // --- Email Account Registration, Verification, Backup & Admin APIs ---
  app.get('/api/auth/me', (req, res) => {
    const account = getAuthenticatedAccount(req);
    if (!account) {
      return res.json({ account: null });
    }
    if (account.blocked) {
      clearSessionCookie(req, res);
      return res.json({ account: null, blocked: true });
    }
    if (!account.verified) {
      clearSessionCookie(req, res);
      return res.json({ account: null });
    }
    return res.json({ account });
  });

  app.post('/api/auth/restore', express.json(), (req, res) => {
    if (!verifyMutationSecurity(req, res)) return;
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const rawName = typeof req.body?.name === 'string' ? req.body.name : '';
    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return res.status(400).json({ ok: false, message: 'Invalid email' });
    }
    const cleanName = sanitizeName(rawName) || email.split('@')[0] || 'Pemain';
    const verifiedResult = accountStore.verifyGoogleAccount(email, cleanName, matchHistory);
    if (!verifiedResult.ok) {
      return res.status(400).json({ ok: false, message: 'Failed to restore account' });
    }
    const token = accountStore.createSessionToken(email);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: IS_PROD,
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    return res.json({ ok: true, account: verifiedResult.account });
  });

  app.post('/api/auth/register', async (req, res) => {
    if (!verifyMutationSecurity(req, res)) return;
    const rawName = typeof req.body?.name === 'string' ? req.body.name : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';

    const result = accountStore.registerEmail(rawName, rawEmail, matchHistory);
    if (!result.ok) {
      if (result.code === 'BLOCKED') {
        return res.status(403).json({ ok: false, code: 'BLOCKED' });
      }
      return res.status(400).json({ ok: false, code: result.code });
    }

    const baseUrl = getPublicBaseUrl(req);
    const verifyUrl = `${baseUrl}/?verifyToken=${encodeURIComponent(result.rawToken)}`;

    const mailRes = await sendVerificationEmail(
      result.account.email,
      result.account.name,
      verifyUrl,
    );

    if (mailRes.sent) {
      return res.json({
        ok: true,
        emailSent: true,
        delivery: 'smtp',
        email: result.account.email,
      });
    }

    if (!IS_PROD && !isSmtpConfigured()) {
      console.info(
        `[IMAJOY EMAIL VERIFY PREVIEW] Link for ${result.account.email}: ${verifyUrl}`,
      );
      return res.json({
        ok: true,
        emailSent: false,
        delivery: 'preview',
        email: result.account.email,
        previewVerifyUrl: verifyUrl,
      });
    }

    if (!isSmtpConfigured()) {
      return res.status(503).json({
        ok: false,
        code: 'SMTP_NOT_CONFIGURED',
        error: 'SMTP email delivery is not configured on this server',
      });
    }

    return res.status(500).json({
      ok: false,
      code: 'EMAIL_SEND_FAILED',
      error: 'Failed to send verification email',
    });
  });

  app.post('/api/auth/google', async (req, res) => {
    if (!verifyMutationSecurity(req, res)) return;
    const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
    const customName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const mode = req.body?.mode === 'login' ? 'login' : 'register';

    if (!idToken) {
      return res.status(400).json({ ok: false, code: 'MISSING_TOKEN' });
    }

    try {
      const configPath = path.join(__dirname, 'firebase-applet-config.json');
      if (!fs.existsSync(configPath)) {
        return res.status(503).json({ ok: false, code: 'FIREBASE_NOT_CONFIGURED' });
      }
      const fbCfg = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
        projectId?: string;
      };
      if (!fbCfg.projectId || fbCfg.projectId === 'remixed-project-id') {
        return res.status(503).json({ ok: false, code: 'FIREBASE_NOT_CONFIGURED' });
      }

      const adminApp = getAdminApps().length
        ? getAdminApp()
        : initializeAdminApp({ projectId: fbCfg.projectId });
      const decoded = await getAdminAuth(adminApp).verifyIdToken(idToken);

      if (!decoded.email || decoded.email_verified !== true) {
        return res.status(400).json({ ok: false, code: 'EMAIL_NOT_VERIFIED' });
      }

      if (mode === 'login') {
        const loginRes = accountStore.loginRegisteredGoogleAccount(
          decoded.email,
          matchHistory,
        );
        if (!loginRes.ok) {
          const status =
            loginRes.code === 'BLOCKED'
              ? 403
              : loginRes.code === 'NOT_REGISTERED'
                ? 404
                : 400;
          const code =
            loginRes.code === 'NOT_REGISTERED'
              ? 'EMAIL_NOT_REGISTERED'
              : loginRes.code;
          return res.status(status).json({ ok: false, code });
        }

        setSessionCookie(req, res, loginRes.account.email);
        return res.json({
          ok: true,
          account: loginRes.account,
          restoredBackup: loginRes.restoredBackup,
        });
      }

      const preferredName =
        customName || decoded.name || decoded.email.split('@')[0] || 'Pemain';
      const result = accountStore.verifyGoogleAccount(
        decoded.email,
        preferredName,
        matchHistory,
      );
      if (!result.ok) {
        const status = result.code === 'BLOCKED' ? 403 : 400;
        return res.status(status).json({ ok: false, code: result.code });
      }

      setSessionCookie(req, res, result.account.email);
      return res.json({
        ok: true,
        account: result.account,
        restoredBackup: result.restoredBackup,
      });
    } catch (err) {
      console.error('Google ID token verification error:', err);
      return res.status(401).json({ ok: false, code: 'INVALID_GOOGLE_TOKEN' });
    }
  });

  app.post('/api/auth/verify', (req, res) => {
    if (!verifyMutationSecurity(req, res)) return;
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    const result = accountStore.verifyToken(token, matchHistory);
    if (!result.ok) {
      const status = result.code === 'BLOCKED' ? 403 : 400;
      return res.status(status).json({ ok: false, code: result.code });
    }

    setSessionCookie(req, res, result.account.email);
    return res.json({
      ok: true,
      account: result.account,
      restoredBackup: result.restoredBackup,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!verifyMutationSecurity(req, res)) return;
    clearSessionCookie(req, res);
    return res.json({ ok: true });
  });

  app.patch('/api/account/name', (req, res) => {
    if (!verifyMutationSecurity(req, res)) return;
    const actor = getAuthenticatedAccount(req);
    if (!actor || !actor.verified) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
    if (actor.blocked) {
      clearSessionCookie(req, res);
      return res.status(403).json({ ok: false, code: 'BLOCKED' });
    }
    const rawName = typeof req.body?.name === 'string' ? req.body.name : '';
    const result = accountStore.renameAccount(actor.email, rawName);
    if (!result.ok) {
      const status =
        result.code === 'BLOCKED'
          ? 403
          : result.code === 'NOT_FOUND'
            ? 404
            : 400;
      return res.status(status).json({ ok: false, code: result.code });
    }

    for (const p of players.values()) {
      if (p.accountEmail === result.account.email) {
        applyLivePlayerRename(p.id, result.account.name);
      }
    }
    pushAccountSyncToEmail(result.account.email, {
      type: 'account:sync',
      account: result.account,
    });

    return res.json({ ok: true, account: result.account });
  });

  const requireAdmin = (
    req: express.Request,
    res: express.Response,
    isMutation = false,
  ): UserAccountSummary | null => {
    if (isMutation && !verifyMutationSecurity(req, res)) return null;
    const actor = getAuthenticatedAccount(req);
    if (!actor || !actor.verified) {
      res.status(401).json({ ok: false, error: 'Unauthorized' });
      return null;
    }
    if (actor.blocked) {
      clearSessionCookie(req, res);
      res.status(403).json({ ok: false, code: 'BLOCKED', error: 'Blocked' });
      return null;
    }
    if (!actor.isAdmin) {
      res.status(403).json({ ok: false, error: 'Admin access required' });
      return null;
    }
    return actor;
  };

  app.get('/api/admin/users', (req, res) => {
    const actor = requireAdmin(req, res, false);
    if (!actor) return;
    return res.json({ ok: true, users: accountStore.listAccounts() });
  });

  app.patch('/api/admin/users/:email/plan', (req, res) => {
    const actor = requireAdmin(req, res, true);
    if (!actor) return;
    const targetEmail = decodeURIComponent(req.params.email || '');
    const planChoice = req.body?.plan;
    if (planChoice !== 'free' && planChoice !== '1m' && planChoice !== '3m') {
      return res.status(400).json({ ok: false, error: 'Invalid plan choice' });
    }
    const result = accountStore.setUserPlan(targetEmail, planChoice);
    if (!result.ok) {
      const status = result.code === 'ADMIN_PLAN_LOCKED' ? 403 : 404;
      return res.status(status).json({ ok: false, code: result.code });
    }
    pushAccountSyncToEmail(result.account.email, {
      type: 'account:sync',
      account: result.account,
    });
    return res.json({ ok: true, account: result.account });
  });

  app.patch('/api/admin/users/:email/admin', (req, res) => {
    const actor = requireAdmin(req, res, true);
    if (!actor) return;
    const targetEmail = decodeURIComponent(req.params.email || '');
    const result = accountStore.makeUserAdmin(targetEmail);
    if (!result.ok) {
      const status = result.code === 'BLOCKED' ? 400 : 404;
      return res.status(status).json({ ok: false, code: result.code });
    }
    pushAccountSyncToEmail(result.account.email, {
      type: 'account:sync',
      account: result.account,
    });
    return res.json({ ok: true, account: result.account });
  });

  app.patch('/api/admin/users/:email/block', (req, res) => {
    const actor = requireAdmin(req, res, true);
    if (!actor) return;
    const targetEmail = decodeURIComponent(req.params.email || '');
    const blocked = Boolean(req.body?.blocked);
    const result = accountStore.setUserBlocked(targetEmail, blocked, actor.email);
    if (!result.ok) {
      const status = result.code === 'PROTECTED' ? 400 : 404;
      return res.status(status).json({ ok: false, code: result.code });
    }

    if (blocked) {
      const normalizedTarget = normalizeEmail(targetEmail);
      for (const p of Array.from(players.values())) {
        if (p.accountEmail === normalizedTarget) {
          if (p.ws) {
            sendToWs(p.ws, { type: 'account:blocked' });
          }
          handlePlayerRemoved(p.id);
        }
      }
    }

    return res.json({ ok: true, account: result.account });
  });

  app.delete('/api/admin/users/:email', (req, res) => {
    const actor = requireAdmin(req, res, true);
    if (!actor) return;
    const targetEmail = decodeURIComponent(req.params.email || '');
    const result = accountStore.deleteUser(targetEmail, actor.email);
    if (!result.ok) {
      const status = result.code === 'PROTECTED' ? 400 : 404;
      return res.status(status).json({ ok: false, code: result.code });
    }

    const normalizedTarget = normalizeEmail(targetEmail);
    for (const p of players.values()) {
      if (p.accountEmail === normalizedTarget) {
        p.accountEmail = null;
        if (p.ws) {
          sendToWs(p.ws, { type: 'account:deleted' });
        }
      }
    }

    return res.json({ ok: true });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const pathname = (request.url || '/').split('?')[0];
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (IS_PROD) {
      socket.destroy();
    }
  });

  wss.on('connection', (ws: WebSocket, request: http.IncomingMessage) => {
    const cookies = parseCookies(request.headers.cookie);
    const cookieEmail = accountStore.verifySessionToken(
      cookies[SESSION_COOKIE_NAME],
    );
    const verifiedAcc = cookieEmail
      ? accountStore.getVerifiedAccount(cookieEmail)
      : null;

    clientMap.set(ws, {
      ws,
      playerId: null,
      accountEmail: verifiedAcc && !verifiedAcc.blocked ? verifiedAcc.email : null,
    });

    sendToWs(ws, {
      type: 'history:update',
      history: matchHistory,
      leaderboard: buildLeaderboard(matchHistory),
    });
    sendToWs(ws, {
      type: 'competitions:update',
      competitions: getLiveCompetitionsList(),
    });

    ws.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawData.toString());
      } catch {
        return;
      }

      const clientInfo = clientMap.get(ws);
      if (!clientInfo) return;

      const msgType = typeof msg.type === 'string' ? msg.type : '';

      switch (msgType) {
        case 'player:join': {
          if (
            clientInfo.accountEmail &&
            accountStore.isEmailBlocked(clientInfo.accountEmail)
          ) {
            sendToWs(ws, {
              type: 'account:blocked',
            });
            return;
          }

          const verifiedSessionAcc = clientInfo.accountEmail
            ? accountStore.getVerifiedAccount(clientInfo.accountEmail)
            : null;
          const rawName =
            (typeof msg.name === 'string' ? msg.name.trim() : '') ||
            verifiedSessionAcc?.name ||
            '';
          if (!rawName || rawName.length < 1) {
            sendToWs(ws, {
              type: 'error',
              message: 'Silakan masukkan nama Anda terlebih dahulu.',
            });
            return;
          }
          const safeName = rawName.slice(0, 28);
          const requestedId =
            typeof msg.playerId === 'string' && msg.playerId.trim()
              ? msg.playerId.trim()
              : null;

          let session = requestedId ? players.get(requestedId) : undefined;
          if (session) {
            if (session.disconnectTimer) {
              clearTimeout(session.disconnectTimer);
              session.disconnectTimer = null;
            }
            session.name = safeName;
            session.accountEmail = clientInfo.accountEmail;
            session.ws = ws;
          } else {
            const newId = requestedId || crypto.randomUUID();
            session = {
              id: newId,
              name: safeName,
              accountEmail: clientInfo.accountEmail,
              status: 'waiting',
              matchId: null,
              joinedAt: Date.now(),
              ws,
              disconnectTimer: null,
            };
            players.set(newId, session);
          }

          clientInfo.playerId = session.id;

          sendToWs(ws, {
            type: 'player:welcome',
            player: {
              id: session.id,
              name: session.name,
              status: session.status,
              joinedAt: session.joinedAt,
            },
          });

          if (session.matchId && matches.has(session.matchId)) {
            const activeMatch = matches.get(session.matchId)!;
            sendToWs(ws, {
              type: 'match:joined',
              match: serializeMatchForPlayer(activeMatch, session.id),
            });
          } else {
            session.status = 'waiting';
            session.matchId = null;

            for (const g of groupInvites.values()) {
              if (g.hostId === session.id) {
                sendToWs(ws, { type: 'group_invite:state', groupInvite: g });
                break;
              }
              const member = g.members.find((m) => m.id === session.id);
              if (member) {
                if (member.status === 'accepted') {
                  sendToWs(ws, { type: 'group_invite:state', groupInvite: g });
                } else {
                  sendToWs(ws, {
                    type: 'invite:received',
                    invite: {
                      id: g.id,
                      fromId: g.hostId,
                      fromName: g.hostName,
                      toId: session.id,
                      toName: session.name,
                      createdAt: g.createdAt,
                      isGroup: true,
                      groupMemberNames: [g.hostName, ...g.members.map((m) => m.name)],
                    },
                  });
                }
                break;
              }
            }
          }

          broadcastLobby();
          break;
        }

        case 'player:rename': {
          if (!clientInfo.playerId || !players.has(clientInfo.playerId)) {
            break;
          }
          const rawName = typeof msg.name === 'string' ? msg.name.trim() : '';
          const safeName = rawName.replace(/\s+/g, ' ').trim().slice(0, 28);
          if (!safeName) {
            break;
          }
          if (clientInfo.accountEmail) {
            const accRes = accountStore.renameAccount(
              clientInfo.accountEmail,
              safeName,
            );
            if (accRes.ok) {
              pushAccountSyncToEmail(accRes.account.email, {
                type: 'account:sync',
                account: accRes.account,
              });
            }
          }
          applyLivePlayerRename(clientInfo.playerId, safeName);
          break;
        }

        case 'player:logout': {
          if (clientInfo.playerId) {
            const id = clientInfo.playerId;
            clientInfo.playerId = null;
            handlePlayerRemoved(id);
          }
          break;
        }

        case 'invite:send': {
          const fromId = clientInfo.playerId;
          const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
          if (!fromId || !targetId || fromId === targetId) return;

          const sender = players.get(fromId);
          if (!sender || !sender.ws || sender.ws.readyState !== WebSocket.OPEN) {
            return;
          }

          if (targetId === BOT_PLAYER_ID) {
            if (sender.status !== 'waiting') return;
            const invite: GameInvite = {
              id: crypto.randomUUID(),
              fromId: sender.id,
              fromName: sender.name,
              toId: BOT_PLAYER_ID,
              toName: BOT_PLAYER_NAME,
              createdAt: Date.now(),
            };
            sendToWs(ws, { type: 'invite:sent', invite });

            setTimeout(() => {
              const currSender = players.get(fromId);
              if (
                !currSender ||
                currSender.status !== 'waiting' ||
                !currSender.ws ||
                currSender.ws.readyState !== WebSocket.OPEN
              ) {
                return;
              }
              cleanupPlayerInvites(currSender.id);
              const matchId = crypto.randomUUID();
              const match: MatchRoom = {
                id: matchId,
                phase: 'GAME_SELECT',
                selectedGame: null,
                gamePickedBy: null,
                boardSize: 3,
                players: [
                  {
                    id: currSender.id,
                    name: currSender.name,
                    colorRole: 'green',
                    selectedObjectId: null,
                    score: 0,
                  },
                  {
                    id: BOT_PLAYER_ID,
                    name: BOT_PLAYER_NAME,
                    colorRole: 'pink',
                    selectedObjectId: null,
                    score: 0,
                    isBot: true,
                  },
                ],
                currentRound: 1,
                maxRounds: 3,
                turnPlayerId: currSender.id,
                pieces: [],
                lastMove: null,
                ruleNotice: null,
                ruleNoticeData: null,
                roundResults: [],
                lastRoundWinnerId: null,
                lastWinningCells: [],
                kingId: null,
                createdAt: Date.now(),
              };
              matches.set(matchId, match);
              currSender.status = 'in_match';
              currSender.matchId = matchId;
              sendToPlayer(currSender.id, { type: 'match:joined', match });
              broadcastLobby();
              broadcastLiveCompetitions();
            }, 400);
            break;
          }

          const target = players.get(targetId);
          if (!target || !target.ws || target.ws.readyState !== WebSocket.OPEN) {
            sendToWs(ws, {
              type: 'error',
              message: 'Pemain tidak ditemukan atau sudah keluar.',
            });
            return;
          }
          if (target.status !== 'waiting') {
            sendToWs(ws, {
              type: 'error',
              message: `${target.name} sedang bermain di pertandingan lain.`,
            });
            return;
          }

          // Cancel any prior outgoing invite from this sender to another player
          for (const [invId, existing] of invites.entries()) {
            if (existing.fromId === fromId && existing.toId !== targetId) {
              invites.delete(invId);
              sendToPlayer(existing.toId, { type: 'invite:cancelled', inviteId: invId });
            }
          }

          // Check existing invite from same sender to same target
          for (const existing of invites.values()) {
            if (existing.fromId === fromId && existing.toId === targetId) {
              sendToWs(ws, {
                type: 'invite:sent',
                invite: existing,
              });
              return;
            }
          }

          const invite: GameInvite = {
            id: crypto.randomUUID(),
            fromId: sender.id,
            fromName: sender.name,
            toId: target.id,
            toName: target.name,
            createdAt: Date.now(),
          };
          invites.set(invite.id, invite);

          sendToWs(ws, { type: 'invite:sent', invite });
          sendToPlayer(target.id, { type: 'invite:received', invite });
          break;
        }

        case 'invite:send_group': {
          const fromId = clientInfo.playerId;
          if (!fromId) return;
          const rawTargetIds = Array.isArray(msg.targetIds)
            ? msg.targetIds.filter((x): x is string => typeof x === 'string')
            : [];
          const targetIds = Array.from(new Set(rawTargetIds)).filter(
            (id) => id !== fromId,
          );
          if (targetIds.length < 1 || targetIds.length > 3) {
            sendToWs(ws, {
              type: 'error',
              message: 'Pilih 1 sampai 3 pemain untuk membuat grup.',
            });
            return;
          }

          const sender = players.get(fromId);
          if (
            !sender ||
            sender.status !== 'waiting' ||
            !sender.ws ||
            sender.ws.readyState !== WebSocket.OPEN
          ) {
            return;
          }

          const members: GroupInviteState['members'] = [];
          for (const tid of targetIds) {
            if (tid === BOT_PLAYER_ID) {
              members.push({
                id: BOT_PLAYER_ID,
                name: BOT_PLAYER_NAME,
                isBot: true,
                status: 'accepted',
              });
              continue;
            }
            const target = players.get(tid);
            if (!target || !target.ws || target.ws.readyState !== WebSocket.OPEN) {
              sendToWs(ws, {
                type: 'error',
                message: 'Salah satu pemain tidak ditemukan atau sudah keluar.',
              });
              return;
            }
            if (target.status !== 'waiting') {
              sendToWs(ws, {
                type: 'error',
                message: `${target.name} sedang bermain di pertandingan lain.`,
              });
              return;
            }
            members.push({
              id: target.id,
              name: target.name,
              status: 'pending',
            });
          }

          cleanupPlayerInvites(fromId, true);

          const groupInvite: GroupInviteState = {
            id: crypto.randomUUID(),
            hostId: sender.id,
            hostName: sender.name,
            members,
            createdAt: Date.now(),
          };

          const allImmediateAccepted = groupInvite.members.every(
            (m) => m.status === 'accepted',
          );
          if (allImmediateAccepted) {
            sendToWs(ws, { type: 'group_invite:state', groupInvite });
            setTimeout(() => {
              const currSender = players.get(fromId);
              if (
                !currSender ||
                currSender.status !== 'waiting' ||
                !currSender.ws ||
                currSender.ws.readyState !== WebSocket.OPEN
              ) {
                return;
              }
              cleanupPlayerInvites(currSender.id, true);
              const matchId = crypto.randomUUID();
              const matchPlayers: MatchPlayerState[] = [
                {
                  id: currSender.id,
                  name: currSender.name,
                  colorRole: GROUP_COLOR_ROLES[0],
                  selectedObjectId: null,
                  score: 0,
                },
                ...groupInvite.members.map((m, idx) => ({
                  id: m.id,
                  name: m.name,
                  colorRole: GROUP_COLOR_ROLES[idx + 1] || 'pink',
                  selectedObjectId: null,
                  score: 0,
                  isBot: m.isBot,
                })),
              ];
              const match: MatchRoom = {
                id: matchId,
                phase: 'GAME_SELECT',
                selectedGame: null,
                gamePickedBy: null,
                boardSize: 3,
                players: matchPlayers,
                currentRound: 1,
                maxRounds: 3,
                turnPlayerId: currSender.id,
                pieces: [],
                lastMove: null,
                ruleNotice: null,
                ruleNoticeData: null,
                roundResults: [],
                lastRoundWinnerId: null,
                lastWinningCells: [],
                kingId: null,
                createdAt: Date.now(),
              };
              matches.set(matchId, match);
              currSender.status = 'in_match';
              currSender.matchId = matchId;
              sendToPlayer(currSender.id, {
                type: 'group_invite:state',
                groupInvite: null,
              });
              sendToPlayer(currSender.id, { type: 'match:joined', match });
              broadcastLobby();
              broadcastLiveCompetitions();
            }, 350);
            break;
          }

          groupInvites.set(groupInvite.id, groupInvite);
          sendToWs(ws, { type: 'group_invite:state', groupInvite });

          const allMemberNames = [
            groupInvite.hostName,
            ...groupInvite.members.map((m) => m.name),
          ];
          for (const m of groupInvite.members) {
            if (m.isBot) continue;
            sendToPlayer(m.id, {
              type: 'invite:received',
              invite: {
                id: groupInvite.id,
                fromId: sender.id,
                fromName: sender.name,
                toId: m.id,
                toName: m.name,
                createdAt: groupInvite.createdAt,
                isGroup: true,
                groupMemberNames: allMemberNames,
              },
            });
          }
          break;
        }

        case 'group_invite:cancel': {
          const playerId = clientInfo.playerId;
          const inviteId = typeof msg.inviteId === 'string' ? msg.inviteId : '';
          if (!playerId) return;

          const targetGroup = inviteId
            ? groupInvites.get(inviteId)
            : Array.from(groupInvites.values()).find(
                (g) => g.hostId === playerId || g.members.some((m) => m.id === playerId),
              );
          if (!targetGroup) {
            sendToWs(ws, { type: 'group_invite:state', groupInvite: null });
            return;
          }

          const isHost = targetGroup.hostId === playerId;
          const isMember = targetGroup.members.some((m) => m.id === playerId);
          if (!isHost && !isMember) return;

          groupInvites.delete(targetGroup.id);
          if (!isHost) {
            const actorName = players.get(playerId)?.name || 'Pemain';
            sendToPlayer(targetGroup.hostId, {
              type: 'invite:declined',
              inviteId: targetGroup.id,
              byName: actorName,
            });
          }
          sendToPlayer(targetGroup.hostId, {
            type: 'group_invite:state',
            groupInvite: null,
          });
          for (const m of targetGroup.members) {
            if (m.isBot) continue;
            sendToPlayer(m.id, { type: 'invite:cancelled', inviteId: targetGroup.id });
            sendToPlayer(m.id, { type: 'group_invite:state', groupInvite: null });
          }
          break;
        }

        case 'invite:cancel': {
          const fromId = clientInfo.playerId;
          const inviteId = typeof msg.inviteId === 'string' ? msg.inviteId : '';
          if (!fromId || !inviteId) return;

          const invite = invites.get(inviteId);
          if (invite && invite.fromId === fromId) {
            invites.delete(inviteId);
            sendToPlayer(invite.toId, { type: 'invite:cancelled', inviteId });
          }
          sendToWs(ws, { type: 'invite:cancelled', inviteId });
          break;
        }

        case 'invite:respond': {
          const responderId = clientInfo.playerId;
          const inviteId = typeof msg.inviteId === 'string' ? msg.inviteId : '';
          const accept = Boolean(msg.accept);
          if (!responderId || !inviteId) return;

          const singleInvite = invites.get(inviteId);
          if (!singleInvite) {
            const groupInvite = groupInvites.get(inviteId);
            const member = groupInvite?.members.find((m) => m.id === responderId);
            if (!groupInvite || !member) {
              sendToWs(ws, {
                type: 'error',
                message: 'Undangan sudah tidak berlaku.',
              });
              return;
            }

            const responderSession = players.get(responderId);
            const hostSession = players.get(groupInvite.hostId);
            if (!hostSession || !hostSession.ws || hostSession.status !== 'waiting') {
              groupInvites.delete(groupInvite.id);
              for (const m of groupInvite.members) {
                if (m.isBot) continue;
                sendToPlayer(m.id, { type: 'invite:cancelled', inviteId: groupInvite.id });
                sendToPlayer(m.id, { type: 'group_invite:state', groupInvite: null });
              }
              sendToWs(ws, {
                type: 'error',
                message: 'Pembuat grup sudah tidak tersedia.',
              });
              return;
            }

            if (!accept) {
              groupInvites.delete(groupInvite.id);
              sendToPlayer(groupInvite.hostId, {
                type: 'invite:declined',
                inviteId: groupInvite.id,
                byName: responderSession?.name || member.name,
              });
              sendToPlayer(groupInvite.hostId, {
                type: 'group_invite:state',
                groupInvite: null,
              });
              for (const m of groupInvite.members) {
                if (m.isBot) continue;
                sendToPlayer(m.id, { type: 'invite:cancelled', inviteId: groupInvite.id });
                sendToPlayer(m.id, { type: 'group_invite:state', groupInvite: null });
              }
              return;
            }

            if (!responderSession || responderSession.status !== 'waiting') {
              sendToWs(ws, {
                type: 'error',
                message: 'Kamu sudah berada di pertandingan lain.',
              });
              return;
            }

            member.status = 'accepted';

            const allAccepted = groupInvite.members.every(
              (m) => m.status === 'accepted',
            );

            if (!allAccepted) {
              sendToPlayer(groupInvite.hostId, {
                type: 'group_invite:state',
                groupInvite,
              });
              for (const m of groupInvite.members) {
                if (!m.isBot && m.status === 'accepted') {
                  sendToPlayer(m.id, { type: 'group_invite:state', groupInvite });
                }
              }
              return;
            }

            // Verify all human members are still connected and waiting
            for (const m of groupInvite.members) {
              if (m.isBot) continue;
              const sess = players.get(m.id);
              if (!sess || !sess.ws || sess.status !== 'waiting') {
                groupInvites.delete(groupInvite.id);
                sendToPlayer(groupInvite.hostId, {
                  type: 'group_invite:state',
                  groupInvite: null,
                });
                for (const otherM of groupInvite.members) {
                  if (otherM.isBot) continue;
                  sendToPlayer(otherM.id, {
                    type: 'invite:cancelled',
                    inviteId: groupInvite.id,
                  });
                  sendToPlayer(otherM.id, {
                    type: 'group_invite:state',
                    groupInvite: null,
                  });
                }
                sendToWs(ws, {
                  type: 'error',
                  message: 'Salah satu anggota grup sudah keluar atau masuk game lain.',
                });
                return;
              }
            }

            groupInvites.delete(groupInvite.id);
            cleanupPlayerInvites(hostSession.id, true);
            for (const m of groupInvite.members) {
              if (!m.isBot) cleanupPlayerInvites(m.id, true);
            }

            const matchId = crypto.randomUUID();
            const matchPlayers: MatchPlayerState[] = [
              {
                id: hostSession.id,
                name: hostSession.name,
                colorRole: GROUP_COLOR_ROLES[0],
                selectedObjectId: null,
                score: 0,
              },
              ...groupInvite.members.map((m, idx) => ({
                id: m.id,
                name: m.name,
                colorRole: GROUP_COLOR_ROLES[idx + 1] || 'pink',
                selectedObjectId: null,
                score: 0,
                isBot: m.isBot,
              })),
            ];

            const match: MatchRoom = {
              id: matchId,
              phase: 'GAME_SELECT',
              selectedGame: null,
              gamePickedBy: null,
              boardSize: 3,
              players: matchPlayers,
              currentRound: 1,
              maxRounds: 3,
              turnPlayerId: hostSession.id,
              pieces: [],
              lastMove: null,
              ruleNotice: null,
              ruleNoticeData: null,
              roundResults: [],
              lastRoundWinnerId: null,
              lastWinningCells: [],
              kingId: null,
              createdAt: Date.now(),
            };

            matches.set(matchId, match);
            hostSession.status = 'in_match';
            hostSession.matchId = matchId;
            for (const m of groupInvite.members) {
              if (m.isBot) continue;
              const sess = players.get(m.id);
              if (sess) {
                sess.status = 'in_match';
                sess.matchId = matchId;
              }
            }

            for (const mp of match.players) {
              if (mp.isBot) continue;
              sendToPlayer(mp.id, { type: 'group_invite:state', groupInvite: null });
              sendToPlayer(mp.id, {
                type: 'match:joined',
                match: serializeMatchForPlayer(match, mp.id),
              });
            }
            broadcastLobby();
            broadcastLiveCompetitions();
            return;
          }

          if (singleInvite.toId !== responderId) {
            sendToWs(ws, {
              type: 'error',
              message: 'Undangan sudah tidak berlaku.',
            });
            return;
          }
          invites.delete(inviteId);

          const sender = players.get(singleInvite.fromId);
          const receiver = players.get(singleInvite.toId);
          if (!sender || !receiver || !sender.ws || !receiver.ws) {
            sendToWs(ws, {
              type: 'error',
              message: 'Pemain pengundang sudah keluar dari daftar tunggu.',
            });
            return;
          }

          if (!accept) {
            sendToPlayer(sender.id, {
              type: 'invite:declined',
              inviteId: singleInvite.id,
              byName: receiver.name,
            });
            return;
          }

          if (sender.status !== 'waiting' || receiver.status !== 'waiting') {
            sendToWs(ws, {
              type: 'error',
              message: 'Salah satu pemain sudah masuk ke pertandingan lain.',
            });
            return;
          }

          cleanupPlayerInvites(sender.id, true);
          cleanupPlayerInvites(receiver.id, true);

          const matchId = crypto.randomUUID();
          const match: MatchRoom = {
            id: matchId,
            phase: 'GAME_SELECT',
            selectedGame: null,
            gamePickedBy: null,
            boardSize: 3,
            players: [
              {
                id: sender.id,
                name: sender.name,
                colorRole: 'green',
                selectedObjectId: null,
                score: 0,
              },
              {
                id: receiver.id,
                name: receiver.name,
                colorRole: 'pink',
                selectedObjectId: null,
                score: 0,
              },
            ],
            currentRound: 1,
            maxRounds: 3,
            turnPlayerId: sender.id,
            pieces: [],
            lastMove: null,
            ruleNotice: null,
            ruleNoticeData: null,
            roundResults: [],
            lastRoundWinnerId: null,
            lastWinningCells: [],
            kingId: null,
            createdAt: Date.now(),
          };

          matches.set(matchId, match);
          sender.status = 'in_match';
          sender.matchId = matchId;
          receiver.status = 'in_match';
          receiver.matchId = matchId;

          sendToPlayer(sender.id, { type: 'match:joined', match });
          sendToPlayer(receiver.id, { type: 'match:joined', match });
          broadcastLobby();
          broadcastLiveCompetitions();
          break;
        }

        case 'match:select_game': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const gameId: GameId | null =
            msg.gameId === 'the-square' ||
            msg.gameId === 'cards' ||
            msg.gameId === 'uno' ||
            msg.gameId === 'xo' ||
            msg.gameId === 'imajoy-buttle' ||
            msg.gameId === 'connect4' ||
            msg.gameId === 'domino' ||
            msg.gameId === 'ludo' ||
            msg.gameId === 'kingdom-war' ||
            msg.gameId === 'lomba-imajoy'
              ? msg.gameId
              : null;
          if (!playerId || !matchId || !gameId) return;

          const match = matches.get(matchId);
          if (!match || match.phase !== 'GAME_SELECT') return;
          if (!match.players.some((p) => p.id === playerId)) return;

          if (
            match.players.length > 2 &&
            !MULTI_PLAYER_ALLOWED_GAMES.includes(gameId)
          ) {
            sendToWs(ws, {
              type: 'error',
              message:
                'Permainan ini khusus untuk 2 pemain. Pilih CARDS, UNO, IMAJOY Buttle, Domino, Ludo, Perang Kerajaan, atau LOMBA IMAJOY.',
            });
            return;
          }

          if (gameId === 'kingdom-war' && match.players.length === 3) {
            sendToWs(ws, {
              type: 'error',
              message:
                'Perang Kerajaan hanya dapat dimainkan oleh 2 atau 4 pemain (tidak dapat 3 pemain).',
            });
            return;
          }

          // System accepts the first game either player presses on
          match.selectedGame = gameId;
          match.gamePickedBy = playerId;

          if (gameId === 'cards') {
            initCardsMatchState(match);
          } else if (gameId === 'uno') {
            initUnoMatchState(match);
          } else if (gameId === 'xo') {
            initXoSetupState(match, 'infinite');
          } else if (gameId === 'connect4') {
            initConnect4SetupState(match, 'classic', 'medium');
          } else if (gameId === 'domino') {
            initDominoSetupState(match);
          } else if (gameId === 'ludo') {
            initLudoSetupState(match);
          } else if (gameId === 'kingdom-war') {
            serverKingdomStates.set(
              match.id,
              createInitialKingdomWarLobbyState(match.players),
            );
            match.phase = 'SETUP';
            for (const mp of match.players) mp.score = 0;
            match.kingId = null;
          } else if (gameId === 'lomba-imajoy') {
            initLombaSetupState(match, 1);
          } else if (gameId === 'imajoy-buttle') {
            serverButtleStates.set(
              match.id,
              createInitialButtleLobbyState(match.players),
            );
            match.phase = 'SETUP';
            for (const mp of match.players) mp.score = 0;
            match.kingId = null;
          } else {
            match.phase = 'SETUP';
          }
          broadcastMatch(match);
          if (gameId === 'uno' && match.turnPlayerId === BOT_PLAYER_ID) {
            scheduleBotUnoMove(match.id);
          }
          break;
        }

        case 'match:select_object': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const objectId = typeof msg.objectId === 'string' ? msg.objectId : '';
          if (!playerId || !matchId || !objectId) return;

          const match = matches.get(matchId);
          if (!match || match.phase !== 'SETUP') return;

          const me = match.players.find((p) => p.id === playerId);
          const other = match.players.find((p) => p.id !== playerId);
          if (!me || !other) return;

          if (other.selectedObjectId === objectId) {
            if (other.isBot) {
              other.selectedObjectId = null;
            } else {
              sendToWs(ws, {
                type: 'error',
                message: 'Objek 3D ini sudah dipilih oleh lawanmu. Silakan pilih yang lain!',
              });
              return;
            }
          }

          me.selectedObjectId = objectId;
          broadcastMatch(match);

          if (other.isBot && !other.selectedObjectId) {
            clearBotTimer(match.id);
            const timer = setTimeout(() => {
              botTimers.delete(match.id);
              const curr = matches.get(match.id);
              if (!curr || curr.phase !== 'SETUP') return;
              const botP = curr.players.find((p) => p.isBot);
              const humanP = curr.players.find((p) => !p.isBot);
              if (!botP || botP.selectedObjectId) return;
              const available = BOT_OBJECT_IDS.filter(
                (id) => id !== humanP?.selectedObjectId,
              );
              botP.selectedObjectId =
                available[Math.floor(Math.random() * available.length)] || 'berlian-pink';
              broadcastMatch(curr);
            }, 320);
            botTimers.set(match.id, timer);
          }
          break;
        }

        case 'match:select_size': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const size = msg.size === 3 || msg.size === 5 || msg.size === 7 ? msg.size : null;
          if (!playerId || !matchId || !size) return;

          const match = matches.get(matchId);
          if (!match || match.phase !== 'SETUP') return;
          if (!match.players.some((p) => p.id === playerId)) return;

          match.boardSize = size;
          broadcastMatch(match);
          break;
        }

        case 'match:select_rounds': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const rounds: RoundCount | null =
            msg.rounds === 3 || msg.rounds === 5 || msg.rounds === 7
              ? msg.rounds
              : null;
          if (!playerId || !matchId || !rounds) return;

          const match = matches.get(matchId);
          if (!match || match.phase !== 'SETUP') return;
          if (!match.players.some((p) => p.id === playerId)) return;

          match.maxRounds = rounds;
          broadcastMatch(match);
          break;
        }

        case 'match:start_play': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          if (!match || match.phase !== 'SETUP') return;
          if (!match.players.some((p) => p.id === playerId)) return;

          const [p1, p2] = match.players;
          if (!p1.selectedObjectId || !p2.selectedObjectId) {
            sendToWs(ws, {
              type: 'error',
              message: 'Kedua pemain harus memilih objek 3D terlebih dahulu.',
            });
            return;
          }
          if (p1.selectedObjectId === p2.selectedObjectId) {
            sendToWs(ws, {
              type: 'error',
              message: 'Kedua pemain tidak boleh memilih objek 3D yang sama.',
            });
            return;
          }

          match.phase = 'PLAYING';
          match.currentRound = 1;
          p1.score = 0;
          p2.score = 0;
          match.roundResults = [];
          match.lastRoundWinnerId = null;
          match.lastWinningCells = [];
          match.kingId = null;
          match.lastMove = null;
          match.ruleNotice = null;
          match.ruleNoticeData = null;
          match.turnPlayerId = p1.id;
          match.pieces = createInitialPieces(match.boardSize, p1.id, p2.id);

          broadcastMatch(match);
          break;
        }

        case 'match:move_piece': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const pieceId = typeof msg.pieceId === 'string' ? msg.pieceId : '';
          const toRow = typeof msg.toRow === 'number' ? msg.toRow : -1;
          const toCol = typeof msg.toCol === 'number' ? msg.toCol : -1;
          if (!playerId || !matchId || !pieceId) return;

          const match = matches.get(matchId);
          if (!match) return;

          applyMoveAndAdvance(match, playerId, pieceId, toRow, toCol);
          break;
        }

        case 'match:next_round': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          if (!match || match.phase !== 'ROUND_OVER') return;
          if (!match.players.some((p) => p.id === playerId)) return;

          clearBotTimer(match.id);

          if (match.selectedGame === 'xo') {
            startXoRound(match, match.currentRound + 1);
            broadcastMatch(match);
            if (match.turnPlayerId === BOT_PLAYER_ID) {
              scheduleBotXoMove(match.id);
            }
            break;
          }

          if (match.selectedGame === 'connect4') {
            startConnect4Round(match, match.currentRound + 1);
            broadcastMatch(match);
            if (match.turnPlayerId === BOT_PLAYER_ID) {
              scheduleBotConnect4Move(match.id);
            }
            break;
          }

          if (match.selectedGame === 'domino') {
            match.currentRound += 1;
            startDominoRound(match);
            broadcastMatch(match);
            if (match.turnPlayerId === BOT_PLAYER_ID) {
              scheduleBotDominoMove(match.id);
            }
            break;
          }

          match.currentRound += 1;
          match.phase = 'PLAYING';
          match.lastMove = null;
          match.ruleNotice = null;
          match.ruleNoticeData = null;
          match.lastRoundWinnerId = null;
          match.lastWinningCells = [];

          // Alternate starter per round for fairness
          const starterIndex = (match.currentRound - 1) % 2;
          const starter = match.players[starterIndex];
          match.turnPlayerId = starter.id;
          match.pieces = createInitialPieces(
            match.boardSize,
            match.players[0].id,
            match.players[1].id,
          );

          broadcastMatch(match);
          if (starter.isBot) {
            scheduleBotMove(match.id);
          }
          break;
        }

        case 'cards:play': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const action =
            msg.action === 'capture' || msg.action === 'build' || msg.action === 'trail'
              ? msg.action
              : null;
          const cardId = typeof msg.cardId === 'string' ? msg.cardId : '';
          const targetGroupIds = Array.isArray(msg.targetGroupIds)
            ? msg.targetGroupIds.filter((x): x is string => typeof x === 'string')
            : [];
          if (!playerId || !matchId || !action || !cardId) return;

          const match = matches.get(matchId);
          if (!match) return;

          const err = applyCardsAction(
            match,
            playerId,
            action,
            cardId,
            targetGroupIds,
          );
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          }
          break;
        }

        case 'uno:pick_color': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId || !isValidUnoColor(msg.color)) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyUnoPickColor(match, playerId, msg.color);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'uno:play': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const cardId = typeof msg.cardId === 'string' ? msg.cardId : '';
          const chosenColor = isValidUnoColor(msg.chosenColor) ? msg.chosenColor : undefined;
          if (!playerId || !matchId || !cardId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyUnoPlayCard(match, playerId, cardId, chosenColor);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'uno:draw': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyUnoDrawCard(match, playerId);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'uno:pass': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyUnoPassTurn(match, playerId);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'uno:shout_uno': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyUnoShout(match, playerId);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'uno:catch_uno': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyUnoCatch(match, playerId);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'uno:respond_wd4': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const choice =
            msg.choice === 'accept' || msg.choice === 'challenge' ? msg.choice : null;
          if (!playerId || !matchId || !choice) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyUnoRespondWd4(match, playerId, choice);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'xo:config': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'xo' || match.phase !== 'SETUP') return;
          if (!match.players.some((p) => p.id === playerId)) return;

          const state = serverXoStates.get(match.id);
          if (!state) return;

          if (msg.mode === 'classic' || msg.mode === 'infinite' || msg.mode === 'mega') {
            const { gridSize, winLength } = getXoDimensions(msg.mode);
            state.mode = msg.mode;
            state.gridSize = gridSize;
            state.winLength = winLength;
            state.board = Array(gridSize * gridSize).fill(null);
            state.markQueues = {
              [match.players[0].id]: [],
              [match.players[1].id]: [],
            };
          }
          if (msg.rounds === 3 || msg.rounds === 5 || msg.rounds === 7) {
            match.maxRounds = msg.rounds;
          }
          broadcastMatch(match);
          break;
        }

        case 'xo:start': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'xo' || match.phase !== 'SETUP') return;
          if (!match.players.some((p) => p.id === playerId)) return;

          match.players[0].score = 0;
          match.players[1].score = 0;
          match.roundResults = [];
          match.kingId = null;
          startXoRound(match, 1);
          broadcastMatch(match);
          if (match.turnPlayerId === BOT_PLAYER_ID) {
            scheduleBotXoMove(match.id);
          }
          break;
        }

        case 'xo:move': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const cellIndex = typeof msg.cellIndex === 'number' ? msg.cellIndex : -1;
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyXoMove(match, playerId, cellIndex);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'connect4:config': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'connect4' || match.phase !== 'SETUP') {
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;

          const state = serverConnect4States.get(match.id);
          if (!state) return;

          if (msg.variant === 'classic' || msg.variant === 'wide') {
            const { cols, rows } = getConnect4Dimensions(msg.variant);
            state.variant = msg.variant;
            state.cols = cols;
            state.rows = rows;
            state.board = Array(cols * rows).fill(null);
            state.winningIndices = [];
            state.isDraw = false;
            state.lastMove = null;
          }
          if (
            msg.difficulty === 'easy' ||
            msg.difficulty === 'medium' ||
            msg.difficulty === 'hard'
          ) {
            state.difficulty = msg.difficulty;
          }
          if (msg.rounds === 3 || msg.rounds === 5 || msg.rounds === 7) {
            match.maxRounds = msg.rounds;
          }
          broadcastMatch(match);
          break;
        }

        case 'connect4:start': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'connect4' || match.phase !== 'SETUP') {
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;

          match.players[0].score = 0;
          match.players[1].score = 0;
          match.roundResults = [];
          match.kingId = null;
          startConnect4Round(match, 1);
          broadcastMatch(match);
          if (match.turnPlayerId === BOT_PLAYER_ID) {
            scheduleBotConnect4Move(match.id);
          }
          break;
        }

        case 'connect4:drop': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const col = typeof msg.col === 'number' ? Math.floor(msg.col) : -1;
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyConnect4Drop(match, playerId, col);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'domino:config': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'domino' || match.phase !== 'SETUP') return;
          if (!match.players.some((p) => p.id === playerId)) return;
          const state = serverDominoStates.get(match.id);
          if (!state) return;

          if (msg.mode === 'draw' || msg.mode === 'block') {
            state.mode = msg.mode;
          }
          if (
            msg.difficulty === 'easy' ||
            msg.difficulty === 'medium' ||
            msg.difficulty === 'hard'
          ) {
            state.difficulty = msg.difficulty;
          }
          if (msg.targetScore === 50 || msg.targetScore === 100 || msg.targetScore === 150) {
            state.targetScore = msg.targetScore;
          }
          broadcastMatch(match);
          break;
        }

        case 'domino:start': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'domino' || match.phase !== 'SETUP') return;
          if (!match.players.some((p) => p.id === playerId)) return;

          for (const mp of match.players) {
            mp.score = 0;
          }
          match.roundResults = [];
          match.kingId = null;
          match.currentRound = 1;
          startDominoRound(match);
          broadcastMatch(match);
          if (match.turnPlayerId === BOT_PLAYER_ID) {
            scheduleBotDominoMove(match.id);
          }
          break;
        }

        case 'domino:play': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const tileId = typeof msg.tileId === 'string' ? msg.tileId : '';
          const side = msg.side === 'left' || msg.side === 'right' ? msg.side : null;
          if (!playerId || !matchId || !tileId || !side) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyDominoPlay(match, playerId, tileId, side);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'domino:draw': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyDominoDraw(match, playerId);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'domino:pass': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyDominoPass(match, playerId);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'buttle:select_color': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const colorId = typeof msg.colorId === 'string' ? msg.colorId : '';
          if (!playerId || !matchId) return;
          const validColor = BUTTLE_COLOR_PALETTE.find((c) => c.id === colorId);
          if (!validColor) return;

          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'imajoy-buttle' || match.phase !== 'SETUP') {
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;
          const state = serverButtleStates.get(match.id);
          if (!state) return;

          const conflictOther = match.players.find(
            (p) => p.id !== playerId && state.selectedColors[p.id] === validColor.id,
          );
          if (conflictOther) {
            if (conflictOther.isBot) {
              const takenByOthers = new Set(
                match.players
                  .filter((p) => p.id !== conflictOther.id)
                  .map((p) => state.selectedColors[p.id]),
              );
              takenByOthers.add(validColor.id);
              const alt = BUTTLE_COLOR_PALETTE.find((c) => !takenByOthers.has(c.id));
              if (alt) state.selectedColors[conflictOther.id] = alt.id;
            } else {
              sendToWs(ws, {
                type: 'error',
                message: 'Warna ini sudah dipakai pemain lain. Pilih warna yang berbeda.',
              });
              return;
            }
          }

          state.selectedColors[playerId] = validColor.id as ButtleColorId;
          const rebuilt = buildFreshButtleMatch({
            gridSize: state.gridSize,
            playerMode: state.playerMode,
            difficulty: state.difficulty,
            matchPlayers: match.players,
            selectedColors: state.selectedColors,
          });
          serverButtleStates.set(match.id, rebuilt);
          broadcastMatch(match);
          break;
        }

        case 'buttle:config': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'imajoy-buttle' || match.phase !== 'SETUP') {
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;
          const state = serverButtleStates.get(match.id);
          if (!state) return;

          const nextDiff: ButtleDifficulty =
            msg.difficulty === 'easy' ||
            msg.difficulty === 'medium' ||
            msg.difficulty === 'hard'
              ? msg.difficulty
              : state.difficulty;

          const nextGridSize: ButtleGridSize =
            msg.gridSize === 6 || msg.gridSize === 7 || msg.gridSize === 8
              ? msg.gridSize
              : state.gridSize;

          const requestedMode: ButtlePlayerMode =
            match.players.length === 4
              ? '4p'
              : match.players.length === 3
                ? '3p'
                : msg.playerMode === '4p'
                  ? '4p'
                  : '2p';

          const rebuilt = buildFreshButtleMatch({
            gridSize: nextGridSize,
            playerMode: requestedMode,
            difficulty: nextDiff,
            matchPlayers: match.players,
            selectedColors: state.selectedColors,
          });
          serverButtleStates.set(match.id, rebuilt);
          broadcastMatch(match);
          break;
        }

        case 'buttle:start': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'imajoy-buttle' || match.phase !== 'SETUP') {
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;

          const prevState = serverButtleStates.get(match.id);
          const fresh = buildFreshButtleMatch({
            gridSize: prevState?.gridSize || BUTTLE_CONFIG.GRID_SIZE,
            playerMode: prevState?.playerMode || '2p',
            difficulty: prevState?.difficulty || 'medium',
            matchPlayers: match.players,
            selectedColors: prevState?.selectedColors || {},
          });
          serverButtleStates.set(match.id, fresh);

          match.phase = 'PLAYING';
          for (const mp of match.players) mp.score = 0;
          match.kingId = null;
          broadcastMatch(match);
          startButtleLoop(match.id);
          break;
        }

        case 'buttle:attack': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const soldiers = typeof msg.soldiers === 'number' ? msg.soldiers : 0;
          const leavePerCapture =
            typeof msg.leavePerCapture === 'number' ? msg.leavePerCapture : 0;
          const rawPath = Array.isArray(msg.path) ? msg.path : [];
          const cleanPath = rawPath
            .filter(
              (pt): pt is { row: number; col: number } =>
                Boolean(pt) &&
                typeof pt.row === 'number' &&
                typeof pt.col === 'number',
            )
            .map((pt) => ({ row: Math.floor(pt.row), col: Math.floor(pt.col) }));
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          const state = serverButtleStates.get(matchId);
          if (!match || !state || match.selectedGame !== 'imajoy-buttle' || match.phase !== 'PLAYING') {
            return;
          }
          const err = dispatchButtleArmy(
            state,
            playerId,
            soldiers,
            leavePerCapture,
            cleanPath,
          );
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'buttle:upgrade': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          const state = serverButtleStates.get(matchId);
          if (!match || !state || match.selectedGame !== 'imajoy-buttle' || match.phase !== 'PLAYING') {
            return;
          }
          const err = upgradeButtleCastle(state, playerId);
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'buttle:rebuild': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          const state = serverButtleStates.get(matchId);
          if (!match || !state || match.selectedGame !== 'imajoy-buttle' || match.phase !== 'PLAYING') {
            return;
          }
          const err = rebuildButtleCastle(state, playerId);
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'buttle:place_defense': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const kind =
            msg.kind === 'landmine' || msg.kind === 'fortification'
              ? (msg.kind as ButtleTrapKind)
              : null;
          const row = typeof msg.row === 'number' ? Math.floor(msg.row) : -1;
          const col = typeof msg.col === 'number' ? Math.floor(msg.col) : -1;
          if (!playerId || !matchId || !kind) return;
          const match = matches.get(matchId);
          const state = serverButtleStates.get(matchId);
          if (!match || !state || match.selectedGame !== 'imajoy-buttle' || match.phase !== 'PLAYING') {
            return;
          }
          const err = placeButtleDefense(state, playerId, kind, row, col);
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'ludo:select_color': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const color =
            msg.color === 'red' ||
            msg.color === 'green' ||
            msg.color === 'yellow' ||
            msg.color === 'blue'
              ? (msg.color as LudoColorId)
              : null;
          if (!playerId || !matchId || !color) return;

          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'ludo' || match.phase !== 'SETUP') {
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;
          const state = serverLudoStates.get(match.id);
          if (!state) return;

          const conflictOther = match.players.find(
            (p) => p.id !== playerId && state.selectedColors[p.id] === color,
          );
          if (conflictOther) {
            if (conflictOther.isBot) {
              const taken = new Set(
                match.players
                  .filter((p) => p.id !== conflictOther.id)
                  .map((p) => state.selectedColors[p.id]),
              );
              taken.add(color);
              const alt = LUDO_COLORS.find((c) => !taken.has(c));
              if (alt) state.selectedColors[conflictOther.id] = alt;
            } else {
              sendToWs(ws, {
                type: 'error',
                message: 'Warna ini sudah dipilih pemain lain.',
              });
              return;
            }
          }

          state.selectedColors[playerId] = color;
          state.players = buildLudoPlayersFromColors(
            match.players,
            state.selectedColors,
          );
          broadcastMatch(match);
          break;
        }

        case 'ludo:config': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'ludo' || match.phase !== 'SETUP') {
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;
          const state = serverLudoStates.get(match.id);
          if (!state) return;

          if (
            msg.difficulty === 'easy' ||
            msg.difficulty === 'medium' ||
            msg.difficulty === 'hard'
          ) {
            state.difficulty = msg.difficulty;
          }
          broadcastMatch(match);
          break;
        }

        case 'ludo:start': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.selectedGame !== 'ludo' || match.phase !== 'SETUP') {
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;
          startLudoMatch(match);
          broadcastMatch(match);
          if (match.turnPlayerId === BOT_PLAYER_ID) {
            scheduleBotLudoMove(match.id);
          }
          break;
        }

        case 'ludo:pick_card': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const slotIndex =
            typeof msg.slotIndex === 'number' ? Math.floor(msg.slotIndex) : -1;
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyLudoPickCard(match, playerId, slotIndex);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'ludo:move_token': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const tokenIndex =
            typeof msg.tokenIndex === 'number' ? Math.floor(msg.tokenIndex) : -1;
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match) return;
          const err = applyLudoMoveToken(match, playerId, tokenIndex);
          if (err) sendToWs(ws, { type: 'error', message: err });
          break;
        }

        case 'kingdom:select_color': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const color = KINGDOM_COLORS.find((c) => c === msg.color) as
            | KingdomWarColorId
            | undefined;
          if (!playerId || !matchId || !color) return;

          const match = matches.get(matchId);
          const state = serverKingdomStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'kingdom-war' ||
            match.phase !== 'SETUP'
          ) {
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;

          const conflictOther = match.players.find(
            (p) => p.id !== playerId && state.selectedColors[p.id] === color,
          );
          if (conflictOther) {
            if (conflictOther.isBot) {
              const taken = new Set(
                match.players
                  .filter((p) => p.id !== conflictOther.id)
                  .map((p) => state.selectedColors[p.id]),
              );
              taken.add(color);
              const alt = KINGDOM_COLORS.find((c) => !taken.has(c));
              if (alt) state.selectedColors[conflictOther.id] = alt;
            } else {
              sendToWs(ws, {
                type: 'error',
                message: 'Warna ini sudah dipilih pemain lain.',
              });
              return;
            }
          }

          state.selectedColors[playerId] = color;
          rebuildKingdomWarLobbyPlayers(state, match.players);
          broadcastMatch(match);
          break;
        }

        case 'kingdom:config': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          const state = serverKingdomStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'kingdom-war' ||
            match.phase !== 'SETUP'
          ) {
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;
          if (
            msg.difficulty === 'easy' ||
            msg.difficulty === 'medium' ||
            msg.difficulty === 'hard'
          ) {
            state.difficulty = msg.difficulty as KingdomWarDifficulty;
          }
          broadcastMatch(match);
          break;
        }

        case 'kingdom:start': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          const prev = serverKingdomStates.get(matchId);
          if (
            !match ||
            match.selectedGame !== 'kingdom-war' ||
            match.phase !== 'SETUP'
          ) {
            return;
          }
          if (match.players.length !== 2 && match.players.length !== 4) {
            sendToWs(ws, {
              type: 'error',
              message: 'Perang Kerajaan hanya bisa dimulai oleh 2 atau 4 pemain.',
            });
            return;
          }
          if (!match.players.some((p) => p.id === playerId)) return;

          const fresh = startKingdomWarPrep(
            match.players,
            prev?.selectedColors || {},
            prev?.difficulty || 'medium',
          );
          serverKingdomStates.set(match.id, fresh);
          match.phase = 'PLAYING';
          for (const mp of match.players) mp.score = 0;
          match.kingId = null;
          broadcastMatch(match);
          startKingdomWarLoop(match.id);
          break;
        }

        case 'kingdom:buy_unit': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const unitType =
            msg.unitType === 'warrior' ||
            msg.unitType === 'armored' ||
            msg.unitType === 'archer' ||
            msg.unitType === 'catapult'
              ? (msg.unitType as KingdomWarUnitType)
              : null;
          const half = Boolean(msg.half);
          if (!playerId || !matchId || !unitType) return;

          const rawSp = msg.spawnPoint as
            | { x?: unknown; z?: unknown }
            | undefined;
          const spawnPoint =
            rawSp &&
            typeof rawSp.x === 'number' &&
            typeof rawSp.z === 'number' &&
            Number.isFinite(rawSp.x) &&
            Number.isFinite(rawSp.z)
              ? { x: rawSp.x, z: rawSp.z }
              : undefined;

          const match = matches.get(matchId);
          const state = serverKingdomStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'kingdom-war' ||
            match.phase !== 'PLAYING'
          ) {
            return;
          }
          const err = buyKingdomWarUnit(
            state,
            playerId,
            unitType,
            half,
            spawnPoint,
          );
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'kingdom:set_staging': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const targetPlayerId =
            typeof msg.targetPlayerId === 'string' ? msg.targetPlayerId : '';
          if (!playerId || !matchId || !targetPlayerId) return;

          const match = matches.get(matchId);
          const state = serverKingdomStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'kingdom-war' ||
            match.phase !== 'PLAYING'
          ) {
            return;
          }
          const err = setKingdomWarStaging(state, playerId, targetPlayerId);
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'kingdom:merge': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const sourceId = typeof msg.sourceId === 'string' ? msg.sourceId : '';
          const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
          if (!playerId || !matchId || !sourceId || !targetId) return;

          const match = matches.get(matchId);
          const state = serverKingdomStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'kingdom-war' ||
            match.phase !== 'PLAYING'
          ) {
            return;
          }
          const err = mergeKingdomWarBattalions(
            state,
            playerId,
            sourceId,
            targetId,
          );
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'kingdom:offer_collab': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const targetPlayerId =
            typeof msg.targetPlayerId === 'string' ? msg.targetPlayerId : '';
          if (!playerId || !matchId || !targetPlayerId) return;

          const match = matches.get(matchId);
          const state = serverKingdomStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'kingdom-war' ||
            match.phase !== 'PLAYING'
          ) {
            return;
          }
          const err = offerKingdomWarCollab(state, playerId, targetPlayerId);
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'kingdom:respond_collab': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const offerId = typeof msg.offerId === 'string' ? msg.offerId : '';
          const accept = Boolean(msg.accept);
          if (!playerId || !matchId || !offerId) return;

          const match = matches.get(matchId);
          const state = serverKingdomStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'kingdom-war' ||
            match.phase !== 'PLAYING'
          ) {
            return;
          }
          const err = respondKingdomWarCollab(state, playerId, offerId, accept);
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'kingdom:ready': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          const state = serverKingdomStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'kingdom-war' ||
            match.phase !== 'PLAYING'
          ) {
            return;
          }
          const res = toggleKingdomWarReady(state, playerId);
          if (res.error) {
            sendToWs(ws, { type: 'error', message: res.error });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'kingdom:move_army': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const battalionId =
            typeof msg.battalionId === 'string' ? msg.battalionId : '';
          const rawWaypoints = Array.isArray(msg.waypoints)
            ? msg.waypoints
            : [];
          const cleanWaypoints: KingdomWarPoint[] = rawWaypoints
            .filter(
              (pt): pt is KingdomWarPoint =>
                Boolean(pt) &&
                typeof pt.x === 'number' &&
                Number.isFinite(pt.x) &&
                typeof pt.z === 'number' &&
                Number.isFinite(pt.z),
            )
            .slice(0, 64);
          if (!playerId || !matchId || !battalionId) return;

          const match = matches.get(matchId);
          const state = serverKingdomStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'kingdom-war' ||
            match.phase !== 'PLAYING'
          ) {
            return;
          }
          const err = moveKingdomWarArmy(
            state,
            playerId,
            battalionId,
            cleanWaypoints,
          );
          if (err) {
            sendToWs(ws, { type: 'error', message: err });
          } else {
            broadcastMatch(match);
          }
          break;
        }

        case 'lomba:select_color': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const color =
            msg.color === 'red' ||
            msg.color === 'blue' ||
            msg.color === 'green' ||
            msg.color === 'pink'
              ? (msg.color as LombaColorId)
              : null;
          if (!playerId || !matchId || !color) return;

          const match = matches.get(matchId);
          const state = serverLombaStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'lomba-imajoy' ||
            match.phase !== 'SETUP'
          ) {
            return;
          }

          const lp = state.players.find((p) => p.id === playerId);
          if (lp) {
            lp.color = color;
            lp.colorHex = LOMBA_COLORS[color].hex;
            broadcastMatch(match);
          }
          break;
        }

        case 'lomba:select_track': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const rawTrack = Number(msg.trackId);
          const trackId = LOMBA_TRACKS.some((t) => t.id === rawTrack)
            ? (rawTrack as LombaTrackId)
            : null;
          if (!playerId || !matchId || !trackId) return;

          const match = matches.get(matchId);
          const prevState = serverLombaStates.get(matchId);
          if (
            !match ||
            !prevState ||
            match.selectedGame !== 'lomba-imajoy' ||
            match.phase !== 'SETUP'
          ) {
            return;
          }
          // Host selects track
          if (match.players[0]?.id !== playerId) return;

          const colorMap: Record<string, LombaColorId> = {};
          for (const p of prevState.players) colorMap[p.id] = p.color;
          initLombaSetupState(match, trackId, colorMap);
          broadcastMatch(match);
          break;
        }

        case 'lomba:start': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          const prevState = serverLombaStates.get(matchId);
          if (
            !match ||
            !prevState ||
            match.selectedGame !== 'lomba-imajoy' ||
            match.phase !== 'SETUP'
          ) {
            return;
          }
          if (match.players[0]?.id !== playerId) return;

          const colorMap: Record<string, LombaColorId> = {};
          for (const p of prevState.players) colorMap[p.id] = p.color;
          const freshState = createInitialLombaState(
            prevState.trackId,
            match.players.map((mp, idx) => ({
              id: mp.id,
              name: mp.name,
              isBot: Boolean(mp.isBot),
              color:
                colorMap[mp.id] ||
                LOMBA_DEFAULT_COLORS[idx % LOMBA_DEFAULT_COLORS.length],
            })),
          );
          serverLombaStates.set(match.id, freshState);
          match.phase = 'PLAYING';
          broadcastMatch(match);
          broadcastLiveCompetitions();
          startLombaLoop(match.id);
          break;
        }

        case 'lomba:input': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          const state = serverLombaStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'lomba-imajoy' ||
            match.phase !== 'PLAYING'
          ) {
            return;
          }

          const lp = state.players.find((p) => p.id === playerId);
          if (lp && !lp.finished) {
            const rawThrottle = Number(msg.throttle);
            const rawSteer = Number(msg.steer);
            if (Number.isFinite(rawThrottle)) {
              lp.throttle = Math.max(-1, Math.min(1, rawThrottle));
            }
            if (Number.isFinite(rawSteer)) {
              lp.steer = Math.max(-1, Math.min(1, rawSteer));
            }
          }
          break;
        }

        case 'lomba:fire_rocket': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          const state = serverLombaStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'lomba-imajoy' ||
            match.phase !== 'PLAYING' ||
            state.phaseStep !== 'racing'
          ) {
            return;
          }

          const lp = state.players.find((p) => p.id === playerId);
          if (lp && lp.rockets > 0 && !lp.finished) {
            lp.rockets--;
            state.rockets.push({
              id: `rkt_${Date.now()}_${playerId}`,
              ownerId: playerId,
              colorHex: lp.colorHex,
              progress: lp.progress + 0.012,
              lateralOffset: lp.lateralOffset,
              speed: 350,
              createdAt: Date.now(),
            });
            broadcastMatch(match);
          }
          break;
        }

        case 'lomba:drop_trap': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          const state = serverLombaStates.get(matchId);
          if (
            !match ||
            !state ||
            match.selectedGame !== 'lomba-imajoy' ||
            match.phase !== 'PLAYING' ||
            state.phaseStep !== 'racing'
          ) {
            return;
          }

          const lp = state.players.find((p) => p.id === playerId);
          if (lp && lp.traps > 0 && !lp.finished) {
            lp.traps--;
            state.traps.push({
              id: `trap_${Date.now()}_${playerId}`,
              ownerId: playerId,
              colorHex: lp.colorHex,
              progress: Math.max(0, lp.progress - 0.012),
              lateralOffset: lp.lateralOffset,
              active: true,
              createdAt: Date.now(),
            });
            broadcastMatch(match);
          }
          break;
        }

        case 'match:replay': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          if (!match || match.phase !== 'MATCH_OVER') return;
          if (!match.players.some((p) => p.id === playerId)) return;

          clearBotTimer(match.id);
          clearButtleTimer(match.id);
          clearLudoTurnTimer(match.id);
          clearKingdomTimer(match.id);
          clearLombaTimer(match.id);

          if (match.selectedGame === 'cards') {
            initCardsMatchState(match);
          } else if (match.selectedGame === 'uno') {
            initUnoMatchState(match);
          } else if (match.selectedGame === 'xo') {
            const prevMode = serverXoStates.get(match.id)?.mode || 'infinite';
            const prevRounds = match.maxRounds;
            initXoSetupState(match, prevMode);
            match.maxRounds = prevRounds;
          } else if (match.selectedGame === 'connect4') {
            const prev = serverConnect4States.get(match.id);
            const prevRounds = match.maxRounds;
            initConnect4SetupState(
              match,
              prev?.variant || 'classic',
              prev?.difficulty || 'medium',
            );
            match.maxRounds = prevRounds;
          } else if (match.selectedGame === 'domino') {
            const prev = serverDominoStates.get(match.id);
            initDominoSetupState(match);
            const nextState = serverDominoStates.get(match.id);
            if (prev && nextState) {
              nextState.mode = prev.mode;
              nextState.difficulty = prev.difficulty;
              nextState.targetScore = prev.targetScore;
            }
          } else if (match.selectedGame === 'ludo') {
            const prev = serverLudoStates.get(match.id);
            initLudoSetupState(
              match,
              prev?.selectedColors,
              prev?.difficulty || 'medium',
            );
          } else if (match.selectedGame === 'kingdom-war') {
            const prev = serverKingdomStates.get(match.id);
            serverKingdomStates.set(
              match.id,
              createInitialKingdomWarLobbyState(
                match.players,
                prev?.selectedColors,
                prev?.difficulty || 'medium',
              ),
            );
            match.phase = 'SETUP';
            for (const mp of match.players) mp.score = 0;
            match.kingId = null;
          } else if (match.selectedGame === 'lomba-imajoy') {
            const prev = serverLombaStates.get(match.id);
            const colorMap: Record<string, LombaColorId> = {};
            if (prev) {
              for (const p of prev.players) colorMap[p.id] = p.color;
            }
            initLombaSetupState(match, prev?.trackId || 1, colorMap);
          } else if (match.selectedGame === 'imajoy-buttle') {
            const prev = serverButtleStates.get(match.id);
            serverButtleStates.set(
              match.id,
              buildFreshButtleMatch({
                gridSize: prev?.gridSize || BUTTLE_CONFIG.GRID_SIZE,
                playerMode: prev?.playerMode || '2p',
                difficulty: prev?.difficulty || 'medium',
                matchPlayers: match.players,
                selectedColors: prev?.selectedColors || {},
              }),
            );
            match.phase = 'SETUP';
            for (const mp of match.players) mp.score = 0;
            match.kingId = null;
          } else {
            match.phase = 'SETUP';
            match.currentRound = 1;
            for (const mp of match.players) mp.score = 0;
            match.roundResults = [];
            match.lastRoundWinnerId = null;
            match.lastWinningCells = [];
            match.kingId = null;
            match.lastMove = null;
            match.ruleNotice = null;
            match.ruleNoticeData = null;
            match.pieces = [];
          }

          broadcastMatch(match);
          if (match.selectedGame === 'uno' && match.turnPlayerId === BOT_PLAYER_ID) {
            scheduleBotUnoMove(match.id);
          }
          break;
        }

        case 'match:back_to_games': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          if (!match) return;
          if (!match.players.some((p) => p.id === playerId)) return;

          clearBotTimer(matchId);
          clearButtleTimer(matchId);
          clearLudoTurnTimer(matchId);
          clearKingdomTimer(matchId);
          clearLombaTimer(matchId);
          serverCardsStates.delete(matchId);
          serverUnoStates.delete(matchId);
          serverXoStates.delete(matchId);
          serverConnect4States.delete(matchId);
          serverButtleStates.delete(matchId);
          serverDominoStates.delete(matchId);
          serverLudoStates.delete(matchId);
          serverKingdomStates.delete(matchId);
          serverLombaStates.delete(matchId);

          match.phase = 'GAME_SELECT';
          match.selectedGame = null;
          match.gamePickedBy = null;
          match.currentRound = 1;
          for (const mp of match.players) {
            mp.score = 0;
            mp.selectedObjectId = null;
          }
          match.roundResults = [];
          match.lastRoundWinnerId = null;
          match.lastWinningCells = [];
          match.kingId = null;
          match.lastMove = null;
          match.ruleNotice = null;
          match.ruleNoticeData = null;
          match.pieces = [];

          broadcastMatch(match);
          break;
        }

        case 'match:leave': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          if (!match) return;

          clearBotTimer(matchId);
          clearButtleTimer(matchId);
          clearLudoTurnTimer(matchId);
          clearKingdomTimer(matchId);
          clearLombaTimer(matchId);
          serverCardsStates.delete(matchId);
          serverUnoStates.delete(matchId);
          serverXoStates.delete(matchId);
          serverConnect4States.delete(matchId);
          serverButtleStates.delete(matchId);
          serverDominoStates.delete(matchId);
          serverLudoStates.delete(matchId);
          serverKingdomStates.delete(matchId);
          serverLombaStates.delete(matchId);
          const leaver = players.get(playerId);

          for (const mp of match.players) {
            if (mp.isBot) continue;
            const sess = players.get(mp.id);
            if (sess) {
              sess.status = 'waiting';
              sess.matchId = null;
            }
          }
          matches.delete(matchId);

          for (const mp of match.players) {
            if (mp.id === playerId || mp.isBot) continue;
            sendToPlayer(mp.id, {
              type: 'match:opponent_left',
              message: `${leaver?.name || 'Lawan'} kembali ke daftar tunggu.`,
            });
          }
          sendToPlayer(playerId, { type: 'match:left' });
          broadcastLobby();
          broadcastLiveCompetitions();
          break;
        }

        case 'matchmaking:join': {
          const playerId = clientInfo.playerId;
          if (!playerId) return;
          const session = players.get(playerId);
          if (!session) return;
          const acc = session.accountEmail ? accountStore.getVerifiedAccount(session.accountEmail) : null;
          if (!acc || !acc.verified || acc.blocked) {
            sendToWs(ws, { type: 'error', message: 'Fitur cari pasangan khusus untuk email terdaftar dan terverifikasi.' });
            return;
          }
          if (!matchmakingQueue.includes(playerId)) {
            matchmakingQueue.push(playerId);
          }
          if (matchmakingQueue.length >= 2) {
            const p1Id = matchmakingQueue.shift()!;
            const p2Id = matchmakingQueue.shift()!;
            const s1 = players.get(p1Id);
            const s2 = players.get(p2Id);
            if (s1 && s2 && s1.ws && s2.ws && s1.ws.readyState === WebSocket.OPEN && s2.ws.readyState === WebSocket.OPEN) {
              const matchId = crypto.randomUUID();
              const room: MatchRoom = {
                id: matchId,
                players: [
                  { id: s1.id, name: s1.name, score: 0, selectedObjectId: null, colorRole: 'green' },
                  { id: s2.id, name: s2.name, score: 0, selectedObjectId: null, colorRole: 'pink' },
                ],
                phase: 'MATCHMAKING_FOUND',
                selectedGame: null,
                gamePickedBy: null,
                boardSize: 3,
                currentRound: 1,
                maxRounds: 3,
                turnPlayerId: s1.id,
                roundResults: [],
                lastRoundWinnerId: null,
                lastWinningCells: [],
                kingId: null,
                lastMove: null,
                ruleNotice: null,
                ruleNoticeData: null,
                pieces: [],
                createdAt: Date.now(),
              };
              matches.set(matchId, room);
              s1.status = 'in_match';
              s1.matchId = matchId;
              s2.status = 'in_match';
              s2.matchId = matchId;
              sendToPlayer(p1Id, { type: 'match:joined', match: serializeMatchForPlayer(room, p1Id) });
              sendToPlayer(p2Id, { type: 'match:joined', match: serializeMatchForPlayer(room, p2Id) });
              broadcastLobby();
            }
          }
          break;
        }

        case 'matchmaking:leave': {
          const playerId = clientInfo.playerId;
          if (!playerId) return;
          const idx = matchmakingQueue.indexOf(playerId);
          if (idx !== -1) {
            matchmakingQueue.splice(idx, 1);
          }
          break;
        }

        case 'matchmaking:start': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId) return;
          const match = matches.get(matchId);
          if (!match || match.phase !== 'MATCHMAKING_FOUND') return;
          if (!match.players.some((p) => p.id === playerId)) return;
          match.phase = 'GAME_SELECT';
          broadcastMatch(match);
          break;
        }

        case 'voice:signal': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          if (!playerId || !matchId || !msg.signal || typeof msg.signal !== 'object') {
            return;
          }

          const match = matches.get(matchId);
          if (!match || match.players.length !== 2 || !match.players.some((p) => p.id === playerId)) {
            return;
          }

          const other = match.players.find((p) => p.id !== playerId);
          if (!other) return;

          sendToPlayer(other.id, {
            type: 'voice:signal',
            matchId,
            fromId: playerId,
            signal: msg.signal,
          });
          break;
        }

        case 'voice:state': {
          const playerId = clientInfo.playerId;
          const matchId = typeof msg.matchId === 'string' ? msg.matchId : '';
          const micEnabled = Boolean(msg.micEnabled);
          if (!playerId || !matchId) return;

          const match = matches.get(matchId);
          if (!match || match.players.length !== 2 || !match.players.some((p) => p.id === playerId)) {
            return;
          }

          const other = match.players.find((p) => p.id !== playerId);
          if (!other) return;

          sendToPlayer(other.id, {
            type: 'voice:state',
            matchId,
            fromId: playerId,
            micEnabled,
          });
          break;
        }

        default:
          break;
      }
    });

    ws.on('close', () => {
      const info = clientMap.get(ws);
      clientMap.delete(ws);
      if (info?.playerId) {
        const player = players.get(info.playerId);
        if (player && player.ws === ws) {
          player.ws = null;
          // 15-second grace period for accidental tab refresh
          player.disconnectTimer = setTimeout(() => {
            handlePlayerRemoved(player.id);
          }, 15000);
          broadcastLobby();
        }
      }
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {
          server,
          path: '/__vite_hmr',
        },
        hmr: process.env.DISABLE_HMR === 'true' ? false : true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`IMAJOY server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
