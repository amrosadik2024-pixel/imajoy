import crypto from 'crypto';
import type {
  KingdomWarBattalion,
  KingdomWarClientState,
  KingdomWarCollabOffer,
  KingdomWarColorId,
  KingdomWarCombatFxEvent,
  KingdomWarDifficulty,
  KingdomWarPhaseStep,
  KingdomWarPlayerState,
  KingdomWarPoint,
  KingdomWarStrategicPoint,
  KingdomWarUnitType,
  MatchPlayerState,
} from '../types/game.ts';
import {
  KINGDOM_CASTLE_MAX_HP,
  KINGDOM_COLORS,
  KINGDOM_CORNER_ZONES,
  KINGDOM_MAP_HALF,
  KINGDOM_PREP_DURATION_MS,
  KINGDOM_STARTING_RIAL,
  KINGDOM_UNIT_SPECS,
  clampPointToAllowedPrepZones,
  clampPointToMap,
  createInitialStrategicPoints,
  ensurePointOutsideCastleKeep,
  getAssignedCornerSlots,
  getDefaultKingdomColors,
  getEffectiveBattalionStats,
  getSpawnPositionInZone,
  isInRiverWater,
  isOnBridge,
  isPointOnHill,
  simplifyWaypoints,
} from './kingdomWarRules.ts';

export interface ServerKingdomWarState {
  phaseStep: KingdomWarPhaseStep;
  prepRemainingMs: number;
  battleElapsedMs: number;
  difficulty: KingdomWarDifficulty;
  selectedColors: Record<string, KingdomWarColorId>;
  players: KingdomWarPlayerState[];
  battalions: KingdomWarBattalion[];
  collabOffers: KingdomWarCollabOffer[];
  strategicPoints: KingdomWarStrategicPoint[];
  fxEvents: KingdomWarCombatFxEvent[];
  winnerTeamId: string | null;
  winnerNames: string[];
  lastNotice: string | null;
  botPrepDone: boolean;
  botCollabEvaluated: boolean;
  botAiDecisionMs: number;
  nextBroadcastMs: number;
  finishDelayMs: number;
}

export function buildKingdomPlayersFromColors(
  matchPlayers: MatchPlayerState[],
  selectedColors: Record<string, KingdomWarColorId>,
): KingdomWarPlayerState[] {
  const defaults = getDefaultKingdomColors(matchPlayers.length);
  const corners = getAssignedCornerSlots(matchPlayers.length);
  const used = new Set<KingdomWarColorId>();

  return matchPlayers.map((mp, idx) => {
    let color = selectedColors[mp.id] || defaults[idx % defaults.length];
    if (used.has(color)) {
      color =
        KINGDOM_COLORS.find((c) => !used.has(c)) ||
        defaults[idx % defaults.length];
    }
    used.add(color);
    selectedColors[mp.id] = color;

    const cornerSlot = corners[idx % corners.length];
    const zone = KINGDOM_CORNER_ZONES[cornerSlot];
    return {
      id: mp.id,
      name: mp.name,
      isBot: Boolean(mp.isBot),
      color,
      cornerSlot,
      teamId: mp.id,
      allyId: null,
      rial: KINGDOM_STARTING_RIAL,
      readyForBattle: false,
      castleHp: KINGDOM_CASTLE_MAX_HP,
      castleMaxHp: KINGDOM_CASTLE_MAX_HP,
      castleX: zone.castleX,
      castleZ: zone.castleZ,
      alive: true,
      kills: 0,
      damageDealt: 0,
      battalionsBought: 0,
      stagingTargetPlayerId: mp.id,
    };
  });
}

export function createInitialKingdomWarLobbyState(
  matchPlayers: MatchPlayerState[],
  prevColors?: Record<string, KingdomWarColorId>,
  difficulty: KingdomWarDifficulty = 'medium',
): ServerKingdomWarState {
  const selectedColors: Record<string, KingdomWarColorId> = {
    ...(prevColors || {}),
  };
  const players = buildKingdomPlayersFromColors(matchPlayers, selectedColors);
  return {
    phaseStep: 'prep',
    prepRemainingMs: KINGDOM_PREP_DURATION_MS,
    battleElapsedMs: 0,
    difficulty,
    selectedColors,
    players,
    battalions: [],
    collabOffers: [],
    strategicPoints: createInitialStrategicPoints(),
    fxEvents: [],
    winnerTeamId: null,
    winnerNames: [],
    lastNotice: null,
    botPrepDone: false,
    botCollabEvaluated: false,
    botAiDecisionMs: 0,
    nextBroadcastMs: 0,
    finishDelayMs: 1400,
  };
}

export function rebuildKingdomWarLobbyPlayers(
  state: ServerKingdomWarState,
  matchPlayers: MatchPlayerState[],
): void {
  state.players = buildKingdomPlayersFromColors(
    matchPlayers,
    state.selectedColors,
  );
}

export function startKingdomWarPrep(
  matchPlayers: MatchPlayerState[],
  prevColors: Record<string, KingdomWarColorId>,
  difficulty: KingdomWarDifficulty,
): ServerKingdomWarState {
  const selectedColors: Record<string, KingdomWarColorId> = { ...prevColors };
  const players = buildKingdomPlayersFromColors(matchPlayers, selectedColors);
  return {
    phaseStep: 'prep',
    prepRemainingMs: KINGDOM_PREP_DURATION_MS,
    battleElapsedMs: 0,
    difficulty,
    selectedColors,
    players,
    battalions: [],
    collabOffers: [],
    strategicPoints: createInitialStrategicPoints(),
    fxEvents: [],
    winnerTeamId: null,
    winnerNames: [],
    lastNotice: null,
    botPrepDone: false,
    botCollabEvaluated: false,
    botAiDecisionMs: 0,
    nextBroadcastMs: 0,
    finishDelayMs: 1400,
  };
}

export function serializeKingdomWarState(
  state: ServerKingdomWarState,
  viewerId: string,
): KingdomWarClientState {
  const viewer = state.players.find((p) => p.id === viewerId);
  const viewerTeamId = viewer?.teamId || viewerId;

  // Strict Fog-of-War during 2-minute Preparation: unallied teams CANNOT see enemy preparations
  const visibleBattalions =
    state.phaseStep === 'prep'
      ? state.battalions.filter((b) => b.teamId === viewerTeamId)
      : state.battalions;

  const visibleOffers = state.collabOffers.filter(
    (o) => o.fromId === viewerId || o.toId === viewerId,
  );

  return {
    phaseStep: state.phaseStep,
    prepRemainingMs: Math.max(0, Math.round(state.prepRemainingMs)),
    battleElapsedMs: Math.max(0, Math.round(state.battleElapsedMs)),
    difficulty: state.difficulty,
    players: state.players,
    battalions: visibleBattalions,
    collabOffers: visibleOffers,
    strategicPoints: state.strategicPoints,
    fxEvents: state.fxEvents,
    winnerTeamId: state.winnerTeamId,
    winnerNames: state.winnerNames,
    lastNotice: state.lastNotice,
  };
}

export function buyKingdomWarUnit(
  state: ServerKingdomWarState,
  playerId: string,
  unitType: KingdomWarUnitType,
  half: boolean,
  spawnPoint?: KingdomWarPoint,
): string | null {
  if (state.phaseStep !== 'prep') {
    return 'Pembelian pasukan hanya tersedia saat fase persiapan.';
  }
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return 'Pemain tidak ditemukan.';

  const spec = KINGDOM_UNIT_SPECS[unitType];
  if (!spec) return 'Jenis pasukan tidak valid.';

  const cost = half ? spec.halfCost : spec.fullCost;
  const count = half ? spec.halfCount : spec.fullCount;

  if (player.rial + 1e-6 < cost) {
    return 'Sisa Rial tidak cukup untuk membeli pasukan ini.';
  }

  player.rial = Math.max(0, Math.round((player.rial - cost) * 10) / 10);
  player.battalionsBought += 1;
  player.readyForBattle = false;

  const stagingPlayer =
    state.players.find(
      (p) => p.id === player.stagingTargetPlayerId && p.teamId === player.teamId,
    ) || player;

  const teamSpawnIndex = state.battalions.filter(
    (b) => b.teamId === player.teamId,
  ).length;

  let chosenPoint: KingdomWarPoint;
  if (
    spawnPoint &&
    Number.isFinite(spawnPoint.x) &&
    Number.isFinite(spawnPoint.z)
  ) {
    chosenPoint = ensurePointOutsideCastleKeep(
      clampPointToAllowedPrepZones(spawnPoint, player, state.players),
      player,
      state.players,
    );
    // Slight nudge if another battalion is already standing on the exact pin
    let attempts = 0;
    while (
      attempts < 6 &&
      state.battalions.some(
        (b) =>
          b.teamId === player.teamId &&
          Math.hypot(b.x - chosenPoint.x, b.z - chosenPoint.z) < 1.8,
      )
    ) {
      const ang = (attempts + 1) * 1.15;
      chosenPoint = ensurePointOutsideCastleKeep(
        clampPointToAllowedPrepZones(
          {
            x: chosenPoint.x + Math.cos(ang) * 2.2,
            z: chosenPoint.z + Math.sin(ang) * 2.2,
          },
          player,
          state.players,
        ),
        player,
        state.players,
      );
      attempts += 1;
    }
  } else {
    chosenPoint = clampPointToAllowedPrepZones(
      getSpawnPositionInZone(stagingPlayer.cornerSlot, teamSpawnIndex),
      player,
      state.players,
    );
  }

  const clampedSpawn = chosenPoint;

  const facingRad = Math.atan2(-clampedSpawn.x, -clampedSpawn.z);
  const maxHp = count * spec.hpPerUnit;

  state.battalions.push({
    id: crypto.randomUUID(),
    ownerId: player.id,
    teamId: player.teamId,
    color: player.color,
    unitType,
    count,
    maxCount: count,
    hp: maxHp,
    maxHp,
    x: clampedSpawn.x,
    z: clampedSpawn.z,
    facingRad,
    waypoints: [],
    targetId: null,
    attackCooldownMs: 0,
    isFighting: false,
    inStrategicZoneId: null,
    onHill: isPointOnHill(clampedSpawn.x, clampedSpawn.z),
  });

  return null;
}

export function setKingdomWarStaging(
  state: ServerKingdomWarState,
  playerId: string,
  targetPlayerId: string,
): string | null {
  if (state.phaseStep !== 'prep') {
    return 'Zona persiapan hanya dapat diubah saat fase persiapan.';
  }
  const player = state.players.find((p) => p.id === playerId);
  const target = state.players.find((p) => p.id === targetPlayerId);
  if (!player || !target) return 'Pemain tidak ditemukan.';
  if (target.teamId !== player.teamId) {
    return 'Kamu hanya bisa menempatkan pasukan di wilayahmu atau sekutumu.';
  }
  player.stagingTargetPlayerId = target.id;
  return null;
}

export function mergeKingdomWarBattalions(
  state: ServerKingdomWarState,
  playerId: string,
  sourceId: string,
  targetId: string,
): string | null {
  if (state.phaseStep !== 'prep') {
    return 'Penggabungan batalion hanya bisa dilakukan saat fase persiapan.';
  }
  if (sourceId === targetId) return 'Pilih dua batalion yang berbeda.';
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return 'Pemain tidak ditemukan.';

  const srcIdx = state.battalions.findIndex((b) => b.id === sourceId);
  const dstIdx = state.battalions.findIndex((b) => b.id === targetId);
  if (srcIdx === -1 || dstIdx === -1) return 'Batalion tidak ditemukan.';

  const src = state.battalions[srcIdx];
  const dst = state.battalions[dstIdx];
  if (src.ownerId !== playerId) {
    return 'Kamu hanya bisa menggabungkan batalion milikmu.';
  }
  if (src.teamId !== player.teamId || dst.teamId !== player.teamId) {
    return 'Hanya batalion satu tim yang dapat digabung.';
  }
  if (src.unitType !== dst.unitType) {
    return 'Hanya batalion dengan jenis prajurit yang sama yang dapat digabung.';
  }

  const maxAllowed = KINGDOM_UNIT_SPECS[dst.unitType].fullCount * 2;
  if (dst.count + src.count > maxAllowed) {
    return 'Gabungan batalion melebihi kapasitas maksimal regu.';
  }

  dst.count += src.count;
  dst.maxCount += src.maxCount;
  dst.hp += src.hp;
  dst.maxHp += src.maxHp;

  state.battalions.splice(srcIdx, 1);
  return null;
}

function acceptCollabPair(
  state: ServerKingdomWarState,
  p1: KingdomWarPlayerState,
  p2: KingdomWarPlayerState,
): void {
  const sharedTeamId = p1.id;
  p1.teamId = sharedTeamId;
  p2.teamId = sharedTeamId;
  p1.allyId = p2.id;
  p2.allyId = p1.id;

  for (const bat of state.battalions) {
    if (bat.ownerId === p1.id || bat.ownerId === p2.id) {
      bat.teamId = sharedTeamId;
    }
  }

  state.collabOffers = state.collabOffers.filter(
    (o) =>
      o.fromId !== p1.id &&
      o.toId !== p1.id &&
      o.fromId !== p2.id &&
      o.toId !== p2.id,
  );
  state.lastNotice = `${p1.name} & ${p2.name}`;
}

export function offerKingdomWarCollab(
  state: ServerKingdomWarState,
  fromId: string,
  toId: string,
): string | null {
  if (state.phaseStep !== 'prep') {
    return 'Kolaborasi hanya bisa ditawarkan sebelum pertempuran dimulai.';
  }
  if (state.players.length !== 4) {
    return 'Kolaborasi tim hanya tersedia pada mode 4 pemain.';
  }
  if (fromId === toId) return 'Tidak dapat berkolaborasi dengan diri sendiri.';

  const sender = state.players.find((p) => p.id === fromId);
  const target = state.players.find((p) => p.id === toId);
  if (!sender || !target) return 'Pemain tidak ditemukan.';
  if (sender.allyId) return 'Kamu sudah memiliki sekutu tim.';
  if (target.allyId) return `${target.name} sudah bergabung dengan tim lain.`;

  const existing = state.collabOffers.find(
    (o) => o.fromId === fromId && o.toId === toId,
  );
  if (existing) return null;

  // If the other side already sent an offer to us, auto-accept!
  const reverse = state.collabOffers.find(
    (o) => o.fromId === toId && o.toId === fromId,
  );
  if (reverse) {
    acceptCollabPair(state, target, sender);
    return null;
  }

  if (target.isBot) {
    // Bot immediately accepts human collaboration offers if unallied
    acceptCollabPair(state, sender, target);
    return null;
  }

  state.collabOffers.push({
    id: crypto.randomUUID(),
    fromId: sender.id,
    fromName: sender.name,
    toId: target.id,
    toName: target.name,
    createdAt: Date.now(),
  });
  return null;
}

export function respondKingdomWarCollab(
  state: ServerKingdomWarState,
  playerId: string,
  offerId: string,
  accept: boolean,
): string | null {
  if (state.phaseStep !== 'prep') {
    return 'Fase persiapan sudah selesai.';
  }
  const idx = state.collabOffers.findIndex((o) => o.id === offerId);
  if (idx === -1) return 'Penawaran kolaborasi sudah tidak berlaku.';
  const offer = state.collabOffers[idx];
  if (offer.toId !== playerId) return 'Bukan penawaran untukmu.';

  state.collabOffers.splice(idx, 1);

  if (!accept) {
    return null;
  }

  const sender = state.players.find((p) => p.id === offer.fromId);
  const receiver = state.players.find((p) => p.id === offer.toId);
  if (!sender || !receiver) return 'Pemain tidak ditemukan.';
  if (sender.allyId || receiver.allyId) {
    return 'Salah satu pemain sudah memiliki sekutu.';
  }

  acceptCollabPair(state, sender, receiver);
  return null;
}

function runBotKingdomPrep(state: ServerKingdomWarState): void {
  const bots = state.players.filter((p) => p.isBot && p.alive);
  for (const bot of bots) {
    // Pick complementary units if bot has an ally
    const allyBats = bot.allyId
      ? state.battalions.filter((b) => b.ownerId === bot.allyId)
      : [];
    const allyHasCatapult = allyBats.some((b) => b.unitType === 'catapult');
    const allyHasArcher = allyBats.some((b) => b.unitType === 'archer');

    const buildPlan: Array<{ type: KingdomWarUnitType; half: boolean }> =
      allyHasCatapult && allyHasArcher
        ? [
            { type: 'armored', half: false }, // 25
            { type: 'armored', half: false }, // 50
            { type: 'warrior', half: false }, // 65
            { type: 'archer', half: false }, // 85
            { type: 'catapult', half: false }, // 115
            { type: 'armored', half: false }, // 140
            { type: 'warrior', half: false }, // 155
            { type: 'archer', half: false }, // 175
            { type: 'armored', half: false }, // 200
          ]
        : [
            { type: 'catapult', half: false }, // 30
            { type: 'armored', half: false }, // 55
            { type: 'archer', half: false }, // 75
            { type: 'warrior', half: false }, // 90
            { type: 'catapult', half: false }, // 120
            { type: 'armored', half: false }, // 145
            { type: 'archer', half: false }, // 165
            { type: 'warrior', half: false }, // 180
            { type: 'archer', half: false }, // 200
          ];

    for (const step of buildPlan) {
      const spec = KINGDOM_UNIT_SPECS[step.type];
      const cost = step.half ? spec.halfCost : spec.fullCost;
      if (bot.rial + 1e-6 >= cost) {
        buyKingdomWarUnit(state, bot.id, step.type, step.half);
      }
    }

    // Spend any leftover Rial with half-battalions
    const fallbackHalfOrder: KingdomWarUnitType[] = [
      'catapult',
      'armored',
      'archer',
      'warrior',
    ];
    for (const ut of fallbackHalfOrder) {
      while (bot.rial + 1e-6 >= KINGDOM_UNIT_SPECS[ut].halfCost) {
        const err = buyKingdomWarUnit(state, bot.id, ut, true);
        if (err) break;
      }
    }

    bot.readyForBattle = true;
  }
  state.botPrepDone = true;
}

function openBattleBorders(state: ServerKingdomWarState): void {
  if (!state.botPrepDone) {
    runBotKingdomPrep(state);
  }
  state.phaseStep = 'battle';
  state.prepRemainingMs = 0;
  state.collabOffers = [];
  state.botAiDecisionMs = 350;
}

export function toggleKingdomWarReady(
  state: ServerKingdomWarState,
  playerId: string,
): { error?: string; openedBorders: boolean } {
  if (state.phaseStep !== 'prep') {
    return { error: 'Pertempuran sudah dimulai.', openedBorders: false };
  }
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return { error: 'Pemain tidak ditemukan.', openedBorders: false };

  player.readyForBattle = !player.readyForBattle;

  const allHumansReady = state.players
    .filter((p) => !p.isBot)
    .every((p) => p.readyForBattle);

  if (allHumansReady) {
    openBattleBorders(state);
    return { openedBorders: true };
  }
  return { openedBorders: false };
}

export function moveKingdomWarArmy(
  state: ServerKingdomWarState,
  playerId: string,
  battalionId: string,
  rawWaypoints: KingdomWarPoint[],
): string | null {
  if (state.phaseStep === 'ended') {
    return 'Pertandingan sudah berakhir.';
  }
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return 'Pemain tidak ditemukan.';

  const bat = state.battalions.find((b) => b.id === battalionId);
  if (!bat || bat.hp <= 0) return 'Batalion tidak ditemukan.';
  if (bat.ownerId !== playerId) {
    return 'Kamu hanya bisa mengendalikan batalion milikmu sendiri.';
  }

  const simplified = simplifyWaypoints(rawWaypoints, 18);
  if (simplified.length === 0) return null;

  bat.waypoints = simplified.map((pt) =>
    state.phaseStep === 'prep'
      ? clampPointToAllowedPrepZones(pt, player, state.players)
      : clampPointToMap(pt),
  );
  return null;
}

function runBotBattleTactics(state: ServerKingdomWarState): void {
  const bots = state.players.filter((p) => p.isBot && p.alive);
  for (const bot of bots) {
    const myBats = state.battalions.filter((b) => b.ownerId === bot.id && b.hp > 0);
    if (myBats.length === 0) continue;

    const enemies = state.players.filter(
      (p) => p.alive && p.teamId !== bot.teamId,
    );
    if (enemies.length === 0) continue;

    const enemyBats = state.battalions.filter(
      (b) => b.hp > 0 && b.teamId !== bot.teamId,
    );

    // Check if our own castle or ally's castle is under threat
    const threatenedAlly = state.players.find((p) => {
      if (!p.alive || p.teamId !== bot.teamId) return false;
      return enemyBats.some(
        (eb) => Math.hypot(eb.x - p.castleX, eb.z - p.castleZ) < 26,
      );
    });

    // Nearest living enemy castle
    enemies.sort(
      (a, b) =>
        Math.hypot(a.castleX - bot.castleX, a.castleZ - bot.castleZ) -
        Math.hypot(b.castleX - bot.castleX, b.castleZ - bot.castleZ),
    );
    const primaryTargetCastle = enemies[0];

    myBats.forEach((bat, idx) => {
      // If low on waypoints or fighting target vanished, assign strategic route
      if (threatenedAlly && idx === 0 && bat.waypoints.length === 0) {
        bat.waypoints = [
          clampPointToMap({
            x: threatenedAlly.castleX + (threatenedAlly.castleX < 0 ? 7 : -7),
            z: threatenedAlly.castleZ + (threatenedAlly.castleZ < 0 ? 7 : -7),
          }),
        ];
        return;
      }

      if (bat.waypoints.length > 0 || bat.isFighting) return;

      if (bat.unitType === 'warrior' && state.battleElapsedMs < 24_000) {
        // Warriors contest watchtower/bastion/oasis or flank via outer bridge
        const zone = state.strategicPoints[idx % state.strategicPoints.length];
        if (zone && zone.controlledByTeamId !== bot.teamId) {
          bat.waypoints = [{ x: zone.x, z: zone.z }];
          return;
        }
      }

      // March across nearest strategic bridge toward enemy castle (or flank angle on hard)
      const bridgeX =
        state.difficulty === 'hard' && bat.unitType === 'warrior'
          ? idx % 2 === 0
            ? -26
            : 26
          : 0;
      const crossPt = { x: bridgeX, z: -bridgeX * 0.2 };
      const approachOffset =
        bat.unitType === 'catapult'
          ? 15
          : bat.unitType === 'archer'
            ? 8.5
            : 4.5;
      const dx = primaryTargetCastle.castleX - bat.x;
      const dz = primaryTargetCastle.castleZ - bat.z;
      const dist = Math.hypot(dx, dz) || 1;
      const goal = clampPointToMap({
        x: primaryTargetCastle.castleX - (dx / dist) * approachOffset,
        z: primaryTargetCastle.castleZ - (dz / dist) * approachOffset,
      });

      const needsBridge =
        Math.sign(bat.z - (-bat.x * 0.2)) !==
        Math.sign(goal.z - (-goal.x * 0.2));
      bat.waypoints = needsBridge ? [crossPt, goal] : [goal];
    });
  }
}

export function stepKingdomWarSimulation(
  state: ServerKingdomWarState,
  dtMs: number,
): { stateChanged: boolean; openedBorders: boolean; winnerTeamId: string | null } {
  const now = Date.now();
  // Prune expired FX events (keep recent ~1.6s, max 32)
  state.fxEvents = state.fxEvents.filter((e) => now - e.at < 1600).slice(-32);

  if (state.phaseStep === 'ended') {
    state.finishDelayMs -= dtMs;
    return {
      stateChanged: false,
      openedBorders: false,
      winnerTeamId: state.winnerTeamId,
    };
  }

  if (state.phaseStep === 'prep') {
    state.prepRemainingMs = Math.max(0, state.prepRemainingMs - dtMs);

    // Move battalions inside own prep zones if waypoints assigned
    let movedAny = false;
    for (const bat of state.battalions) {
      if (bat.waypoints.length === 0) continue;
      const owner = state.players.find((p) => p.id === bat.ownerId);
      if (!owner) continue;
      const wp = bat.waypoints[0];
      const dx = wp.x - bat.x;
      const dz = wp.z - bat.z;
      const dist = Math.hypot(dx, dz);
      const speed = KINGDOM_UNIT_SPECS[bat.unitType].speedMetersPerSec;
      const step = (speed * dtMs) / 1000;
      if (dist <= Math.max(0.45, step)) {
        bat.x = wp.x;
        bat.z = wp.z;
        bat.waypoints.shift();
      } else {
        bat.x += (dx / dist) * step;
        bat.z += (dz / dist) * step;
        bat.facingRad = Math.atan2(dx, dz);
      }
      const clamped = clampPointToAllowedPrepZones(
        { x: bat.x, z: bat.z },
        owner,
        state.players,
      );
      bat.x = clamped.x;
      bat.z = clamped.z;
      bat.onHill = isPointOnHill(bat.x, bat.z);
      movedAny = true;
    }

    // Bot prep purchases at 1.5s into prep
    if (
      !state.botPrepDone &&
      KINGDOM_PREP_DURATION_MS - state.prepRemainingMs >= 1500
    ) {
      runBotKingdomPrep(state);
      movedAny = true;
    }

    let openedBorders = false;
    if (state.prepRemainingMs <= 0) {
      openBattleBorders(state);
      openedBorders = true;
    }

    state.nextBroadcastMs -= dtMs;
    const shouldBroadcast = movedAny || openedBorders || state.nextBroadcastMs <= 0;
    if (shouldBroadcast) {
      state.nextBroadcastMs = movedAny ? 180 : 1000;
    }

    return {
      stateChanged: shouldBroadcast,
      openedBorders,
      winnerTeamId: null,
    };
  }

  // BATTLE SIMULATION STEP
  state.battleElapsedMs += dtMs;

  // Periodic Bot tactical decisions
  state.botAiDecisionMs -= dtMs;
  if (state.botAiDecisionMs <= 0) {
    runBotBattleTactics(state);
    state.botAiDecisionMs =
      state.difficulty === 'hard'
        ? 1400
        : state.difficulty === 'medium'
          ? 2200
          : 3400;
  }

  // 1. Update strategic zone capture & Oasis healing
  for (const sp of state.strategicPoints) {
    const teamCounts = new Map<string, { color: KingdomWarColorId; count: number }>();
    for (const bat of state.battalions) {
      if (bat.hp <= 0) continue;
      if (Math.hypot(bat.x - sp.x, bat.z - sp.z) <= sp.radius) {
        const entry = teamCounts.get(bat.teamId);
        if (entry) {
          entry.count += bat.count;
        } else {
          teamCounts.set(bat.teamId, { color: bat.color, count: bat.count });
        }
      }
    }
    if (teamCounts.size === 1) {
      const [[teamId, info]] = Array.from(teamCounts.entries());
      sp.controlledByTeamId = teamId;
      sp.controlledColor = info.color;
    }

    // Oasis heals friendly battalions standing near it
    if (sp.id === 'oasis' && sp.controlledByTeamId) {
      for (const bat of state.battalions) {
        if (
          bat.hp > 0 &&
          bat.teamId === sp.controlledByTeamId &&
          bat.hp < bat.maxHp &&
          Math.hypot(bat.x - sp.x, bat.z - sp.z) <= sp.radius
        ) {
          bat.hp = Math.min(bat.maxHp, bat.hp + (14 * dtMs) / 1000);
          bat.count = Math.max(
            1,
            Math.min(bat.maxCount, Math.ceil((bat.hp / bat.maxHp) * bat.maxCount)),
          );
        }
      }
    }
  }

  // 2. Target acquisition & movement
  for (const bat of state.battalions) {
    if (bat.hp <= 0) continue;

    bat.onHill = isPointOnHill(bat.x, bat.z);
    bat.inStrategicZoneId =
      state.strategicPoints.find(
        (sp) => Math.hypot(bat.x - sp.x, bat.z - sp.z) <= sp.radius,
      )?.id || null;

    const { spec, rangeMeters } = getEffectiveBattalionStats(
      bat,
      state.strategicPoints,
    );

    // Find closest enemy battalion or enemy castle within combat range
    let bestTargetId: string | null = null;
    let bestTargetX = 0;
    let bestTargetZ = 0;
    let bestDist = Infinity;

    for (const other of state.battalions) {
      if (other.hp <= 0 || other.teamId === bat.teamId) continue;
      const d = Math.hypot(other.x - bat.x, other.z - bat.z);
      if (d <= rangeMeters && d >= spec.minRangeMeters && d < bestDist) {
        bestDist = d;
        bestTargetId = other.id;
        bestTargetX = other.x;
        bestTargetZ = other.z;
      }
    }

    if (!bestTargetId) {
      for (const p of state.players) {
        if (!p.alive || p.teamId === bat.teamId || p.castleHp <= 0) continue;
        // Edge of castle keeps ~3.5m radius
        const dCenter = Math.hypot(p.castleX - bat.x, p.castleZ - bat.z);
        const dEffective = Math.max(0, dCenter - 3.2);
        if (
          dEffective <= rangeMeters &&
          dCenter >= spec.minRangeMeters &&
          dEffective < bestDist
        ) {
          bestDist = dEffective;
          bestTargetId = `castle:${p.id}`;
          bestTargetX = p.castleX;
          bestTargetZ = p.castleZ;
        }
      }
    }

    bat.targetId = bestTargetId;
    bat.isFighting = Boolean(bestTargetId);

    // Face target when fighting, otherwise follow drawn waypoints
    if (bestTargetId) {
      bat.facingRad = Math.atan2(bestTargetX - bat.x, bestTargetZ - bat.z);
      // Ranged units hold position while firing if inside range; melee holds inside melee range
    } else if (bat.waypoints.length > 0) {
      const wp = bat.waypoints[0];
      const dx = wp.x - bat.x;
      const dz = wp.z - bat.z;
      const dist = Math.hypot(dx, dz);

      const speedMult = isOnBridge(bat.x, bat.z)
        ? 1.12
        : isInRiverWater(bat.x, bat.z)
          ? 0.55
          : 1.0;
      const step = (spec.speedMetersPerSec * speedMult * dtMs) / 1000;

      if (dist <= Math.max(0.45, step)) {
        bat.x = wp.x;
        bat.z = wp.z;
        bat.waypoints.shift();
      } else {
        bat.x += (dx / dist) * step;
        bat.z += (dz / dist) * step;
        bat.facingRad = Math.atan2(dx, dz);
      }

      bat.x = Math.max(-KINGDOM_MAP_HALF + 2, Math.min(KINGDOM_MAP_HALF - 2, bat.x));
      bat.z = Math.max(-KINGDOM_MAP_HALF + 2, Math.min(KINGDOM_MAP_HALF - 2, bat.z));
    }
  }

  // 3. Resolve Combat Strikes & Emit 3D Combat FX Events
  for (const bat of state.battalions) {
    if (bat.hp <= 0) continue;
    bat.attackCooldownMs = Math.max(0, bat.attackCooldownMs - dtMs);

    if (!bat.targetId || bat.attackCooldownMs > 0) continue;

    const { spec, damagePerShot } = getEffectiveBattalionStats(
      bat,
      state.strategicPoints,
    );
    const attackerPlayer = state.players.find((p) => p.id === bat.ownerId);
    bat.attackCooldownMs = spec.attackIntervalMs;

    if (bat.targetId.startsWith('castle:')) {
      const targetPlayerId = bat.targetId.slice(7);
      const targetPlayer = state.players.find((p) => p.id === targetPlayerId);
      if (!targetPlayer || !targetPlayer.alive || targetPlayer.castleHp <= 0) {
        continue;
      }

      const rawDmg = damagePerShot * spec.castleDamageMult;
      const dealt = Math.min(targetPlayer.castleHp, rawDmg);
      targetPlayer.castleHp = Math.max(0, targetPlayer.castleHp - rawDmg);
      if (attackerPlayer) attackerPlayer.damageDealt += Math.round(dealt);

      const fxKind: KingdomWarCombatFxEvent['kind'] =
        bat.unitType === 'catapult'
          ? 'catapult'
          : bat.unitType === 'archer'
            ? 'arrow'
            : 'castle_hit';

      state.fxEvents.push({
        id: crypto.randomUUID(),
        kind: fxKind,
        fromX: bat.x,
        fromZ: bat.z,
        toX: targetPlayer.castleX,
        toZ: targetPlayer.castleZ,
        color: bat.color,
        damage: Math.round(dealt),
        at: now,
      });

      if (targetPlayer.castleHp <= 0) {
        targetPlayer.alive = false;
        state.fxEvents.push({
          id: crypto.randomUUID(),
          kind: 'castle_burn',
          fromX: targetPlayer.castleX,
          fromZ: targetPlayer.castleZ,
          toX: targetPlayer.castleX,
          toZ: targetPlayer.castleZ,
          color: targetPlayer.color,
          damage: 0,
          at: now,
        });
        // Disband fallen kingdom's remaining battalions
        for (const fallenBat of state.battalions) {
          if (fallenBat.ownerId === targetPlayer.id) {
            fallenBat.hp = 0;
            fallenBat.count = 0;
          }
        }
      }
      continue;
    }

    const targetBat = state.battalions.find((b) => b.id === bat.targetId);
    if (!targetBat || targetBat.hp <= 0) continue;

    // Splash damage for Catapults vs single target for others
    const splashTargets =
      spec.splashRadiusMeters > 0
        ? state.battalions.filter(
            (b) =>
              b.hp > 0 &&
              b.teamId !== bat.teamId &&
              Math.hypot(b.x - targetBat.x, b.z - targetBat.z) <=
                spec.splashRadiusMeters,
          )
        : [targetBat];

    let totalDealt = 0;
    for (const victim of splashTargets) {
      const victimStats = getEffectiveBattalionStats(
        victim,
        state.strategicPoints,
      );
      const arrowMod =
        bat.unitType === 'archer' ? 1 - victimStats.spec.arrowResist : 1;
      const dmg = damagePerShot * arrowMod * victimStats.defenseMult;
      const prevCount = victim.count;
      const actualDealt = Math.min(victim.hp, dmg);
      victim.hp = Math.max(0, victim.hp - dmg);
      victim.count =
        victim.hp <= 0
          ? 0
          : Math.max(
              1,
              Math.min(
                victim.maxCount,
                Math.ceil((victim.hp / victim.maxHp) * victim.maxCount),
              ),
            );
      totalDealt += actualDealt;
      if (attackerPlayer) {
        attackerPlayer.damageDealt += Math.round(actualDealt);
        attackerPlayer.kills += Math.max(0, prevCount - victim.count);
      }
    }

    const fxKind: KingdomWarCombatFxEvent['kind'] =
      bat.unitType === 'catapult'
        ? 'catapult'
        : bat.unitType === 'archer'
          ? 'arrow'
          : 'clash';

    state.fxEvents.push({
      id: crypto.randomUUID(),
      kind: fxKind,
      fromX: bat.x,
      fromZ: bat.z,
      toX: targetBat.x,
      toZ: targetBat.z,
      color: bat.color,
      damage: Math.round(totalDealt),
      at: now,
    });
  }

  // 4. Prune defeated battalions
  state.battalions = state.battalions.filter((b) => b.hp > 0 && b.count > 0);

  // 5. Check Team Victory (all living castles belong to 1 team)
  const aliveTeams = new Set(
    state.players.filter((p) => p.alive).map((p) => p.teamId),
  );
  if (aliveTeams.size <= 1) {
    const winningTeamId =
      Array.from(aliveTeams)[0] ||
      state.players.slice().sort((a, b) => b.castleHp - a.castleHp)[0]?.teamId ||
      null;
    state.phaseStep = 'ended';
    state.winnerTeamId = winningTeamId;
    state.winnerNames = state.players
      .filter((p) => p.teamId === winningTeamId)
      .map((p) => p.name);
    state.finishDelayMs = 1100;
    return {
      stateChanged: true,
      openedBorders: false,
      winnerTeamId: winningTeamId,
    };
  }

  return {
    stateChanged: true,
    openedBorders: false,
    winnerTeamId: null,
  };
}
