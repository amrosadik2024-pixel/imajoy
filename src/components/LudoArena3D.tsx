import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  LUDO_BOARD_TOP_Y,
  type LudoPawn3DHandle,
  boardGridToWorld,
  buildLudoBoard3D,
  createLudoPawn3D,
} from '../three/ludo3d.ts';
import type { LudoClientState, LudoColorId } from '../types/game.ts';
import { getTokenBoardCoord } from '../utils/ludoRules.ts';

interface LudoArena3DProps {
  ludo: LudoClientState;
  myId: string;
  turnPlayerId: string;
  rotateStepTrigger: number;
  onSelectToken: (tokenIndex: number) => void;
}

interface PawnAnimState {
  playerId: string;
  tokenIndex: number;
  color: LudoColorId;
  renderedProgress: number;
  targetProgress: number;
  stepStartTime: number;
  stepFromProgress: number;
  stepToProgress: number;
  retreatActive: boolean;
  retreatStartTime: number;
  retreatDurationMs: number;
  retreatFromX: number;
  retreatFromZ: number;
  retreatFromProg: number;
  retreatBurstFired: boolean;
}

interface CaptureBurst {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  startTime: number;
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => {
          const std = mat as THREE.MeshStandardMaterial;
          std.map?.dispose();
          mat.dispose();
        });
      } else if (m.material) {
        const std = m.material as THREE.MeshStandardMaterial;
        std.map?.dispose();
        m.material.dispose();
      }
    }
  });
}

function detectSoftwareGl(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const rendererStr = String(gl.getParameter(gl.RENDERER) || '').toLowerCase();
    return (
      rendererStr.includes('swiftshader') ||
      rendererStr.includes('llvmpipe') ||
      rendererStr.includes('software')
    );
  } catch {
    return false;
  }
}

const FIXED_TILT_RAD = 0.25; // Clean slight 3D tilt facing straight toward screen

function getCameraDistance(fovDeg: number, width: number, height: number): number {
  const aspect = width / Math.max(height, 1);
  const boardSpan = 16.8;
  const vFovRad = THREE.MathUtils.degToRad(fovDeg);
  const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);
  const distForHeight = boardSpan / 2 / Math.tan(vFovRad / 2);
  const distForWidth = boardSpan / 2 / Math.tan(hFovRad / 2);
  return Math.max(distForHeight, distForWidth) * 1.03;
}

function positionCameraAtAzimuth(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls | null,
  azimuthRad: number,
  dist: number,
): void {
  const horiz = dist * Math.sin(FIXED_TILT_RAD);
  const y = dist * Math.cos(FIXED_TILT_RAD);
  camera.position.set(
    horiz * Math.sin(azimuthRad),
    y,
    horiz * Math.cos(azimuthRad),
  );
  if (controls) {
    controls.target.set(0, 0.15, 0);
    controls.minDistance = dist;
    controls.maxDistance = dist;
    controls.update();
  } else {
    camera.lookAt(0, 0.15, 0);
  }
}

const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _stackOffsets = [
  { dx: -0.19, dz: -0.19 },
  { dx: 0.19, dz: -0.19 },
  { dx: -0.19, dz: 0.19 },
  { dx: 0.19, dz: 0.19 },
  { dx: 0, dz: -0.22 },
  { dx: 0, dz: 0.22 },
];

export function LudoArena3D({
  ludo,
  myId,
  turnPlayerId,
  rotateStepTrigger,
  onSelectToken,
}: LudoArena3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ludoRef = useRef(ludo);
  ludoRef.current = ludo;
  const myIdRef = useRef(myId);
  myIdRef.current = myId;
  const turnPlayerIdRef = useRef(turnPlayerId);
  turnPlayerIdRef.current = turnPlayerId;
  const onSelectTokenRef = useRef(onSelectToken);
  onSelectTokenRef.current = onSelectToken;

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const distRef = useRef<number>(20);

  // Local-only 90-degree step spin when user taps the Rotate button
  useEffect(() => {
    if (rotateStepTrigger === 0) return;
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    const nextAzimuth = controls.getAzimuthalAngle() + Math.PI / 2;
    positionCameraAtAzimuth(camera, controls, nextAzimuth, distRef.current);
  }, [rotateStepTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F4F7F9');

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 140);
    cameraRef.current = camera;
    const initDist = getCameraDistance(36, width, height);
    distRef.current = initDist;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Use NoToneMapping + disable shadows so board brightness never darkens or flickers during moves!
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envTarget.texture;
    envScene.dispose();

    // Calm, comfortable, balanced 360-degree studio lighting (zero glare, zero flicker)
    const ambientLight = new THREE.AmbientLight('#FFFFFF', 0.55);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight('#F8FAFC', '#CBD5E1', 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 0.48);
    keyLight.position.set(8, 22, 10);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#F8FAFC', 0.32);
    fillLight.position.set(-10, 18, -10);
    scene.add(fillLight);

    // Local-only horizontal spin around Y axis (no tilt up/down, no zoom, no pan)
    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = FIXED_TILT_RAD;
    controls.maxPolarAngle = FIXED_TILT_RAD;
    controls.rotateSpeed = 0.75;
    positionCameraAtAzimuth(camera, controls, 0, initDist);

    // 3D Ludo Board
    const boardGroup = buildLudoBoard3D();
    scene.add(boardGroup);

    // 3D Pawns Map & Capture Shockwave Pool
    const pawnHandles = new Map<string, LudoPawn3DHandle>();
    const animStates = new Map<string, PawnAnimState>();
    const hitMeshes: THREE.Object3D[] = [];

    const burstGeo = new THREE.RingGeometry(0.2, 0.42, 28);
    const burstPool: CaptureBurst[] = Array.from({ length: 4 }, () => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(burstGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = LUDO_BOARD_TOP_Y + 0.04;
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, mat, active: false, startTime: 0 };
    });

    const triggerCaptureBurst = (x: number, z: number, startTime: number) => {
      const slot =
        burstPool.find((b) => !b.active) ||
        burstPool.reduce((oldest, cur) =>
          cur.startTime < oldest.startTime ? cur : oldest,
        );
      slot.active = true;
      slot.startTime = startTime;
      slot.mesh.position.set(x, LUDO_BOARD_TOP_Y + 0.04, z);
      slot.mesh.scale.set(0.6, 0.6, 1);
      slot.mat.opacity = 0.85;
      slot.mesh.visible = true;
    };

    const HOP_MS = 140;

    const syncPawns = () => {
      const curr = ludoRef.current;
      const now = performance.now();

      // Collect any forward-moving pawns in this update so captured pawns wait for exact impact
      const attackerLandings: Array<{
        row: number;
        col: number;
        arrivalTime: number;
      }> = [];
      for (const pl of curr.players) {
        for (const tok of pl.tokens) {
          const key = `${pl.id}:${tok.tokenIndex}`;
          const st = animStates.get(key);
          if (st && tok.progress > st.targetProgress && tok.progress >= 0) {
            const currentBase =
              st.stepFromProgress !== st.stepToProgress
                ? st.stepToProgress
                : Math.max(0, Math.round(st.renderedProgress));
            const currentStepRem =
              st.stepFromProgress !== st.stepToProgress
                ? Math.max(0, HOP_MS - (now - st.stepStartTime))
                : 0;
            const remainingSteps = Math.max(0, tok.progress - currentBase);
            const arrivalTime = now + currentStepRem + remainingSteps * HOP_MS;
            const landCoord = getTokenBoardCoord(
              pl.color,
              tok.progress,
              tok.tokenIndex,
            );
            attackerLandings.push({
              row: landCoord.row,
              col: landCoord.col,
              arrivalTime,
            });
          }
        }
      }

      for (const pl of curr.players) {
        for (const tok of pl.tokens) {
          const key = `${pl.id}:${tok.tokenIndex}`;
          if (!pawnHandles.has(key)) {
            const handle = createLudoPawn3D(
              pl.color,
              tok.id,
              pl.id,
              tok.tokenIndex,
            );
            pawnHandles.set(key, handle);
            hitMeshes.push(handle.hitMesh);
            scene.add(handle.group);

            const coord = getTokenBoardCoord(pl.color, tok.progress, tok.tokenIndex);
            const p = boardGridToWorld(coord.row, coord.col);
            handle.group.position.set(
              p.x,
              tok.progress < 0 ? 0.3 : LUDO_BOARD_TOP_Y,
              p.z,
            );
            animStates.set(key, {
              playerId: pl.id,
              tokenIndex: tok.tokenIndex,
              color: pl.color,
              renderedProgress: tok.progress,
              targetProgress: tok.progress,
              stepStartTime: now,
              stepFromProgress: tok.progress,
              stepToProgress: tok.progress,
              retreatActive: false,
              retreatStartTime: 0,
              retreatDurationMs: 650,
              retreatFromX: p.x,
              retreatFromZ: p.z,
              retreatFromProg: tok.progress,
              retreatBurstFired: false,
            });
          } else {
            const st = animStates.get(key)!;
            const handle = pawnHandles.get(key)!;
            if (st.targetProgress !== tok.progress) {
              if (tok.progress === -1 && st.targetProgress >= 0) {
                const isCapture =
                  curr.lastAction !== null && curr.lastAction.type === 'move';
                if (isCapture) {
                  const fromProg = Math.max(0, Math.round(st.targetProgress));
                  const fromCoord = getTokenBoardCoord(
                    st.color,
                    fromProg,
                    st.tokenIndex,
                  );
                  const fromWorld = boardGridToWorld(
                    fromCoord.row,
                    fromCoord.col,
                  );
                  const homeCoord = getTokenBoardCoord(
                    st.color,
                    -1,
                    st.tokenIndex,
                  );
                  const homeWorld = boardGridToWorld(
                    homeCoord.row,
                    homeCoord.col,
                  );
                  const distWorld = Math.hypot(
                    homeWorld.x - fromWorld.x,
                    homeWorld.z - fromWorld.z,
                  );

                  // Sync launch with the attacking pawn arriving on this exact tile
                  const matchingAttacker = attackerLandings.find(
                    (a) =>
                      Math.abs(a.row - fromCoord.row) < 0.25 &&
                      Math.abs(a.col - fromCoord.col) < 0.25,
                  );
                  const impactTime = matchingAttacker
                    ? Math.min(now + 900, Math.max(now + 60, matchingAttacker.arrivalTime))
                    : now + 120;

                  st.targetProgress = -1;
                  st.renderedProgress = fromProg;
                  st.stepFromProgress = fromProg;
                  st.stepToProgress = fromProg;
                  st.retreatActive = true;
                  st.retreatStartTime = impactTime;
                  st.retreatDurationMs = Math.round(
                    Math.min(780, Math.max(540, 440 + distWorld * 22)),
                  );
                  st.retreatFromX = fromWorld.x;
                  st.retreatFromZ = fromWorld.z;
                  st.retreatFromProg = fromProg;
                  st.retreatBurstFired = false;
                } else {
                  st.retreatActive = false;
                  st.renderedProgress = -1;
                  st.targetProgress = -1;
                  st.stepFromProgress = -1;
                  st.stepToProgress = -1;
                  handle.group.rotation.set(0, 0, 0);
                }
              } else if (st.retreatActive && tok.progress >= 0) {
                st.retreatActive = false;
                st.renderedProgress = -1;
                st.targetProgress = tok.progress;
                st.stepFromProgress = -1;
                st.stepToProgress = 0;
                st.stepStartTime = now;
                handle.group.rotation.set(0, 0, 0);
              } else if (tok.progress < st.renderedProgress) {
                st.retreatActive = false;
                st.renderedProgress = tok.progress;
                st.targetProgress = tok.progress;
                st.stepFromProgress = tok.progress;
                st.stepToProgress = tok.progress;
                handle.group.rotation.set(0, 0, 0);
              } else {
                st.retreatActive = false;
                handle.group.rotation.set(0, 0, 0);
                st.targetProgress = tok.progress;
                if (st.stepFromProgress === st.stepToProgress) {
                  st.stepStartTime = now;
                  if (st.renderedProgress < 0) {
                    st.stepFromProgress = -1;
                    st.stepToProgress = 0;
                  } else {
                    st.stepFromProgress = Math.floor(st.renderedProgress);
                    st.stepToProgress = Math.min(
                      st.targetProgress,
                      st.stepFromProgress + 1,
                    );
                  }
                }
              }
            }
          }
        }
      }
    };

    syncPawns();

    const findHitMovableToken = (clientX: number, clientY: number): number | null => {
      const curr = ludoRef.current;
      if (
        curr.phaseStep !== 'move' ||
        turnPlayerIdRef.current !== myIdRef.current
      ) {
        return null;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(hitMeshes, false);
      for (const hit of hits) {
        const { playerId, tokenIndex } = hit.object.userData as {
          playerId?: string;
          tokenIndex?: number;
        };
        if (
          playerId === myIdRef.current &&
          typeof tokenIndex === 'number' &&
          curr.movableTokenIndices.includes(tokenIndex)
        ) {
          return tokenIndex;
        }
      }
      return null;
    };

    let pointerDownPos = { x: 0, y: 0 };
    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hitTok = findHitMovableToken(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hitTok !== null ? 'pointer' : 'grab';
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y,
      );
      if (dist > 9) return; // Was horizontal board turn drag
      const hitTok = findHitMovableToken(e.clientX, e.clientY);
      if (hitTok !== null) {
        onSelectTokenRef.current(hitTok);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        const curAz = controls.getAzimuthalAngle();
        camera.aspect = w / h;
        const nextDist = getCameraDistance(36, w, h);
        distRef.current = nextDist;
        positionCameraAtAzimuth(camera, controls, curAz, nextDist);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let pacingTimer: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;

    const renderFrame = () => {
      if (disposed) return;
      syncPawns();

      const now = performance.now();
      const curr = ludoRef.current;
      const isMyMovePhase =
        curr.phaseStep === 'move' && turnPlayerIdRef.current === myIdRef.current;
      const movableSet = new Set(
        isMyMovePhase ? curr.movableTokenIndices : [],
      );

      const cellOccupants = new Map<string, string[]>();
      for (const [key, st] of animStates.entries()) {
        const handle = pawnHandles.get(key)!;

        if (st.retreatActive) {
          if (now < st.retreatStartTime) {
            // Stand on capture square until attacker lands (tiny anticipation tremor in final 120ms)
            const timeToHit = st.retreatStartTime - now;
            const shake =
              timeToHit < 120 ? Math.sin(now * 0.055) * 0.035 : 0;
            handle.group.position.set(
              st.retreatFromX + shake,
              LUDO_BOARD_TOP_Y,
              st.retreatFromZ,
            );
            handle.group.rotation.set(0, 0, 0);
            handle.group.scale.setScalar(1);
          } else {
            if (!st.retreatBurstFired) {
              st.retreatBurstFired = true;
              triggerCaptureBurst(st.retreatFromX, st.retreatFromZ, now);
            }
            const u = Math.min(
              1,
              (now - st.retreatStartTime) / st.retreatDurationMs,
            );
            const homeCoord = getTokenBoardCoord(st.color, -1, st.tokenIndex);
            const homeWorld = boardGridToWorld(homeCoord.row, homeCoord.col);

            if (u >= 1) {
              st.retreatActive = false;
              st.renderedProgress = -1;
              st.targetProgress = -1;
              st.stepFromProgress = -1;
              st.stepToProgress = -1;
              handle.group.rotation.set(0, 0, 0);
              handle.group.scale.setScalar(1);
              handle.group.position.set(homeWorld.x, 0.3, homeWorld.z);
            } else {
              const ease =
                u < 0.5
                  ? 4 * u * u * u
                  : 1 - Math.pow(-2 * u + 2, 3) / 2;
              const baseY =
                LUDO_BOARD_TOP_Y + (0.3 - LUDO_BOARD_TOP_Y) * ease;
              const arcHeight =
                u <= 0.85
                  ? Math.sin((u / 0.85) * Math.PI) * 2.15
                  : Math.sin(((u - 0.85) / 0.15) * Math.PI) * 0.22;

              handle.group.position.set(
                st.retreatFromX + (homeWorld.x - st.retreatFromX) * ease,
                baseY + arcHeight,
                st.retreatFromZ + (homeWorld.z - st.retreatFromZ) * ease,
              );

              if (u <= 0.88) {
                const spinU = u / 0.88;
                handle.group.rotation.set(
                  Math.sin(spinU * Math.PI * 2) * 0.2,
                  spinU * Math.PI * 4,
                  Math.sin(spinU * Math.PI) * 0.32,
                );
              } else {
                handle.group.rotation.set(0, 0, 0);
              }
              handle.group.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.12);
            }
          }
          continue;
        }

        let hopArc = 0;
        if (st.stepFromProgress !== st.stepToProgress) {
          const t = Math.min(1, (now - st.stepStartTime) / HOP_MS);
          const smooth = t * (2 - t);
          hopArc = Math.sin(t * Math.PI) * 0.42;
          if (st.stepFromProgress < 0 && st.stepToProgress === 0) {
            st.renderedProgress = -1 + smooth;
          } else {
            st.renderedProgress =
              st.stepFromProgress +
              (st.stepToProgress - st.stepFromProgress) * smooth;
          }

          if (t >= 1) {
            st.renderedProgress = st.stepToProgress;
            if (st.renderedProgress < st.targetProgress) {
              st.stepFromProgress = st.renderedProgress;
              st.stepToProgress = Math.min(
                st.targetProgress,
                st.stepFromProgress + 1,
              );
              st.stepStartTime = now;
            } else {
              st.stepFromProgress = st.renderedProgress;
              st.stepToProgress = st.renderedProgress;
            }
          }
        }

        const discreteProg =
          st.stepFromProgress === st.stepToProgress
            ? Math.round(st.renderedProgress)
            : -99;
        if (discreteProg >= 0) {
          const coord = getTokenBoardCoord(
            st.color,
            discreteProg,
            st.tokenIndex,
          );
          const cellKey = `${coord.row.toFixed(1)},${coord.col.toFixed(1)}`;
          const arr = cellOccupants.get(cellKey);
          if (arr) arr.push(key);
          else cellOccupants.set(cellKey, [key]);
        }

        if (
          st.stepFromProgress !== st.stepToProgress &&
          st.stepFromProgress >= 0
        ) {
          const a = getTokenBoardCoord(
            st.color,
            st.stepFromProgress,
            st.tokenIndex,
          );
          const b = getTokenBoardCoord(
            st.color,
            st.stepToProgress,
            st.tokenIndex,
          );
          const frac = Math.min(1, (now - st.stepStartTime) / HOP_MS);
          const wa = boardGridToWorld(a.row, a.col);
          const wb = boardGridToWorld(b.row, b.col);
          handle.group.position.set(
            wa.x + (wb.x - wa.x) * frac,
            LUDO_BOARD_TOP_Y + hopArc,
            wa.z + (wb.z - wa.z) * frac,
          );
        } else if (st.stepFromProgress < 0 && st.stepToProgress === 0) {
          const a = getTokenBoardCoord(st.color, -1, st.tokenIndex);
          const b = getTokenBoardCoord(st.color, 0, st.tokenIndex);
          const frac = Math.min(1, (now - st.stepStartTime) / HOP_MS);
          const wa = boardGridToWorld(a.row, a.col);
          const wb = boardGridToWorld(b.row, b.col);
          handle.group.position.set(
            wa.x + (wb.x - wa.x) * frac,
            LUDO_BOARD_TOP_Y + Math.sin(frac * Math.PI) * 0.65,
            wa.z + (wb.z - wa.z) * frac,
          );
        }
      }

      for (const [key, st] of animStates.entries()) {
        const handle = pawnHandles.get(key)!;
        if (st.retreatActive) {
          handle.ring.visible = false;
          continue;
        }
        const isMovable =
          st.playerId === myIdRef.current && movableSet.has(st.tokenIndex);

        if (st.stepFromProgress === st.stepToProgress) {
          const prog = Math.round(st.renderedProgress);
          const coord = getTokenBoardCoord(st.color, prog, st.tokenIndex);
          const world = boardGridToWorld(coord.row, coord.col);
          let ox = 0;
          let oz = 0;
          let scale = 1;

          if (prog >= 0) {
            const cellKey = `${coord.row.toFixed(1)},${coord.col.toFixed(1)}`;
            const occ = cellOccupants.get(cellKey);
            if (occ && occ.length > 1) {
              const idxInCell = occ.indexOf(key);
              const off = _stackOffsets[idxInCell % _stackOffsets.length];
              ox = off.dx;
              oz = off.dz;
              scale = 0.85;
            }
          }

          const baseY = prog < 0 ? 0.3 : LUDO_BOARD_TOP_Y;
          const bob = isMovable
            ? Math.abs(Math.sin(now * 0.0065 + st.tokenIndex * 0.7)) * 0.16
            : 0;
          handle.group.position.set(world.x + ox, baseY + bob, world.z + oz);
          handle.group.rotation.set(0, 0, 0);
          handle.group.scale.setScalar(isMovable ? scale * 1.16 : scale);
        }

        handle.ring.visible = isMovable;
        if (isMovable) {
          const pulse = 1 + Math.sin(now * 0.008) * 0.16;
          handle.ring.scale.set(pulse, pulse, 1);
        }
      }

      // Animate active capture impact burst rings
      for (const burst of burstPool) {
        if (!burst.active) continue;
        const bu = (now - burst.startTime) / 360;
        if (bu >= 1) {
          burst.active = false;
          burst.mesh.visible = false;
          continue;
        }
        const easeOut = 1 - Math.pow(1 - bu, 3);
        const s = 0.6 + easeOut * 1.9;
        burst.mesh.scale.set(s, s, 1);
        burst.mat.opacity = 0.85 * (1 - bu);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        pacingTimer = setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(renderFrame);
        }, 16);
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (pacingTimer) clearTimeout(pacingTimer);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      disposeObject3D(boardGroup);
      burstGeo.dispose();
      for (const burst of burstPool) {
        burst.mat.dispose();
      }
      for (const h of pawnHandles.values()) {
        disposeObject3D(h.group);
      }
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing" />;
}
