export type Language = 'id' | 'ar';

export type BoardSize = 3 | 5 | 7;

export type RoundCount = 3 | 5 | 7;

export type GameId =
  | 'the-square'
  | 'cards'
  | 'uno'
  | 'xo'
  | 'imajoy-buttle'
  | 'connect4'
  | 'domino'
  | 'ludo'
  | 'kingdom-war'
  | 'lomba-imajoy';

export type MatchPhase =
  | 'MATCHMAKING_FOUND'
  | 'GAME_SELECT'
  | 'SETUP'
  | 'PLAYING'
  | 'ROUND_OVER'
  | 'MATCH_OVER';

export type XoMode = 'classic' | 'infinite' | 'mega';

export interface XoCellCoord {
  row: number;
  col: number;
}

export interface XoClientState {
  mode: XoMode;
  gridSize: 3 | 5;
  winLength: 3 | 4;
  board: Array<string | null>; // owner playerId per cell (length gridSize*gridSize)
  markQueues: Record<string, number[]>; // ordered flat indices for infinite mode
  winningIndices: number[];
  isDraw: boolean;
  lastPlayedIndex: number | null;
}

export type Connect4Difficulty = 'easy' | 'medium' | 'hard';
export type Connect4BoardVariant = 'classic' | 'wide';

export interface Connect4ClientState {
  variant: Connect4BoardVariant;
  cols: number;
  rows: number;
  board: Array<string | null>; // row 0 = top, flat index = row * cols + col
  winningIndices: number[];
  isDraw: boolean;
  lastMove: { col: number; row: number; playerId: string } | null;
  difficulty: Connect4Difficulty;
}

export type ButtleColorId =
  | 'emerald'
  | 'pink'
  | 'sky'
  | 'red'
  | 'yellow'
  | 'purple'
  | 'orange'
  | 'teal';

export type ButtleDifficulty = 'easy' | 'medium' | 'hard';
export type ButtleGridSize = 6 | 7 | 8;
export type ButtlePlayerMode = '2p' | '3p' | '4p';
export type ButtleCornerSlot = 0 | 1 | 2 | 3;
export type ButtleGateDir = 'right' | 'down' | 'left' | 'up';

export type ButtleTileType =
  | 'empty'
  | 'castle'
  | 'black_castle'
  | 'blocked'
  | 'chokepoint';

export type ButtleTrapKind = 'landmine' | 'fortification';

export interface ButtleTrap {
  id: string;
  kind: ButtleTrapKind;
  ownerId: string;
  remainingKills: number;
  maxKills: number;
}

export interface ButtleTileState {
  row: number;
  col: number;
  type: ButtleTileType;
  ownerId: string | null;
  garrison: number;
  traps?: ButtleTrap[];
  castleSlot?: ButtleCornerSlot;
  gateDir?: ButtleGateDir;
  doorSlot?: ButtleCornerSlot; // which player slot/color owns this Black Castle door
  doorColorHex?: string;
}

export interface ButtlePlayerStats {
  tilesCaptured: number;
  soldiersSent: number;
  soldiersLost: number;
  totalRiyalsEarned: number;
  castlesDestroyed: number;
}

export interface ButtlePlayerState {
  id: string;
  name: string;
  isBot: boolean;
  slot: ButtleCornerSlot;
  colorId: ButtleColorId | null;
  colorHex: string;
  soldiers: number;
  capacity: number;
  level: number;
  riyals: number;
  alive: boolean;
  castleRow: number;
  castleCol: number;
  gateRow: number;
  gateCol: number;
  gateDir: ButtleGateDir;
  stats: ButtlePlayerStats;
}

export interface ButtleArmy {
  id: string;
  ownerId: string;
  colorHex: string;
  soldiers: number;
  leavePerCapture: number;
  path: Array<{ row: number; col: number }>;
  stepIndex: number; // current tile index on path
  progress: number; // 0..1 interpolation toward next step
  fightingUntil?: number; // elapsedMs timestamp while fighting on current stepIndex tile
  fightingTargetKind?: 'tile' | 'castle' | 'fortification';
}

export interface ButtleCombatEvent {
  id: string;
  row: number;
  col: number;
  kind:
    | 'capture'
    | 'combat'
    | 'clash'
    | 'burn'
    | 'black_hit'
    | 'black_open'
    | 'upgrade'
    | 'landmine_boom'
    | 'fort_siege';
  colorHex: string;
  text: string;
  at: number;
  durationMs?: number;
}

export interface ButtleBurningCastle {
  slot: ButtleCornerSlot;
  row: number;
  col: number;
  colorHex: string;
  attackerColorHex: string;
  remainingMs: number;
  totalMs: number;
}

export interface ButtleClientState {
  gridSize: ButtleGridSize;
  playerMode: ButtlePlayerMode;
  difficulty: ButtleDifficulty;
  tiles: ButtleTileState[]; // flat gridSize*gridSize items
  players: ButtlePlayerState[];
  armies: ButtleArmy[];
  blackCastleHp: number;
  blackCastleMaxHp: number;
  blackCastleNextRegenMs: number;
  productionProgress: number; // 0..1 cycle indicator
  elapsedMs: number;
  events: ButtleCombatEvent[];
  burningCastle: ButtleBurningCastle | null;
  winReason: 'black_castle' | 'elimination' | null;
  winnerSlot: ButtleCornerSlot | null;
  winnerColorHex: string | null;
}

export type CardSuit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type CardRank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export interface PlayingCard {
  id: string;
  suit: CardSuit;
  rank: CardRank;
}

export interface CardTableGroup {
  id: string;
  cards: PlayingCard[];
  buildValue: number | null;
  ownerId: string | null;
}

export interface CardScoreBreakdown {
  totalCards: number;
  spadesCount: number;
  acesCount: number;
  hasBigCassino: boolean;
  hasLittleCassino: boolean;
  sweeps: number;
  mostCardsPts: number;
  mostSpadesPts: number;
  bigCassinoPts: number;
  littleCassinoPts: number;
  acesPts: number;
  sweepsPts: number;
  totalPoints: number;
}

export interface CardsLastAction {
  playerId: string;
  playerName: string;
  action: 'capture' | 'build' | 'trail' | 'sweep';
  playedCard: PlayingCard;
  targetCards: PlayingCard[];
  buildValue?: number;
}

export interface CardsPlayerMeta {
  id: string;
  handCount: number;
  capturedCount: number;
  sweeps: number;
}

export interface CardsClientState {
  deckCount: number;
  dealNumber: number;
  tableGroups: CardTableGroup[];
  myHand: PlayingCard[];
  opponentHandCount: number;
  myCapturedCount: number;
  opponentCapturedCount: number;
  mySweeps: number;
  opponentSweeps: number;
  playersMeta?: CardsPlayerMeta[];
  lastCapturerId: string | null;
  lastAction: CardsLastAction | null;
  scoreBreakdown: Record<string, CardScoreBreakdown> | null;
}

export type UnoColor = 'red' | 'yellow' | 'green' | 'blue';
export type UnoCardColor = UnoColor | 'wild';
export type UnoValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface UnoCard {
  id: string;
  color: UnoCardColor;
  value: UnoValue;
}

export interface UnoLastAction {
  playerId: string;
  playerName: string;
  type:
    | 'play'
    | 'draw'
    | 'pass'
    | 'uno'
    | 'catch'
    | 'wd4_accept'
    | 'wd4_challenge_win'
    | 'wd4_challenge_lose'
    | 'start_color';
  card?: UnoCard;
  chosenColor?: UnoColor;
}

export interface UnoScoreBreakdown {
  winnerId: string;
  winnerName: string;
  loserRemainingCount: number;
  numberPoints: number;
  actionPoints: number;
  wildPoints: number;
  totalPoints: number;
  loserCards: UnoCard[];
}

export interface UnoPlayerMeta {
  id: string;
  handCount: number;
}

export interface UnoClientState {
  deckCount: number;
  discardTop: UnoCard;
  activeColor: UnoColor;
  playDirection?: 1 | -1;
  awaitingColorChoiceBy: string | null;
  pendingDrawnCard: UnoCard | null;
  pendingWd4: {
    playedById: string;
    targetId: string;
    previousColor: UnoColor;
  } | null;
  myHand: UnoCard[];
  opponentHandCount: number;
  playersMeta?: UnoPlayerMeta[];
  unoCalledBy: string[];
  unoVulnerablePlayerId: string | null;
  lastAction: UnoLastAction | null;
  scoreBreakdown: UnoScoreBreakdown | null;
}

export interface VoiceControlProps {
  micEnabled: boolean;
  remoteMicEnabled: boolean;
  speakerMuted: boolean;
  isSelfSpeaking: boolean;
  isRemoteSpeaking: boolean;
  autoplayBlocked: boolean;
  onToggleMic: () => void;
  onToggleSpeakerMute: () => void;
  onUnlockAudio: () => void;
}

export type LobbyPlayerStatus = 'waiting' | 'in_match';

export interface LobbyPlayer {
  id: string;
  name: string;
  status: LobbyPlayerStatus;
  joinedAt: number;
  isBot?: boolean;
}

export interface GameInvite {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  createdAt: number;
  isGroup?: boolean;
  groupMemberNames?: string[];
}

export interface GroupInviteMember {
  id: string;
  name: string;
  isBot?: boolean;
  status: 'pending' | 'accepted';
}

export interface GroupInviteState {
  id: string;
  hostId: string;
  hostName: string;
  members: GroupInviteMember[];
  createdAt: number;
}

export interface BoardPiece {
  id: string;
  ownerId: string;
  row: number;
  col: number;
  hasMoved: boolean;
}

export interface RoundResult {
  round: number;
  winnerId: string;
  winnerName: string;
  winningCells: Array<{ row: number; col: number }>;
}

export interface MatchPlayerState {
  id: string;
  name: string;
  colorRole: 'green' | 'pink' | 'sky' | 'amber';
  selectedObjectId: string | null;
  score: number;
  isBot?: boolean;
}

export interface RuleNoticeData {
  playerName: string;
  movedCount: number;
  totalCount: number;
}

export interface MatchRoom {
  id: string;
  phase: MatchPhase;
  selectedGame: GameId | null;
  gamePickedBy: string | null;
  boardSize: BoardSize;
  players: MatchPlayerState[];
  currentRound: number;
  maxRounds: RoundCount;
  turnPlayerId: string;
  pieces: BoardPiece[];
  lastMove: {
    pieceId: string;
    fromRow: number;
    fromCol: number;
    toRow: number;
    toCol: number;
    playerId: string;
  } | null;
  ruleNotice: string | null;
  ruleNoticeData: RuleNoticeData | null;
  roundResults: RoundResult[];
  lastRoundWinnerId: string | null;
  lastWinningCells: Array<{ row: number; col: number }>;
  kingId: string | null;
  createdAt: number;
  cardsState?: CardsClientState;
  unoState?: UnoClientState;
  xoState?: XoClientState;
  buttleState?: ButtleClientState;
  connect4State?: Connect4ClientState;
  dominoState?: DominoClientState;
  ludoState?: LudoClientState;
  kingdomWarState?: KingdomWarClientState;
  lombaState?: LombaClientState;
}

export type DominoMode = 'draw' | 'block';
export type DominoDifficulty = 'easy' | 'medium' | 'hard';
export type DominoTargetScore = 50 | 100 | 150;

export interface DominoTile {
  id: string;
  left: number;
  right: number;
}

export interface DominoPlacedTile {
  tile: DominoTile;
  leftVal: number;
  rightVal: number;
  flipped: boolean;
  playerId: string;
}

export interface DominoLastAction {
  playerId: string;
  playerName: string;
  type: 'play' | 'draw' | 'pass';
  tile?: DominoTile;
  side?: 'left' | 'right';
}

export interface DominoScoreBreakdown {
  winnerId: string;
  winnerName: string;
  loserId: string;
  loserName: string;
  loserRemainingTiles: DominoTile[];
  pipSum: number;
  totalPointsAwarded: number;
  opponentsBreakdown?: Array<{
    id: string;
    name: string;
    remainingTiles: DominoTile[];
    pipSum: number;
  }>;
}

export interface DominoPlayerMeta {
  id: string;
  handCount: number;
}

export interface DominoClientState {
  mode: DominoMode;
  difficulty: DominoDifficulty;
  targetScore: DominoTargetScore;
  boneyardCount: number;
  leftEnd: number | null;
  rightEnd: number | null;
  boardChain: DominoPlacedTile[];
  myHand: DominoTile[];
  opponentHandCount: number;
  playersMeta?: DominoPlayerMeta[];
  lastAction: DominoLastAction | null;
  scoreBreakdown: DominoScoreBreakdown | null;
  passStreak: number;
}

export type LudoColorId = 'red' | 'green' | 'yellow' | 'blue';
export type LudoDifficulty = 'easy' | 'medium' | 'hard';

export interface LudoToken {
  id: string;
  tokenIndex: number; // 0..3
  color: LudoColorId;
  progress: number; // -1 = yard, 0..50 = outer track, 51..55 = home col, 56 = finished
}

export interface LudoPlayerState {
  id: string;
  name: string;
  isBot: boolean;
  color: LudoColorId;
  tokens: LudoToken[];
  finishedCount: number;
  captures: number;
}

export interface LudoCardSlot {
  cardId: string; // stable identity per card slot for smooth CSS position swap
  slotIndex: number; // 0..3 logical order index
  visualPos: number; // 0..3 randomized position after shuffle
  value: number | null; // null until flipped
  flipped: boolean;
}

export interface LudoLastAction {
  playerId: string;
  playerName: string;
  type: 'draw' | 'move' | 'no_moves' | 'three_sixes' | 'win';
  cardValue?: number;
  capturedNames?: string[];
  reachedHome?: boolean;
  bonusTurn?: boolean;
}

export interface LudoClientState {
  players: LudoPlayerState[];
  phaseStep: 'draw' | 'move';
  cards: LudoCardSlot[]; // active turn's 4 small square cards
  drawnValue: number | null;
  drawnSlotIndex: number | null;
  movableTokenIndices: number[];
  consecutiveSixes: number;
  shuffleNonce: number;
  difficulty: LudoDifficulty;
  lastAction: LudoLastAction | null;
  winnerId: string | null;
}

export type KingdomWarColorId =
  | 'red'
  | 'blue'
  | 'green'
  | 'amber'
  | 'purple'
  | 'teal';

export type KingdomWarUnitType =
  | 'warrior'
  | 'armored'
  | 'archer'
  | 'catapult';

export type KingdomWarPhaseStep = 'prep' | 'battle' | 'ended';
export type KingdomWarDifficulty = 'easy' | 'medium' | 'hard';
export type KingdomWarCornerSlot = 0 | 1 | 2 | 3;

export interface KingdomWarPoint {
  x: number;
  z: number;
}

export interface KingdomWarPlayerState {
  id: string;
  name: string;
  isBot: boolean;
  color: KingdomWarColorId;
  cornerSlot: KingdomWarCornerSlot;
  teamId: string; // own playerId initially; shared teamId when 2 players collaborate in 4P
  allyId: string | null;
  rial: number;
  readyForBattle: boolean;
  castleHp: number;
  castleMaxHp: number;
  castleX: number;
  castleZ: number;
  alive: boolean;
  kills: number;
  damageDealt: number;
  battalionsBought: number;
  stagingTargetPlayerId: string; // where newly bought battalions spawn (self or ally in 4P)
}

export interface KingdomWarBattalion {
  id: string;
  ownerId: string;
  teamId: string;
  color: KingdomWarColorId;
  unitType: KingdomWarUnitType;
  count: number;
  maxCount: number;
  hp: number;
  maxHp: number;
  x: number;
  z: number;
  facingRad: number;
  waypoints: KingdomWarPoint[];
  targetId: string | null; // battalion id or `castle:<playerId>`
  attackCooldownMs: number;
  isFighting: boolean;
  inStrategicZoneId: string | null;
  onHill: boolean;
}

export interface KingdomWarCollabOffer {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  createdAt: number;
}

export interface KingdomWarCombatFxEvent {
  id: string;
  kind: 'arrow' | 'catapult' | 'clash' | 'castle_hit' | 'castle_burn';
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  color: KingdomWarColorId;
  damage: number;
  at: number;
}

export interface KingdomWarStrategicPoint {
  id: string;
  nameKey: 'watchtower' | 'bridge' | 'bastion' | 'oasis';
  x: number;
  z: number;
  radius: number;
  controlledByTeamId: string | null;
  controlledColor: KingdomWarColorId | null;
}

export interface KingdomWarClientState {
  phaseStep: KingdomWarPhaseStep;
  prepRemainingMs: number;
  battleElapsedMs: number;
  difficulty: KingdomWarDifficulty;
  players: KingdomWarPlayerState[];
  battalions: KingdomWarBattalion[];
  collabOffers: KingdomWarCollabOffer[];
  strategicPoints: KingdomWarStrategicPoint[];
  fxEvents: KingdomWarCombatFxEvent[];
  winnerTeamId: string | null;
  winnerNames: string[];
  lastNotice: string | null;
}

export type LombaColorId = 'red' | 'blue' | 'green' | 'pink';
export type LombaTrackId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type LombaPhaseStep = 'countdown' | 'racing' | 'finished';

export interface LombaPlayerState {
  id: string;
  name: string;
  isBot: boolean;
  color: LombaColorId;
  colorHex: string;
  progress: number; // 0.0 to 1.0 along track spline
  lateralOffset: number; // -1.0 (left edge) to 1.0 (right edge)
  speed: number; // km/h (0 to ~220 km/h)
  steer: number; // -1 = full left, 1 = full right, 0 = straight
  throttle: number; // 1 = gas, -1 = brake, 0 = coast
  steerAngle: number; // visual wheel turn angle (-0.45 to +0.45 rad)
  spinTimer: number; // seconds remaining in 360-degree spin-out
  boostTimer: number; // seconds remaining in nitro speed boost
  rockets: number; // front rocket ammo count
  traps: number; // rear oil trap ammo count
  rank: number; // 1st, 2nd, 3rd, 4th
  finished: boolean;
  finishTimeMs: number | null;
}

export interface LombaRocket {
  id: string;
  ownerId: string;
  colorHex: string;
  progress: number;
  lateralOffset: number;
  speed: number;
  createdAt: number;
}

export interface LombaOilTrap {
  id: string;
  ownerId: string;
  colorHex: string;
  progress: number;
  lateralOffset: number;
  active: boolean;
  createdAt: number;
}

export interface LombaBonusCrate {
  id: string;
  progress: number;
  lateralOffset: number;
  kind: 'rocket' | 'trap' | 'boost';
  collected: boolean;
  respawnAt: number;
}

export interface LombaSpeedPad {
  id: string;
  progress: number;
  lateralOffset: number;
}

export interface LombaFxEvent {
  id: string;
  kind: 'rocket_hit' | 'oil_slip' | 'boost' | 'crate_pickup';
  targetPlayerId: string;
  progress: number;
  lateralOffset: number;
  at: number;
}

export interface LombaClientState {
  trackId: LombaTrackId;
  phaseStep: LombaPhaseStep;
  countdownSec: number;
  raceElapsedMs: number;
  players: LombaPlayerState[];
  rockets: LombaRocket[];
  traps: LombaOilTrap[];
  bonusCrates: LombaBonusCrate[];
  fxEvents: LombaFxEvent[];
  winnerId: string | null;
  winnerName: string | null;
  finishOrder: string[];
}

export interface PlayerScoreSummary {
  name: string;
  score: number;
  objectId?: string;
  cardsLeft?: number;
  tilesLeft?: number;
  isBot?: boolean;
}

export interface MatchHistoryEntry {
  id: string;
  playedAt: string;
  gameName: string;
  boardSize: BoardSize | ButtleGridSize | 0;
  player1Name: string;
  player1ObjectId: string;
  player1Score: number;
  player2Name: string;
  player2ObjectId: string;
  player2Score: number;
  kingName: string;
  totalRoundsPlayed: number;
  playersSummary?: PlayerScoreSummary[];
}

export interface PlayerLeaderboardStat {
  name: string;
  matchesWon: number;
  matchesPlayed: number;
  roundsWon: number;
}

export interface LiveCompetitionPastGame {
  id: string;
  gameName: string;
  player1Name: string;
  player1Score: number;
  player2Name: string;
  player2Score: number;
  kingName: string;
  playedAt: string;
  playersSummary?: PlayerScoreSummary[];
}

export interface LiveCompetitionEntry {
  id: string;
  selectedGame: GameId | null;
  phase: MatchPhase;
  boardSize: BoardSize;
  currentRound: number;
  maxRounds: RoundCount;
  dealNumber?: number;
  unoDeckCount?: number;
  xoMode?: XoMode;
  connect4Variant?: Connect4BoardVariant;
  buttleGridSize?: ButtleGridSize;
  blackCastleHp?: number;
  dominoMode?: DominoMode;
  dominoBoneyardCount?: number;
  player1Name: string;
  player1Score: number;
  player1IsBot?: boolean;
  player1CardsLeft?: number;
  player1TilesLeft?: number;
  player2Name: string;
  player2Score: number;
  player2IsBot?: boolean;
  player2CardsLeft?: number;
  player2TilesLeft?: number;
  playersSummary?: PlayerScoreSummary[];
  turnPlayerName: string;
  winnerName: string | null;
  createdAt: number;
  pastGames: LiveCompetitionPastGame[];
}

export interface Object3DDefinition {
  id: string;
  name: string;
  subtitle: string;
  accentHex: string;
  category: 'hijau' | 'biru' | 'pink' | 'emas';
}

export const OBJECTS_3D: Object3DDefinition[] = [
  {
    id: 'mahkota',
    name: 'Mahkota Raja',
    subtitle: 'Emas & Permata',
    accentHex: '#F59E0B',
    category: 'emas',
  },
  {
    id: 'kristal-hijau',
    name: 'Kristal Zamrud',
    subtitle: 'Batu Hijau Berfaset',
    accentHex: '#10B981',
    category: 'hijau',
  },
  {
    id: 'roket-biru',
    name: 'Roket Mini',
    subtitle: 'Penjelajah Angkasa',
    accentHex: '#0EA5E9',
    category: 'biru',
  },
  {
    id: 'berlian-pink',
    name: 'Berlian Mawar',
    subtitle: 'Permata Merah Muda',
    accentHex: '#EC4899',
    category: 'pink',
  },
  {
    id: 'benteng-catur',
    name: 'Benteng Kastil',
    subtitle: 'Menara Klasik',
    accentHex: '#0284C7',
    category: 'biru',
  },
  {
    id: 'bintang-kejora',
    name: 'Bintang Kejora',
    subtitle: 'Trofi Bersinar',
    accentHex: '#10B981',
    category: 'hijau',
  },
  {
    id: 'lentera-kubah',
    name: 'Lentera Kubah',
    subtitle: 'Cahaya Hangat',
    accentHex: '#F59E0B',
    category: 'emas',
  },
  {
    id: 'piala-juara',
    name: 'Piala Kemenangan',
    subtitle: 'Perak & Safir',
    accentHex: '#0EA5E9',
    category: 'biru',
  },
  {
    id: 'kompas-pelaut',
    name: 'Kompas Pelaut',
    subtitle: 'Penunjuk Arah',
    accentHex: '#059669',
    category: 'hijau',
  },
  {
    id: 'teratai-mekar',
    name: 'Bunga Teratai',
    subtitle: 'Kelopak Merah Muda',
    accentHex: '#EC4899',
    category: 'pink',
  },
];

export type AccountPlan = 'free' | 'premium';
export type AccountPlanDuration = 'none' | '1m' | '3m' | 'forever';

export interface AccountStatsBackup {
  matchesPlayed: number;
  matchesWon: number;
  roundsWon: number;
  lastGameName?: string | null;
  lastPlayedAt?: string | null;
}

export interface UserAccountSummary {
  email: string;
  name: string;
  verified: boolean;
  isAdmin: boolean;
  plan: AccountPlan;
  planDuration: AccountPlanDuration;
  planExpiresAt: string | null;
  blocked: boolean;
  createdAt: string;
  updatedAt: string;
  lastBackupAt: string | null;
  statsBackup: AccountStatsBackup;
}

