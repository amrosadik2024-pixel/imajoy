import * as THREE from 'three';
import type {
  LombaBonusCrate,
  LombaClientState,
  LombaColorId,
  LombaFxEvent,
  LombaOilTrap,
  LombaPhaseStep,
  LombaPlayerState,
  LombaRocket,
  LombaTrackId,
} from '../types/game.ts';
import { LOMBA_COLORS, LOMBA_TRACKS, type LombaTrackDef } from './lombaConfig.ts';

// Pre-allocated math structures to avoid GC during animation ticks
const _ptA = new THREE.Vector3();
const _ptB = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export interface TrackSplineCache {
  curve: THREE.CatmullRomCurve3;
  trackDef: LombaTrackDef;
}

const splineCache = new Map<LombaTrackId, TrackSplineCache>();

export function getTrackSpline(trackId: LombaTrackId): TrackSplineCache {
  let cached = splineCache.get(trackId);
  if (!cached) {
    const trackDef = LOMBA_TRACKS.find((t) => t.id === trackId) || LOMBA_TRACKS[0];
    const points = trackDef.points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);
    cached = { curve, trackDef };
    splineCache.set(trackId, cached);
  }
  return cached;
}

/**
 * Zero-GC world transform calculation along the track spline.
 */
export function getTrackWorldTransformInto(
  trackId: LombaTrackId,
  progress: number,
  lateralOffset: number,
  trackWidth: number,
  outPos: THREE.Vector3,
  outTan: THREE.Vector3,
  outNorm: THREE.Vector3,
): { yaw: number; pitch: number } {
  const { curve } = getTrackSpline(trackId);
  const u = THREE.MathUtils.clamp(progress, 0, 1);

  curve.getPointAt(u, outPos);
  curve.getTangentAt(u, outTan).normalize();

  // Horizontal tangent for lateral normal so road never twists sideways weirdly
  _ptB.set(outTan.x, 0, outTan.z);
  if (_ptB.lengthSq() < 0.0001) _ptB.set(0, 0, 1);
  _ptB.normalize();
  outNorm.crossVectors(_ptB, _up).normalize();

  const halfWidth = trackWidth * 0.45;
  outPos.addScaledVector(outNorm, lateralOffset * halfWidth);
  outPos.y += 0.05;

  const yaw = Math.atan2(outTan.x, outTan.z);
  const pitch = -Math.asin(THREE.MathUtils.clamp(outTan.y, -0.65, 0.65));

  return { yaw, pitch };
}

/**
 * Calculates world 3D position and orientation for a car/object on the track given its progress and lateral offset.
 */
export function getTrackWorldTransform(
  trackId: LombaTrackId,
  progress: number,
  lateralOffset: number, // -1.0 to +1.0
  trackWidth = 8.0,
): {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  normal: THREE.Vector3;
  yaw: number;
  pitch: number;
} {
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const norm = new THREE.Vector3();
  const { yaw, pitch } = getTrackWorldTransformInto(
    trackId,
    progress,
    lateralOffset,
    trackWidth,
    pos,
    tan,
    norm,
  );
  return { position: pos, tangent: tan, normal: norm, yaw, pitch };
}

export function createInitialLombaState(
  trackId: LombaTrackId = 1,
  playerConfigs: Array<{ id: string; name: string; isBot: boolean; color: LombaColorId }>,
): LombaClientState {
  const trackDef = LOMBA_TRACKS.find((t) => t.id === trackId) || LOMBA_TRACKS[0];

  // Distribute 4 starting grid positions: 2 rows staggered
  const startOffsets = [
    { progress: 0.015, lateral: -0.4 },
    { progress: 0.015, lateral: 0.4 },
    { progress: 0.005, lateral: -0.4 },
    { progress: 0.005, lateral: 0.4 },
  ];

  const players: LombaPlayerState[] = playerConfigs.map((cfg, idx) => {
    const colorDef = LOMBA_COLORS[cfg.color] || LOMBA_COLORS.red;
    const grid = startOffsets[idx % startOffsets.length];
    return {
      id: cfg.id,
      name: cfg.name,
      isBot: cfg.isBot,
      color: cfg.color,
      colorHex: colorDef.hex,
      progress: grid.progress,
      lateralOffset: grid.lateral,
      speed: 0,
      steer: 0,
      throttle: 0,
      steerAngle: 0,
      spinTimer: 0,
      boostTimer: 0,
      rockets: 1,
      traps: 1,
      rank: idx + 1,
      finished: false,
      finishTimeMs: null,
    };
  });

  const bonusCrates: LombaBonusCrate[] = trackDef.bonusCrateProgresses.map((b, idx) => ({
    id: `crate_${idx}_${b.progress}`,
    progress: b.progress,
    lateralOffset: b.lateral,
    kind: b.kind,
    collected: false,
    respawnAt: 0,
  }));

  return {
    trackId,
    phaseStep: 'countdown',
    countdownSec: 3,
    raceElapsedMs: 0,
    players,
    rockets: [],
    traps: [],
    bonusCrates,
    fxEvents: [],
    winnerId: null,
    winnerName: null,
    finishOrder: [],
  };
}

export function stepLombaSimulation(
  state: LombaClientState,
  deltaSec: number,
  nowMs: number,
): { state: LombaClientState; hasChanges: boolean } {
  let hasChanges = false;
  const trackDef = LOMBA_TRACKS.find((t) => t.id === state.trackId) || LOMBA_TRACKS[0];
  const trackLength = trackDef.lengthMeters;

  // 1. Countdown handling
  if (state.phaseStep === 'countdown') {
    const newCountdown = state.countdownSec - deltaSec;
    if (newCountdown <= 0) {
      state.phaseStep = 'racing';
      state.countdownSec = 0;
    } else {
      state.countdownSec = newCountdown;
    }
    return { state, hasChanges: true };
  }

  if (state.phaseStep !== 'racing' && state.phaseStep !== 'finished') {
    return { state, hasChanges: false };
  }

  state.raceElapsedMs += deltaSec * 1000;

  // Respawn collected bonus crates after 6 seconds
  for (const crate of state.bonusCrates) {
    if (crate.collected && nowMs >= crate.respawnAt) {
      crate.collected = false;
      hasChanges = true;
    }
  }

  // 2. Bot AI decision making
  for (const p of state.players) {
    if (!p.isBot || p.finished) continue;

    // AI throttle: full throttle unless spinning out
    if (p.spinTimer <= 0) {
      p.throttle = 1;
    } else {
      p.throttle = 0;
    }

    // AI steering: seek center or nearby speed pad/bonus crate
    let targetLateral = 0;
    // Check if speed pad is coming up within 60m
    const upcomingPad = trackDef.speedPadProgresses.find(
      (pad) => pad.progress > p.progress && pad.progress < p.progress + 0.05,
    );
    if (upcomingPad) {
      targetLateral = upcomingPad.lateral;
    }

    if (p.lateralOffset < targetLateral - 0.1) {
      p.steer = 1; // steer right
    } else if (p.lateralOffset > targetLateral + 0.1) {
      p.steer = -1; // steer left
    } else {
      p.steer = 0;
    }

    // AI Weapon usage:
    // Fire rocket if an enemy car is ahead in range
    if (p.rockets > 0) {
      const targetAhead = state.players.find(
        (other) =>
          other.id !== p.id &&
          !other.finished &&
          other.progress > p.progress &&
          other.progress < p.progress + 0.15 &&
          Math.abs(other.lateralOffset - p.lateralOffset) < 0.6,
      );
      if (targetAhead && Math.random() < 0.03) {
        p.rockets--;
        state.rockets.push({
          id: `rkt_${nowMs}_${p.id}`,
          ownerId: p.id,
          colorHex: p.colorHex,
          progress: p.progress + 0.01,
          lateralOffset: p.lateralOffset,
          speed: 340,
          createdAt: nowMs,
        });
        hasChanges = true;
      }
    }

    // Drop oil trap if an enemy car is closely trailing behind
    if (p.traps > 0) {
      const trailingEnemy = state.players.find(
        (other) =>
          other.id !== p.id &&
          !other.finished &&
          other.progress < p.progress &&
          other.progress > p.progress - 0.06 &&
          Math.abs(other.lateralOffset - p.lateralOffset) < 0.4,
      );
      if (trailingEnemy && Math.random() < 0.04) {
        p.traps--;
        state.traps.push({
          id: `trap_${nowMs}_${p.id}`,
          ownerId: p.id,
          colorHex: p.colorHex,
          progress: Math.max(0, p.progress - 0.012),
          lateralOffset: p.lateralOffset,
          active: true,
          createdAt: nowMs,
        });
        hasChanges = true;
      }
    }
  }

  // 3. Player car physics step
  for (const p of state.players) {
    if (p.finished) {
      p.speed = Math.max(0, p.speed - 80 * deltaSec);
      continue;
    }

    // Timers
    if (p.spinTimer > 0) {
      p.spinTimer = Math.max(0, p.spinTimer - deltaSec);
      p.speed = Math.max(20, p.speed - 120 * deltaSec);
    }

    if (p.boostTimer > 0) {
      p.boostTimer = Math.max(0, p.boostTimer - deltaSec);
    }

    // Acceleration & speed limits (calibrated for 2500m-3350m tracks)
    const maxSpeed = p.boostTimer > 0 ? 290 : 220; // km/h
    const accelRate = p.boostTimer > 0 ? 140 : 92; // km/h per second

    if (p.spinTimer <= 0) {
      if (p.throttle > 0) {
        p.speed = Math.min(maxSpeed, p.speed + accelRate * deltaSec);
      } else if (p.throttle < 0) {
        // Brake
        p.speed = Math.max(0, p.speed - 185 * deltaSec);
      } else {
        // Natural rolling friction
        p.speed = Math.max(0, p.speed - 36 * deltaSec);
      }
    }

    // Lateral steering (crisp & smooth)
    const turnSensitivity = Math.min(1.0, 0.25 + p.speed / 55);
    p.lateralOffset += p.steer * 1.15 * turnSensitivity * deltaSec;
    p.lateralOffset = THREE.MathUtils.clamp(p.lateralOffset, -0.92, 0.92);

    p.steerAngle = THREE.MathUtils.damp(p.steerAngle, p.steer * 0.45, 16, deltaSec);

    // Track progression (km/h -> meters/sec -> spline progress)
    const speedMs = (p.speed * 1000) / 3600;
    const progressDelta = (speedMs * deltaSec) / trackLength;
    p.progress += progressDelta;

    // Check speed pad collisions
    for (const pad of trackDef.speedPadProgresses) {
      if (
        Math.abs(p.progress - pad.progress) < 0.01
        && Math.abs(p.lateralOffset - pad.lateral) < 0.42
      ) {
        p.boostTimer = 2.4;
        p.speed = Math.min(295, p.speed + 75);
        state.fxEvents.push({
          id: `fx_boost_${nowMs}_${p.id}`,
          kind: 'boost',
          targetPlayerId: p.id,
          progress: p.progress,
          lateralOffset: p.lateralOffset,
          at: nowMs,
        });
        hasChanges = true;
      }
    }

    // Check bonus crate pickups
    for (const crate of state.bonusCrates) {
      if (!crate.collected && Math.abs(p.progress - crate.progress) < 0.014 && Math.abs(p.lateralOffset - crate.lateralOffset) < 0.45) {
        crate.collected = true;
        crate.respawnAt = nowMs + 6000;
        if (crate.kind === 'rocket') {
          p.rockets = Math.min(3, p.rockets + 1);
        } else if (crate.kind === 'trap') {
          p.traps = Math.min(3, p.traps + 1);
        } else {
          p.boostTimer = 2.8;
          p.speed = Math.min(235, p.speed + 70);
        }
        state.fxEvents.push({
          id: `fx_pickup_${nowMs}_${p.id}`,
          kind: 'crate_pickup',
          targetPlayerId: p.id,
          progress: p.progress,
          lateralOffset: p.lateralOffset,
          at: nowMs,
        });
        hasChanges = true;
      }
    }

    // Check finish line (progress >= 1.0)
    if (p.progress >= 1.0 && !p.finished) {
      p.finished = true;
      p.finishTimeMs = state.raceElapsedMs;
      state.finishOrder.push(p.id);
      if (!state.winnerId) {
        state.winnerId = p.id;
        state.winnerName = p.name;
      }
      hasChanges = true;
    }
  }

  // 4. Update race positions / ranks
  const sortedPlayers = [...state.players].sort((a, b) => {
    if (a.finished && b.finished) {
      return (a.finishTimeMs || 0) - (b.finishTimeMs || 0);
    }
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });

  sortedPlayers.forEach((p, idx) => {
    const original = state.players.find((pl) => pl.id === p.id);
    if (original) original.rank = idx + 1;
  });

  // Check if all players finished or host reached finish line
  if (state.players.every((p) => p.finished)) {
    state.phaseStep = 'finished';
    hasChanges = true;
  }

  // 5. Update rockets
  const survivingRockets: LombaRocket[] = [];
  for (const r of state.rockets) {
    const speedMs = (r.speed * 1000) / 3600;
    r.progress += (speedMs * deltaSec) / trackLength;

    // Check hit against any other car
    let hitTarget: LombaPlayerState | null = null;
    for (const car of state.players) {
      if (car.id !== r.ownerId && !car.finished) {
        if (
          Math.abs(r.progress - car.progress) < 0.015 &&
          Math.abs(r.lateralOffset - car.lateralOffset) < 0.55
        ) {
          hitTarget = car;
          break;
        }
      }
    }

    if (hitTarget) {
      hitTarget.spinTimer = 1.8;
      hitTarget.speed = Math.max(25, hitTarget.speed * 0.35);
      state.fxEvents.push({
        id: `fx_hit_${nowMs}_${hitTarget.id}`,
        kind: 'rocket_hit',
        targetPlayerId: hitTarget.id,
        progress: hitTarget.progress,
        lateralOffset: hitTarget.lateralOffset,
        at: nowMs,
      });
      hasChanges = true;
    } else if (r.progress < 1.05 && nowMs - r.createdAt < 7000) {
      survivingRockets.push(r);
    } else {
      hasChanges = true;
    }
  }
  state.rockets = survivingRockets;

  // 6. Update rear oil traps
  for (const trap of state.traps) {
    if (!trap.active) continue;
    for (const car of state.players) {
      if (
        car.id !== trap.ownerId &&
        !car.finished &&
        Math.abs(car.progress - trap.progress) < 0.012 &&
        Math.abs(car.lateralOffset - trap.lateralOffset) < 0.4
      ) {
        trap.active = false;
        car.spinTimer = 1.4;
        car.speed = Math.max(30, car.speed * 0.45);
        state.fxEvents.push({
          id: `fx_slip_${nowMs}_${car.id}`,
          kind: 'oil_slip',
          targetPlayerId: car.id,
          progress: car.progress,
          lateralOffset: car.lateralOffset,
          at: nowMs,
        });
        hasChanges = true;
      }
    }
  }
  // Prune expired oil traps (older than 25 seconds)
  state.traps = state.traps.filter((t) => t.active && nowMs - t.createdAt < 25000);

  // Clean old FX events (> 2.5s)
  state.fxEvents = state.fxEvents.filter((e) => nowMs - e.at < 2500);

  return { state, hasChanges: true };
}
