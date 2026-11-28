import crypto from 'crypto';
import type {
  ButtleArmy,
  ButtleBurningCastle,
  ButtleClientState,
  ButtleColorId,
  ButtleCombatEvent,
  ButtleCornerSlot,
  ButtleDifficulty,
  ButtleGridSize,
  ButtlePlayerMode,
  ButtlePlayerState,
  ButtleTileState,
  ButtleTrapKind,
} from '../types/game.ts';
import {
  BUTTLE_COLOR_PALETTE,
  BUTTLE_CONFIG,
  getButtleColorOption,
  getCornerCastles,
  getUpgradeCapBonus,
  getUpgradeCost,
} from './buttleConfig.ts';
import {
  buildButtleMap,
  findShortestPathBfs,
  getTileAt,
  validateButtlePath,
} from './buttleMap.ts';

export interface ServerButtleState {
  gridSize: ButtleGridSize;
  playerMode: ButtlePlayerMode;
  difficulty: ButtleDifficulty;
  selectedColors: Record<string, ButtleColorId>;
  tiles: ButtleTileState[];
  players: ButtlePlayerState[];
  armies: ButtleArmy[];
  blackCastleHp: number;
  blackCastleMaxHp: number;
  productionAccumMs: number;
  regenAccumMs: number;
  botAccumMs: number;
  elapsedMs: number;
  events: ButtleCombatEvent[];
  burningCastle: ButtleBurningCastle | null;
  finishDelayMs: number;
  winReason: 'black_castle' | 'elimination' | null;
  winnerId: string | null;
  winnerSlot: ButtleCornerSlot | null;
  winnerColorHex: string | null;
}

export interface ButtleMatchParticipant {
  id: string;
  name: string;
  isBot?: boolean;
}

const DEFAULT_BUTTLE_COLOR_ORDER: ButtleColorId[] = [
  'emerald',
  'pink',
  'sky',
  'yellow',
];

export function createInitialButtleLobbyState(
  matchPlayers: ButtleMatchParticipant[],
): ServerButtleState {
  const selectedColors: Record<string, ButtleColorId> = {};
  const used = new Set<ButtleColorId>();
  matchPlayers.forEach((mp, idx) => {
    let color = DEFAULT_BUTTLE_COLOR_ORDER[idx] || 'emerald';
    if (used.has(color)) {
      color =
        BUTTLE_COLOR_PALETTE.find((c) => !used.has(c.id))?.id || 'emerald';
    }
    used.add(color);
    selectedColors[mp.id] = color;
  });

  const initialMode: ButtlePlayerMode =
    matchPlayers.length === 4 ? '4p' : matchPlayers.length === 3 ? '3p' : '2p';

  return buildFreshButtleMatch({
    gridSize: BUTTLE_CONFIG.GRID_SIZE,
    playerMode: initialMode,
    difficulty: 'medium',
    matchPlayers,
    selectedColors,
  });
}

export function buildFreshButtleMatch(opts: {
  gridSize?: ButtleGridSize;
  playerMode: ButtlePlayerMode;
  difficulty: ButtleDifficulty;
  matchPlayers: ButtleMatchParticipant[];
  selectedColors: Record<string, ButtleColorId>;
}): ServerButtleState {
  const {
    gridSize = BUTTLE_CONFIG.GRID_SIZE,
    difficulty,
    matchPlayers,
    selectedColors,
  } = opts;

  const effectiveMode: ButtlePlayerMode =
    matchPlayers.length === 4
      ? '4p'
      : matchPlayers.length === 3
        ? '3p'
        : opts.playerMode === '4p'
          ? '4p'
          : '2p';

  const corners = getCornerCastles(gridSize);
  const usedColors = new Set<ButtleColorId>();
  const resolvedColors: Record<string, ButtleColorId> = {};

  matchPlayers.forEach((mp, idx) => {
    let preferred =
      selectedColors[mp.id] || DEFAULT_BUTTLE_COLOR_ORDER[idx] || 'emerald';
    if (usedColors.has(preferred)) {
      preferred =
        BUTTLE_COLOR_PALETTE.find((c) => !usedColors.has(c.id))?.id ||
        'emerald';
    }
    usedColors.add(preferred);
    resolvedColors[mp.id] = preferred;
  });

  const pickFreeColor = (): ButtleColorId => {
    const found = BUTTLE_COLOR_PALETTE.find((c) => !usedColors.has(c.id));
    const chosen = found ? found.id : 'sky';
    usedColors.add(chosen);
    return chosen;
  };

  const makePlayer = (
    id: string,
    name: string,
    isBot: boolean,
    slot: ButtleCornerSlot,
    colorId: ButtleColorId,
  ): ButtlePlayerState => {
    const cfg = corners[slot];
    const colorOpt = getButtleColorOption(colorId);
    return {
      id,
      name,
      isBot,
      slot,
      colorId,
      colorHex: colorOpt.hex,
      soldiers: BUTTLE_CONFIG.INITIAL_SOLDIERS,
      capacity: BUTTLE_CONFIG.INITIAL_CAPACITY,
      level: 0,
      riyals: 0,
      alive: true,
      castleRow: cfg.castleRow,
      castleCol: cfg.castleCol,
      gateRow: cfg.gateRow,
      gateCol: cfg.gateCol,
      gateDir: cfg.gateDir,
      stats: {
        tilesCaptured: 0,
        soldiersSent: 0,
        soldiersLost: 0,
        totalRiyalsEarned: 0,
        castlesDestroyed: 0,
      },
    };
  };

  const slotOrder: ButtleCornerSlot[] =
    matchPlayers.length === 2
      ? [0, 2]
      : matchPlayers.length === 3
        ? [0, 1, 2]
        : [0, 1, 2, 3];

  const roster: ButtlePlayerState[] = matchPlayers.map((mp, idx) =>
    makePlayer(
      mp.id,
      mp.name,
      Boolean(mp.isBot),
      slotOrder[idx] ?? 0,
      resolvedColors[mp.id],
    ),
  );

  // When a 2-player match selects 4p mode, fill corners 1 and 3 with AI bots
  if (matchPlayers.length === 2 && effectiveMode === '4p') {
    const c1 = pickFreeColor();
    const c3 = pickFreeColor();
    roster.push(makePlayer('buttle-bot-north', 'Bot Utara', true, 1, c1));
    roster.push(makePlayer('buttle-bot-south', 'Bot Selatan', true, 3, c3));
  }

  const tiles = buildButtleMap(roster, effectiveMode, gridSize);

  return {
    gridSize,
    playerMode: effectiveMode,
    difficulty,
    selectedColors: {
      ...selectedColors,
      ...resolvedColors,
    },
    tiles,
    players: roster,
    armies: [],
    blackCastleHp: BUTTLE_CONFIG.BLACK_CASTLE_MAX_HP,
    blackCastleMaxHp: BUTTLE_CONFIG.BLACK_CASTLE_MAX_HP,
    productionAccumMs: 0,
    regenAccumMs: 0,
    botAccumMs: 0,
    elapsedMs: 0,
    events: [],
    burningCastle: null,
    finishDelayMs: 0,
    winReason: null,
    winnerId: null,
    winnerSlot: null,
    winnerColorHex: null,
  };
}

export function serializeButtleState(
  s: ServerButtleState,
  viewerId?: string,
): ButtleClientState {
  const now = Date.now();
  const activeEvents = s.events.filter((e) => now - e.at < (e.durationMs || 3500));
  const filteredTiles = s.tiles.map((tile) => ({
    ...tile,
    traps:
      viewerId && tile.traps && tile.traps.length > 0
        ? tile.traps
            .filter((tr) => tr.ownerId === viewerId)
            .map((tr) => ({ ...tr }))
        : undefined,
  }));
  return {
    gridSize: s.gridSize,
    playerMode: s.playerMode,
    difficulty: s.difficulty,
    tiles: filteredTiles,
    players: s.players,
    armies: s.armies,
    blackCastleHp: s.blackCastleHp,
    blackCastleMaxHp: s.blackCastleMaxHp,
    blackCastleNextRegenMs:
      s.blackCastleHp < s.blackCastleMaxHp
        ? Math.max(0, BUTTLE_CONFIG.BLACK_CASTLE_REGEN_MS - s.regenAccumMs)
        : 0,
    productionProgress: Math.min(
      1,
      s.productionAccumMs / BUTTLE_CONFIG.PRODUCTION_INTERVAL_MS,
    ),
    elapsedMs: s.elapsedMs,
    events: activeEvents,
    burningCastle: s.burningCastle ? { ...s.burningCastle } : null,
    winReason: s.winReason,
    winnerSlot: s.winnerSlot,
    winnerColorHex: s.winnerColorHex,
  };
}

function pushEvent(
  state: ServerButtleState,
  event: Omit<ButtleCombatEvent, 'id' | 'at'>,
): void {
  state.events.push({
    ...event,
    id: crypto.randomUUID(),
    at: Date.now(),
  });
  if (state.events.length > 24) {
    state.events = state.events.slice(-24);
  }
}

export function upgradeButtleCastle(
  state: ServerButtleState,
  playerId: string,
): string | null {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || !player.alive) return 'Kastil tidak aktif.';
  if (player.level >= BUTTLE_CONFIG.MAX_UPGRADE_LEVEL) {
    return 'Level kastil sudah maksimal.';
  }

  const cost = getUpgradeCost(player.level);
  if (player.riyals < cost) {
    return `Butuh ${cost} Riyal untuk upgrade kastil.`;
  }

  const bonus = getUpgradeCapBonus(player.level);
  player.riyals -= cost;
  player.level += 1;
  player.capacity += bonus;

  pushEvent(state, {
    row: player.castleRow,
    col: player.castleCol,
    kind: 'upgrade',
    colorHex: player.colorHex,
    text: `Lv.${player.level} (${player.capacity})`,
  });

  return null;
}

export function placeButtleDefense(
  state: ServerButtleState,
  playerId: string,
  kind: ButtleTrapKind,
  row: number,
  col: number,
): string | null {
  if (state.winnerId) return 'Pertandingan sudah selesai.';
  const player = state.players.find((p) => p.id === playerId);
  if (!player || !player.alive) return 'Kastil tidak aktif.';
  if (kind !== 'landmine' && kind !== 'fortification') {
    return 'Jenis pertahanan tidak valid.';
  }

  const tile = getTileAt(state.tiles, row, col);
  if (!tile || tile.type === 'blocked' || tile.type === 'castle') {
    return 'Tidak bisa memasang pertahanan di petak kastil atau penghalang.';
  }

  if (tile.traps?.some((tr) => tr.ownerId === playerId)) {
    return 'Petak ini sudah memiliki ranjau atau benteng milikmu.';
  }

  const cost =
    kind === 'landmine'
      ? BUTTLE_CONFIG.LANDMINE_COST
      : BUTTLE_CONFIG.FORTIFICATION_COST;
  if (player.riyals < cost) {
    return `Butuh ${cost} Riyal untuk memasang pertahanan ini.`;
  }

  const maxKills =
    kind === 'landmine'
      ? BUTTLE_CONFIG.LANDMINE_MAX_KILLS
      : BUTTLE_CONFIG.FORTIFICATION_MAX_KILLS;

  player.riyals -= cost;
  if (!tile.traps) tile.traps = [];
  tile.traps.push({
    id: crypto.randomUUID(),
    kind,
    ownerId: playerId,
    remainingKills: maxKills,
    maxKills,
  });

  return null;
}

export function rebuildButtleCastle(
  state: ServerButtleState,
  playerId: string,
): string | null {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return 'Pemain tidak ditemukan.';
  if (player.alive) return 'Kastilmu masih utuh.';

  player.alive = true;
  player.soldiers = BUTTLE_CONFIG.INITIAL_SOLDIERS;
  player.capacity = BUTTLE_CONFIG.INITIAL_CAPACITY;
  player.riyals = Math.max(player.riyals, 50);

  const castleTile = getTileAt(state.tiles, player.castleRow, player.castleCol);
  if (castleTile) {
    castleTile.type = 'castle';
    castleTile.ownerId = player.id;
    castleTile.garrison = player.soldiers;
  }

  if (state.winnerId) {
    state.winnerId = null;
    state.winnerSlot = null;
    state.winnerColorHex = null;
    state.winReason = null;
  }
  state.burningCastle = null;
  state.finishDelayMs = 0;

  return null;
}

export function dispatchButtleArmy(
  state: ServerButtleState,
  playerId: string,
  soldiers: number,
  leavePerCapture: number,
  path: Array<{ row: number; col: number }>,
): string | null {
  if (state.winnerId) return 'Pertandingan sudah selesai.';
  const player = state.players.find((p) => p.id === playerId);
  if (!player || !player.alive) return 'Kastilmu sudah hancur.';

  const pathError = validateButtlePath(state.tiles, state.players, playerId, path);
  if (pathError) return pathError;

  const cleanSoldiers = Math.floor(soldiers);
  if (!Number.isFinite(cleanSoldiers) || cleanSoldiers < 1) {
    return 'Jumlah pasukan minimal 1.';
  }

  const start = path[0];
  const startTile = getTileAt(state.tiles, start.row, start.col)!;

  if (startTile.type === 'castle') {
    if (player.soldiers < cleanSoldiers) {
      return 'Pasukan di kastil tidak mencukupi.';
    }
    player.soldiers -= cleanSoldiers;
  } else {
    if (startTile.garrison < cleanSoldiers) {
      return 'Pasukan bertahan di petak ini tidak mencukupi.';
    }
    startTile.garrison -= cleanSoldiers;
  }

  const cleanLeave = Math.max(0, Math.min(cleanSoldiers - 1, Math.floor(leavePerCapture || 0)));
  player.stats.soldiersSent += cleanSoldiers;

  state.armies.push({
    id: crypto.randomUUID(),
    ownerId: playerId,
    colorHex: player.colorHex,
    soldiers: cleanSoldiers,
    leavePerCapture: cleanLeave,
    path,
    stepIndex: 0,
    progress: 0,
  });

  return null;
}

function checkEliminationVictory(state: ServerButtleState): void {
  if (state.winnerId) return;
  const alivePlayers = state.players.filter((p) => p.alive);
  if (alivePlayers.length === 1) {
    const winner = alivePlayers[0];
    state.winnerId = winner.id;
    state.winnerSlot = winner.slot;
    state.winnerColorHex = winner.colorHex;
    state.winReason = 'elimination';
  }
}

function resolveArmyStepArrival(
  state: ServerButtleState,
  army: ButtleArmy,
  clashResolved = false,
  fortResolved = false,
): boolean {
  // returns true if army stays active (fighting or continuing march), false if army finished/consumed
  const attacker = state.players.find((p) => p.id === army.ownerId);
  if (!attacker || !attacker.alive) return false;

  const pos = army.path[army.stepIndex];
  const tile = getTileAt(state.tiles, pos.row, pos.col);
  if (!tile || tile.type === 'blocked') {
    attacker.stats.soldiersLost += army.soldiers;
    return false;
  }

  const isFinalStep = army.stepIndex === army.path.length - 1;

  // 1. Own Corner Castle (returning troops station inside up to capacity)
  if (tile.type === 'castle' && tile.ownerId === attacker.id) {
    const space = Math.max(0, attacker.capacity - attacker.soldiers);
    const added = Math.min(space, army.soldiers);
    attacker.soldiers += added;
    return false;
  }

  // 2. Enemy Corner Castle Siege: fight defenders for CLASH_DURATION_MS first, then destroy castle & burn for 5s!
  if (tile.type === 'castle' && tile.ownerId && tile.ownerId !== attacker.id) {
    const defender = state.players.find((p) => p.id === tile.ownerId);
    if (!defender || !defender.alive) return false;

    if (defender.soldiers > 0 && !clashResolved) {
      army.fightingUntil = state.elapsedMs + BUTTLE_CONFIG.CLASH_DURATION_MS;
      army.fightingTargetKind = 'castle';
      army.progress = 0;
      pushEvent(state, {
        row: tile.row,
        col: tile.col,
        kind: 'clash',
        colorHex: attacker.colorHex,
        text: `${army.soldiers}⚔${defender.soldiers}`,
        durationMs: BUTTLE_CONFIG.CLASH_DURATION_MS,
      });
      return true;
    }

    const garrisonBefore = defender.soldiers;
    const combatLosses = Math.min(army.soldiers, garrisonBefore);
    army.soldiers -= combatLosses;
    defender.soldiers -= combatLosses;
    attacker.stats.soldiersLost += combatLosses;
    defender.stats.soldiersLost += combatLosses;

    if (combatLosses > 0) {
      pushEvent(state, {
        row: tile.row,
        col: tile.col,
        kind: 'combat',
        colorHex: attacker.colorHex,
        text: `-${combatLosses}⚔`,
      });
    }

    if (defender.soldiers === 0 && army.soldiers >= 1) {
      // Enemy castle destroyed! Ignite 5-second burning castle finale before game ends!
      defender.alive = false;
      defender.soldiers = 0;
      tile.garrison = 0;
      attacker.stats.castlesDestroyed += 1;

      for (const t of state.tiles) {
        if (t.ownerId === defender.id && t.type !== 'castle') {
          t.ownerId = null;
          t.garrison = 0;
        }
        if (t.traps && t.traps.length > 0) {
          t.traps = t.traps.filter((tr) => tr.ownerId !== defender.id);
        }
      }
      state.armies = state.armies.filter((a) => a.ownerId !== defender.id);
      state.burningCastle = {
        slot: defender.slot,
        row: tile.row,
        col: tile.col,
        colorHex: defender.colorHex,
        attackerColorHex: attacker.colorHex,
        remainingMs: BUTTLE_CONFIG.CASTLE_DESTROY_DELAY_MS,
        totalMs: BUTTLE_CONFIG.CASTLE_DESTROY_DELAY_MS,
      };
      state.finishDelayMs = BUTTLE_CONFIG.CASTLE_DESTROY_DELAY_MS;

      pushEvent(state, {
        row: tile.row,
        col: tile.col,
        kind: 'burn',
        colorHex: attacker.colorHex,
        text: '🔥',
        durationMs: BUTTLE_CONFIG.CASTLE_DESTROY_DELAY_MS,
      });
      checkEliminationVictory(state);
    }
    return false;
  }

  // 3. Hidden Enemy Defenses (Landmine / Fortification) trigger before soldiers enter/claim tile
  const enemyTrap = tile.traps?.find(
    (tr) => tr.ownerId !== attacker.id && tr.remainingKills > 0,
  );
  if (enemyTrap) {
    if (enemyTrap.kind === 'landmine') {
      const kills = Math.min(army.soldiers, enemyTrap.remainingKills);
      army.soldiers -= kills;
      attacker.stats.soldiersLost += kills;
      tile.traps = tile.traps!.filter((tr) => tr.id !== enemyTrap.id);

      pushEvent(state, {
        row: tile.row,
        col: tile.col,
        kind: 'landmine_boom',
        colorHex: '#EF4444',
        text: `-${kills}💥`,
        durationMs: 1400,
      });

      if (army.soldiers <= 0) {
        return false;
      }
    } else if (enemyTrap.kind === 'fortification') {
      const trapOwner = state.players.find((p) => p.id === enemyTrap.ownerId);
      if (!fortResolved) {
        army.fightingUntil = state.elapsedMs + BUTTLE_CONFIG.FORT_SIEGE_DURATION_MS;
        army.fightingTargetKind = 'fortification';
        army.progress = 0;
        pushEvent(state, {
          row: tile.row,
          col: tile.col,
          kind: 'fort_siege',
          colorHex: trapOwner?.colorHex || '#64748B',
          text: `${army.soldiers}⚔🏹${enemyTrap.remainingKills}`,
          durationMs: BUTTLE_CONFIG.FORT_SIEGE_DURATION_MS,
        });
        return true;
      }

      const kills = Math.min(army.soldiers, enemyTrap.remainingKills);
      army.soldiers -= kills;
      attacker.stats.soldiersLost += kills;
      enemyTrap.remainingKills -= kills;

      if (enemyTrap.remainingKills <= 0) {
        tile.traps = tile.traps!.filter((tr) => tr.id !== enemyTrap.id);
      }

      pushEvent(state, {
        row: tile.row,
        col: tile.col,
        kind: 'combat',
        colorHex: trapOwner?.colorHex || '#64748B',
        text: `-${kills}🏹`,
      });

      if (army.soldiers <= 0) {
        return false;
      }
    }
  }

  // 4. Own Territorial Tile (0 cost, +0 Riyal anti-farm)
  if (tile.ownerId === attacker.id) {
    if (isFinalStep) {
      tile.garrison += army.soldiers;
      return false;
    }
    return true;
  }

  // 5. Neutral Tile (white): if defended, fight first; costs 5 soldiers, grants +1 Riyal
  if (tile.ownerId === null) {
    if (tile.garrison > 0 && !clashResolved) {
      army.fightingUntil = state.elapsedMs + BUTTLE_CONFIG.CLASH_DURATION_MS;
      army.fightingTargetKind = 'tile';
      army.progress = 0;
      pushEvent(state, {
        row: tile.row,
        col: tile.col,
        kind: 'clash',
        colorHex: attacker.colorHex,
        text: `${army.soldiers}⚔${tile.garrison}`,
        durationMs: BUTTLE_CONFIG.CLASH_DURATION_MS,
      });
      return true;
    }

    if (tile.garrison > 0) {
      const clash = Math.min(army.soldiers, tile.garrison);
      army.soldiers -= clash;
      tile.garrison -= clash;
      attacker.stats.soldiersLost += clash;
    }

    if (army.soldiers >= BUTTLE_CONFIG.CAPTURE_NEUTRAL_COST) {
      army.soldiers -= BUTTLE_CONFIG.CAPTURE_NEUTRAL_COST;
      attacker.stats.soldiersLost += BUTTLE_CONFIG.CAPTURE_NEUTRAL_COST;
      tile.ownerId = attacker.id;
      attacker.riyals += BUTTLE_CONFIG.CAPTURE_NEUTRAL_REWARD;
      attacker.stats.totalRiyalsEarned += BUTTLE_CONFIG.CAPTURE_NEUTRAL_REWARD;
      attacker.stats.tilesCaptured += 1;

      if (isFinalStep) {
        tile.garrison += army.soldiers;
        return false;
      }

      if (army.leavePerCapture > 0 && army.soldiers > army.leavePerCapture) {
        tile.garrison += army.leavePerCapture;
        army.soldiers -= army.leavePerCapture;
      } else if (army.soldiers <= 0) {
        return false;
      }
      return army.soldiers > 0;
    }

    attacker.stats.soldiersLost += army.soldiers;
    return false;
  }

  // 6. Enemy Colored Tile: if tile has defending soldiers, fight for CLASH_DURATION_MS with fire & smoke!
  const prevOwner = state.players.find((p) => p.id === tile.ownerId);
  if (tile.garrison > 0 && !clashResolved) {
    army.fightingUntil = state.elapsedMs + BUTTLE_CONFIG.CLASH_DURATION_MS;
    army.fightingTargetKind = 'tile';
    army.progress = 0;
    pushEvent(state, {
      row: tile.row,
      col: tile.col,
      kind: 'clash',
      colorHex: attacker.colorHex,
      text: `${army.soldiers}⚔${tile.garrison}`,
      durationMs: BUTTLE_CONFIG.CLASH_DURATION_MS,
    });
    return true;
  }

  if (tile.garrison > 0) {
    const clash = Math.min(army.soldiers, tile.garrison);
    army.soldiers -= clash;
    tile.garrison -= clash;
    attacker.stats.soldiersLost += clash;
    if (prevOwner) prevOwner.stats.soldiersLost += clash;

    pushEvent(state, {
      row: tile.row,
      col: tile.col,
      kind: 'combat',
      colorHex: attacker.colorHex,
      text: `-${clash}⚔`,
    });

    if (army.soldiers === 0 && tile.garrison === 0) {
      tile.ownerId = null;
      return false;
    }
  }

  if (army.soldiers === 0) return false;

  if (tile.garrison === 0 && army.soldiers >= BUTTLE_CONFIG.CAPTURE_ENEMY_COST) {
    army.soldiers -= BUTTLE_CONFIG.CAPTURE_ENEMY_COST;
    attacker.stats.soldiersLost += BUTTLE_CONFIG.CAPTURE_ENEMY_COST;
    tile.ownerId = attacker.id;
    attacker.riyals += BUTTLE_CONFIG.CAPTURE_ENEMY_REWARD;
    attacker.stats.totalRiyalsEarned += BUTTLE_CONFIG.CAPTURE_ENEMY_REWARD;
    attacker.stats.tilesCaptured += 1;

    if (isFinalStep) {
      tile.garrison += army.soldiers;
      return false;
    }

    if (army.leavePerCapture > 0 && army.soldiers > army.leavePerCapture) {
      tile.garrison += army.leavePerCapture;
      army.soldiers -= army.leavePerCapture;
    } else if (army.soldiers <= 0) {
      return false;
    }
    return army.soldiers > 0;
  }

  attacker.stats.soldiersLost += army.soldiers;
  return false;
}

export function stepButtleSimulation(
  state: ServerButtleState,
  dtMs: number,
): boolean {
  // If castle is currently burning in the 5-second victory finale, count down finishDelayMs
  if (state.winnerId) {
    if (state.finishDelayMs > 0) {
      state.finishDelayMs = Math.max(0, state.finishDelayMs - dtMs);
      if (state.burningCastle) {
        state.burningCastle.remainingMs = state.finishDelayMs;
      }
      return true;
    }
    return false;
  }

  let changed = false;
  state.elapsedMs += dtMs;

  // 1. Soldier production every 750ms
  state.productionAccumMs += dtMs;
  while (state.productionAccumMs >= BUTTLE_CONFIG.PRODUCTION_INTERVAL_MS) {
    state.productionAccumMs -= BUTTLE_CONFIG.PRODUCTION_INTERVAL_MS;
    for (const p of state.players) {
      if (p.alive && p.soldiers < p.capacity) {
        p.soldiers += 1;
        changed = true;
      }
    }
  }

  // 2. Advance marching armies step-by-step (pausing during active square clash combat)
  const stepFraction = dtMs / BUTTLE_CONFIG.MOVE_STEP_MS;
  const remainingArmies: ButtleArmy[] = [];
  for (const army of state.armies) {
    if (state.winnerId) break;

    if (army.fightingUntil !== undefined) {
      if (state.elapsedMs < army.fightingUntil) {
        army.progress = 0;
        remainingArmies.push(army);
        changed = true;
        continue;
      }
      // Clash or Fortification siege duration elapsed -> resolve battle outcome now!
      const resolvedKind = army.fightingTargetKind;
      army.fightingUntil = undefined;
      army.fightingTargetKind = undefined;
      const aliveAfterFight = resolveArmyStepArrival(
        state,
        army,
        resolvedKind !== 'fortification',
        resolvedKind === 'fortification',
      );
      changed = true;
      if (!aliveAfterFight || state.winnerId) {
        continue;
      }
    }

    army.progress += stepFraction;
    let alive = true;
    while (army.progress >= 1 && alive && !state.winnerId) {
      army.progress -= 1;
      army.stepIndex += 1;
      changed = true;
      if (army.stepIndex >= army.path.length) {
        alive = false;
        break;
      }
      alive = resolveArmyStepArrival(state, army, false, false);
      if (army.fightingUntil !== undefined) {
        // Locked on this tile to fight defenders or fortification -> break inner step loop
        break;
      }
    }
    if (alive && !state.winnerId) {
      remainingArmies.push(army);
    }
  }
  if (!state.winnerId) {
    state.armies = remainingArmies;
  }

  // 3. Bot AI decisions
  const botInterval = BUTTLE_CONFIG.BOT_ACTION_COOLDOWN_MS[state.difficulty];
  state.botAccumMs += dtMs;
  if (state.botAccumMs >= botInterval && !state.winnerId) {
    state.botAccumMs = 0;
    for (const p of state.players) {
      if (p.isBot && p.alive) {
        if (runButtleBotTurn(state, p)) {
          changed = true;
        }
      }
    }
  }

  return changed || state.armies.length > 0;
}

function runButtleBotTurn(
  state: ServerButtleState,
  bot: ButtlePlayerState,
): boolean {
  // Always upgrade when affordable on medium/hard (or 60% on easy)
  const upgradeCost = getUpgradeCost(bot.level);
  if (
    bot.riyals >= upgradeCost &&
    bot.level < BUTTLE_CONFIG.MAX_UPGRADE_LEVEL &&
    (state.difficulty !== 'easy' || Math.random() < 0.6)
  ) {
    upgradeButtleCastle(state, bot.id);
    return true;
  }

  // Occasionally plant hidden Landmine or Fortification on frontline/chokepoint tiles
  if (state.difficulty !== 'easy' && bot.riyals >= BUTTLE_CONFIG.LANDMINE_COST + 2) {
    const activeBotTraps = state.tiles.reduce(
      (sum, t) => sum + (t.traps?.filter((tr) => tr.ownerId === bot.id).length || 0),
      0,
    );
    if (activeBotTraps < 2 && Math.random() < 0.22) {
      const preferFort =
        bot.riyals >= BUTTLE_CONFIG.FORTIFICATION_COST && Math.random() < 0.5;
      const kind: ButtleTrapKind = preferFort ? 'fortification' : 'landmine';
      const defenseCandidates = state.tiles.filter(
        (t) =>
          t.type !== 'castle' &&
          t.type !== 'blocked' &&
          !(t.traps?.some((tr) => tr.ownerId === bot.id)) &&
          (t.ownerId === bot.id || t.type === 'chokepoint') &&
          Math.abs(t.row - bot.castleRow) + Math.abs(t.col - bot.castleCol) <= 3,
      );
      if (defenseCandidates.length > 0) {
        const chosen =
          defenseCandidates[Math.floor(Math.random() * defenseCandidates.length)];
        if (!placeButtleDefense(state, bot.id, kind, chosen.row, chosen.col)) {
          return true;
        }
      }
    }
  }

  const reserve = state.difficulty === 'hard' ? 4 : state.difficulty === 'medium' ? 3 : 2;
  if (bot.soldiers <= reserve + 5) return false;

  const available = bot.soldiers - reserve;
  const aliveEnemies = state.players.filter((p) => p.id !== bot.id && p.alive);

  // Priority A: Attack weakest/reachable enemy castle directly if path + castle defenders can be breached
  for (const enemy of [...aliveEnemies].sort((a, b) => a.soldiers - b.soldiers)) {
    const siegePath = findShortestPathBfs(
      state.tiles,
      state.players,
      bot.id,
      { row: bot.castleRow, col: bot.castleCol },
      { row: enemy.castleRow, col: enemy.castleCol },
    );
    if (siegePath && siegePath.length >= 2) {
      let pathCost = 0;
      for (let i = 1; i < siegePath.length - 1; i++) {
        const t = getTileAt(state.tiles, siegePath[i].row, siegePath[i].col);
        if (!t) continue;
        if (t.ownerId === null) pathCost += BUTTLE_CONFIG.CAPTURE_NEUTRAL_COST;
        else if (t.ownerId !== bot.id) pathCost += t.garrison + BUTTLE_CONFIG.CAPTURE_ENEMY_COST;
      }
      const totalNeeded = pathCost + enemy.soldiers + 2;
      if (available >= totalNeeded) {
        dispatchButtleArmy(state, bot.id, available, 0, siegePath);
        return true;
      }
    }
  }

  // Priority B: Expand across squares toward the nearest opponent's castle
  const candidates: Array<{
    tile: ButtleTileState;
    score: number;
    path: Array<{ row: number; col: number }>;
  }> = [];

  for (const t of state.tiles) {
    if (t.type === 'blocked' || t.type === 'castle') {
      continue;
    }
    if (t.ownerId === bot.id) continue;

    const path = findShortestPathBfs(
      state.tiles,
      state.players,
      bot.id,
      { row: bot.castleRow, col: bot.castleCol },
      { row: t.row, col: t.col },
    );
    if (!path || path.length < 2) continue;

    let cost = 0;
    for (let i = 1; i < path.length; i++) {
      const stepT = getTileAt(state.tiles, path[i].row, path[i].col)!;
      if (stepT.ownerId === null) cost += 5;
      else if (stepT.ownerId !== bot.id) cost += stepT.garrison + 8;
    }
    if (cost > available) continue;

    let score = 100 - path.length * 10;
    if (t.type === 'chokepoint') score += 12;
    if (t.ownerId === null) score += 16;
    if (t.ownerId && t.ownerId !== bot.id && t.garrison <= 4) score += 24;

    if (aliveEnemies.length > 0) {
      const minDist = Math.min(
        ...aliveEnemies.map(
          (e) => Math.abs(t.row - e.castleRow) + Math.abs(t.col - e.castleCol),
        ),
      );
      score += Math.max(0, 28 - minDist * 2);
    }

    candidates.push({ tile: t, score, path });
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.score - a.score);
    const pick =
      state.difficulty === 'easy'
        ? candidates[Math.floor(Math.random() * Math.min(3, candidates.length))]
        : candidates[0];
    let exactCost = 0;
    for (let i = 1; i < pick.path.length; i++) {
      const stepT = getTileAt(state.tiles, pick.path[i].row, pick.path[i].col)!;
      if (stepT.ownerId === null) exactCost += 5;
      else if (stepT.ownerId !== bot.id) exactCost += stepT.garrison + 8;
    }
    const garrisonAddon =
      state.difficulty === 'hard' && pick.tile.type === 'chokepoint' ? 4 : 2;
    const toSend = Math.min(available, exactCost + garrisonAddon);
    if (toSend >= 5) {
      dispatchButtleArmy(state, bot.id, toSend, 1, pick.path);
      return true;
    }
  }

  return false;
}
