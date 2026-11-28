import type { Language } from '../types/game.ts';

export interface Translations {
  appName: string;
  tagline: string;
  enterNameLabel: string;
  enterNamePlaceholder: string;
  enterNameError: string;
  enterButton: string;
  connecting: string;
  scoreboard: string;
  scoreShort: string;
  installApkBtn: string;
  copyLink: string;
  linkCopied: string;
  notifications: string;
  waitingInvite: (name: string) => string;
  waitingList: string;
  onlineCount: (n: number) => string;
  searchPlaceholder: string;
  noOtherPlayers: string;
  nameNotFound: string;
  readyToPlay: string;
  inGame: string;
  botReadySubtitle: string;
  botBadge: string;
  close: string;
  select: string;
  inviteThisPerson: string;
  playingNow: string;
  invited: string;
  invite: string;
  inviteBannerTitle: string;
  inviteBannerBody: (name: string) => string;
  groupButton: string;
  groupSelectTitle: string;
  groupSelectHint: (selected: number, max: number) => string;
  groupSendInviteBtn: (count: number) => string;
  groupWaitingTitle: string;
  groupWaitingSub: (accepted: number, total: number) => string;
  groupReadyBadge: string;
  groupPendingBadge: string;
  groupBannerBody: (host: string, count: number) => string;
  twoPlayersOnlyBadge: string;
  twoPlayersOnlyHint: string;
  multiPlayerCountMeta: (min: number, max: number) => string;
  unoDirectionClockwise: string;
  unoDirectionCounter: string;
  buttleMode3pLabel: string;
  buttleMode3pDesc: string;
  accept: string;
  decline: string;
  lobby: string;
  leave: string;
  backToGames: string;
  chooseGame: string;
  searchGamePlaceholder: string;
  noGamesFound: string;
  resetSearch: string;
  firstClickStarts: string;
  roundsPlayersMeta: string;
  theSquareDesc: string;
  chooseTheSquare: string;
  setupTitle: string;
  youTag: string;
  chooseObject: string;
  choosing: string;
  pickOne3D: string;
  boardSize: string;
  roundsCountLabel: string;
  roundsUnit: (n: number) => string;
  playNow: string;
  waitingObjects: string;
  roundCounter: (curr: number, max: number) => string;
  movedProgress: (moved: number, total: number) => string;
  yourTurnShort: string;
  turnShort: string;
  tapEmptyHint: string;
  tapObjectHint: string;
  waitingPlayerTurn: (name: string) => string;
  ruleNeedMoveAll: (name: string, moved: number, total: number) => string;
  roundTitle: (r: number) => string;
  roundWinner: (name: string) => string;
  nextRound: (r: number) => string;
  kingBadge: string;
  matchWinner: (name: string) => string;
  scoreLabel: (a: number, b: number) => string;
  replay: string;
  historyTab: (n: number) => string;
  leaderboardTab: (n: number) => string;
  noHistory: string;
  noHistorySub: string;
  noLeaderboard: string;
  noLeaderboardSub: string;
  rankCol: string;
  playerCol: string;
  kingCol: string;
  roundsWonCol: string;
  playedCol: string;
  boardLabel: (n: number) => string;
  kingLabel: string;
  apkModalTitle: string;
  apkModalDesc: string;
  apkDirectInstallBtn: string;
  apkChromeStepsTitle: string;
  apkChromeStep1: string;
  apkChromeStep2: string;
  apkIosStepsTitle: string;
  apkIosStep1: string;
  apkIosStep2: string;
  apkFileNoteTitle: string;
  apkFileNoteBody: string;
  openPwabuilder: string;
  installedBadge: string;
  apkManualPromptNote: string;
  apkAlreadyInstalledBtn: string;
  micLabel: string;
  micOnLabel: string;
  micOffLabel: string;
  speakerMuteLabel: string;
  speakerUnmuteLabel: string;
  voiceTapToHear: string;
  micPermissionError: string;
  profileMenuLabel: string;
  motionLabel: string;
  soundLabel: string;
  languageLabel: string;
  onState: string;
  offState: string;
  micOnlyMatch: string;
  cancelLabel: string;
  cardsTitle: string;
  cardsMeta: string;
  cardsDesc: string;
  chooseCards: string;
  cardsRulesBtn: string;
  cardsRulesTitle: string;
  cardsRulesIntro: string;
  cardsRulesSetupTitle: string;
  cardsRulesSetupBody: string;
  cardsRulesActionsTitle: string;
  cardsRulesCapture: string;
  cardsRulesBuild: string;
  cardsRulesTrail: string;
  cardsRulesScoringTitle: string;
  cardsRulesEndNote: string;
  cardsDealCounter: (curr: number) => string;
  deckLabel: string;
  collectedLabel: string;
  sweepsLabel: string;
  tableCardsLabel: string;
  yourCardsLabel: string;
  captureAction: string;
  buildAction: (val: number) => string;
  trailAction: string;
  smartPickAction: string;
  clearSelect: string;
  buildLockHint: string;
  buildTag: (val: number) => string;
  selectHandHint: string;
  selectTableHint: string;
  lastActionCapture: (name: string) => string;
  lastActionSweep: (name: string) => string;
  lastActionBuild: (name: string, val: number) => string;
  lastActionTrail: (name: string) => string;
  cardsTieWinner: string;
  mostCardsRule: string;
  mostSpadesRule: string;
  bigCassinoRule: string;
  littleCassinoRule: string;
  acesRule: string;
  sweepsRule: string;
  totalPointsLabel: string;
  unoTitle: string;
  unoMeta: string;
  unoDesc: string;
  chooseUno: string;
  unoRulesTitle: string;
  unoRulesIntro: string;
  unoRulesSetupTitle: string;
  unoRulesSetupBody: string;
  unoRulesTwoPlayerTitle: string;
  unoRulesTwoPlayerBody: string;
  unoRulesActionsTitle: string;
  unoRulesDrawRule: string;
  unoRulesWd4Rule: string;
  unoRulesUnoShoutRule: string;
  unoRulesScoringTitle: string;
  unoColors: Record<'red' | 'yellow' | 'green' | 'blue', string>;
  unoPickColorTitle: string;
  unoDrawBtn: string;
  unoPassBtn: string;
  unoPlayDrawnBtn: string;
  unoShoutBtn: string;
  unoShoutedBadge: string;
  unoCatchBtn: string;
  unoAcceptWd4Btn: string;
  unoChallengeWd4Btn: string;
  unoWd4PromptTitle: string;
  unoWd4PromptBody: (name: string, prevColor: string) => string;
  unoActiveColorLabel: string;
  unoDrawnPrompt: string;
  unoTapPlayHint: string;
  unoCardsLeft: (n: number) => string;
  unoNumberPtsRule: string;
  unoActionPtsRule: string;
  unoWildPtsRule: string;
  unoLastPlay: (name: string) => string;
  unoLastDraw: (name: string) => string;
  unoLastPass: (name: string) => string;
  unoLastShout: (name: string) => string;
  unoLastCatch: (catcher: string, target: string) => string;
  unoLastWd4Accept: (name: string) => string;
  unoLastWd4Win: (challenger: string, bluffer: string) => string;
  unoLastWd4Lose: (challenger: string) => string;
  unoLastStartColor: (name: string, color: string) => string;
  liveBtnShort: string;
  liveCompetitionsTitle: string;
  liveNowSection: string;
  noLiveCompetitions: string;
  noLiveCompetitionsSub: string;
  choosingGameLabel: string;
  setupGameLabel: string;
  playingGameLabel: string;
  finishedGameLabel: string;
  winnerLabel: string;
  gamesPlayedTogether: string;
  allGameWinnersSection: string;
  livePlayersBadge: (n: number) => string;
  // Developed XO
  xoTitle: string;
  xoMeta: string;
  xoDesc: string;
  chooseXo: string;
  xoSetupTitle: string;
  xoRulesTitle: string;
  xoRulesIntro: string;
  xoModeClassicTitle: string;
  xoModeClassicDesc: string;
  xoModeInfiniteTitle: string;
  xoModeInfiniteDesc: string;
  xoModeMegaTitle: string;
  xoModeMegaDesc: string;
  xoChooseModeLabel: string;
  xoStartMatchBtn: string;
  xoTapCellHint: string;
  xoInfiniteFadeHint: string;
  xoRoundDraw: string;
  // Connect 4
  connect4Title: string;
  connect4Meta: string;
  connect4Desc: string;
  chooseConnect4: string;
  connect4SetupTitle: string;
  connect4RulesTitle: string;
  connect4RulesIntro: string;
  connect4RulesGoalTitle: string;
  connect4RulesGoalDesc: string;
  connect4RulesDropTitle: string;
  connect4RulesDropDesc: string;
  connect4RulesModesTitle: string;
  connect4RulesModesDesc: string;
  connect4VariantLabel: string;
  connect4VariantClassic: string;
  connect4VariantWide: string;
  connect4TapColHint: string;
  connect4RoundDraw: string;
  connect4DiscRed: string;
  connect4DiscYellow: string;
  // IMAJOY Buttle RTS
  buttleTitle: string;
  buttleMeta: string;
  buttleDesc: string;
  chooseButtle: string;
  buttleSetupTitle: string;
  buttleChooseColorLabel: string;
  buttleImajoyColorsBadge: string;
  buttleModeLabel: string;
  buttleMode2pLabel: string;
  buttleMode2pDesc: string;
  buttleMode4pLabel: string;
  buttleMode4pDesc: string;
  buttleBotDifficultyLabel: string;
  buttleDifficultyEasy: string;
  buttleDifficultyMedium: string;
  buttleDifficultyHard: string;
  buttleStartBattleBtn: string;
  buttleRulesTitle: string;
  buttleRulesIntro: string;
  buttleRulesMapTitle: string;
  buttleRulesMapBody: string;
  buttleRulesEconomyTitle: string;
  buttleRulesEconomyBody: string;
  buttleRulesCombatTitle: string;
  buttleRulesCombatBody: string;
  buttleRulesWinTitle: string;
  buttleRulesWinBody: string;
  buttleColorNames: Record<string, string>;
  buttleSoldiersLabel: string;
  buttleRiyalsLabel: string;
  buttleLevelLabel: string;
  buttleBlackCastleLabel: string;
  buttleBlackCastleOpen: string;
  buttleUpgradeBtn: (cost: number, bonus: number) => string;
  buttleMaxLevelLabel: string;
  buttleDrawPathHint: string;
  buttleGateHint: (dir: string) => string;
  buttleGateDirs: Record<'right' | 'down' | 'left' | 'up', string>;
  buttleSendSoldiersLabel: string;
  buttleLeaveGarrisonLabel: string;
  buttleConfirmAttackBtn: (count: number) => string;
  buttleClearPathBtn: string;
  buttleAutoPathBtn: string;
  buttleSelectTileTitle: string;
  buttleSpectatorBanner: string;
  buttleWinByBlackCastle: string;
  buttleWinByElimination: string;
  buttleStatTiles: string;
  buttleStatSent: string;
  buttleStatLost: string;
  buttleStatRiyals: string;
  buttleStatBurned: string;
  buttleStatDuration: string;
  buttleCastleHoldHint: string;
  buttleEmpoweringLabel: string;
  buttlePowerLabel: string;
  buttleResetViewLabel: string;
  buttleBurningCastleBanner: (sec: number) => string;
  buttleLandmineBtn: (cost: number) => string;
  buttleFortBtn: (cost: number) => string;
  buttlePlaceMineHint: string;
  buttlePlaceFortHint: string;
  buttleCancelPlaceBtn: string;
  buttleRulesDefenseTitle: string;
  buttleRulesDefenseBody: string;
  dominoTitle: string;
  dominoMeta: string;
  dominoDesc: string;
  chooseDomino: string;
  dominoSetupTitle: string;
  dominoModeLabel: string;
  dominoModeDraw: string;
  dominoModeBlock: string;
  dominoTargetScoreLabel: string;
  dominoRulesTitle: string;
  dominoRulesIntro: string;
  dominoRulesGoal: string;
  dominoRulesPlay: string;
  dominoRulesDraw: string;
  dominoRulesScore: string;
  dominoDrawBtn: string;
  dominoPassBtn: string;
  dominoBoneyardLabel: (n: number) => string;
  dominoLeftEndLabel: string;
  dominoRightEndLabel: string;
  dominoMatchWinner: (name: string, pts: number) => string;
  dominoRoundWinner: (name: string, pts: number) => string;
  dominoScoreBreakdownTitle: string;
  dominoPipSumLabel: (n: number) => string;
  // Halal Card Ludo 3D
  ludoTitle: string;
  ludoMeta: string;
  ludoDesc: string;
  chooseLudo: string;
  ludoSetupTitle: string;
  ludoChooseColorLabel: string;
  ludoHalalBadge: string;
  ludoColorNames: Record<'red' | 'green' | 'yellow' | 'blue', string>;
  ludoRulesTitle: string;
  ludoRulesIntro: string;
  ludoRulesCardsTitle: string;
  ludoRulesCardsBody: string;
  ludoRulesMoveTitle: string;
  ludoRulesMoveBody: string;
  ludoRulesSafeTitle: string;
  ludoRulesSafeBody: string;
  ludoTapCardHint: string;
  ludoPickTokenHint: string;
  ludoWaitCardHint: (name: string) => string;
  ludoWaitMoveHint: (name: string) => string;
  ludoShufflingLabel: string;
  ludoCardResultBadge: (val: number) => string;
  ludoNoMovesNotice: (name: string, val: number) => string;
  ludoThreeSixesNotice: (name: string) => string;
  ludoBonusTurnNotice: string;
  ludoCaptureNotice: (name: string, victim: string) => string;
  ludoReachedHomeNotice: (name: string) => string;
  ludoFinishedStat: string;
  ludoCapturesStat: string;
  ludoTokenHomeLabel: string;
  ludoTokenDoneLabel: string;
  // Kingdom Siege 3D (Open World Strategy War)
  kingdomTitle: string;
  kingdomMeta: string;
  kingdomDesc: string;
  chooseKingdom: string;
  kingdomTwoOrFourBadge: string;
  kingdomTwoOrFourHint: string;
  kingdomSetupTitle: string;
  kingdomChooseColorLabel: string;
  kingdomStartBtn: string;
  kingdomColorNames: Record<
    'red' | 'blue' | 'green' | 'amber' | 'purple' | 'teal',
    string
  >;
  kingdomPrepPhaseBadge: string;
  kingdomBattlePhaseBadge: string;
  kingdomRialLabel: string;
  kingdomReadyBtn: string;
  kingdomReadyDoneBtn: string;
  kingdomOfferCollabBtn: string;
  kingdomCollabSentBadge: string;
  kingdomAlliedWithLabel: (name: string) => string;
  kingdomCollabPromptTitle: string;
  kingdomCollabPromptBody: (name: string) => string;
  kingdomStagingZoneLabel: string;
  kingdomStagingMineBtn: string;
  kingdomStagingAllyBtn: (name: string) => string;
  kingdomMergeBtn: string;
  kingdomMergeHint: string;
  kingdomUnitNames: Record<'warrior' | 'armored' | 'archer' | 'catapult', string>;
  kingdomUnitPowerSummary: Record<
    'warrior' | 'armored' | 'archer' | 'catapult',
    string
  >;
  kingdomFullBtn: (count: number, cost: string) => string;
  kingdomHalfBtn: (count: number, cost: string) => string;
  kingdomDrawPathBtn: string;
  kingdomDrawingActiveBtn: string;
  kingdomReturnCastleBtn: string;
  kingdomCenterMapBtn: string;
  kingdomDrawHint: string;
  kingdomClickCastlePrepHint: string;
  kingdomDropSpotLabel: string;
  kingdomTapMapPlaceHint: string;
  kingdomAutoSpotLabel: string;
  kingdomHideShopBtn: string;
  kingdomShowShopBtn: string;
  kingdomNavOrbitBtn: string;
  kingdomNavPanBtn: string;
  kingdomMyCastleBtn: string;
  kingdomShopSubtitle: string;
  kingdomStrategicNames: Record<'watchtower' | 'bridge' | 'bastion' | 'oasis', string>;
  kingdomStatKills: string;
  kingdomStatDamage: string;
  kingdomStatBattalions: string;
  kingdomRulesTitle: string;
  kingdomRulesIntro: string;
  kingdomRulesCollabTitle: string;
  kingdomRulesCollabBody: string;
  kingdomRulesUnitsTitle: string;
  kingdomRulesUnitsBody: string;
  kingdomRulesMapTitle: string;
  kingdomRulesMapBody: string;
  buttleCastleDestroyedTitle: string;
  buttleCastleDestroyedSub: string;
  buttleRebuildCastleBtn: string;
  // Lomba IMAJOY 3D Formula Racing
  lombaTitle: string;
  lombaMeta: string;
  lombaDesc: string;
  chooseLomba: string;
  lombaRulesBtn: string;
  lombaRulesTitle: string;
  lombaRulesIntro: string;
  lombaRulesTracksTitle: string;
  lombaRulesTracksBody: string;
  lombaRulesControlsTitle: string;
  lombaRulesControlsBody: string;
  lombaRulesWeaponsTitle: string;
  lombaRulesWeaponsBody: string;
  lombaRulesVictoryTitle: string;
  lombaRulesVictoryBody: string;
  objectNames: Record<string, string>;
  // Account, Email Verification & Admin Panel
  registerNowBtn: string;
  registerAccountTitle: string;
  registerAccountSubtitle: string;
  registerBenefitAutoName: string;
  registerBenefitPlusPlan: string;
  registerBenefitBackup: string;
  accountNameLabel: string;
  accountNamePlaceholder: string;
  accountEmailLabel: string;
  accountEmailPlaceholder: string;
  registerSubmitBtn: string;
  registerSendingBtn: string;
  registerInvalidEmail: string;
  registerInvalidName: string;
  registerBlockedError: string;
  registerSuccessTitle: string;
  registerSuccessBody: (email: string) => string;
  registerPreviewNotice: string;
  registerVerifyNowPreviewBtn: string;
  registerResendHint: string;
  emailVerifiedSuccess: (name: string) => string;
  emailVerifiedAdminSuccess: string;
  emailVerifiedBackupRestored: string;
  emailVerifyFailed: string;
  accountVerifiedBadge: string;
  accountUnverifiedBadge: string;
  accountAdminBadge: string;
  accountBlockedBadge: string;
  accountFreePlan: string;
  accountPremium1m: string;
  accountPremium3m: string;
  accountPremiumForever: string;
  accountPremiumExpires: (dateStr: string) => string;
  accountBackupInfo: (matches: number, wins: number) => string;
  accountSignOutBtn: string;
  accountAutoNameNote: string;
  adminPanelTabBtn: string;
  adminPanelTitle: string;
  adminPanelSubtitle: string;
  adminSearchPlaceholder: string;
  adminFilterAll: string;
  adminFilterVerified: string;
  adminFilterUnverified: string;
  adminFilterPremium: string;
  adminFilterFree: string;
  adminFilterBlocked: string;
  adminFilterAdmins: string;
  adminNoUsersFound: string;
  adminStatTotal: string;
  adminStatVerified: string;
  adminStatPremium: string;
  adminStatBlocked: string;
  adminColPlayer: string;
  adminColStatus: string;
  adminColPlan: string;
  adminColActions: string;
  adminPlanFreeOption: string;
  adminPlan1mOption: string;
  adminPlan3mOption: string;
  adminPlanForeverLocked: string;
  adminMakeAdminBtn: string;
  adminBlockBtn: string;
  adminUnblockBtn: string;
  adminDeleteBtn: string;
  adminConfirmDeleteBtn: string;
  adminCancelActionBtn: string;
  adminProtectedBadge: string;
  adminActionSuccess: string;
  adminActionError: string;
  accountBlockedNotice: string;
  googleContinueBtn: string;
  googleConnectingBtn: string;
  googleNoCodeHint: string;
  orManualEmailDivider: string;
  googlePopupBlockedError: string;
  googleAuthFailedError: string;
  smtpNotConfiguredUseGoogle: string;
  entrySelectEmailLabel: string;
  entrySelectEmailSub: string;
  entrySelectEmailBtn: string;
  entryEmailCheckingBtn: string;
  entryEmailNotRegistered: string;
  entryRestoringSession: string;
  changeNameBtn: string;
  saveNameBtn: string;
  renameSuccessToast: (name: string) => string;
  renameErrorToast: string;
  tabWaiting: string;
  tabGames: string;
  tabFind: string;
  tabProfile: string;
  tabAdmin: string;
  profileLanguageTitle: string;
  profileSoundTitle: string;
  profileSoundOn: string;
  profileSoundOff: string;
  profileSoundDesc: string;
  profileLangIndo: string;
  profileLangArabic: string;
  gamesFindPartnerFirstNotice: string;
  findPartnerHeader: string;
  findPartnerSub: string;
  findPartnerStartBtn: string;
  findPartnerSearching: string;
  findPartnerRestricted: string;
  findPartnerRegisterBtn: string;
  matchFoundTitle: string;
  matchFoundSub: string;
  matchStartBtn: string;
}

const ID_TRANSLATIONS: Translations = {
  appName: 'IMAJOY',
  tagline: 'Main The Square seru bareng pasanganmu.',
  enterNameLabel: 'Nama Kamu',
  enterNamePlaceholder: 'Ketik namamu...',
  enterNameError: 'Isi namamu dulu.',
  enterButton: 'Masuk',
  connecting: 'Menghubungkan...',
  scoreboard: 'Papan Skor',
  scoreShort: 'Skor',
  installApkBtn: 'Unduh APK / Pasang',
  copyLink: 'Salin Tautan',
  linkCopied: 'Tautan Disalin',
  notifications: 'Notifikasi',
  waitingInvite: (name) => `Menunggu ${name} menerima undangan...`,
  waitingList: 'Daftar Tunggu',
  onlineCount: (n) => `${n} online`,
  searchPlaceholder: 'Cari nama...',
  noOtherPlayers: 'Belum ada pemain lain',
  nameNotFound: 'Nama tidak ditemukan',
  readyToPlay: 'Siap main',
  inGame: 'Sedang main',
  botReadySubtitle: 'Bot Partner · Siap main',
  botBadge: 'Bot',
  close: 'Tutup',
  select: 'Pilih',
  inviteThisPerson: 'Undang orang ini?',
  playingNow: 'Sedang bermain',
  invited: 'Diundang',
  invite: 'Undang',
  inviteBannerTitle: 'Undangan Bermain',
  inviteBannerBody: (name) => `${name} mengajak main`,
  groupButton: 'Grup',
  groupSelectTitle: 'Buat Grup (2–4 Pemain)',
  groupSelectHint: (selected, max) => `Pilih 1–${max} pemain (${selected}/${max} dipilih)`,
  groupSendInviteBtn: (count) => `Undang Grup (${count})`,
  groupWaitingTitle: 'Menunggu Konfirmasi Grup',
  groupWaitingSub: (accepted, total) => `${accepted}/${total} pemain sudah siap`,
  groupReadyBadge: 'Siap',
  groupPendingBadge: 'Menunggu...',
  groupBannerBody: (host, count) => `${host} mengundangmu main grup (${count} pemain)`,
  twoPlayersOnlyBadge: 'Khusus 2 Pemain',
  twoPlayersOnlyHint: 'Tersedia untuk 2 pemain saja',
  multiPlayerCountMeta: (min, max) => `${min}–${max} Pemain`,
  unoDirectionClockwise: 'Arah: Searah Jarum Jam',
  unoDirectionCounter: 'Arah: Berlawanan Jarum Jam',
  buttleMode3pLabel: '3 Pemain',
  buttleMode3pDesc: 'Pertempuran 3 kastil sudut tanpa Bot tambahan.',
  accept: 'Terima',
  decline: 'Tolak',
  lobby: 'Lobi',
  leave: 'Keluar',
  backToGames: 'Kembali',
  chooseGame: 'Pilih Permainan',
  searchGamePlaceholder: 'Cari permainan (contoh: Domino, Uno, Buttle)...',
  noGamesFound: 'Tidak ada permainan yang cocok dengan pencarian',
  resetSearch: 'Tampilkan Semua Permainan',
  firstClickStarts: 'Yang pertama menekan permainan langsung memulai.',
  roundsPlayersMeta: '3 / 5 / 7 Ronde · 2 Pemain',
  theSquareDesc: 'Papan 3×3, 5×5, atau 7×7 dengan 10 objek 3D.',
  chooseTheSquare: 'Pilih The Square',
  setupTitle: 'The Square · Persiapan',
  youTag: 'Kamu',
  chooseObject: 'Pilih objek',
  choosing: 'Memilih...',
  pickOne3D: 'Pilih 1 Objek 3D',
  boardSize: 'Ukuran Papan',
  roundsCountLabel: 'Jumlah Ronde',
  roundsUnit: (n) => `${n} Ronde`,
  playNow: 'Main Sekarang',
  waitingObjects: 'Menunggu Pilihan Objek',
  roundCounter: (curr, max) => `Ronde ${curr}/${max}`,
  movedProgress: (moved, total) => `Pindah: ${moved}/${total}`,
  yourTurnShort: 'Giliranmu',
  turnShort: 'Giliran',
  tapEmptyHint: 'Tap kotak kosong untuk pindah',
  tapObjectHint: 'Tap objekmu di bawah / papan',
  waitingPlayerTurn: (name) => `Giliran ${name}`,
  ruleNeedMoveAll: (name, moved, total) =>
    `${name} membuat garis lurus, namun semua objek harus dipindahkan minimal 1 kali dulu (${moved}/${total}).`,
  roundTitle: (r) => `Ronde ${r}`,
  roundWinner: (name) => `${name} Menang!`,
  nextRound: (r) => `Lanjut Ronde ${r}`,
  kingBadge: 'Raja Permainan',
  matchWinner: (name) => `${name} Menang!`,
  scoreLabel: (a, b) => `Skor ${a} - ${b}`,
  replay: 'Main Lagi',
  historyTab: (n) => `Riwayat (${n})`,
  leaderboardTab: (n) => `Klasemen (${n})`,
  noHistory: 'Belum ada riwayat pertandingan',
  noHistorySub: 'Selesaikan satu pertandingan untuk melihat rekor Raja Permainan.',
  noLeaderboard: 'Klasemen masih kosong',
  noLeaderboardSub: 'Mainkan pertandingan pertama untuk mencetak rekor.',
  rankCol: 'Peringkat',
  playerCol: 'Pemain',
  kingCol: 'Raja',
  roundsWonCol: 'Ronde',
  playedCol: 'Main',
  boardLabel: (n) => `Papan ${n}×${n}`,
  kingLabel: 'Raja Permainan',
  apkModalTitle: 'Pasang IMAJOY di Android / HP',
  apkModalDesc:
    'IMAJOY mendukung pemasangan langsung sebagai aplikasi layar penuh (dengan obrolan suara) di Android & iPhone, atau dikemas menjadi file APK.',
  apkDirectInstallBtn: 'Pasang Aplikasi Sekarang',
  apkChromeStepsTitle: 'Pasang di Android (Chrome):',
  apkChromeStep1: '1. Buka tautan ini di Google Chrome Android.',
  apkChromeStep2: '2. Ketuk menu ⋮ lalu pilih "Instal aplikasi" (mendukung mikrofon suara).',
  apkIosStepsTitle: 'Pasang di iPhone / iPad (Safari):',
  apkIosStep1: '1. Ketuk tombol Bagikan (Share) di Safari.',
  apkIosStep2: '2. Pilih "Tambah ke Layar Utama" (Add to Home Screen).',
  apkFileNoteTitle: 'Butuh file .APK terpisah?',
  apkFileNoteBody:
    'Salin tautan aplikasi ini ke PWABuilder untuk mengunduh APK Android terbaru beserta fitur suara (izinkan mikrofon saat diminta).',
  openPwabuilder: 'Buka PWABuilder',
  installedBadge: 'Terpasang',
  apkManualPromptNote:
    'Browser ini memakai menu pasang manual: ikuti 2 langkah di bawah untuk menambah IMAJOY ke Layar Utama (ikon aplikasi).',
  apkAlreadyInstalledBtn: 'Sudah Terpasang di HP Ini',
  micLabel: 'Mik',
  micOnLabel: 'Mik Nyala',
  micOffLabel: 'Mik Mati',
  speakerMuteLabel: 'Bisukan suara lawan',
  speakerUnmuteLabel: 'Dengar suara lawan',
  voiceTapToHear: 'Ketuk untuk dengar suara',
  micPermissionError: 'Izin mikrofon ditolak atau tidak tersedia.',
  profileMenuLabel: 'Menu Profil',
  motionLabel: 'Gerakan',
  soundLabel: 'Suara',
  languageLabel: 'Bahasa',
  onState: 'Aktif',
  offState: 'Mati',
  micOnlyMatch: 'Saat main berdua',
  cancelLabel: 'Batal',
  cardsTitle: 'CARDS',
  cardsMeta: '52 Kartu · 2 Pemain · Hitung Poin',
  cardsDesc: 'Permainan kartu klasik Cassino: ambil, susun, dan kumpulkan poin terbanyak.',
  chooseCards: 'Pilih CARDS',
  cardsRulesBtn: 'Aturan',
  cardsRulesTitle: 'Cara Bermain CARDS (Cassino)',
  cardsRulesIntro:
    'Permainan kartu klasik 2 pemain menggunakan 52 kartu remi standar. Kumpulkan kartu bernilai poin dari meja hingga seluruh 52 kartu selesai dimainkan.',
  cardsRulesSetupTitle: 'Pembagian Kartu',
  cardsRulesSetupBody:
    'Masing-masing mendapat 4 kartu di tangan (rahasia) dan 4 kartu terbuka di meja. Saat kartu di tangan habis, sistem membagikan 4 kartu lagi hingga dek habis.',
  cardsRulesActionsTitle: 'Giliran Bermain (Pilih 1 Kartu di Bawah)',
  cardsRulesCapture:
    'Ambil (Capture): Ambil kartu di meja dengan angka/gambar yang sama, atau gabungkan beberapa kartu angka (As=1, 2–10) yang jumlahnya sama dengan kartumu. Menyapu bersih meja memberi +1 Sweep.',
  cardsRulesBuild:
    'Susun (Build): Gabungkan kartumu dengan kartu meja menjadi nilai target (2–10), asalkan kamu masih memegang kartu bernilai target itu di tanganmu.',
  cardsRulesTrail:
    'Taruh (Trail): Letakkan 1 kartu ke meja jika tidak mengambil atau menyusun (tidak bisa Taruh jika kamu sedang punya Susunan aktif di meja).',
  cardsRulesScoringTitle: 'Perhitungan Poin Akhir (Dari Kartu Terkumpul)',
  cardsRulesEndNote:
    'Di akhir permainan, sisa kartu di meja otomatis menjadi milik pemain terakhir yang berhasil mengambil kartu.',
  cardsDealCounter: (curr) => `Bagian ${curr}/6`,
  deckLabel: 'Dek',
  collectedLabel: 'Kartu',
  sweepsLabel: 'Sapu',
  tableCardsLabel: 'Kartu di Meja',
  yourCardsLabel: 'Kartumu (Hanya kamu yang lihat)',
  captureAction: 'Ambil',
  buildAction: (val) => `Susun ${val}`,
  trailAction: 'Taruh',
  smartPickAction: 'Pilih Otomatis',
  clearSelect: 'Reset',
  buildLockHint: 'Kamu punya susunan aktif di meja — ambil atau tambah susunan dulu.',
  buildTag: (val) => `Susun ${val}`,
  selectHandHint: 'Pilih 1 kartu di bawah untuk dimainkan',
  selectTableHint: 'Tap kartu meja untuk Ambil/Susun, atau tekan Taruh',
  lastActionCapture: (name) => `${name} mengambil kartu`,
  lastActionSweep: (name) => `${name} menyapu bersih meja! (+1)`,
  lastActionBuild: (name, val) => `${name} menyusun nilai ${val}`,
  lastActionTrail: (name) => `${name} menaruh kartu ke meja`,
  cardsTieWinner: 'Seri!',
  mostCardsRule: 'Kartu Terbanyak (>26)',
  mostSpadesRule: 'Sekop ♠ Terbanyak',
  bigCassinoRule: '10 Wajik (10♦)',
  littleCassinoRule: '2 Sekop (2♠)',
  acesRule: 'Setiap As (A)',
  sweepsRule: 'Sapu Meja (Sweep)',
  totalPointsLabel: 'Total Poin',
  unoTitle: 'UNO',
  unoMeta: '108 Kartu · 2 Pemain · Aturan Asli',
  unoDesc: 'Kartu UNO resmi: cocokkan warna/angka, teriak UNO!, dan tantang +4.',
  chooseUno: 'Pilih UNO',
  unoRulesTitle: 'Cara Bermain UNO (Aturan Resmi)',
  unoRulesIntro:
    'Permainan UNO resmi dengan 108 kartu. Habiskan semua kartu di tanganmu lebih dulu untuk menang dan hitung poin dari sisa kartu lawan.',
  unoRulesSetupTitle: 'Permulaan Permainan',
  unoRulesSetupBody:
    'Masing-masing mendapat 7 kartu rahasia dan 1 kartu terbuka di meja. Cocokkan warna, angka, atau simbolnya (atau mainkan kartu Wild).',
  unoRulesTwoPlayerTitle: 'Aturan Khusus 2 Pemain',
  unoRulesTwoPlayerBody:
    'Reverse (⇄) berfungsi sama seperti Skip (⊘): lawan dilewati dan kamu langsung mendapat giliran bermain lagi!',
  unoRulesActionsTitle: 'Aturan Dunia Nyata',
  unoRulesDrawRule:
    'Ambil 1 Kartu: Jika tidak ada kartu yang cocok, ambil 1 kartu dari dek. Jika kartu itu bisa dimainkan, kamu boleh langsung memainkannya atau Lewati.',
  unoRulesWd4Rule:
    'Wild +4 & Tantang: Wild +4 hanya sah jika kamu tidak punya warna aktif di tangan. Lawan boleh Terima (+4) atau Tantang! Jika tertangkap menggertak, pelaku ambil 4 kartu; jika tidak bersalah, penantang ambil 6 kartu.',
  unoRulesUnoShoutRule:
    'Teriak "UNO!": Saat tersisa 2 atau 1 kartu, tekan tombol UNO! sebelum lawan menekan "Tangkap!" (+2 kartu penalti jika lupa).',
  unoRulesScoringTitle: 'Perhitungan Poin Resmi (Dari Sisa Kartu Lawan)',
  unoColors: {
    red: 'Merah',
    yellow: 'Kuning',
    green: 'Hijau',
    blue: 'Biru',
  },
  unoPickColorTitle: 'Pilih Warna Aktif',
  unoDrawBtn: 'Ambil Kartu',
  unoPassBtn: 'Lewati',
  unoPlayDrawnBtn: 'Mainkan Kartu Ini',
  unoShoutBtn: 'UNO!',
  unoShoutedBadge: 'UNO Siap!',
  unoCatchBtn: 'Tangkap UNO! (+2)',
  unoAcceptWd4Btn: 'Terima (+4)',
  unoChallengeWd4Btn: 'Tantang +4!',
  unoWd4PromptTitle: 'Kartu Wild +4 Dimainkan!',
  unoWd4PromptBody: (name, prevColor) =>
    `${name} memainkan +4 saat warna aktif ${prevColor}. Terima 4 kartu atau tantang jika curiga ia masih punya warna ${prevColor}!`,
  unoActiveColorLabel: 'Warna',
  unoDrawnPrompt: 'Kartu yang diambil bisa dimainkan! Mainkan sekarang atau Lewati.',
  unoTapPlayHint: 'Tap kartu yang menyala atau Ambil 1 kartu dari dek',
  unoCardsLeft: (n) => `${n} kartu`,
  unoNumberPtsRule: 'Kartu Angka (0–9)',
  unoActionPtsRule: 'Skip / Reverse / +2',
  unoWildPtsRule: 'Wild / Wild +4',
  unoLastPlay: (name) => `${name} memainkan kartu`,
  unoLastDraw: (name) => `${name} mengambil 1 kartu`,
  unoLastPass: (name) => `${name} melewati giliran`,
  unoLastShout: (name) => `${name} berteriak UNO!`,
  unoLastCatch: (catcher, target) => `${catcher} menangkap ${target} lupa UNO! (+2)`,
  unoLastWd4Accept: (name) => `${name} menerima +4`,
  unoLastWd4Win: (challenger, bluffer) =>
    `${challenger} menang tantangan! ${bluffer} ambil 4 kartu`,
  unoLastWd4Lose: (challenger) => `${challenger} kalah tantangan (+6 kartu)`,
  unoLastStartColor: (name, color) => `${name} memilih warna awal ${color}`,
  liveBtnShort: 'Live',
  liveCompetitionsTitle: 'Kompetisi Berlangsung',
  liveNowSection: 'Sedang Bertanding Saat Ini',
  noLiveCompetitions: 'Belum ada pertandingan aktif saat ini',
  noLiveCompetitionsSub: 'Undang pasangan atau Bot dari daftar tunggu untuk memulai kompetisi.',
  choosingGameLabel: 'Memilih Permainan',
  setupGameLabel: 'Persiapan',
  playingGameLabel: 'Sedang Main',
  finishedGameLabel: 'Selesai',
  winnerLabel: 'Pemenang',
  gamesPlayedTogether: 'Pemenang Game yang Sudah Dimainkan',
  allGameWinnersSection: 'Pemenang di Berbagai Permainan',
  livePlayersBadge: (n) => `${n} aktif`,
  xoTitle: 'XO',
  xoMeta: 'Klasik · Tak Terbatas · 5×5',
  xoDesc: 'XO modern: Mode 3 bidak tanpa seri, papan 5×5 (4 sejajar), dan duel cepat.',
  chooseXo: 'Pilih XO',
  xoSetupTitle: 'XO · Pilih Mode',
  xoRulesTitle: 'Cara Bermain XO (Versi Lanjutan)',
  xoRulesIntro:
    'Permainan XO yang dikembangkan dengan tiga mode strategi agar setiap pertandingan selalu seru dan menantang.',
  xoModeClassicTitle: 'Klasik 3×3',
  xoModeClassicDesc: 'Susun 3 simbol X/O sejajar (datar, tegak, atau diagonal) untuk menang ronde.',
  xoModeInfiniteTitle: 'Tak Terbatas 3×3 (Anti Seri)',
  xoModeInfiniteDesc:
    'Maksimal 3 tanda per pemain di papan! Menaruh tanda ke-4 otomatis menghapus tanda tertuamu (yang berkedip redup).',
  xoModeMegaTitle: 'Strategi 5×5 (4 Sejajar)',
  xoModeMegaDesc: 'Papan besar 25 kotak! Hubungkan 4 simbol berurutan untuk memenangkan ronde.',
  xoChooseModeLabel: 'Mode Permainan',
  xoStartMatchBtn: 'Mulai Duel XO',
  xoTapCellHint: 'Ketuk kotak kosong untuk menaruh simbolmu',
  xoInfiniteFadeHint: 'Tanda berkedip akan hilang saat kamu menaruh langkah berikutnya',
  xoRoundDraw: 'Ronde Seri!',
  connect4Title: 'Connect 4',
  connect4Meta: '7×6 · 4 Sejajar · 2 Pemain',
  connect4Desc: 'Jatuhkan keping merah atau kuning ke kolom dan susun 4 sejajar lebih dulu!',
  chooseConnect4: 'Pilih Connect 4',
  connect4SetupTitle: 'Connect 4 · Persiapan',
  connect4RulesTitle: 'Cara Bermain Connect 4',
  connect4RulesIntro:
    'Permainan strategi klasik menjatuhkan keping berwarna ke dalam papan vertikal. Jadilah yang pertama menghubungkan 4 keping sejajar!',
  connect4RulesGoalTitle: 'Tujuan Menang (4 Sejajar)',
  connect4RulesGoalDesc:
    'Hubungkan 4 keping warnamu secara berurutan — mendatar, tegak, atau diagonal — sebelum lawan melakukannya.',
  connect4RulesDropTitle: 'Jatuh Karena Gravitasi',
  connect4RulesDropDesc:
    'Ketuk kolom mana saja yang belum penuh. Keping akan jatuh otomatis ke baris terbawah yang masih kosong di kolom tersebut.',
  connect4RulesModesTitle: 'Ukuran Papan & Ronde',
  connect4RulesModesDesc:
    'Pilih papan Klasik 7×6 atau Lebar 8×7 dengan 3, 5, atau 7 ronde untuk menentukan Raja Permainan.',
  connect4VariantLabel: 'Ukuran Papan',
  connect4VariantClassic: 'Klasik 7×6',
  connect4VariantWide: 'Lebar 8×7',
  connect4TapColHint: 'Ketuk kolom untuk menjatuhkan kepingmu',
  connect4RoundDraw: 'Papan Penuh — Seri!',
  connect4DiscRed: 'Keping Merah',
  connect4DiscYellow: 'Keping Kuning',
  buttleTitle: 'IMAJOY Buttle',
  buttleMeta: '3D RTS 6×6–8×8 · Hancurkan Kastil Lawan',
  buttleDesc: 'Strategi perang 3D real-time ciptaan IMAJOY: kuasai petak, perkuat kastilmu, dan bakar kastil lawan!',
  chooseButtle: 'Pilih IMAJOY Buttle',
  buttleSetupTitle: 'IMAJOY Buttle · Persiapan Perang',
  buttleChooseColorLabel: 'Pilih Warna Kastilmu',
  buttleImajoyColorsBadge: 'Tersedia 3 Warna Utama IMAJOY',
  buttleModeLabel: 'Mode Arena',
  buttleMode2pLabel: '2 Pemain (Otomatis)',
  buttleMode2pDesc: '2 sudut kastil lainnya otomatis dikunci rapat agar duel 1v1 seimbang.',
  buttleMode4pLabel: '4 Pemain (+2 Bot AI)',
  buttleMode4pDesc: 'Perang 4 kastil sudut lengkap melawan 2 Bot AI tambahan.',
  buttleBotDifficultyLabel: 'Tingkat Kesulitan Bot',
  buttleDifficultyEasy: 'Mudah',
  buttleDifficultyMedium: 'Sedang',
  buttleDifficultyHard: 'Sulit',
  buttleStartBattleBtn: 'Mulai Pertempuran',
  buttleRulesTitle: 'Panduan Perang · IMAJOY Buttle',
  buttleRulesIntro:
    'Game strategi perang 3D real-time di arena 6×6, 7×7, atau 8×8. Kedua kastil terus memproduksi prajurit secara bersamaan!',
  buttleRulesMapTitle: 'Cara Menggerakkan Pasukan (Seret & Lepas)',
  buttleRulesMapBody:
    'Tekan kastilmu (atau petak milikmu) lalu seret melewati petak-petak yang ingin dilalui (keluar dari arah gerbang kastil), lalu lepas — pasukan langsung bergerak otomatis satu per satu! Ketuk petak berpasukan untuk melihat jumlah penjaganya.',
  buttleRulesEconomyTitle: 'Wilayah, Riyal & Tahan Kastil untuk Upgrade',
  buttleRulesEconomyBody:
    'Kastil menghasilkan 1 prajurit setiap 0,75 detik (kapasitas awal 15). Merebut petak putih butuh 5 prajurit (+1 Riyal), petak lawan butuh 8 prajurit (+2 Riyal). Tekan dan tahan kastilmu (atau tekan tombol Upgrade) untuk memperkuat kapasitas kastil.',
  buttleRulesCombatTitle: 'Pertempuran Api & Asap',
  buttleRulesCombatBody:
    'Saat menyerang petak yang dijaga prajurit lawan, pasukan bertarung langsung dengan api dan asap! Kalahkan seluruh penjaga kastil lawan untuk membakar kastilnya dan menang.',
  buttleRulesWinTitle: 'Tujuan Utama',
  buttleRulesWinBody:
    'Kuasai petak di papan (6×6, 7×7, atau 8×8), capai kastil lawan, dan hancurkan kastilnya untuk memenangkan pertandingan!',
  buttleColorNames: {
    emerald: 'Hijau IMAJOY',
    pink: 'Pink IMAJOY',
    sky: 'Biru IMAJOY',
    red: 'Merah',
    yellow: 'Kuning',
    purple: 'Ungu',
    orange: 'Oranye',
    teal: 'Toska',
  },
  buttleSoldiersLabel: 'Pasukan',
  buttleRiyalsLabel: 'Riyal',
  buttleLevelLabel: 'Level',
  buttleBlackCastleLabel: 'Kastil Hitam',
  buttleBlackCastleOpen: 'TERBUKA! MASUK!',
  buttleUpgradeBtn: (cost, bonus) => `↑ +${bonus} (${cost}﷼)`,
  buttleMaxLevelLabel: 'Max',
  buttleDrawPathHint: 'Seret dari kastilmu ke petak lalu lepas untuk bergerak',
  buttleGateHint: (dir) => `Keluar gerbang: ${dir}`,
  buttleGateDirs: {
    right: 'Kanan →',
    down: 'Bawah ↓',
    left: 'Kiri ←',
    up: 'Atas ↑',
  },
  buttleSendSoldiersLabel: 'Kirim',
  buttleLeaveGarrisonLabel: 'Sisa',
  buttleConfirmAttackBtn: (count) => `Kirim ${count}`,
  buttleClearPathBtn: 'Ulang',
  buttleAutoPathBtn: 'Lanjutkan Jalur',
  buttleSelectTileTitle: 'Komando Pasukan',
  buttleSpectatorBanner: 'Kastilmu Hancur · Mode Penonton',
  buttleWinByBlackCastle: 'Berhasil menghancurkan kastil lawan!',
  buttleWinByElimination: 'Menghancurkan kastil lawan dan memenangkan pertempuran!',
  buttleStatTiles: 'Wilayah Direbut',
  buttleStatSent: 'Pasukan Dikirim',
  buttleStatLost: 'Pasukan Gugur',
  buttleStatRiyals: 'Total Riyal',
  buttleStatBurned: 'Kastil Hancur',
  buttleStatDuration: 'Durasi Perang',
  buttleCastleHoldHint: 'Tekan & seret dari kastil lalu lepas · Tahan kastil = Upgrade',
  buttleEmpoweringLabel: 'Memperkuat...',
  buttlePowerLabel: 'Kekuatan',
  buttleResetViewLabel: 'Reset',
  buttleBurningCastleBanner: (sec) => `Kastil Hancur Terbakar! (${sec}d)`,
  buttleLandmineBtn: (cost) => `Ranjau (${cost}﷼)`,
  buttleFortBtn: (cost) => `Benteng (${cost}﷼)`,
  buttlePlaceMineHint: 'Ketuk petak mana saja untuk memasang Ranjau (5 gugur)',
  buttlePlaceFortHint: 'Ketuk petak mana saja untuk memasang Benteng Panah (10 gugur)',
  buttleCancelPlaceBtn: 'Batal',
  buttleRulesDefenseTitle: 'Ranjau & Benteng Rahasia',
  buttleRulesDefenseBody:
    'Beli Ranjau (5﷼, meledak & menghancurkan hingga 5 pasukan penyerang) atau Benteng Panah (10﷼, rintangan tembok & pemanah yang menewaskan hingga 10 pasukan). Lawan tidak bisa melihat lokasinya sampai pasukan mereka menyentuh petak itu!',
  dominoTitle: 'Domino',
  dominoMeta: '28 Ubin · 2 Pemain · Tarik / Blok',
  dominoDesc: 'Game klasik Domino (Gartjok/Gaple): cocokkan angka ubin, habiskan tanganmu, dan kumpulkan poin target!',
  chooseDomino: 'Pilih Domino',
  dominoSetupTitle: 'Domino · Persiapan',
  dominoModeLabel: 'Mode Permainan',
  dominoModeDraw: 'Mode Tarik (Draw)',
  dominoModeBlock: 'Mode Blok (Block)',
  dominoTargetScoreLabel: 'Target Poin',
  dominoRulesTitle: 'Aturan Domino Klasik',
  dominoRulesIntro:
    'Setiap pemain mendapat 7 ubin. Cocokkan angka ujung ubin dengan angka di meja. Pemain pertama yang menghabiskan ubin atau mencetak target poin menang!',
  dominoRulesGoal: 'Tujuan: Habiskan tanganmu atau miliki sisa pip paling sedikit saat terkunci.',
  dominoRulesPlay: 'Pencocokan: Ketuk ubin yang cocok dengan ujung kiri atau kanan meja.',
  dominoRulesDraw: 'Boneyard: Di Mode Tarik, ambil dari tumpukan sisa jika tidak ada ubin yang cocok.',
  dominoRulesScore: 'Skor: Pemenang ronde mendapat jumlah pip dari sisa ubin di tangan lawan.',
  dominoDrawBtn: 'Ambil Ubin',
  dominoPassBtn: 'Lewati (Pass)',
  dominoBoneyardLabel: (n) => `Sisa Boneyard: ${n}`,
  dominoLeftEndLabel: 'Ujung Kiri',
  dominoRightEndLabel: 'Ujung Kanan',
  dominoMatchWinner: (name, pts) => `${name} Menang Pertandingan dengan ${pts} Poin!`,
  dominoRoundWinner: (name, pts) => `${name} Menang Ronde! (+${pts} Poin)`,
  dominoScoreBreakdownTitle: 'Rincian Poin Ronde',
  dominoPipSumLabel: (n) => `Jumlah Pip: ${n}`,
  ludoTitle: 'Ludo 3D',
  ludoMeta: '2–4 Pemain · Kartu 1–6 Halal',
  ludoDesc: 'Ludo klasik 3D tanpa dadu: pilih warnamu, buka 1 dari 4 kartu rahasia berlogo IMAJOY (1–6), dan antar 4 bidak ke pusat!',
  chooseLudo: 'Pilih Ludo 3D',
  ludoSetupTitle: 'Ludo 3D · Persiapan',
  ludoChooseColorLabel: 'Pilih Warna Bidakmu',
  ludoHalalBadge: 'Sistem Kartu Acak 1–6 (Tanpa Dadu)',
  ludoColorNames: {
    red: 'Merah',
    green: 'Hijau',
    yellow: 'Kuning',
    blue: 'Biru',
  },
  ludoRulesTitle: 'Cara Bermain Ludo 3D (Sistem Kartu IMAJOY)',
  ludoRulesIntro:
    'Permainan Ludo klasik yang bersih dan halal: mengganti dadu dengan 4 kartu persegi acak bernilai 1–6 berlogo IMAJOY.',
  ludoRulesCardsTitle: '4 Kartu Acak (Pengganti Dadu)',
  ludoRulesCardsBody:
    'Setiap giliran tersedia 4 kartu persegi tertutup berlogo IMAJOY. Ketuk 1 kartu untuk membaliknya dan melihat angka (1–6). Setelah giliran berjalan, semua kartu otomatis diacak nilai dan posisinya ke tempat berbeda!',
  ludoRulesMoveTitle: 'Keluar Kandang & Giliran Bonus',
  ludoRulesMoveBody:
    'Angka 6 membuka bidak keluar dari kandang atau melangkah 6 petak, sekaligus memberi giliran bonus (maksimal 2 kali berturut-turut; angka 6 ketiga hangus).',
  ludoRulesSafeTitle: 'Petak Bintang Aman & Tangkap Lawan',
  ludoRulesSafeBody:
    'Petak awal berwarna dan petak Bintang adalah zona aman. Mendarat di petak non-aman yang ditempati lawan akan memulangkan bidak lawan dan memberi giliran bonus!',
  ludoTapCardHint: 'Ketuk 1 kartu kecil untuk membuka angka (1–6)',
  ludoPickTokenHint: 'Ketuk bidakmu yang berkilau untuk melangkah!',
  ludoWaitCardHint: (name) => `${name} sedang memilih kartu...`,
  ludoWaitMoveHint: (name) => `${name} sedang menggerakkan bidak...`,
  ludoShufflingLabel: 'Mengacak kartu...',
  ludoCardResultBadge: (val) => `Kartu: ${val}`,
  ludoNoMovesNotice: (name, val) => `${name} membuka ${val} · belum ada langkah sah`,
  ludoThreeSixesNotice: (name) => `${name} mendapat tiga kali 6 berturut-turut — giliran pindah!`,
  ludoBonusTurnNotice: 'Giliran Bonus!',
  ludoCaptureNotice: (name, victim) => `${name} memulangkan bidak ${victim}!`,
  ludoReachedHomeNotice: (name) => `Bidak ${name} masuk pusat!`,
  ludoFinishedStat: 'Masuk Pusat',
  ludoCapturesStat: 'Tangkapan',
  ludoTokenHomeLabel: 'Kandang',
  ludoTokenDoneLabel: 'Pusat',
  kingdomTitle: 'Perang Kerajaan',
  kingdomMeta: '2 atau 4 Pemain · Peta Terbuka · 200 Rial',
  kingdomDesc:
    'Siapkan pasukan (200 Rial), jalin kolaborasi 2v2, gambar jalur serang di peta sungai & bukit, dan hancurkan kastil lawan!',
  chooseKingdom: 'Pilih Perang Kerajaan',
  kingdomTwoOrFourBadge: 'Khusus 2 atau 4 Pemain',
  kingdomTwoOrFourHint: 'Butuh 2 atau 4 pemain (tidak bisa 3)',
  kingdomSetupTitle: 'Perang Kerajaan · Pilih Warna',
  kingdomChooseColorLabel: 'Pilih Warna Kerajaanmu',
  kingdomStartBtn: 'Masuk Medan Perang',
  kingdomColorNames: {
    red: 'Merah',
    blue: 'Biru',
    green: 'Hijau',
    amber: 'Emas',
    purple: 'Ungu',
    teal: 'Toska',
  },
  kingdomPrepPhaseBadge: 'Persiapan Pasukan',
  kingdomBattlePhaseBadge: 'Perang Terbuka',
  kingdomRialLabel: 'Rial',
  kingdomReadyBtn: 'Siap Perang',
  kingdomReadyDoneBtn: 'Menunggu Lawan...',
  kingdomOfferCollabBtn: 'Tawarkan Kolaborasi',
  kingdomCollabSentBadge: 'Tawaran Terkirim',
  kingdomAlliedWithLabel: (name) => `Sekutu: ${name}`,
  kingdomCollabPromptTitle: 'Tawaran Kolaborasi Tim!',
  kingdomCollabPromptBody: (name) =>
    `${name} mengajakmu berkolaborasi menjadi satu tim. Kalian dapat melihat persiapan satu sama lain dan menggabungkan pasukan di satu wilayah!`,
  kingdomStagingZoneLabel: 'Area Penempatan',
  kingdomStagingMineBtn: 'Kastilku',
  kingdomStagingAllyBtn: (name) => `Area ${name}`,
  kingdomMergeBtn: 'Gabung Batalion',
  kingdomMergeHint: 'Ketuk batalion sejenis lain untuk bergabung',
  kingdomUnitNames: {
    warrior: 'Prajurit Pedang',
    armored: 'Pasukan Baja',
    archer: 'Pemanah',
    catapult: 'Ketapel Api',
  },
  kingdomUnitPowerSummary: {
    warrior: '20 orang · Cepat mengepung · Jarak dekat',
    armored: '20 orang · HP & serangan terkuat · Tahan panah',
    archer: '20 orang · Serang jarak 10m dengan hujan panah',
    catapult: '5 unit · Serang jarak 20m · Ledakan & hancurkan kastil',
  },
  kingdomFullBtn: (count, cost) => `Penuh (${count}) · ${cost}﷼`,
  kingdomHalfBtn: (count, cost) => `Setengah (${count}) · ${cost}﷼`,
  kingdomDrawPathBtn: 'Gambar Jalur',
  kingdomDrawingActiveBtn: 'Sedang Gambar Jalur',
  kingdomReturnCastleBtn: 'Jaga Kastil',
  kingdomCenterMapBtn: 'Tengah Peta',
  kingdomDrawHint: 'Ketuk batalionmu lalu usap/tarik garis jalur di peta untuk menyerang atau kembali menjaga kastil',
  kingdomClickCastlePrepHint: '4 Pemain: Ketuk kastil pemain lain di peta untuk menawarkan kolaborasi!',
  kingdomDropSpotLabel: 'Titik Turun',
  kingdomTapMapPlaceHint: 'Ketuk wilayahmu di peta untuk atur posisi pasukan & alat perang',
  kingdomAutoSpotLabel: 'Otomatis dekat kastil',
  kingdomHideShopBtn: 'Tutup Toko',
  kingdomShowShopBtn: 'Beli Pasukan',
  kingdomNavOrbitBtn: 'Putar',
  kingdomNavPanBtn: 'Geser',
  kingdomMyCastleBtn: 'Kastilku',
  kingdomShopSubtitle: 'Ketuk peta untuk memilih posisi, lalu beli pasukan atau alat perang',
  kingdomStrategicNames: {
    watchtower: 'Bukit Menara (+Jarak)',
    bridge: 'Jembatan Utama (+Cepat)',
    bastion: 'Benteng Bukit (+Pertahanan)',
    oasis: 'Oasis (+Pulih HP)',
  },
  kingdomStatKills: 'Pasukan Dikalahkan',
  kingdomStatDamage: 'Total Serangan',
  kingdomStatBattalions: 'Batalion Dibeli',
  kingdomRulesTitle: 'Panduan Perang Kerajaan',
  kingdomRulesIntro:
    'Game strategi perang dunia terbuka untuk 2 atau 4 pemain. Susun komposisi pasukan terbaik dalam 2 menit sebelum perbatasan perang terbuka!',
  kingdomRulesCollabTitle: 'Kolaborasi Tim (Khusus 4 Pemain)',
  kingdomRulesCollabBody:
    'Di awal permainan 4 pemain, ketuk kastil pemain lain lalu pilih Tawarkan Kolaborasi. Jika diterima, kalian menjadi sekutu, bisa saling melihat persiapan pasukan, memindahkan pasukan ke satu area persiapan yang sama, dan menggabungkan batalion.',
  kingdomRulesUnitsTitle: '4 Jenis Pasukan (Modal 200 Rial)',
  kingdomRulesUnitsBody:
    'Prajurit (15﷼ / 20 org, cepat), Pasukan Baja (25﷼ / 20 org, armor kuat & damage tinggi), Pemanah (20﷼ / 20 org, jarak 10m), Ketapel (30﷼ / 5 unit, jarak 20m & menghancurkan kastil). Ketuk peta untuk menentukan titik penempatan, dan pakai sisa uang untuk setengah batalion!',
  kingdomRulesMapTitle: 'Bukit, Sungai, Jembatan & Kontrol Jalur',
  kingdomRulesMapBody:
    'Ketuk batalionmu lalu tarik garis di peta untuk mengepung dari bukit, melewati jembatan, atau kembali menjaga kastil. Pemanah & Ketapel menembak dari jauh dengan animasi panah, batu api, dan asap ledakan. Hancurkan seluruh kastil lawan untuk menang!',
  buttleCastleDestroyedTitle: 'Kastilmu Telah Hancur!',
  buttleCastleDestroyedSub: 'Kamu bisa menonton atau membangun ulang kastilmu untuk kembali berperang.',
  buttleRebuildCastleBtn: 'Bangun Kembali Kastil (Kembali)',
  lombaTitle: 'LOMBA IMAJOY',
  lombaMeta: '2-4 Pembalap · Balapan Mobil 3D Formula',
  lombaDesc:
    'Balapan Formula 3D seru dengan 10 sirkuit spektakuler, pedal gas & rem, kemudi layar, rudal serang depan, ranjau oli belakang, dan bonus jalanan!',
  chooseLomba: 'Pilih Lomba IMAJOY',
  lombaRulesBtn: 'Panduan Balapan',
  lombaRulesTitle: 'Panduan Lomba IMAJOY',
  lombaRulesIntro:
    'Lomba IMAJOY adalah ajang balap mobil Formula 3D seru berkecepatan tinggi dengan 10 sirkuit dunia, pedal gas & rem, senjata serang rudal, dan ranjau oli pertahanan!',
  lombaRulesTracksTitle: '10 Sirkuit Spektakuler & 4 Warna Mobil',
  lombaRulesTracksBody:
    'Pilih warna mobil favoritmu (Merah, Biru, Hijau, atau Merah Muda/Pink) dan taklukkan 10 sirkuit unik dengan tikungan U-turn, tanjakan, dan pemandangan 3D nyata!',
  lombaRulesControlsTitle: 'Pedal Gas, Pedal Rem & Belok Sentuh Layar',
  lombaRulesControlsBody:
    'Injak pedal gas untuk akselerasi kencang, pedal rem untuk deselerasi tajam di tikungan. Cukup klik atau sentuh sisi kiri atau kanan layar untuk bermanuver (atau gunakan tombol panah/W/S/A/D).',
  lombaRulesWeaponsTitle: 'Rudal Depan, Ranjau Oli & Bonus Jalanan',
  lombaRulesWeaponsBody:
    'Tembakkan Rudal Depan untuk memutarbalikkan 360 derajat dan memperlambat pembalap di depanmu! Jatuhkan Ranjau Oli Belakang untuk menghambat lawan yang mengekor. Ambil bantalan turbo di aspal untuk dorongan kecepatan 1.8x dan kristal misteri untuk isi ulang amunisi.',
  lombaRulesVictoryTitle: 'Garis Finis & Gelar Juara',
  lombaRulesVictoryBody:
    'Pembalap pertama yang menembus garis finis di ujung sirkuit adalah pemenang utama! Rayakan pesta podium kemenangan bersama kawan-kawanmu.',
  objectNames: {
    mahkota: 'Mahkota',
    'kristal-hijau': 'Kristal',
    'roket-biru': 'Roket',
    'berlian-pink': 'Berlian',
    'benteng-catur': 'Benteng',
    'bintang-kejora': 'Bintang',
    'lentera-kubah': 'Lentera',
    'piala-juara': 'Piala',
    'kompas-pelaut': 'Kompas',
    'teratai-mekar': 'Teratai',
  },
  registerNowBtn: 'Daftar Sekarang (Email)',
  registerAccountTitle: 'Daftar Akun Email',
  registerAccountSubtitle: 'Opsional — simpan data, nama otomatis, & akses paket Plus.',
  registerBenefitAutoName: 'Nama terisi otomatis tanpa mengetik ulang setiap masuk',
  registerBenefitPlusPlan: 'Dukungan berlangganan paket Plus / Premium',
  registerBenefitBackup: 'Cadangkan & pulihkan data serta status Premium lintas perangkat',
  accountNameLabel: 'Nama Pemain',
  accountNamePlaceholder: 'Masukkan namamu...',
  accountEmailLabel: 'Alamat Email',
  accountEmailPlaceholder: 'contoh@email.com',
  registerSubmitBtn: 'Daftar & Kirim Email Verifikasi',
  registerSendingBtn: 'Mengirim Email...',
  registerInvalidEmail: 'Masukkan alamat email yang valid.',
  registerInvalidName: 'Masukkan nama minimal 1 karakter.',
  registerBlockedError: 'Akun email ini telah diblokir oleh Admin.',
  registerSuccessTitle: 'Tautan Verifikasi Terkirim!',
  registerSuccessBody: (email) =>
    `Kami telah mengirimkan tautan verifikasi ke ${email}. Buka email tersebut dan klik tautannya untuk menyelesaikan verifikasi.`,
  registerPreviewNotice:
    'Server SMTP belum dikonfigurasi pada pratinjau ini. Kamu bisa menguji verifikasi langsung lewat tombol di bawah:',
  registerVerifyNowPreviewBtn: 'Buka Tautan Verifikasi Sekarang',
  registerResendHint: 'Sudah punya akun di perangkat lain? Gunakan email yang sama untuk memulihkan semua datamu setelah verifikasi.',
  emailVerifiedSuccess: (name) => `Email berhasil diverifikasi! Selamat datang, ${name}.`,
  emailVerifiedAdminSuccess: 'Email terverifikasi! Akses Admin & Premium Selamanya aktif.',
  emailVerifiedBackupRestored: 'Data & paket aktifmu berhasil dipulihkan dari cadangan.',
  emailVerifyFailed: 'Tautan verifikasi tidak valid atau sudah kedaluwarsa.',
  accountVerifiedBadge: 'Terverifikasi',
  accountUnverifiedBadge: 'Belum Verifikasi',
  accountAdminBadge: 'Admin',
  accountBlockedBadge: 'Diblokir',
  accountFreePlan: 'Gratis (Free)',
  accountPremium1m: 'Premium · 1 Bulan',
  accountPremium3m: 'Premium · 3 Bulan',
  accountPremiumForever: 'Premium · Selamanya',
  accountPremiumExpires: (dateStr) => `Berlaku hingga ${dateStr}`,
  accountBackupInfo: (matches, wins) => `Cadangan: ${matches} main · ${wins} menang`,
  accountSignOutBtn: 'Keluar Akun Email',
  accountAutoNameNote: 'Nama diambil otomatis dari akun terverifikasi',
  adminPanelTabBtn: 'Panel Admin',
  adminPanelTitle: 'Manajemen Pemain & Admin',
  adminPanelSubtitle: 'Kelola pemain terdaftar email, status verifikasi, paket Premium, blokir, & Admin.',
  adminSearchPlaceholder: 'Cari nama atau email...',
  adminFilterAll: 'Semua',
  adminFilterVerified: 'Terverifikasi',
  adminFilterUnverified: 'Belum Verifikasi',
  adminFilterPremium: 'Premium',
  adminFilterFree: 'Gratis',
  adminFilterBlocked: 'Diblokir',
  adminFilterAdmins: 'Admin',
  adminNoUsersFound: 'Belum ada pemain terdaftar dengan email yang cocok.',
  adminStatTotal: 'Total Email',
  adminStatVerified: 'Terverifikasi',
  adminStatPremium: 'Premium',
  adminStatBlocked: 'Diblokir',
  adminColPlayer: 'Pemain & Email',
  adminColStatus: 'Status',
  adminColPlan: 'Paket',
  adminColActions: 'Tindakan',
  adminPlanFreeOption: 'Free (Gratis)',
  adminPlan1mOption: 'Premium 1 Bulan',
  adminPlan3mOption: 'Premium 3 Bulan',
  adminPlanForeverLocked: 'Premium Selamanya (Admin)',
  adminMakeAdminBtn: 'Jadikan Admin',
  adminBlockBtn: 'Blokir',
  adminUnblockBtn: 'Buka Blokir',
  adminDeleteBtn: 'Hapus Email',
  adminConfirmDeleteBtn: 'Konfirmasi Hapus',
  adminCancelActionBtn: 'Batal',
  adminProtectedBadge: 'Admin Utama',
  adminActionSuccess: 'Perubahan akun berhasil disimpan.',
  adminActionError: 'Gagal memproses tindakan admin.',
  accountBlockedNotice: 'Akun emailmu telah diblokir oleh Admin.',
  googleContinueBtn: 'Daftar / Masuk via Email Google',
  googleConnectingBtn: 'Membuka Akun Google...',
  googleNoCodeHint: 'Pilih salah satu email Google di perangkatmu untuk daftar akun baru atau masuk akun lama secara otomatis.',
  orManualEmailDivider: 'atau daftar manual lewat email',
  googlePopupBlockedError: 'Jendela pilih akun Google terhalang browser. Izinkan pop-up lalu ketuk lagi.',
  googleAuthFailedError: 'Gagal masuk dengan akun Google. Silakan coba lagi.',
  smtpNotConfiguredUseGoogle: 'Pengiriman kode email belum aktif di server ini. Gunakan tombol Email Google untuk masuk langsung!',
  entrySelectEmailLabel: 'Email (Opsional)',
  entrySelectEmailSub: 'Daftar akun baru atau masuk langsung menggunakan email Google',
  entrySelectEmailBtn: 'Daftar / Masuk via Email',
  entryEmailCheckingBtn: 'Membuka Email...',
  entryEmailNotRegistered: 'Email ini belum terdaftar. Ketik namamu di atas untuk masuk, lalu daftar di menu Profil.',
  entryRestoringSession: 'Memasuki lobi dengan akun terdaftarmu...',
  changeNameBtn: 'Ubah Nama',
  saveNameBtn: 'Simpan',
  renameSuccessToast: (name) => `Nama berhasil diubah menjadi ${name}.`,
  renameErrorToast: 'Gagal mengubah nama. Pastikan nama valid.',
  tabWaiting: 'Daftar Tunggu',
  tabGames: 'Permainan',
  tabFind: 'Cari Pasangan',
  tabProfile: 'Profil',
  tabAdmin: 'Panel Admin',
  profileLanguageTitle: 'Bahasa Permainan',
  profileSoundTitle: 'Efek Suara',
  profileSoundOn: 'Suara Aktif (Nyala)',
  profileSoundOff: 'Suara Bisu (Mati)',
  profileSoundDesc: 'Mengatur suara klik, gerakan pion, timer giliran, dan efek kemenangan.',
  profileLangIndo: 'Bahasa Indonesia',
  profileLangArabic: 'العربية (Arab)',
  gamesFindPartnerFirstNotice: 'Silakan cari pasangan terlebih dahulu di tab Cari Pasangan sebelum mulai bermain!',
  findPartnerHeader: 'Cari Pasangan Online',
  findPartnerSub: 'Sistem akan otomatis menghubungkanmu dengan pemain online lain.',
  findPartnerStartBtn: 'Mulai Cari Pasangan',
  findPartnerSearching: 'Mencari pemain lain di arena...',
  findPartnerRestricted: 'Fitur cari pasangan khusus untuk email yang terdaftar dan terverifikasi.',
  findPartnerRegisterBtn: 'Daftar / Verifikasi Sekarang',
  matchFoundTitle: 'Pasangan Ditemukan!',
  matchFoundSub: 'Siap bertanding melawan satu sama lain.',
  matchStartBtn: 'Mulai Permainan Sekarang',
};

const AR_TRANSLATIONS: Translations = {
  appName: 'IMAJOY',
  tagline: 'العب The Square بمرح مع شريك حياتك.',
  enterNameLabel: 'اسمك',
  enterNamePlaceholder: 'اكتب اسمك...',
  enterNameError: 'أدخل اسمك أولاً.',
  enterButton: 'دخول',
  connecting: 'جارٍ الاتصال...',
  scoreboard: 'لوحة النتائج',
  scoreShort: 'النتائج',
  installApkBtn: 'تثبيت / APK',
  copyLink: 'نسخ الرابط',
  linkCopied: 'تم نسخ الرابط',
  notifications: 'الإشعارات',
  waitingInvite: (name) => `بانتظار قبول ${name} للدعوة...`,
  waitingList: 'قائمة الانتظار',
  onlineCount: (n) => `${n} متصل`,
  searchPlaceholder: 'ابحث بالاسم...',
  noOtherPlayers: 'لا يوجد لاعبون آخرون حالياً',
  nameNotFound: 'الاسم غير موجود',
  readyToPlay: 'جاهز للعب',
  inGame: 'في مباراة',
  botReadySubtitle: 'بوت منافس · جاهز للعب',
  botBadge: 'بوت',
  close: 'إغلاق',
  select: 'اختيار',
  inviteThisPerson: 'دعوة هذا اللاعب؟',
  playingNow: 'يلعب حالياً',
  invited: 'تمت الدعوة',
  invite: 'دعوة',
  inviteBannerTitle: 'دعوة لعب',
  inviteBannerBody: (name) => `${name} يدعوك للعب`,
  groupButton: 'مجموعة',
  groupSelectTitle: 'إنشاء مجموعة (2–4 لاعبين)',
  groupSelectHint: (selected, max) => `اختر 1–${max} لاعبين (${selected}/${max} محدد)`,
  groupSendInviteBtn: (count) => `دعوة المجموعة (${count})`,
  groupWaitingTitle: 'بانتظار موافقة المجموعة',
  groupWaitingSub: (accepted, total) => `${accepted}/${total} لاعبين جاهزون`,
  groupReadyBadge: 'جاهز',
  groupPendingBadge: 'بانتظار...',
  groupBannerBody: (host, count) => `${host} يدعوك للعب في مجموعة (${count} لاعبين)`,
  twoPlayersOnlyBadge: 'للاعبَين فقط',
  twoPlayersOnlyHint: 'متاح لمباراة لاعبين فقط',
  multiPlayerCountMeta: (min, max) => `${min}–${max} لاعبين`,
  unoDirectionClockwise: 'الاتجاه: مع عقارب الساعة',
  unoDirectionCounter: 'الاتجاه: عكس عقارب الساعة',
  buttleMode3pLabel: '3 لاعبين',
  buttleMode3pDesc: 'معركة 3 قلاع زوايا بين اللاعبين.',
  accept: 'قبول',
  decline: 'رفض',
  lobby: 'القائمة',
  leave: 'خروج',
  backToGames: 'رجوع',
  chooseGame: 'اختر اللعبة',
  searchGamePlaceholder: 'ابحث عن لعبة (مثال: دومينو، أونو، حرب)...',
  noGamesFound: 'لا توجد ألعاب مطابقة للبحث',
  resetSearch: 'عرض جميع الألعاب',
  firstClickStarts: 'أول لعبة يضغط عليها أحدكما تبدأ فوراً.',
  roundsPlayersMeta: '3 / 5 / 7 جولات · لاعبان',
  theSquareDesc: 'لوحة 3×3 أو 5×5 أو 7×7 مع 10 مجسمات ثلاثية الأبعاد.',
  chooseTheSquare: 'اختر The Square',
  setupTitle: 'The Square · الإعدادات',
  youTag: 'أنت',
  chooseObject: 'اختر مجسماً',
  choosing: 'جارٍ الاختيار...',
  pickOne3D: 'اختر مجسماً ثلاثي الأبعاد',
  boardSize: 'حجم اللوحة',
  roundsCountLabel: 'عدد الجولات',
  roundsUnit: (n) => `${n} جولات`,
  playNow: 'ابدأ اللعب',
  waitingObjects: 'بانتظار اختيار المجسمات',
  roundCounter: (curr, max) => `الجولة ${curr}/${max}`,
  movedProgress: (moved, total) => `تحرك: ${moved}/${total}`,
  yourTurnShort: 'دورك',
  turnShort: 'الدور',
  tapEmptyHint: 'اضغط على مربع فارغ للنقل',
  tapObjectHint: 'اضغط على مجسمك في الأسفل',
  waitingPlayerTurn: (name) => `دور ${name}`,
  ruleNeedMoveAll: (name, moved, total) =>
    `كوّن ${name} خطاً مستقيماً، لكن يجب تحريك جميع المجسمات مرة واحدة على الأقل أولاً (${moved}/${total}).`,
  roundTitle: (r) => `الجولة ${r}`,
  roundWinner: (name) => `فاز ${name}!`,
  nextRound: (r) => `الجولة التالية (${r})`,
  kingBadge: 'ملك اللعبة',
  matchWinner: (name) => `فاز ${name}!`,
  scoreLabel: (a, b) => `النتيجة ${a} - ${b}`,
  replay: 'العب مجدداً',
  historyTab: (n) => `السجل (${n})`,
  leaderboardTab: (n) => `الترتيب (${n})`,
  noHistory: 'لا يوجد سجل مباريات بعد',
  noHistorySub: 'أكمل مباراة واحدة لعرض سجل ملك اللعبة هنا.',
  noLeaderboard: 'الترتيب فارغ حالياً',
  noLeaderboardSub: 'العب أول مباراة لتسجيل النقاط.',
  rankCol: 'المركز',
  playerCol: 'اللاعب',
  kingCol: 'الملك',
  roundsWonCol: 'الجولات',
  playedCol: 'المباريات',
  boardLabel: (n) => `لوحة ${n}×${n}`,
  kingLabel: 'ملك اللعبة',
  apkModalTitle: 'تثبيت IMAJOY على أندرويد / الهاتف',
  apkModalDesc:
    'يدعم IMAJOY التثبيت المباشر كتطبيق شاشة كاملة (مع المحادثة الصوتية) على أندرويد وآيفون، أو تحويله إلى ملف APK.',
  apkDirectInstallBtn: 'تثبيت التطبيق الآن',
  apkChromeStepsTitle: 'التثبيت على أندرويد (Chrome):',
  apkChromeStep1: '1. افتح هذا الرابط في متصفح Chrome على أندرويد.',
  apkChromeStep2: '2. اضغط على قائمة ⋮ ثم اختر "تثبيت التطبيق" (يدعم الميكروفون الصوتي).',
  apkIosStepsTitle: 'التثبيت على آيفون (Safari):',
  apkIosStep1: '1. اضغط على زر المشاركة (Share) في Safari.',
  apkIosStep2: '2. اختر "إضافة إلى الصفحة الرئيسية".',
  apkFileNoteTitle: 'تحتاج ملف APK منفصل؟',
  apkFileNoteBody:
    'انسخ رابط التطبيق وأدخله في PWABuilder لتنزيل أحدث حزمة APK متضمنة ميزة الصوت (اسمح بإذن الميكروفون عند الطلب).',
  openPwabuilder: 'فتح PWABuilder',
  installedBadge: 'مثبّت',
  apkManualPromptNote:
    'هذا المتصفح يعتمد التثبيت اليدوي: اتبع الخطوتين أدناه لإضافة IMAJOY إلى الشاشة الرئيسية كتطبيق.',
  apkAlreadyInstalledBtn: 'تم التثبيت على هذا الجهاز',
  micLabel: 'مايك',
  micOnLabel: 'المايك يعمل',
  micOffLabel: 'المايك مكتوم',
  speakerMuteLabel: 'كتم صوت الخصم',
  speakerUnmuteLabel: 'سماع صوت الخصم',
  voiceTapToHear: 'اضغط لسماع الصوت',
  micPermissionError: 'تم رفض إذن الميكروفون أو غير متاح.',
  profileMenuLabel: 'قائمة الملف الشخصي',
  motionLabel: 'الحركة',
  soundLabel: 'الصوت',
  languageLabel: 'اللغة',
  onState: 'مفعّل',
  offState: 'متوقف',
  micOnlyMatch: 'أثناء اللعب معاً',
  cancelLabel: 'إلغاء',
  cardsTitle: 'CARDS',
  cardsMeta: '52 ورقة · لاعبان · حساب النقاط',
  cardsDesc: 'لعبة الورق الكلاسيكية (كازينو): اجمع الأوراق واحصل على أعلى النقاط.',
  chooseCards: 'اختر CARDS',
  cardsRulesBtn: 'القوانين',
  cardsRulesTitle: 'شرح وقوانين لعبة CARDS (كازينو)',
  cardsRulesIntro:
    'لعبة ورق كلاسيكية للاعبين بـ 52 ورقة لعب حقيقية. اجمع أكبر قدر من النقاط من الأوراق التي تلتقطها حتى انتهاء كامل المجموعة.',
  cardsRulesSetupTitle: 'توزيع الأوراق',
  cardsRulesSetupBody:
    'يحصل كل لاعب على 4 أوراق سرية في الأسفل و4 أوراق مكشوفة على الطاولة. عند نفاد أوراق اليد تتوزع 4 أوراق جديدة تلقائياً حتى ينتهي الورق.',
  cardsRulesActionsTitle: 'خيارات الدور (اختر ورقة من يدك)',
  cardsRulesCapture:
    'التقاط (Ambil/Capture): التقط ورقة مطابقة بالرقم أو الصورة، أو اجمع عدة أوراق أرقام (الآس=1، 2–10) يساوي مجموعها ورقتك. مسح الطاولة بالكامل يمنحك +1 مسح (Sweep).',
  cardsRulesBuild:
    'بناء (Build): ادمج ورقتك مع ورق الطاولة لتكوين مجموع (2–10) بشرط أن تملك في يدك ورقة أخرى بنفس قيمة المجموع.',
  cardsRulesTrail:
    'رمي (Trail): ضع ورقة على الطاولة (لا يُسمح بالرمي إذا كان لديك بناء نشط على الطاولة).',
  cardsRulesScoringTitle: 'حساب النقاط في النهاية (من أوراقك المجموعة)',
  cardsRulesEndNote:
    'في نهاية اللعبة، تذهب الأوراق المتبقية على الطاولة تلقائياً إلى آخر لاعب قام بالالتقاط.',
  cardsDealCounter: (curr) => `التوزيعة ${curr}/6`,
  deckLabel: 'المجموعة',
  collectedLabel: 'أوراق',
  sweepsLabel: 'مسح',
  tableCardsLabel: 'أوراق الطاولة',
  yourCardsLabel: 'أوراقك (تظهر لك وحدك)',
  captureAction: 'التقاط',
  buildAction: (val) => `بناء ${val}`,
  trailAction: 'رمي',
  smartPickAction: 'تحديد ذكي',
  clearSelect: 'إلغاء التحديد',
  buildLockHint: 'لديك بناء نشط على الطاولة — التقطه أو أضف إليه أولاً.',
  buildTag: (val) => `بناء ${val}`,
  selectHandHint: 'اختر ورقة من أوراقك في الأسفل',
  selectTableHint: 'اضغط أوراق الطاولة للالتقاط/البناء أو اضغط رمي',
  lastActionCapture: (name) => `${name} التقط أوراقاً`,
  lastActionSweep: (name) => `${name} مسح الطاولة! (+1)`,
  lastActionBuild: (name, val) => `${name} بنى قيمة ${val}`,
  lastActionTrail: (name) => `${name} وضع ورقة على الطاولة`,
  cardsTieWinner: 'تعادل!',
  mostCardsRule: 'أكثر أوراق (>26)',
  mostSpadesRule: 'أكثر بستوني ♠',
  bigCassinoRule: '10 ديناري (10♦)',
  littleCassinoRule: '2 بستوني (2♠)',
  acesRule: 'كل ورقة آس (A)',
  sweepsRule: 'مسح الطاولة (Sweep)',
  totalPointsLabel: 'مجموع النقاط',
  unoTitle: 'UNO',
  unoMeta: '108 ورقة · لاعبان · القوانين الأصلية',
  unoDesc: 'لعبة UNO الرسمية: طابق اللون أو الرقم، اصرخ UNO!، وتحدَّ بطاقة +4.',
  chooseUno: 'اختر UNO',
  unoRulesTitle: 'شرح وقوانين لعبة UNO الرسمية',
  unoRulesIntro:
    'لعبة أونو الرسمية بـ 108 بطاقات. تخلّص من جميع بطاقاتك أولاً للفوز واحتساب نقاط الأوراق المتبقية بيد الخصم.',
  unoRulesSetupTitle: 'بداية اللعب',
  unoRulesSetupBody:
    'يأخذ كل لاعب 7 أوراق سرية وتُكشف ورقة واحدة على الطاولة. طابق اللون أو الرقم أو الرمز، أو العب بطاقة Wild.',
  unoRulesTwoPlayerTitle: 'قاعدة اللاعبَين الخاصة',
  unoRulesTwoPlayerBody:
    'بطاقة العكس Reverse (⇄) تعمل تماماً مثل التخطي Skip (⊘): يتخطى الخصم دوره وتلعب أنت مرة أخرى فوراً!',
  unoRulesActionsTitle: 'قواعد اللعب الحقيقية',
  unoRulesDrawRule:
    'سحب ورقة واحدة: إذا لم تملك ورقة مناسبة اسحب ورقة من الكومة، وإذا كانت صالحة يمكنك لعبها فوراً أو تمرير الدور.',
  unoRulesWd4Rule:
    'بطاقة +4 والتحدي: لا يجوز لعب +4 إلا إذا لم تملك اللون النشط. يمكن للخصم القبول (+4) أو التحدي! إن كان اللاعب يخادع يسحب هو 4 ورقات، وإن كان محقاً يسحب المتحدّي 6 ورقات.',
  unoRulesUnoShoutRule:
    'صيحة "UNO!": عندما يتبقى معك ورقتان أو ورقة واحدة اضغط UNO! قبل أن يضغط خصمك "إمساك!" (+2 ورقة عقوبة إن نسيت).',
  unoRulesScoringTitle: 'حساب النقاط الرسمي (من أوراق الخصم المتبقية)',
  unoColors: {
    red: 'أحمر',
    yellow: 'أصفر',
    green: 'أخضر',
    blue: 'أزرق',
  },
  unoPickColorTitle: 'اختر اللون النشط',
  unoDrawBtn: 'سحب ورقة',
  unoPassBtn: 'تمرير',
  unoPlayDrawnBtn: 'العب هذه الورقة',
  unoShoutBtn: 'UNO!',
  unoShoutedBadge: 'UNO جاهز!',
  unoCatchBtn: 'أمسك UNO! (+2)',
  unoAcceptWd4Btn: 'قبول (+4)',
  unoChallengeWd4Btn: 'تحدّي +4!',
  unoWd4PromptTitle: 'تم لعب بطاقة +4!',
  unoWd4PromptBody: (name, prevColor) =>
    `لعب ${name} بطاقة +4 عندما كان اللون ${prevColor}. اقبل سحب 4 أوراق أو تحدَّه إذا شككت أنه يملك اللون ${prevColor}!`,
  unoActiveColorLabel: 'اللون',
  unoDrawnPrompt: 'الورقة المسحوبة صالحة للعب! العبها الآن أو مرّر الدور.',
  unoTapPlayHint: 'اضغط بطاقة مضيئة للعب أو اسحب ورقة من الكومة',
  unoCardsLeft: (n) => `${n} أوراق`,
  unoNumberPtsRule: 'أوراق الأرقام (0–9)',
  unoActionPtsRule: 'تخطي / عكس / +2',
  unoWildPtsRule: 'Wild / Wild +4',
  unoLastPlay: (name) => `${name} لعب بطاقة`,
  unoLastDraw: (name) => `${name} سحب ورقة`,
  unoLastPass: (name) => `${name} مرّر الدور`,
  unoLastShout: (name) => `${name} صرخ UNO!`,
  unoLastCatch: (catcher, target) => `${catcher} أمسك ${target} بدون UNO! (+2)`,
  unoLastWd4Accept: (name) => `${name} قبل +4`,
  unoLastWd4Win: (challenger, bluffer) =>
    `نجح تحدي ${challenger}! سحب ${bluffer} 4 أوراق`,
  unoLastWd4Lose: (challenger) => `خسر ${challenger} التحدي (+6 أوراق)`,
  unoLastStartColor: (name, color) => `اختار ${name} لون البداية ${color}`,
  liveBtnShort: 'مباشر',
  liveCompetitionsTitle: 'المنافسات الجارية',
  liveNowSection: 'المباريات النشطة الآن',
  noLiveCompetitions: 'لا توجد منافسات جارية حالياً',
  noLiveCompetitionsSub: 'ادعُ شريكك أو البوت من قائمة الانتظار لبدء المنافسة.',
  choosingGameLabel: 'اختيار اللعبة',
  setupGameLabel: 'الإعداد',
  playingGameLabel: 'يلعبان الآن',
  finishedGameLabel: 'انتهت',
  winnerLabel: 'الفائز',
  gamesPlayedTogether: 'الفائزون في الألعاب السابقة بينهما',
  allGameWinnersSection: 'الفائزون في مختلف الألعاب',
  livePlayersBadge: (n) => `${n} نشطة`,
  xoTitle: 'XO',
  xoMeta: 'كلاسيك · لا نهائي · 5×5',
  xoDesc: 'لعبة XO مطوّرة: وضع 3 علامات بدون تعادل، شبكة 5×5 (4 على خط واحد)، ومنافسة سريعة.',
  chooseXo: 'اختر XO',
  xoSetupTitle: 'XO · اختر النمط',
  xoRulesTitle: 'شرح وقوانين XO المطوّرة',
  xoRulesIntro:
    'نسخة متطورة من لعبة XO تضم ثلاثة أنماط استراتيجية ممتعة تمنع التكرار والتعادل الممل.',
  xoModeClassicTitle: 'كلاسيك 3×3',
  xoModeClassicDesc: 'كوّن 3 رموز متتالية أفقياً أو عمودياً أو قطرياً للفوز بالجولة.',
  xoModeInfiniteTitle: 'لا نهائي 3×3 (بدون تعادل)',
  xoModeInfiniteDesc:
    'يُسمح بـ 3 علامات فقط لكل لاعب! عند وضع العلامة الرابعة تختفي أقدم علامة لك تلقائياً (تظهر باهتة).',
  xoModeMegaTitle: 'استراتيجي 5×5 (4 على خط)',
  xoModeMegaDesc: 'شبكة كبيرة من 25 مربعاً! وصّل 4 رموز متتالية للفوز بالجولة.',
  xoChooseModeLabel: 'نمط اللعب',
  xoStartMatchBtn: 'ابدأ تحدي XO',
  xoTapCellHint: 'اضغط على مربع فارغ لوضع رمزك',
  xoInfiniteFadeHint: 'العلامة الوامضة ستختفي في حركتك القادمة',
  xoRoundDraw: 'تعادل في الجولة!',
  connect4Title: 'Connect 4',
  connect4Meta: '7×6 · 4 على خط · لاعبان',
  connect4Desc: 'أسقط الأقراص الحمراء أو الصفراء في الأعمدة ووصّل 4 أقراص متتالية أولاً!',
  chooseConnect4: 'اختر Connect 4',
  connect4SetupTitle: 'Connect 4 · الإعدادات',
  connect4RulesTitle: 'شرح وقوانين لعبة Connect 4',
  connect4RulesIntro:
    'لعبة استراتيجية كلاسيكية لإسقاط الأقراص الملونة داخل اللوحة العمودية. كن أول من يوصّل 4 أقراص على خط واحد!',
  connect4RulesGoalTitle: 'هدف الفوز (4 متتالية)',
  connect4RulesGoalDesc:
    'وصّل 4 أقراص من لونك بشكل متتالٍ أفقياً أو عمودياً أو قطرياً قبل خصمك.',
  connect4RulesDropTitle: 'السقوط بالجاذبية',
  connect4RulesDropDesc:
    'اضغط على أي عمود غير ممتلئ وسيسقط القرص تلقائياً إلى أدنى خانة فارغة في ذلك العمود.',
  connect4RulesModesTitle: 'حجم اللوحة والجولات',
  connect4RulesModesDesc:
    'اختر اللوحة الكلاسيكية 7×6 أو الواسعة 8×7 مع 3 أو 5 أو 7 جولات لتحديد ملك اللعبة.',
  connect4VariantLabel: 'حجم اللوحة',
  connect4VariantClassic: 'كلاسيك 7×6',
  connect4VariantWide: 'واسع 8×7',
  connect4TapColHint: 'اضغط على عمود لإسقاط قرصك',
  connect4RoundDraw: 'اللوحة ممتلئة — تعادل!',
  connect4DiscRed: 'القرص الأحمر',
  connect4DiscYellow: 'القرص الأصفر',
  buttleTitle: 'IMAJOY Buttle',
  buttleMeta: 'حرب ثلاثية الأبعاد 6×6–8×8 · دمّر قلعة الخصم',
  buttleDesc: 'لعبة حرب استراتيجية ثلاثية الأبعاد من ابتكار IMAJOY: احتل المربعات، قوِّ قلعتك، وأحرق قلعة الخصم!',
  chooseButtle: 'اختر IMAJOY Buttle',
  buttleSetupTitle: 'IMAJOY Buttle · تجهيز المعركة',
  buttleChooseColorLabel: 'اختر لون قلعتك',
  buttleImajoyColorsBadge: 'تتضمن ألوان IMAJOY الثلاثة الرئيسية',
  buttleModeLabel: 'نظام الساحة',
  buttleMode2pLabel: 'لاعبان (تلقائي)',
  buttleMode2pDesc: 'تُغلق القلعتان الأخريان تلقائياً لضمان مواجهة متوازنة بين لاعبين.',
  buttleMode4pLabel: '4 لاعبين (+2 بوت ذكي)',
  buttleMode4pDesc: 'معركة ملكية رباعية الزوايا بمشاركة 2 بوت ذكي إضافيين.',
  buttleBotDifficultyLabel: 'مستوى ذكاء البوت',
  buttleDifficultyEasy: 'سهل',
  buttleDifficultyMedium: 'متوسط',
  buttleDifficultyHard: 'صعب',
  buttleStartBattleBtn: 'ابدأ المعركة الآن',
  buttleRulesTitle: 'دليل الحرب · IMAJOY Buttle',
  buttleRulesIntro:
    'لعبة حرب استراتيجية ثلاثية الأبعاد في الوقت الحقيقي على ساحة 6×6 أو 7×7 أو 8×8. تستمر القلعتان بإنتاج الجنود وتتحرك الجيوش في اللحظة نفسها!',
  buttleRulesMapTitle: 'تحريك الجنود (اضغط واسحب ثم اترك)',
  buttleRulesMapBody:
    'اضغط على قلعتك أو أي مربع تملكه واسحب عبر المربعات التي تريد التحرك إليها (بدءاً من بوابة القلعة)، ثم ارفع إصبعك ليتحرك الجنود تلقائياً واحداً تلو الآخر! اضغط على أي مربع لمعرفة عدد الجنود فيه.',
  buttleRulesEconomyTitle: 'الاحتلال والريالات وتقوية القلعة',
  buttleRulesEconomyBody:
    'تنتج القلعة جندياً كل 0.75 ثانية (سعة البداية 15). احتلال مربع محايد يكلف 5 جنود (+1 ريال)، ومربع الخصم 8 جنود (+2 ريال). اضغط مطولاً على قلعتك (أو زر الترقية) لتقوية سعة قلعتك.',
  buttleRulesCombatTitle: 'اشتباك النار والدخان',
  buttleRulesCombatBody:
    'عند مهاجمة مربع فيه جنود للخصم، يدور قتال مباشر مع تصاعد النار والدخان! اقضِ على جنود قلعة خصمك لإشعال النار فيها والفوز بالمباراة.',
  buttleRulesWinTitle: 'هدف الفوز',
  buttleRulesWinBody:
    'سيطر على المربعات في الساحة (6×6 أو 7×7 أو 8×8) للوصول إلى قلعة الخصم وتدميرها للفوز بالمعركة!',
  buttleColorNames: {
    emerald: 'أخضر IMAJOY',
    pink: 'وردي IMAJOY',
    sky: 'أزرق IMAJOY',
    red: 'أحمر',
    yellow: 'أصفر',
    purple: 'بنفسجي',
    orange: 'برتقالي',
    teal: 'فيروزي',
  },
  buttleSoldiersLabel: 'الجنود',
  buttleRiyalsLabel: 'ريال',
  buttleLevelLabel: 'المستوى',
  buttleBlackCastleLabel: 'القلعة السوداء',
  buttleBlackCastleOpen: 'مفتوحة! ادخل!',
  buttleUpgradeBtn: (cost, bonus) => `↑ +${bonus} (${cost}﷼)`,
  buttleMaxLevelLabel: 'أقصى',
  buttleDrawPathHint: 'اسحب من قلعتك عبر المربعات ثم اترك للتحرك',
  buttleGateHint: (dir) => `البوابة: ${dir}`,
  buttleGateDirs: {
    right: 'اليمين →',
    down: 'الأسفل ↓',
    left: 'اليسار ←',
    up: 'الأعلى ↑',
  },
  buttleSendSoldiersLabel: 'إرسال',
  buttleLeaveGarrisonLabel: 'ترك',
  buttleConfirmAttackBtn: (count) => `إرسال ${count}`,
  buttleClearPathBtn: 'مسح',
  buttleAutoPathBtn: 'مسار سريع',
  buttleSelectTileTitle: 'قيادة الجيش',
  buttleSpectatorBanner: 'تدمرت قلعتك · وضع المشاهدة',
  buttleWinByBlackCastle: 'دمّر قلعة الخصم وفاز بالمعركة!',
  buttleWinByElimination: 'دمّر قلعة الخصم وفاز بالمعركة!',
  buttleStatTiles: 'مربعات محتلة',
  buttleStatSent: 'جنود مرسلون',
  buttleStatLost: 'خسائر الجنود',
  buttleStatRiyals: 'إجمالي الريالات',
  buttleStatBurned: 'قلاع مدمرة',
  buttleStatDuration: 'مدة المعركة',
  buttleCastleHoldHint: 'اضغط واسحب من قلعتك ثم اترك · ضغطة طويلة على القلعة = تطوير',
  buttleEmpoweringLabel: 'جارٍ التطوير...',
  buttlePowerLabel: 'القوة',
  buttleResetViewLabel: 'إعادة',
  buttleBurningCastleBanner: (sec) => `قلعة الخصم تحترق! (${sec}ث)`,
  buttleLandmineBtn: (cost) => `لغم (${cost}﷼)`,
  buttleFortBtn: (cost) => `تحصين (${cost}﷼)`,
  buttlePlaceMineHint: 'اضغط على أي مربع لوضع لغم أرضي (يقتل حتى 5 جنود)',
  buttlePlaceFortHint: 'اضغط على أي مربع لوضع تحصين ورماة سهام (يقتل حتى 10 جنود)',
  buttleCancelPlaceBtn: 'إلغاء',
  buttleRulesDefenseTitle: 'الألغام والتحصينات السرية',
  buttleRulesDefenseBody:
    'اشترِ لغماً أرضياً (5﷼، ينفجر ويقضي على حتى 5 جنود مهاجمين قبل دخولهم) أو تحصيناً برماة سهام (10﷼، جدار دفاعي يقضي على حتى 10 جنود). لا يستطيع الخصم رؤية مواقعها السرية حتى يهاجم المربع!',
  dominoTitle: 'الدوامينو',
  dominoMeta: '28 قطعة · لاعبان · سحب / حظر',
  dominoDesc: 'لعبة الدومينو الكلاسيكية: طابق أرقام القطع، تخلّص من يدك، واجمع النقاط المطلوبة للفوز!',
  chooseDomino: 'اختر الدومينو',
  dominoSetupTitle: 'الدومينو · الإعدادات',
  dominoModeLabel: 'نمط اللعب',
  dominoModeDraw: 'وضع السحب (Draw)',
  dominoModeBlock: 'وضع الحظر (Block)',
  dominoTargetScoreLabel: 'النقاط المستهدفة',
  dominoRulesTitle: 'قواعد الدومينو الكلاسيكية',
  dominoRulesIntro:
    'يحصل كل لاعب على 7 قطع. طابق أرقام أطراف القطع مع الأطراف المكشوفة على الطاولة. أول لاعب ينهي قطعه أو يحقق النقاط المطلوبة يفوز!',
    dominoRulesGoal: 'الهدف: تخلّص من قطعك أو امتلك أقل مجموع نقاط عند تعطل اللعبة.',
    dominoRulesPlay: 'المطابقة: اضغط على القطعة المناسبة للطرف الأيمن أو الأيسر من الطاولة.',
    dominoRulesDraw: 'الكومة: في وضع السحب، اسحب من الكومة إذا لم تملك قطعة مطابقة.',
    dominoRulesScore: 'النقاط: يفوز الفائز بجولة بمجموع نقاط القطع المتبقية بيد خصمه.',
    dominoDrawBtn: 'سحب قطعة',
    dominoPassBtn: 'تمرير (Pass)',
    dominoBoneyardLabel: (n) => `الكومة المتبقية: ${n}`,
    dominoLeftEndLabel: 'الطرف الأيسر',
    dominoRightEndLabel: 'الطرف الأيمن',
    dominoMatchWinner: (name, pts) => `فاز ${name} بالمباراة برصيد ${pts} نقطة!`,
    dominoRoundWinner: (name, pts) => `فاز ${name} بالجولة! (+${pts} نقطة)`,
    dominoScoreBreakdownTitle: 'تفاصيل نقاط الجولة',
    dominoPipSumLabel: (n) => `مجموع النقاط: ${n}`,
  ludoTitle: 'لودو 3D',
  ludoMeta: '2–4 لاعبين · بطاقات حلال 1–6',
  ludoDesc: 'لودو ثلاثية الأبعاد بدون نرد: اختر لونك، افتح إحدى بطاقات IMAJOY الأربع العشوائية (1–6)، وأوصل بيادقك للمركز!',
  chooseLudo: 'اختر لودو 3D',
  ludoSetupTitle: 'لودو 3D · الإعدادات',
  ludoChooseColorLabel: 'اختر لون بيادقك',
  ludoHalalBadge: 'نظام البطاقات العشوائية 1–6 (بدون نرد)',
  ludoColorNames: {
    red: 'الأحمر',
    green: 'الأخضر',
    yellow: 'الأصفر',
    blue: 'الأزرق',
  },
  ludoRulesTitle: 'قواعد لودو 3D (نظام بطاقات IMAJOY)',
  ludoRulesIntro:
    'لعبة لودو الكلاسيكية بنظام حلال يستبدل النرد بـ 4 بطاقات مربعة عشوائية تحمل شعار IMAJOY بقيم من 1 إلى 6.',
  ludoRulesCardsTitle: '4 بطاقات عشوائية بدل النرد',
  ludoRulesCardsBody:
    'في كل دور تظهر أمامك 4 بطاقات مربعة مقلوبة بشعار IMAJOY. اضغط على بطاقة لتنقلب وتظهر قيمتها (1–6)، وبعد اللعب تعود وتُخلط قيمها وأماكنها عشوائياً!',
  ludoRulesMoveTitle: 'الخروج من الساحة والدور الإضافي',
  ludoRulesMoveBody:
    'الرقم 6 يخرج بيدقاً من الساحة أو يحرك بيدقاً 6 خطوات ويمنحك بطاقة إضافية (الحصول على 6 ثلاث مرات متتالية يلغي الدور).',
  ludoRulesSafeTitle: 'مربعات النجمة الآمنة والأسر',
  ludoRulesSafeBody:
    'مربعات البداية الملونة ومربعات النجمة آمنة. الهبوط على بيدق الخصم خارج المناطق الآمنة يعيده لساحته ويمنحك دوراً إضافياً!',
  ludoTapCardHint: 'اضغط على إحدى البطاقات الأربع لكشف الرقم (1–6)',
  ludoPickTokenHint: 'اضغط على أحد بيادقك المضيئة للتحرك!',
  ludoWaitCardHint: (name) => `${name} يختار بطاقة...`,
  ludoWaitMoveHint: (name) => `${name} يحرك البيدق...`,
  ludoShufflingLabel: 'جارٍ خلط البطاقات...',
  ludoCardResultBadge: (val) => `البطاقة: ${val}`,
  ludoNoMovesNotice: (name, val) => `كشف ${name} الرقم ${val} · لا توجد حركة متاحة`,
  ludoThreeSixesNotice: (name) => `حصل ${name} على 6 ثلاث مرات متتالية — ينتقل الدور!`,
  ludoBonusTurnNotice: 'بطاقة إضافية!',
  ludoCaptureNotice: (name, victim) => `أعاد ${name} بيدق ${victim} إلى ساحته!`,
  ludoReachedHomeNotice: (name) => `وصل بيدق ${name} إلى المركز!`,
  ludoFinishedStat: 'في المركز',
  ludoCapturesStat: 'مرات الأسر',
  ludoTokenHomeLabel: 'الساحة',
  ludoTokenDoneLabel: 'المركز',
  kingdomTitle: 'حرب الممالك',
  kingdomMeta: 'لاعباَن أو 4 لاعبين · خريطة مفتوحة · 200 ريال',
  kingdomDesc:
    'جهّز جيشك بـ 200 ريال، كوّن تحالفاً (2 ضد 2)، ارسم مسار الهجوم عبر الأنهار والتلال، ودمّر قلاع الأعداء!',
  chooseKingdom: 'اختر حرب الممالك',
  kingdomTwoOrFourBadge: 'للاعبَين أو 4 فقط',
  kingdomTwoOrFourHint: 'تتطلب لاعبين أو 4 لاعبين (لا تدعم 3)',
  kingdomSetupTitle: 'حرب الممالك · اختيار اللون',
  kingdomChooseColorLabel: 'اختر لون مملكتك',
  kingdomStartBtn: 'دخول ساحة المعركة',
  kingdomColorNames: {
    red: 'أحمر',
    blue: 'أزرق',
    green: 'أخضر',
    amber: 'ذهبي',
    purple: 'بنفسجي',
    teal: 'فيروزي',
  },
  kingdomPrepPhaseBadge: 'تجهيز الجيش',
  kingdomBattlePhaseBadge: 'المعركة المفتوحة',
  kingdomRialLabel: 'ريال',
  kingdomReadyBtn: 'جاهز للمعركة',
  kingdomReadyDoneBtn: 'بانتظار البقية...',
  kingdomOfferCollabBtn: 'عرض تعاون (تحالف)',
  kingdomCollabSentBadge: 'تم إرسال العرض',
  kingdomAlliedWithLabel: (name) => `حليف: ${name}`,
  kingdomCollabPromptTitle: 'عرض تعاون وتحالف!',
  kingdomCollabPromptBody: (name) =>
    `يعرض عليك ${name} التعاون كفريق واحد. عند القبول يمكنكما رؤية تجهيزات بعضكما وتجميع جيشكما في منطقة واحدة!`,
  kingdomStagingZoneLabel: 'منطقة التمركز',
  kingdomStagingMineBtn: 'قلعتي',
  kingdomStagingAllyBtn: (name) => `أرض ${name}`,
  kingdomMergeBtn: 'دمج الكتيبة',
  kingdomMergeHint: 'اضغط على كتيبة مماثلة لدمجهما معاً',
  kingdomUnitNames: {
    warrior: 'محاربو السيوف',
    armored: 'الجنود المدرعون',
    archer: 'رماة السهام',
    catapult: 'المجانيق النارية',
  },
  kingdomUnitPowerSummary: {
    warrior: '20 جندياً · سريعون للالتفاف · قتال قريب',
    armored: '20 جندياً · أقوى دروع وضرر · مقاومة للسهام',
    archer: '20 رامياً · يطلقون السهام من مسافة 10 أمتار',
    catapult: '5 مجانيق · تقصف من 20 متراً · تدمّر القلاع',
  },
  kingdomFullBtn: (count, cost) => `كاملة (${count}) · ${cost}﷼`,
  kingdomHalfBtn: (count, cost) => `نصف (${count}) · ${cost}﷼`,
  kingdomDrawPathBtn: 'رسم المسار',
  kingdomDrawingActiveBtn: 'وضع رسم المسار',
  kingdomReturnCastleBtn: 'حماية القلعة',
  kingdomCenterMapBtn: 'وسط الخريطة',
  kingdomDrawHint: 'اضغط على كتيبتك ثم اسحب خطاً على الخريطة للهجوم أو العودة لحماية قلعتك',
  kingdomClickCastlePrepHint: 'في 4 لاعبين: اضغط على قلعة لاعب آخر لعرض التعاون والتحالف!',
  kingdomDropSpotLabel: 'نقطة التمركز',
  kingdomTapMapPlaceHint: 'اضغط على أرضك في الخريطة لتحديد موقع نشر الجنود والمعدات',
  kingdomAutoSpotLabel: 'تلقائي قرب القلعة',
  kingdomHideShopBtn: 'إخفاء المتجر',
  kingdomShowShopBtn: 'شراء قوات',
  kingdomNavOrbitBtn: 'تدوير',
  kingdomNavPanBtn: 'تحريك',
  kingdomMyCastleBtn: 'قلعتي',
  kingdomShopSubtitle: 'اختر الموقع على الخريطة ثم اشترِ الجنود أو معدات الحصار',
  kingdomStrategicNames: {
    watchtower: 'تلة البرج (+مدى)',
    bridge: 'الجسر الكبير (+سرعة)',
    bastion: 'الحصن الجبلي (+دفاع)',
    oasis: 'الواحة (+علاج)',
  },
  kingdomStatKills: 'خسائر العدو',
  kingdomStatDamage: 'إجمالي الضرر',
  kingdomStatBattalions: 'الكتائب المشتراة',
  kingdomRulesTitle: 'دليل حرب الممالك',
  kingdomRulesIntro:
    'لعبة حرب استراتيجية على خريطة مفتوحة للاعبَين أو 4 لاعبين. أمامكم دقيقتان للتعاون وتجهيز الجيوش قبل فتح الحدود!',
  kingdomRulesCollabTitle: 'التعاون والتحالف (في 4 لاعبين)',
  kingdomRulesCollabBody:
    'اضغط على قلعة لاعب آخر واختر عرض تعاون. عند القبول يمكنكما رؤية خطط بعضكما وتجهيز جيشكما في منطقة واحدة ودمج الكتائب.',
  kingdomRulesUnitsTitle: '4 أنواع من الجيوش (برأس مال 200 ريال)',
  kingdomRulesUnitsBody:
    'المحاربون (15﷼ / 20 جندياً، سريعون)، المدرعون (25﷼ / 20 جندياً، قوة ودرع عالٍ)، الرماة (20﷼ / 20 رامياً، مدى 10م)، المجانيق (30﷼ / 5 وحدات، مدى 20م ودمار كبير للقلاع). اضغط على الخريطة لاختيار موقع النشر ويمكنك شراء نصف كتيبة بالمال المتبقي!',
  kingdomRulesMapTitle: 'الأنهار والتلال ورسم المسار',
  kingdomRulesMapBody:
    'اختر الكتيبة ثم اسحب خطاً على الأرض للالتفاف خلف الأعداء أو العودة لحماية قلعتك. تهاجم القلاع وتتدمر وسط السهام وكرات النار والدخان حتى سقوط جميع قلاع الأعداء!',
  buttleCastleDestroyedTitle: 'تم تدمير قلعتك!',
  buttleCastleDestroyedSub: 'يمكنك مشاهدة المعركة أو إعادة بناء قلعتك للعودة إلى القتال.',
  buttleRebuildCastleBtn: 'إعادة بناء القلعة (العودة للعب)',
  lombaTitle: 'سباق إيماجوي',
  lombaMeta: '2-4 متسابقين · سباق سيارات فورمولا 3D',
  lombaDesc:
    'سباق سيارات فورمولا ثلاثي الأبعاد حماسي مع 10 حلبات عالمية، ودواسات سرعة وفرامل، وصواريخ أمامية، وفخاخ زيت خلفية ومكافآت الطريق!',
  chooseLomba: 'اختيار سباق إيماجوي',
  lombaRulesBtn: 'دليل السباق',
  lombaRulesTitle: 'دليل سباق إيماجوي',
  lombaRulesIntro:
    'سباق إيماجوي هو سباق سيارات فورمولا 3D عالي الإثارة والسرعة مع 10 حلبات عالمية، ودواسات تسارع وفرامل، وصواريخ هجومية وفخاخ زيت دفاعية!',
  lombaRulesTracksTitle: '10 حلبات فريدة و 4 ألوان مميزة للسيارات',
  lombaRulesTracksBody:
    'اختر لون سيارتك (أحمر، أزرق، أخضر، أو وردي) وسابق في 10 حلبات 3D حقيقية مليئة بالمنعطفات والمرتفعات والمباني والمياه!',
  lombaRulesControlsTitle: 'دواسة السرعة، الفرامل، والتوجيه بالنقر على الشاشة',
  lombaRulesControlsBody:
    'اضغط دواسة السرعة للانطلاق بأقصى سرعة، ودواسة الفرامل للتهدئة في المنعطفات الحادة. انقر على الجانب الأيمن أو الأيسر من الشاشة للتوجيه بسلاسة (أو مفاتيح الأسهم/W/A/S/D).',
  lombaRulesWeaponsTitle: 'الصاروخ الأمامي، فخ الزيت ومكافآت الطريق',
  lombaRulesWeaponsBody:
    'أطلق الصاروخ الأمامي لمهاجمة من أمامك وجعله يدور 360 درجة ويفقد سرعته! أسقط فخ الزيت خلفك لإعاقة المنافسين. اعبر وسادات السرعة للتسارع الفائق 1.8x والتقط الصناديق لزيادة الذخيرة.',
  lombaRulesVictoryTitle: 'خط النهاية ومنصة التتويج',
  lombaRulesVictoryBody:
    'أول سيارة تجتاز خط النهاية في نهاية الحلبة هي الفائزة بالسباق وتتوج على منصة الأبطال!',
  objectNames: {
    mahkota: 'التاج',
    'kristal-hijau': 'الزمرد',
    'roket-biru': 'الصاروخ',
    'berlian-pink': 'الماسة',
    'benteng-catur': 'القلعة',
    'bintang-kejora': 'النجمة',
    'lentera-kubah': 'الفانوس',
    'piala-juara': 'الكأس',
    'kompas-pelaut': 'البوصلة',
    'teratai-mekar': 'اللوتس',
  },
  registerNowBtn: 'سجّل الآن (البريد الإلكتروني)',
  registerAccountTitle: 'تسجيل حساب بالبريد الإلكتروني',
  registerAccountSubtitle: 'اختياري — لحفظ بياناتك، تعبئة اسمك تلقائياً، والاشتراك في باقة Plus.',
  registerBenefitAutoName: 'لا حاجة لكتابة اسمك كل مرة (يؤخذ تلقائياً من حسابك)',
  registerBenefitPlusPlan: 'إمكانية الاشتراك في باقة Plus / Premium',
  registerBenefitBackup: 'نسخ احتياطي واستعادة لجميع بياناتك وباقة Premium عبر أي جهاز',
  accountNameLabel: 'اسم اللاعب',
  accountNamePlaceholder: 'اكتب اسمك...',
  accountEmailLabel: 'البريد الإلكتروني',
  accountEmailPlaceholder: 'example@email.com',
  registerSubmitBtn: 'تسجيل وإرسال رابط التحقق',
  registerSendingBtn: 'جارٍ إرسال البريد...',
  registerInvalidEmail: 'يرجى إدخال بريد إلكتروني صحيح.',
  registerInvalidName: 'يرجى إدخال الاسم.',
  registerBlockedError: 'تم حظر هذا الحساب من قِبل الإدارة.',
  registerSuccessTitle: 'تم إرسال رابط التحقق!',
  registerSuccessBody: (email) =>
    `تم إرسال رسالة تحقق إلى ${email}. افتح بريدك واضغط على رابط التحقق لإكمال التفعيل.`,
  registerPreviewNotice:
    'خادم البريد SMTP غير مُعد في وضع المعاينة الحالي. يمكنك اختبار التحقق مباشرة عبر الزر أدناه:',
  registerVerifyNowPreviewBtn: 'فتح رابط التحقق الآن',
  registerResendHint: 'مسجّل مسبقاً على جهاز آخر؟ أدخل نفس بريدك لاستعادة جميع بياناتك بعد تأكيد الرابط.',
  emailVerifiedSuccess: (name) => `تم التحقق من البريد بنجاح! أهلاً بك يا ${name}.`,
  emailVerifiedAdminSuccess: 'تم توثيق البريد! تم تفعيل صلاحية الإدارة وباقة Premium للأبد.',
  emailVerifiedBackupRestored: 'تمت استعادة بياناتك وباقتك النشطة من النسخة الاحتياطية.',
  emailVerifyFailed: 'رابط التحقق غير صالح أو منتهي الصلاحية.',
  accountVerifiedBadge: 'موثّق',
  accountUnverifiedBadge: 'غير موثّق',
  accountAdminBadge: 'مشرف (Admin)',
  accountBlockedBadge: 'محظور',
  accountFreePlan: 'مجاني (Free)',
  accountPremium1m: 'Premium · شهر واحد',
  accountPremium3m: 'Premium · 3 أشهر',
  accountPremiumForever: 'Premium · للأبد',
  accountPremiumExpires: (dateStr) => `ساري حتى ${dateStr}`,
  accountBackupInfo: (matches, wins) => `نسخة احتياطية: ${matches} مباراة · ${wins} فوز`,
  accountSignOutBtn: 'تسجيل الخروج من الحساب',
  accountAutoNameNote: 'تم جلب الاسم تلقائياً من حسابك الموثّق',
  adminPanelTabBtn: 'لوحة الإدارة',
  adminPanelTitle: 'إدارة اللاعبين والمشرفين',
  adminPanelSubtitle: 'عرض جميع المسجلين بالبريد الإلكتروني وحالاتهم وتعديل الباقات والحظر والترقية.',
  adminSearchPlaceholder: 'ابحث بالاسم أو البريد...',
  adminFilterAll: 'الكل',
  adminFilterVerified: 'موثّق',
  adminFilterUnverified: 'غير موثّق',
  adminFilterPremium: 'Premium',
  adminFilterFree: 'مجاني',
  adminFilterBlocked: 'محظور',
  adminFilterAdmins: 'المشرفون',
  adminNoUsersFound: 'لا يوجد لاعبون مسجلون بالبريد يطابقون البحث.',
  adminStatTotal: 'إجمالي البريد',
  adminStatVerified: 'موثّق',
  adminStatPremium: 'Premium',
  adminStatBlocked: 'محظور',
  adminColPlayer: 'اللاعب والبريد',
  adminColStatus: 'الحالة',
  adminColPlan: 'الباقة',
  adminColActions: 'الإجراءات',
  adminPlanFreeOption: 'مجاني (Free)',
  adminPlan1mOption: 'Premium شهر واحد',
  adminPlan3mOption: 'Premium 3 أشهر',
  adminPlanForeverLocked: 'Premium للأبد (مشرف)',
  adminMakeAdminBtn: 'تعيين كمشرف',
  adminBlockBtn: 'حظر',
  adminUnblockBtn: 'إلغاء الحظر',
  adminDeleteBtn: 'حذف البريد',
  adminConfirmDeleteBtn: 'تأكيد الحذف',
  adminCancelActionBtn: 'إلغاء',
  adminProtectedBadge: 'المشرف الرئيسي',
  adminActionSuccess: 'تم تحديث بيانات الحساب بنجاح.',
  adminActionError: 'تعذر تنفيذ إجراء الإدارة.',
  accountBlockedNotice: 'تم حظر حساب بريدك الإلكتروني من قِبل المشرف.',
  googleContinueBtn: 'التسجيل / الدخول عبر بريد Google',
  googleConnectingBtn: 'جارٍ فتح حسابات Google...',
  googleNoCodeHint: 'اختر أحد إيميلات Google على جهازك للتسجيل كحساب جديد أو الدخول لحسابك المسجل مباشرة.',
  orManualEmailDivider: 'أو التسجيل يدوياً بالبريد الإلكتروني',
  googlePopupBlockedError: 'تم حظر نافذة اختيار حساب Google في المتصفح. اسمح بالنوافذ المنبثقة ثم حاول مجدداً.',
  googleAuthFailedError: 'تعذر تسجيل الدخول بحساب Google. حاول مرة أخرى.',
  smtpNotConfiguredUseGoogle: 'خدمة إرسال رمز التحقق غير مفعّلة على هذا الخادم حالياً. اضغط زر البريد الإلكتروني للتسجيل فوراً!',
  entrySelectEmailLabel: 'البريد الإلكتروني (اختياري)',
  entrySelectEmailSub: 'للتسجيل الجديد أو الدخول مباشرة بحساب Google',
  entrySelectEmailBtn: 'التسجيل / الدخول بالبريد الإلكتروني',
  entryEmailCheckingBtn: 'جارٍ فتح البريد...',
  entryEmailNotRegistered: 'هذا البريد غير مسجل بعد. اكتب اسمك في الأعلى للدخول ثم سجّل من قائمة الملف الشخصي.',
  entryRestoringSession: 'جارٍ الدخول بالحساب المسجل...',
  changeNameBtn: 'تغيير الاسم',
  saveNameBtn: 'حفظ',
  renameSuccessToast: (name) => `تم تغيير الاسم إلى ${name}.`,
  renameErrorToast: 'تعذر تغيير الاسم. تأكد من إدخال اسم صحيح.',
  tabWaiting: 'قائمة الانتظار',
  tabGames: 'الألعاب',
  tabFind: 'بحث عن شريك',
  tabProfile: 'الملف الشخصي',
  tabAdmin: 'لوحة التحكم',
  profileLanguageTitle: 'لغة التطبيق',
  profileSoundTitle: 'المؤثرات الصوتية',
  profileSoundOn: 'الصوت مفعّل',
  profileSoundOff: 'الصوت مكتوم',
  profileSoundDesc: 'التحكم في أصوات النقرات، وتحريك القطع، والوقت، وتأثيرات الفوز.',
  profileLangIndo: 'الإندونيسية (Bahasa Indonesia)',
  profileLangArabic: 'العربية',
  gamesFindPartnerFirstNotice: 'يرجى البحث عن شريك أولاً في علامة تبويب "بحث عن شريك" قبل البدء باللعب!',
  findPartnerHeader: 'البحث عن شريك عبر الإنترنت',
  findPartnerSub: 'سيقوم النظام بتوصيلك تلقائياً بلاعب آخر متصل.',
  findPartnerStartBtn: 'بدء البحث عن شريك',
  findPartnerSearching: 'جارٍ البحث عن لاعب آخر في الساحة...',
  findPartnerRestricted: 'ميزة البحث عن شريك مخصصة للحسابات المسجلة والموثّقة بالبريد فقط.',
  findPartnerRegisterBtn: 'سجّل أو وثّق بريدك الآن',
  matchFoundTitle: 'تم العثور على شريك!',
  matchFoundSub: 'جاهزان للمنافسة ضد بعضكما.',
  matchStartBtn: 'ابدأ اللعب الآن',
};

export function getTranslations(lang: Language): Translations {
  return lang === 'ar' ? AR_TRANSLATIONS : ID_TRANSLATIONS;
}
