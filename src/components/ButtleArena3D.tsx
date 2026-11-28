import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Translations } from '../i18n/translations.ts';
import {
  TILE_SIZE,
  TILE_TOP_Y,
  createArrow3D,
  createBevelTileGeometry,
  createCornerCastle3D,
  createFortification3D,
  createLandmine3D,
  createSoldier3D,
  getBoardFrameSize,
  tileToWorldX,
  tileToWorldZ,
} from '../three/buttle3d.ts';
import type {
  ButtleClientState,
  ButtlePlayerState,
  ButtleTileState,
  ButtleTrapKind,
  MatchPhase,
} from '../types/game.ts';
import { BUTTLE_CONFIG } from '../utils/buttleConfig.ts';
import { getTileAt, isOrthogonalNeighbor } from '../utils/buttleMap.ts';
import { soundEngine } from '../utils/sound.ts';

interface ButtleArena3DProps {
  buttle: ButtleClientState;
  phase: MatchPhase;
  myId: string;
  placeMode: ButtleTrapKind | null;
  resetCameraTrigger: number;
  onDispatchPath: (path: Array<{ row: number; col: number }>) => void;
  onPlaceDefenseTile: (row: number, col: number) => void;
  onLongPressCastle: () => void;
  onShortTapMyCastle: () => void;
  t: Translations;
}

interface ProjectedOverlayData {
  castles: Array<{
    id: string;
    x: number;
    y: number;
    soldiers: number;
    capacity: number;
    level: number;
    colorHex: string;
  }>;
  inspectedGarrison: {
    key: string;
    x: number;
    y: number;
    label: string;
    colorHex: string;
  } | null;
  armies: Array<{
    id: string;
    x: number;
    y: number;
    count: number;
    colorHex: string;
    fighting: boolean;
  }>;
  clashes: Array<{
    key: string;
    x: number;
    y: number;
    text: string;
    variant: 'clash' | 'boom' | 'fort';
  }>;
}

const _projVec = new THREE.Vector3();
const _neutralColor = new THREE.Color('#F8FAFC');
const _chokeColor = new THREE.Color('#F1F5F9');
const _burnTileColor = new THREE.Color('#451A03');
const _dirVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _pLast = new THREE.Vector3();
const _pPrev = new THREE.Vector3();
const _tipOffset = new THREE.Vector3(0, 0.06, 0);

const LONG_PRESS_MS = 550;

function getDefaultCamPose(gridSize: number): {
  pos: THREE.Vector3;
  target: THREE.Vector3;
} {
  if (gridSize <= 6) {
    return {
      pos: new THREE.Vector3(0, 12.2, 6.2),
      target: new THREE.Vector3(0, 0.2, 0.1),
    };
  }
  if (gridSize === 7) {
    return {
      pos: new THREE.Vector3(0, 13.9, 7.0),
      target: new THREE.Vector3(0, 0.2, 0.1),
    };
  }
  return {
    pos: new THREE.Vector3(0, 15.6, 7.8),
    target: new THREE.Vector3(0, 0.2, 0.1),
  };
}

function samplePathPosition(
  path: Array<{ row: number; col: number }>,
  stepPos: number,
  gridSize: number,
): { x: number; z: number; yaw: number } {
  if (path.length === 0) return { x: 0, z: 0, yaw: 0 };
  if (path.length === 1) {
    return {
      x: tileToWorldX(path[0].col, gridSize),
      z: tileToWorldZ(path[0].row, gridSize),
      yaw: 0,
    };
  }
  const clamped = Math.max(0, Math.min(path.length - 1, stepPos));
  const idx = Math.min(path.length - 2, Math.floor(clamped));
  const frac = clamped - idx;
  const a = path[idx];
  const b = path[idx + 1];
  const ax = tileToWorldX(a.col, gridSize);
  const az = tileToWorldZ(a.row, gridSize);
  const bx = tileToWorldX(b.col, gridSize);
  const bz = tileToWorldZ(b.row, gridSize);
  const x = ax + (bx - ax) * frac;
  const z = az + (bz - az) * frac;
  const yaw = Math.atan2(bx - ax, bz - az);
  return { x, z, yaw };
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => mat.dispose());
      } else {
        m.material?.dispose();
      }
    }
  });
}

function computeValidNextKeys(
  buttle: ButtleClientState,
  myPlayer: ButtlePlayerState | undefined,
  myId: string,
  path: Array<{ row: number; col: number }>,
): Set<string> {
  const keys = new Set<string>();
  if (!myPlayer || !myPlayer.alive || path.length === 0) return keys;
  const visited = new Set(path.map((p) => `${p.row},${p.col}`));
  const head = path[path.length - 1];
  const headTile = getTileAt(buttle.tiles, head.row, head.col);
  if (!headTile) return keys;

  if (path.length > 1 && headTile.type === 'castle' && headTile.ownerId !== myId) {
    return keys;
  }

  if (path.length === 1 && headTile.type === 'castle') {
    keys.add(`${myPlayer.gateRow},${myPlayer.gateCol}`);
    return keys;
  }

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of dirs) {
    const nr = head.row + dr;
    const nc = head.col + dc;
    const key = `${nr},${nc}`;
    if (visited.has(key)) continue;
    const nt = getTileAt(buttle.tiles, nr, nc);
    if (!nt || nt.type === 'blocked') continue;
    keys.add(key);
  }
  return keys;
}

export function ButtleArena3D({
  buttle,
  phase,
  myId,
  placeMode,
  resetCameraTrigger,
  onDispatchPath,
  onPlaceDefenseTile,
  onLongPressCastle,
  onShortTapMyCastle,
  t,
}: ButtleArena3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gridSize = buttle.gridSize || 6;

  const [overlays, setOverlays] = useState<ProjectedOverlayData>({
    castles: [],
    inspectedGarrison: null,
    armies: [],
    clashes: [],
  });
  const [holdRing, setHoldRing] = useState<{
    x: number;
    y: number;
    progress: number;
  } | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const inspectedTileRef = useRef<{
    row: number;
    col: number;
    expiresAt: number;
  } | null>(null);

  const stateRef = useRef({
    buttle,
    phase,
    myId,
    placeMode,
    onDispatchPath,
    onPlaceDefenseTile,
    onLongPressCastle,
    onShortTapMyCastle,
  });
  stateRef.current = {
    buttle,
    phase,
    myId,
    placeMode,
    onDispatchPath,
    onPlaceDefenseTile,
    onLongPressCastle,
    onShortTapMyCastle,
  };

  const resetCamFlagRef = useRef(0);
  const triggerEmpowerPulseRef = useRef(false);

  useEffect(() => {
    if (resetCameraTrigger > 0) {
      resetCamFlagRef.current = 1;
    }
  }, [resetCameraTrigger]);

  const sceneSyncRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    sceneSyncRef.current?.();
  }, [buttle, myId, placeMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const currentGridSize = stateRef.current.buttle.gridSize || 6;
    const { pos: defaultCamPos, target: defaultCamTarget } =
      getDefaultCamPose(currentGridSize);

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);
    scene.fog = new THREE.Fog(0xffffff, 36, 68);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0xdbeafe, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffcf2, 1.95);
    keyLight.position.set(8, 18, 10);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 42;
      keyLight.shadow.camera.left = -9;
      keyLight.shadow.camera.right = 9;
      keyLight.shadow.camera.top = 9;
      keyLight.shadow.camera.bottom = -9;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.72);
    rimLight.position.set(-10, 9, -11);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.4, 96);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, canvas);
    controls.target.copy(defaultCamTarget);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    // Wide zoom-in & zoom-out range as requested
    controls.minDistance = 4.2;
    controls.maxDistance = 38;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI / 2.22;
    controls.update();

    const floorPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(96, 96),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.y = -0.22;
    floorPlane.receiveShadow = true;
    scene.add(floorPlane);

    const frameSize = getBoardFrameSize(currentGridSize);
    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(frameSize, 0.24, frameSize),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.55,
        metalness: 0.08,
      }),
    );
    boardFrame.position.y = -0.1;
    boardFrame.receiveShadow = true;
    boardFrame.castShadow = true;
    scene.add(boardFrame);

    const tileGeo = createBevelTileGeometry(TILE_SIZE, 0.18);
    const ringGeo = new THREE.RingGeometry(0.42, 0.54, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const chokeRingGeo = new THREE.RingGeometry(0.18, 0.28, 24);
    chokeRingGeo.rotateX(-Math.PI / 2);

    const normalHitGeo = new THREE.BoxGeometry(TILE_SIZE + 0.1, 0.36, TILE_SIZE + 0.1);
    const castleHitGeo = new THREE.BoxGeometry(TILE_SIZE + 0.1, 2.3, TILE_SIZE + 0.1);
    const invisibleHitMat = new THREE.MeshBasicMaterial({ visible: false });

    interface TileVisual {
      row: number;
      col: number;
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      targetColor: THREE.Color;
      targetY: number;
      highlightRing: THREE.Mesh;
      highlightMat: THREE.MeshBasicMaterial;
      chokeRing: THREE.Mesh | null;
      hitMesh: THREE.Mesh;
    }

    const tileVisuals: TileVisual[] = [];
    const pickMeshes: THREE.Object3D[] = [];

    for (const tile of stateRef.current.buttle.tiles) {
      const wx = tileToWorldX(tile.col, currentGridSize);
      const wz = tileToWorldZ(tile.row, currentGridSize);

      const mat = new THREE.MeshStandardMaterial({
        color: tile.type === 'chokepoint' ? 0xf1f5f9 : 0xf8fafc,
        roughness: 0.36,
        metalness: 0.06,
      });
      const mesh = new THREE.Mesh(tileGeo, mat);
      mesh.position.set(wx, 0, wz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);

      const highlightMat = new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.92,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const highlightRing = new THREE.Mesh(ringGeo, highlightMat);
      highlightRing.position.set(wx, TILE_TOP_Y + 0.025, wz);
      highlightRing.visible = false;
      scene.add(highlightRing);

      let chokeRing: THREE.Mesh | null = null;
      if (tile.type === 'chokepoint') {
        chokeRing = new THREE.Mesh(
          chokeRingGeo,
          new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.45,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          }),
        );
        chokeRing.position.set(wx, TILE_TOP_Y + 0.018, wz);
        scene.add(chokeRing);
      }

      const maxIdx = currentGridSize - 1;
      const isCorner =
        (tile.row === 0 || tile.row === maxIdx) &&
        (tile.col === 0 || tile.col === maxIdx);
      const hitMesh = new THREE.Mesh(
        isCorner ? castleHitGeo : normalHitGeo,
        invisibleHitMat,
      );
      hitMesh.position.set(wx, isCorner ? 1.15 : 0.18, wz);
      hitMesh.userData = { row: tile.row, col: tile.col };
      scene.add(hitMesh);
      pickMeshes.push(hitMesh);

      tileVisuals.push({
        row: tile.row,
        col: tile.col,
        mesh,
        mat,
        targetColor: new THREE.Color(0xf8fafc),
        targetY: 0,
        highlightRing,
        highlightMat,
        chokeRing,
        hitMesh,
      });
    }

    const castleGroupMap = new Map<
      string,
      { sig: string; charred: boolean; group: THREE.Group }
    >();

    const empowerWaveGeo = new THREE.RingGeometry(0.6, 0.85, 32);
    empowerWaveGeo.rotateX(-Math.PI / 2);
    const empowerWaveMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const empowerWaveMesh = new THREE.Mesh(empowerWaveGeo, empowerWaveMat);
    empowerWaveMesh.visible = false;
    scene.add(empowerWaveMesh);
    let empowerWaveLife = 0;

    // Fire & Smoke Particle Pool (reused 3D shapes with zero per-frame allocations)
    const fireParticleGeo = new THREE.OctahedronGeometry(0.24, 0);
    const smokeParticleGeo = new THREE.SphereGeometry(0.26, 8, 6);
    const sparkParticleGeo = new THREE.OctahedronGeometry(0.085, 0);
    const particleGroup = new THREE.Group();
    scene.add(particleGroup);

    type FxKind = 'fire' | 'smoke' | 'spark';
    interface FxParticle {
      active: boolean;
      kind: FxKind;
      age: number;
      maxAge: number;
      vx: number;
      vy: number;
      vz: number;
      baseScale: number;
      startOpacity: number;
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
    }

    const fxPool: FxParticle[] = [];
    const POOL_COUNTS: Array<{ kind: FxKind; count: number }> = [
      { kind: 'fire', count: 44 },
      { kind: 'smoke', count: 48 },
      { kind: 'spark', count: 32 },
    ];
    for (const { kind, count } of POOL_COUNTS) {
      const geo =
        kind === 'fire'
          ? fireParticleGeo
          : kind === 'smoke'
            ? smokeParticleGeo
            : sparkParticleGeo;
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: kind === 'smoke' ? 0x334155 : kind === 'fire' ? 0xf97316 : 0xfacc15,
          transparent: true,
          opacity: 0,
          depthWrite: kind !== 'smoke',
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.visible = false;
        particleGroup.add(mesh);
        fxPool.push({
          active: false,
          kind,
          age: 0,
          maxAge: 1,
          vx: 0,
          vy: 1,
          vz: 0,
          baseScale: 1,
          startOpacity: 0.9,
          mesh,
          mat,
        });
      }
    }

    const spawnFxParticle = (
      kind: FxKind,
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      maxAge: number,
      baseScale: number,
      colorHex: number,
      startOpacity = 0.92,
    ) => {
      for (let i = 0; i < fxPool.length; i++) {
        const p = fxPool[i];
        if (!p.active && p.kind === kind) {
          p.active = true;
          p.age = 0;
          p.maxAge = maxAge;
          p.vx = vx;
          p.vy = vy;
          p.vz = vz;
          p.baseScale = baseScale;
          p.startOpacity = startOpacity;
          p.mat.color.setHex(colorHex);
          p.mat.opacity = startOpacity;
          p.mesh.position.set(x, y, z);
          p.mesh.scale.setScalar(baseScale);
          p.mesh.visible = true;
          return;
        }
      }
    };

    const emitBattleBlaze = (wx: number, wz: number, isCastleBurn: boolean) => {
      const spread = isCastleBurn ? 0.56 : 0.3;
      const fireScale = isCastleBurn ? 1.45 : 0.88;
      const smokeScale = isCastleBurn ? 1.65 : 0.95;

      // Fire tongues
      const fireColors = [0xff4500, 0xf97316, 0xfbbf24, 0xef4444];
      const fireCount = isCastleBurn ? 3 : 2;
      for (let i = 0; i < fireCount; i++) {
        const col = fireColors[Math.floor(Math.random() * fireColors.length)];
        spawnFxParticle(
          'fire',
          wx + (Math.random() - 0.5) * spread * 2,
          TILE_TOP_Y + (isCastleBurn ? 0.45 + Math.random() * 0.9 : 0.16),
          wz + (Math.random() - 0.5) * spread * 2,
          (Math.random() - 0.5) * 0.35,
          (isCastleBurn ? 1.85 : 1.25) + Math.random() * 0.9,
          (Math.random() - 0.5) * 0.35,
          isCastleBurn ? 0.65 + Math.random() * 0.35 : 0.45 + Math.random() * 0.25,
          fireScale * (0.75 + Math.random() * 0.6),
          col,
          0.92,
        );
      }

      // Billowing rising dark smoke
      const smokeColors = [0x1e293b, 0x334155, 0x475569];
      const smokeCount = isCastleBurn ? 2 : 1;
      for (let i = 0; i < smokeCount; i++) {
        const scol = smokeColors[Math.floor(Math.random() * smokeColors.length)];
        spawnFxParticle(
          'smoke',
          wx + (Math.random() - 0.5) * spread * 1.6,
          TILE_TOP_Y + (isCastleBurn ? 1.2 + Math.random() * 0.6 : 0.42),
          wz + (Math.random() - 0.5) * spread * 1.6,
          (Math.random() - 0.5) * 0.42,
          (isCastleBurn ? 1.55 : 1.05) + Math.random() * 0.65,
          (Math.random() - 0.5) * 0.42,
          isCastleBurn ? 1.25 + Math.random() * 0.5 : 0.95 + Math.random() * 0.35,
          smokeScale * (0.75 + Math.random() * 0.45),
          scol,
          isCastleBurn ? 0.68 : 0.52,
        );
      }

      // Battle sparks
      if (Math.random() < (isCastleBurn ? 0.9 : 0.7)) {
        spawnFxParticle(
          'spark',
          wx + (Math.random() - 0.5) * spread,
          TILE_TOP_Y + (isCastleBurn ? 0.8 : 0.34),
          wz + (Math.random() - 0.5) * spread,
          (Math.random() - 0.5) * 2.2,
          1.8 + Math.random() * 1.6,
          (Math.random() - 0.5) * 2.2,
          0.4 + Math.random() * 0.25,
          isCastleBurn ? 1.2 : 0.85,
          0xfde047,
          1,
        );
      }
    };

    const trapsGroup = new THREE.Group();
    const trapVisualMap = new Map<
      string,
      { sig: string; kind: ButtleTrapKind; mesh: THREE.Group }
    >();
    scene.add(trapsGroup);

    // Shockwave blast ring pool for Landmine detonations
    const blastRingGeo = new THREE.RingGeometry(0.16, 0.34, 28);
    blastRingGeo.rotateX(-Math.PI / 2);
    interface ActiveBlastWave {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      age: number;
      maxAge: number;
    }
    const activeBlastWaves: ActiveBlastWave[] = [];
    const triggerLandmineBoomFx = (wx: number, wz: number) => {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xff4500,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(blastRingGeo, mat);
      ring.position.set(wx, TILE_TOP_Y + 0.08, wz);
      scene.add(ring);
      activeBlastWaves.push({ mesh: ring, mat, age: 0, maxAge: 0.55 });

      const fireColors = [0xff4500, 0xf97316, 0xfacc15, 0xef4444];
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 0.7 + Math.random() * 1.4;
        spawnFxParticle(
          'fire',
          wx + (Math.random() - 0.5) * 0.25,
          TILE_TOP_Y + 0.14,
          wz + (Math.random() - 0.5) * 0.25,
          Math.cos(ang) * spd,
          2.1 + Math.random() * 1.5,
          Math.sin(ang) * spd,
          0.42 + Math.random() * 0.28,
          1.15 + Math.random() * 0.55,
          fireColors[i % fireColors.length],
          0.95,
        );
      }
      for (let i = 0; i < 10; i++) {
        spawnFxParticle(
          'smoke',
          wx + (Math.random() - 0.5) * 0.45,
          TILE_TOP_Y + 0.35 + Math.random() * 0.3,
          wz + (Math.random() - 0.5) * 0.45,
          (Math.random() - 0.5) * 0.7,
          1.25 + Math.random() * 0.9,
          (Math.random() - 0.5) * 0.7,
          0.95 + Math.random() * 0.45,
          1.25 + Math.random() * 0.55,
          i % 2 === 0 ? 0x1e293b : 0x334155,
          0.74,
        );
      }
      for (let i = 0; i < 14; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 2.2;
        spawnFxParticle(
          'spark',
          wx,
          TILE_TOP_Y + 0.24,
          wz,
          Math.cos(ang) * spd,
          2.6 + Math.random() * 1.8,
          Math.sin(ang) * spd,
          0.38 + Math.random() * 0.25,
          1.1,
          i % 3 === 0 ? 0x78350f : 0xfde047,
          1,
        );
      }
    };

    // Flying 3D Arrows launched from Fortifications during siege
    const arrowsGroup = new THREE.Group();
    scene.add(arrowsGroup);
    interface FlyingArrow {
      mesh: THREE.Group;
      startPos: THREE.Vector3;
      endPos: THREE.Vector3;
      arcHeight: number;
      age: number;
      duration: number;
      impactX: number;
      impactZ: number;
    }
    const flyingArrows: FlyingArrow[] = [];
    const spawnVolleyArrow = (tileWx: number, tileWz: number) => {
      const fromNorth = Math.random() < 0.5;
      const sx = tileWx + (fromNorth ? 0.24 : -0.24) + (Math.random() - 0.5) * 0.14;
      const sz = tileWz + (fromNorth ? -0.44 : 0.44);
      const sy = TILE_TOP_Y + 0.68;

      const angle = Math.random() * Math.PI * 2;
      const rad = 0.18 + Math.random() * 0.28;
      const ex = tileWx + Math.cos(angle) * rad;
      const ez = tileWz + Math.sin(angle) * rad;
      const ey = TILE_TOP_Y + 0.18;

      const mesh = createArrow3D();
      mesh.position.set(sx, sy, sz);
      arrowsGroup.add(mesh);
      flyingArrows.push({
        mesh,
        startPos: new THREE.Vector3(sx, sy, sz),
        endPos: new THREE.Vector3(ex, ey, ez),
        arcHeight: 0.55 + Math.random() * 0.35,
        age: 0,
        duration: 0.28 + Math.random() * 0.1,
        impactX: ex,
        impactZ: ez,
      });
    };

    const seenBoomEventIds = new Set<string>(
      stateRef.current.buttle.events.map((ev) => ev.id),
    );

    const pathPreviewGroup = new THREE.Group();
    scene.add(pathPreviewGroup);

    const defendersGroup = new THREE.Group();
    const defenderPool = new Map<string, { colorHex: string; mesh: THREE.Group }>();
    scene.add(defendersGroup);

    const armiesGroup = new THREE.Group();
    scene.add(armiesGroup);

    interface ClientArmyVisual {
      id: string;
      colorHex: string;
      count: number;
      soldierMeshes: THREE.Group[];
      path: Array<{ row: number; col: number }>;
      displayStepPos: number;
      targetStepPos: number;
      fighting: boolean;
    }
    const armyVisualMap = new Map<string, ClientArmyVisual>();

    // Live drag-to-move path kept in ref for instant 60fps feedback
    let draftPath: Array<{ row: number; col: number }> = [];

    const syncPathVisuals = () => {
      const { buttle: cur, myId: curMyId, placeMode: curPlaceMode } = stateRef.current;
      const gSize = cur.gridSize || currentGridSize;
      const myPl = cur.players.find((p) => p.id === curMyId);
      const nextKeys = computeValidNextKeys(cur, myPl, curMyId, draftPath);
      const pathSet = new Set(draftPath.map((p) => `${p.row},${p.col}`));

      cur.tiles.forEach((tile, idx) => {
        const tv = tileVisuals[idx];
        if (!tv) return;
        const key = `${tile.row},${tile.col}`;
        if (curPlaceMode) {
          const hasOwnTrap = Boolean(tile.traps?.some((tr) => tr.ownerId === curMyId));
          const canPlace =
            tile.type !== 'castle' && tile.type !== 'blocked' && !hasOwnTrap;
          if (canPlace) {
            tv.highlightRing.visible = true;
            tv.highlightMat.color.set(
              curPlaceMode === 'landmine' ? '#EF4444' : '#0EA5E9',
            );
          } else {
            tv.highlightRing.visible = false;
          }
        } else if (pathSet.has(key)) {
          tv.highlightRing.visible = true;
          tv.highlightMat.color.set('#F59E0B');
        } else if (nextKeys.has(key)) {
          tv.highlightRing.visible = true;
          tv.highlightMat.color.set('#0EA5E9');
        } else {
          tv.highlightRing.visible = false;
        }
      });

      while (pathPreviewGroup.children.length > 0) {
        const ch = pathPreviewGroup.children[0];
        pathPreviewGroup.remove(ch);
        disposeObject3D(ch);
      }

      if (draftPath.length >= 2) {
        const pts = draftPath.map(
          (p) =>
            new THREE.Vector3(
              tileToWorldX(p.col, gSize),
              TILE_TOP_Y + 0.16,
              tileToWorldZ(p.row, gSize),
            ),
        );
        const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.12);
        const tubeGeo = new THREE.TubeGeometry(curve, draftPath.length * 8, 0.09, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.48,
          roughness: 0.25,
        });
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        pathPreviewGroup.add(tube);

        _pLast.copy(pts[pts.length - 1]);
        _pPrev.copy(pts[pts.length - 2]);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 12), tubeMat);
        tip.position.copy(_pLast).add(_tipOffset);
        _dirVec.subVectors(_pLast, _pPrev).normalize();
        tip.quaternion.setFromUnitVectors(_upVec, _dirVec);
        pathPreviewGroup.add(tip);
      }
    };

    const syncSceneState = () => {
      const { buttle: cur } = stateRef.current;
      const gSize = cur.gridSize || currentGridSize;

      const ownerColor = new Map<string, string>();
      for (const pl of cur.players) {
        ownerColor.set(pl.id, pl.colorHex);
      }

      // 1. Update Tiles & Clean Target Colors
      cur.tiles.forEach((tile, idx) => {
        const tv = tileVisuals[idx];
        if (!tv) return;

        const isBurningTile =
          cur.burningCastle &&
          cur.burningCastle.row === tile.row &&
          cur.burningCastle.col === tile.col;

        if (isBurningTile) {
          tv.targetColor.copy(_burnTileColor);
          tv.targetY = 0.03;
        } else if (tile.ownerId) {
          const hex = ownerColor.get(tile.ownerId) || '#10B981';
          tv.targetColor.set(hex);
          tv.targetY = 0.055;
        } else if (tile.type === 'chokepoint') {
          tv.targetColor.copy(_chokeColor);
          tv.targetY = 0;
        } else {
          tv.targetColor.copy(_neutralColor);
          tv.targetY = 0;
        }

        if (tv.chokeRing) {
          tv.chokeRing.visible = !tile.ownerId && !isBurningTile;
        }
      });

      // 2. Update Corner Castles (keep destroyed castle standing in ruins while burningCastle is active!)
      const activeSlots = new Set<string>();
      for (const pl of cur.players) {
        const isBurning = cur.burningCastle && cur.burningCastle.slot === pl.slot;
        if (!pl.alive && !isBurning) continue;

        const key = String(pl.slot);
        activeSlots.add(key);
        const sig = `${pl.slot}-${pl.level}-${pl.colorHex}`;
        const existing = castleGroupMap.get(key);
        if (!existing || existing.sig !== sig) {
          if (existing) {
            scene.remove(existing.group);
            disposeObject3D(existing.group);
          }
          const grp = createCornerCastle3D(pl.colorHex, pl.gateDir, pl.level);
          grp.position.set(
            tileToWorldX(pl.castleCol, gSize),
            0,
            tileToWorldZ(pl.castleRow, gSize),
          );
          scene.add(grp);
          castleGroupMap.set(key, { sig, charred: false, group: grp });
        }

        const entry = castleGroupMap.get(key);
        if (entry && isBurning && !entry.charred) {
          entry.charred = true;
          entry.group.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const m = child as THREE.Mesh;
              const mats = Array.isArray(m.material) ? m.material : [m.material];
              for (const mat of mats) {
                if (mat instanceof THREE.MeshStandardMaterial) {
                  mat.color.setHex(0x27272a);
                  mat.emissive.setHex(0xea580c);
                  mat.emissiveIntensity = 0.55;
                }
              }
            }
          });
        }
      }
      for (const [key, val] of castleGroupMap.entries()) {
        if (!activeSlots.has(key)) {
          scene.remove(val.group);
          disposeObject3D(val.group);
          castleGroupMap.delete(key);
        }
      }

      // 3. Update Stationed Defenders on Owned Tiles (no default numbers shown!)
      const activeDefKeys = new Set<string>();
      for (const tile of cur.tiles) {
        if (tile.type !== 'castle' && tile.ownerId && tile.garrison > 0) {
          const key = `${tile.row},${tile.col}`;
          activeDefKeys.add(key);
          const hex = ownerColor.get(tile.ownerId) || '#10B981';
          const existing = defenderPool.get(key);
          if (!existing || existing.colorHex !== hex) {
            if (existing) {
              defendersGroup.remove(existing.mesh);
              disposeObject3D(existing.mesh);
            }
            const soldier = createSoldier3D(hex, true);
            soldier.position.set(
              tileToWorldX(tile.col, gSize),
              TILE_TOP_Y + 0.055,
              tileToWorldZ(tile.row, gSize),
            );
            defendersGroup.add(soldier);
            defenderPool.set(key, { colorHex: hex, mesh: soldier });
          }
        }
      }
      for (const [key, val] of defenderPool.entries()) {
        if (!activeDefKeys.has(key)) {
          defendersGroup.remove(val.mesh);
          disposeObject3D(val.mesh);
          defenderPool.delete(key);
        }
      }

      // 4. Update Marching & Fighting 3D Army Columns
      const activeArmyIds = new Set<string>();
      for (const army of cur.armies) {
        activeArmyIds.add(army.id);
        const isFighting = army.fightingUntil !== undefined;
        const targetPos = isFighting ? army.stepIndex : army.stepIndex + army.progress;
        const unitCount = Math.max(1, Math.min(6, army.soldiers));
        let vis = armyVisualMap.get(army.id);

        if (!vis) {
          const meshes: THREE.Group[] = [];
          for (let i = 0; i < unitCount; i++) {
            const s = createSoldier3D(army.colorHex, false);
            armiesGroup.add(s);
            meshes.push(s);
          }
          vis = {
            id: army.id,
            colorHex: army.colorHex,
            count: army.soldiers,
            soldierMeshes: meshes,
            path: army.path,
            displayStepPos: targetPos,
            targetStepPos: targetPos,
            fighting: isFighting,
          };
          armyVisualMap.set(army.id, vis);
        } else {
          vis.count = army.soldiers;
          vis.path = army.path;
          vis.targetStepPos = targetPos;
          vis.fighting = isFighting;
          while (vis.soldierMeshes.length > unitCount) {
            const removed = vis.soldierMeshes.pop()!;
            armiesGroup.remove(removed);
            disposeObject3D(removed);
          }
          while (vis.soldierMeshes.length < unitCount) {
            const added = createSoldier3D(army.colorHex, false);
            armiesGroup.add(added);
            vis.soldierMeshes.push(added);
          }
        }
      }
      for (const [id, vis] of armyVisualMap.entries()) {
        if (!activeArmyIds.has(id)) {
          for (const sm of vis.soldierMeshes) {
            armiesGroup.remove(sm);
            disposeObject3D(sm);
          }
          armyVisualMap.delete(id);
        }
      }

      // 5. Update Owner-Visible Landmines & Fortifications + Temporary Revealed Fortifications During Siege
      const activeTrapKeys = new Set<string>();
      const activeFortSiegeMap = new Map<string, string>();
      for (const ev of cur.events) {
        if (ev.kind === 'fort_siege') {
          activeFortSiegeMap.set(`${ev.row},${ev.col}`, ev.colorHex);
        }
        if (ev.kind === 'landmine_boom' && !seenBoomEventIds.has(ev.id)) {
          seenBoomEventIds.add(ev.id);
          triggerLandmineBoomFx(
            tileToWorldX(ev.col, gSize),
            tileToWorldZ(ev.row, gSize),
          );
        }
      }
      if (seenBoomEventIds.size > 120) {
        seenBoomEventIds.clear();
        for (const ev of cur.events) seenBoomEventIds.add(ev.id);
      }

      for (const tile of cur.tiles) {
        const key = `${tile.row},${tile.col}`;
        const ownTrap = tile.traps?.find((tr) => tr.remainingKills > 0);
        const siegeColor = activeFortSiegeMap.get(key);

        let kindToRender: ButtleTrapKind | null = null;
        let colorToRender = '#64748B';
        if (ownTrap) {
          kindToRender = ownTrap.kind;
          colorToRender = ownerColor.get(ownTrap.ownerId) || '#10B981';
        } else if (siegeColor) {
          // Revealed temporarily while enemy army assaults the hidden fortification
          kindToRender = 'fortification';
          colorToRender = siegeColor;
        }

        if (kindToRender) {
          activeTrapKeys.add(key);
          const sig = `${kindToRender}-${colorToRender}`;
          const existing = trapVisualMap.get(key);
          if (!existing || existing.sig !== sig) {
            if (existing) {
              trapsGroup.remove(existing.mesh);
              disposeObject3D(existing.mesh);
            }
            const trapMesh =
              kindToRender === 'landmine'
                ? createLandmine3D()
                : createFortification3D(colorToRender);
            trapMesh.position.set(
              tileToWorldX(tile.col, gSize),
              TILE_TOP_Y + (tile.ownerId ? 0.055 : 0),
              tileToWorldZ(tile.row, gSize),
            );
            trapsGroup.add(trapMesh);
            trapVisualMap.set(key, {
              sig,
              kind: kindToRender,
              mesh: trapMesh,
            });
          } else {
            existing.mesh.position.y = TILE_TOP_Y + (tile.ownerId ? 0.055 : 0);
          }
        }
      }
      for (const [key, val] of trapVisualMap.entries()) {
        if (!activeTrapKeys.has(key)) {
          trapsGroup.remove(val.mesh);
          disposeObject3D(val.mesh);
          trapVisualMap.delete(key);
        }
      }

      syncPathVisuals();
    };

    sceneSyncRef.current = syncSceneState;
    syncSceneState();

    // Pointer / Raycasting: Press+Drag+Release to march, Long-Press castle to empower, Tap square to inspect garrison
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    let downClientX = 0;
    let downClientY = 0;
    let downTile: ButtleTileState | null = null;
    let isDraggingPath = false;
    let downOnMyCastle = false;
    let holdStartMs = 0;
    let holdTimer: number | null = null;
    let longPressConsumed = false;

    const projectToScreen = (worldX: number, worldY: number, worldZ: number) => {
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      _projVec.set(worldX, worldY, worldZ).project(camera);
      return {
        x: ((_projVec.x + 1) / 2) * w,
        y: (-(_projVec.y - 1) / 2) * h,
        visible: _projVec.z >= -1 && _projVec.z <= 1,
      };
    };

    const pickTileAtEvent = (e: PointerEvent): ButtleTileState | null => {
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickMeshes, false);
      if (hits.length === 0) return null;
      const { row, col } = hits[0].object.userData as { row: number; col: number };
      return (
        stateRef.current.buttle.tiles.find(
          (tl) => tl.row === row && tl.col === col,
        ) || null
      );
    };

    const cancelHold = () => {
      if (holdTimer !== null) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
      downOnMyCastle = false;
      holdStartMs = 0;
      setHoldRing(null);
    };

    const tryAppendStep = (
      path: Array<{ row: number; col: number }>,
      nextRow: number,
      nextCol: number,
      me: ButtlePlayerState,
    ): boolean => {
      const { buttle: cur } = stateRef.current;
      const nt = getTileAt(cur.tiles, nextRow, nextCol);
      if (!nt || nt.type === 'blocked') return false;
      if (path.some((p) => p.row === nextRow && p.col === nextCol)) return false;
      const prev = path[path.length - 1];
      if (!isOrthogonalNeighbor(prev, { row: nextRow, col: nextCol })) return false;
      if (path.length === 1) {
        const startT = getTileAt(cur.tiles, path[0].row, path[0].col);
        if (
          startT?.type === 'castle' &&
          (nextRow !== me.gateRow || nextCol !== me.gateCol)
        ) {
          return false;
        }
      }
      path.push({ row: nextRow, col: nextCol });
      return true;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      downClientX = e.clientX;
      downClientY = e.clientY;
      longPressConsumed = false;
      isDraggingPath = false;
      draftPath = [];
      downTile = pickTileAtEvent(e);

      const {
        myId: curMyId,
        phase: curPhase,
        buttle: curButtle,
        placeMode: curPlaceMode,
      } = stateRef.current;
      if (curButtle.burningCastle) return;
      if (curPlaceMode) {
        // Keep orbit camera drag free during trap placement mode; tap finishes placement
        return;
      }

      const me = curButtle.players.find((p) => p.id === curMyId);
      const gSize = curButtle.gridSize || currentGridSize;

      const isMyCastle = Boolean(
        curPhase === 'PLAYING' &&
          me?.alive &&
          downTile &&
          downTile.type === 'castle' &&
          downTile.ownerId === curMyId,
      );
      const isMyGarrisonTile = Boolean(
        curPhase === 'PLAYING' &&
          me?.alive &&
          downTile &&
          downTile.type !== 'castle' &&
          downTile.ownerId === curMyId &&
          downTile.garrison > 0,
      );

      if (isMyCastle || isMyGarrisonTile) {
        controls.enabled = false;
        if (
          downTile &&
          ((isMyCastle && (me?.soldiers || 0) > 0) || isMyGarrisonTile)
        ) {
          isDraggingPath = true;
          draftPath = [{ row: downTile.row, col: downTile.col }];
          syncPathVisuals();
        }

        if (isMyCastle && downTile) {
          downOnMyCastle = true;
          holdStartMs = performance.now();
          const scr = projectToScreen(
            tileToWorldX(downTile.col, gSize),
            1.4,
            tileToWorldZ(downTile.row, gSize),
          );
          setHoldRing({ x: scr.x, y: scr.y, progress: 0.05 });

          holdTimer = window.setTimeout(() => {
            holdTimer = null;
            longPressConsumed = true;
            isDraggingPath = false;
            draftPath = [];
            syncPathVisuals();
            cancelHold();
            controls.enabled = true;
            triggerEmpowerPulseRef.current = true;
            stateRef.current.onLongPressCastle();
          }, LONG_PRESS_MS);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingPath && !downOnMyCastle) return;

      const dist = Math.hypot(e.clientX - downClientX, e.clientY - downClientY);
      const hitTile = pickTileAtEvent(e);

      if (
        downOnMyCastle &&
        (dist > 16 ||
          (hitTile &&
            downTile &&
            (hitTile.row !== downTile.row || hitTile.col !== downTile.col)))
      ) {
        cancelHold();
      }

      if (!isDraggingPath || !hitTile || draftPath.length === 0) return;

      const { myId: curMyId, buttle: curButtle } = stateRef.current;
      const me = curButtle.players.find((p) => p.id === curMyId);
      if (!me || !me.alive) return;

      const last = draftPath[draftPath.length - 1];
      if (hitTile.row === last.row && hitTile.col === last.col) return;

      const existingIdx = draftPath.findIndex(
        (p) => p.row === hitTile.row && p.col === hitTile.col,
      );
      if (existingIdx >= 0) {
        draftPath = draftPath.slice(0, existingIdx + 1);
        soundEngine.playClick();
        syncPathVisuals();
        return;
      }

      const lastTile = getTileAt(curButtle.tiles, last.row, last.col);
      if (
        draftPath.length > 1 &&
        lastTile?.type === 'castle' &&
        lastTile.ownerId !== curMyId
      ) {
        return;
      }

      if (tryAppendStep(draftPath, hitTile.row, hitTile.col, me)) {
        soundEngine.playButtleStepPath(draftPath.length);
        syncPathVisuals();
        return;
      }

      const manhattan =
        Math.abs(hitTile.row - last.row) + Math.abs(hitTile.col - last.col);
      if (manhattan === 2) {
        const tryBridge = (br: number, bc: number) => {
          const snapshot = [...draftPath];
          if (
            tryAppendStep(snapshot, br, bc, me) &&
            tryAppendStep(snapshot, hitTile.row, hitTile.col, me)
          ) {
            draftPath = snapshot;
            return true;
          }
          return false;
        };
        if (
          tryBridge(last.row, hitTile.col) ||
          tryBridge(hitTile.row, last.col)
        ) {
          soundEngine.playButtleStepPath(draftPath.length);
          syncPathVisuals();
        }
      }
    };

    const finishPointer = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downClientX, e.clientY - downClientY);
      const wasLongPress = longPressConsumed;
      const tappedTile = downTile;
      const finalPath = [...draftPath];

      cancelHold();
      isDraggingPath = false;
      draftPath = [];
      controls.enabled = true;
      syncPathVisuals();

      if (wasLongPress) return;

      if (stateRef.current.placeMode) {
        if (dist <= 14 && tappedTile) {
          stateRef.current.onPlaceDefenseTile(tappedTile.row, tappedTile.col);
        }
        return;
      }

      if (finalPath.length >= 2) {
        stateRef.current.onDispatchPath(finalPath);
        return;
      }

      if (dist <= 12 && tappedTile) {
        const ownTrap = tappedTile.traps?.find(
          (tr) => tr.ownerId === stateRef.current.myId && tr.remainingKills > 0,
        );
        if (tappedTile.type !== 'castle' && (tappedTile.garrison > 0 || ownTrap)) {
          soundEngine.playClick();
          inspectedTileRef.current = {
            row: tappedTile.row,
            col: tappedTile.col,
            expiresAt: performance.now() + 3500,
          };
        } else if (
          tappedTile.type === 'castle' &&
          tappedTile.ownerId === stateRef.current.myId
        ) {
          soundEngine.playClick();
          inspectedTileRef.current = null;
          stateRef.current.onShortTapMyCastle();
        } else {
          inspectedTileRef.current = null;
        }
      }
    };

    const cancelPointer = () => {
      cancelHold();
      isDraggingPath = false;
      draftPath = [];
      controls.enabled = true;
      syncPathVisuals();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', finishPointer);
    canvas.addEventListener('pointercancel', cancelPointer);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastOverlayPush = 0;
    let fxSpawnAccum = 0;
    let arrowSpawnAccum = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const stepFractionPerSec = 1000 / BUTTLE_CONFIG.MOVE_STEP_MS;

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const cur = stateRef.current.buttle;
      const gSize = cur.gridSize || currentGridSize;

      if (resetCamFlagRef.current > 0) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, defaultCamPos.x, 7, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, defaultCamPos.y, 7, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, defaultCamPos.z, 7, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, defaultCamTarget.x, 7, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, defaultCamTarget.y, 7, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, defaultCamTarget.z, 7, dt);
        if (camera.position.distanceTo(defaultCamPos) < 0.05) {
          camera.position.copy(defaultCamPos);
          controls.target.copy(defaultCamTarget);
          resetCamFlagRef.current = 0;
        }
      }

      controls.update();

      for (const tv of tileVisuals) {
        tv.mat.color.r = THREE.MathUtils.damp(tv.mat.color.r, tv.targetColor.r, 10, dt);
        tv.mat.color.g = THREE.MathUtils.damp(tv.mat.color.g, tv.targetColor.g, 10, dt);
        tv.mat.color.b = THREE.MathUtils.damp(tv.mat.color.b, tv.targetColor.b, 10, dt);
        tv.mesh.position.y = THREE.MathUtils.damp(tv.mesh.position.y, tv.targetY, 10, dt);
      }

      if (triggerEmpowerPulseRef.current) {
        triggerEmpowerPulseRef.current = false;
        const me = cur.players.find((p) => p.id === stateRef.current.myId);
        if (me) {
          empowerWaveMesh.position.set(
            tileToWorldX(me.castleCol, gSize),
            TILE_TOP_Y + 0.12,
            tileToWorldZ(me.castleRow, gSize),
          );
          empowerWaveMesh.scale.setScalar(1);
          empowerWaveMesh.visible = true;
          empowerWaveLife = 0.65;
        }
      }
      if (empowerWaveLife > 0) {
        empowerWaveLife = Math.max(0, empowerWaveLife - dt);
        const p = 1 - empowerWaveLife / 0.65;
        empowerWaveMesh.scale.setScalar(1 + p * 2.1);
        empowerWaveMat.opacity = (1 - p) * 0.85;
        if (empowerWaveLife === 0) empowerWaveMesh.visible = false;
      }

      // Track active clash & fortification siege coordinates
      const clashTileKeys = new Set<string>();
      const fortSiegeTileKeys = new Set<string>();
      for (const army of cur.armies) {
        if (army.fightingUntil !== undefined) {
          const pt = army.path[army.stepIndex];
          if (pt) {
            const k = `${pt.row},${pt.col}`;
            if (army.fightingTargetKind === 'fortification') {
              fortSiegeTileKeys.add(k);
            } else {
              clashTileKeys.add(k);
            }
          }
        }
      }
      for (const ev of cur.events) {
        if (ev.kind === 'clash') {
          clashTileKeys.add(`${ev.row},${ev.col}`);
        } else if (ev.kind === 'fort_siege') {
          fortSiegeTileKeys.add(`${ev.row},${ev.col}`);
        }
      }

      // Pulse owner Landmine LED beacons & animate Fortification parapet archers
      for (const [key, tVis] of trapVisualMap.entries()) {
        if (tVis.kind === 'landmine') {
          const bMat = tVis.mesh.userData.beaconMat as THREE.MeshStandardMaterial | undefined;
          if (bMat) {
            bMat.emissiveIntensity = 0.55 + Math.sin(elapsed * 6.5) * 0.45;
          }
        } else if (tVis.kind === 'fortification') {
          const archers = tVis.mesh.userData.archers as THREE.Group[] | undefined;
          if (archers) {
            const underSiege = fortSiegeTileKeys.has(key);
            archers.forEach((archer, idx) => {
              if (underSiege) {
                archer.rotation.x = Math.sin(elapsed * 22 + idx * 1.4) * 0.22;
                archer.position.y = 0.44 + Math.abs(Math.sin(elapsed * 16 + idx)) * 0.05;
              } else {
                archer.rotation.x = 0;
                archer.position.y = 0.44;
              }
            });
          }
        }
      }

      // Animate fighting defenders on contested squares
      for (const [key, def] of defenderPool.entries()) {
        const body = def.mesh.userData.body as THREE.Group | undefined;
        if (clashTileKeys.has(key)) {
          const clashOsc = Math.sin(elapsed * 26);
          def.mesh.rotation.y = clashOsc * 0.45;
          if (body) {
            body.position.y = Math.abs(clashOsc) * 0.12;
            body.rotation.x = 0.24 * clashOsc;
          }
        } else {
          def.mesh.rotation.y = 0;
          if (body) {
            body.position.y = 0;
            body.rotation.x = 0;
          }
        }
      }

      // Animate burning destroyed castle shake, crumble & glowing embers
      if (cur.burningCastle) {
        const bc = cur.burningCastle;
        const castleEntry = castleGroupMap.get(String(bc.slot));
        if (castleEntry) {
          const burnElapsedFrac =
            1 - Math.max(0, Math.min(1, bc.remainingMs / Math.max(1, bc.totalMs)));
          const shakeAmp = Math.max(0.008, (1 - burnElapsedFrac) * 0.045);
          castleEntry.group.position.set(
            tileToWorldX(bc.col, gSize) + Math.sin(elapsed * 44) * shakeAmp,
            -0.16 * Math.min(1, burnElapsedFrac * 1.4),
            tileToWorldZ(bc.row, gSize) + Math.cos(elapsed * 39) * shakeAmp,
          );
          castleEntry.group.rotation.z = 0.1 * Math.min(1, burnElapsedFrac * 1.6);
          castleEntry.group.rotation.x = -0.06 * Math.min(1, burnElapsedFrac * 1.6);
        }
      }

      // Emit fire + rising smoke on fighting tiles and burning castle
      fxSpawnAccum += dt;
      if (fxSpawnAccum >= 0.055) {
        fxSpawnAccum = 0;
        if (cur.burningCastle) {
          emitBattleBlaze(
            tileToWorldX(cur.burningCastle.col, gSize),
            tileToWorldZ(cur.burningCastle.row, gSize),
            true,
          );
        }
        for (const key of clashTileKeys) {
          const [rStr, cStr] = key.split(',');
          emitBattleBlaze(
            tileToWorldX(Number(cStr), gSize),
            tileToWorldZ(Number(rStr), gSize),
            false,
          );
        }
      }

      // Launch arcing arrow volleys during Fortification sieges
      arrowSpawnAccum += dt;
      if (arrowSpawnAccum >= 0.14) {
        arrowSpawnAccum = 0;
        for (const key of fortSiegeTileKeys) {
          const [rStr, cStr] = key.split(',');
          const wx = tileToWorldX(Number(cStr), gSize);
          const wz = tileToWorldZ(Number(rStr), gSize);
          spawnVolleyArrow(wx, wz);
          spawnVolleyArrow(wx, wz);
        }
      }

      // Step flying 3D arrows along ballistic arcs
      for (let i = flyingArrows.length - 1; i >= 0; i--) {
        const fa = flyingArrows[i];
        fa.age += dt;
        const tNorm = Math.min(1, fa.age / fa.duration);
        const x = THREE.MathUtils.lerp(fa.startPos.x, fa.endPos.x, tNorm);
        const z = THREE.MathUtils.lerp(fa.startPos.z, fa.endPos.z, tNorm);
        const yBase = THREE.MathUtils.lerp(fa.startPos.y, fa.endPos.y, tNorm);
        const y = yBase + 4 * fa.arcHeight * tNorm * (1 - tNorm);

        const nextT = Math.min(1, tNorm + 0.05);
        const nx = THREE.MathUtils.lerp(fa.startPos.x, fa.endPos.x, nextT);
        const nz = THREE.MathUtils.lerp(fa.startPos.z, fa.endPos.z, nextT);
        const ny =
          THREE.MathUtils.lerp(fa.startPos.y, fa.endPos.y, nextT) +
          4 * fa.arcHeight * nextT * (1 - nextT);

        fa.mesh.position.set(x, y, z);
        fa.mesh.lookAt(nx, ny, nz);

        if (fa.age >= fa.duration) {
          spawnFxParticle(
            'spark',
            fa.impactX,
            TILE_TOP_Y + 0.22,
            fa.impactZ,
            (Math.random() - 0.5) * 1.4,
            1.4 + Math.random() * 0.9,
            (Math.random() - 0.5) * 1.4,
            0.28,
            0.75,
            0xfbbf24,
            0.95,
          );
          arrowsGroup.remove(fa.mesh);
          disposeObject3D(fa.mesh);
          flyingArrows.splice(i, 1);
        }
      }

      // Step Landmine shockwave blast rings
      for (let i = activeBlastWaves.length - 1; i >= 0; i--) {
        const bw = activeBlastWaves[i];
        bw.age += dt;
        const p = Math.min(1, bw.age / bw.maxAge);
        bw.mesh.scale.setScalar(1 + p * 6.5);
        bw.mat.opacity = (1 - p) * 0.9;
        if (bw.age >= bw.maxAge) {
          scene.remove(bw.mesh);
          bw.mat.dispose();
          activeBlastWaves.splice(i, 1);
        }
      }

      // Step all active fire, smoke & spark particles
      for (let i = 0; i < fxPool.length; i++) {
        const p = fxPool[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.maxAge) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        const tNorm = p.age / p.maxAge;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        if (p.kind === 'fire') {
          p.mesh.rotation.y += dt * 4;
          const sc = p.baseScale * (1 - tNorm * 0.8);
          p.mesh.scale.set(sc, sc * 1.45, sc);
          p.mat.opacity = p.startOpacity * (1 - tNorm);
        } else if (p.kind === 'smoke') {
          const sc = p.baseScale * (0.65 + tNorm * 1.35);
          p.mesh.scale.setScalar(sc);
          p.mat.opacity = p.startOpacity * (1 - tNorm * tNorm);
        } else {
          p.vy -= 3.8 * dt;
          const sc = p.baseScale * (1 - tNorm * 0.7);
          p.mesh.scale.setScalar(sc);
          p.mat.opacity = p.startOpacity * (1 - tNorm);
        }
      }

      // Animate marching & clashing 3D soldiers
      for (const vis of armyVisualMap.values()) {
        if (!vis.fighting) {
          vis.displayStepPos = Math.min(
            vis.path.length - 1,
            vis.displayStepPos + dt * stepFractionPerSec * 0.92,
          );
        }
        vis.displayStepPos = THREE.MathUtils.damp(
          vis.displayStepPos,
          vis.targetStepPos,
          9,
          dt,
        );

        const spacing = 0.36;
        for (let i = 0; i < vis.soldierMeshes.length; i++) {
          const sm = vis.soldierMeshes[i];
          if (vis.fighting) {
            // Soldiers surround and clash aggressively on the contested square
            const { x, z, yaw } = samplePathPosition(vis.path, vis.targetStepPos, gSize);
            const angle = (i / Math.max(1, vis.soldierMeshes.length)) * Math.PI * 2 + elapsed * 1.6;
            const lunge = Math.sin(elapsed * 24 + i * 1.4) * 0.14;
            const radius = 0.28 + lunge;
            sm.position.set(
              x + Math.cos(angle) * radius,
              TILE_TOP_Y + 0.055,
              z + Math.sin(angle) * radius,
            );
            sm.rotation.y = Math.atan2(-Math.cos(angle), -Math.sin(angle)) || yaw;
            const body = sm.userData.body as THREE.Group | undefined;
            if (body) {
              body.position.y = Math.abs(Math.sin(elapsed * 26 + i)) * 0.11;
              body.rotation.x = 0.28 * Math.sin(elapsed * 24 + i);
            }
          } else {
            const sPos = Math.max(0, vis.displayStepPos - i * spacing);
            const { x, z, yaw } = samplePathPosition(vis.path, sPos, gSize);
            sm.position.set(x, TILE_TOP_Y + 0.05, z);
            sm.rotation.y = yaw;

            const body = sm.userData.body as THREE.Group | undefined;
            if (body) {
              const stride = Math.sin(elapsed * 15 - i * 1.15);
              body.position.y = Math.abs(stride) * 0.085;
              body.rotation.z = stride * 0.07;
              body.rotation.x = 0.1;
            }
          }
        }
      }

      if (downOnMyCastle && holdStartMs > 0 && downTile) {
        const p = Math.min(1, (performance.now() - holdStartMs) / LONG_PRESS_MS);
        const scr = projectToScreen(
          tileToWorldX(downTile.col, gSize),
          1.4,
          tileToWorldZ(downTile.row, gSize),
        );
        setHoldRing({ x: scr.x, y: scr.y, progress: p });
      }

      renderer.render(scene, camera);

      const nowMs = performance.now();
      if (nowMs - lastOverlayPush > 40) {
        lastOverlayPush = nowMs;
        const ownerColor = new Map<string, string>();
        for (const pl of cur.players) ownerColor.set(pl.id, pl.colorHex);

        const castles = cur.players
          .filter((pl) => pl.alive)
          .map((pl) => {
            const p = projectToScreen(
              tileToWorldX(pl.castleCol, gSize),
              TILE_TOP_Y + 2.38,
              tileToWorldZ(pl.castleRow, gSize),
            );
            return {
              id: pl.id,
              x: p.x,
              y: p.y,
              soldiers: pl.soldiers,
              capacity: pl.capacity,
              level: pl.level,
              colorHex: pl.colorHex,
            };
          });

        let inspectedGarrison: ProjectedOverlayData['inspectedGarrison'] = null;
        if (inspectedTileRef.current) {
          if (nowMs > inspectedTileRef.current.expiresAt) {
            inspectedTileRef.current = null;
          } else {
            const inspTile = getTileAt(
              cur.tiles,
              inspectedTileRef.current.row,
              inspectedTileRef.current.col,
            );
            const ownTrap = inspTile?.traps?.find(
              (tr) => tr.ownerId === stateRef.current.myId && tr.remainingKills > 0,
            );
            if (inspTile && (inspTile.garrison > 0 || ownTrap)) {
              const p = projectToScreen(
                tileToWorldX(inspTile.col, gSize),
                TILE_TOP_Y + 0.96,
                tileToWorldZ(inspTile.row, gSize),
              );
              const parts: string[] = [];
              if (inspTile.garrison > 0) parts.push(`${inspTile.garrison}`);
              if (ownTrap) {
                parts.push(
                  ownTrap.kind === 'landmine'
                    ? `💣${ownTrap.remainingKills}`
                    : `🏹${ownTrap.remainingKills}/${ownTrap.maxKills}`,
                );
              }
              inspectedGarrison = {
                key: `${inspTile.row},${inspTile.col}`,
                x: p.x,
                y: p.y,
                label: parts.join(' · '),
                colorHex:
                  (inspTile.ownerId ? ownerColor.get(inspTile.ownerId) : null) ||
                  '#1E293B',
              };
            } else {
              inspectedTileRef.current = null;
            }
          }
        }

        const armies: ProjectedOverlayData['armies'] = [];
        for (const vis of armyVisualMap.values()) {
          const lead = samplePathPosition(vis.path, vis.displayStepPos, gSize);
          const p = projectToScreen(lead.x, TILE_TOP_Y + 0.98, lead.z);
          armies.push({
            id: vis.id,
            x: p.x,
            y: p.y,
            count: vis.count,
            colorHex: vis.colorHex,
            fighting: vis.fighting,
          });
        }

        const clashes: ProjectedOverlayData['clashes'] = [];
        const seenClash = new Set<string>();
        for (let ei = cur.events.length - 1; ei >= 0; ei--) {
          const ev = cur.events[ei];
          if (
            ev.kind === 'clash' ||
            ev.kind === 'landmine_boom' ||
            ev.kind === 'fort_siege'
          ) {
            const k = `${ev.kind}-${ev.row},${ev.col}`;
            if (seenClash.has(k)) continue;
            seenClash.add(k);
            const p = projectToScreen(
              tileToWorldX(ev.col, gSize),
              TILE_TOP_Y + 1.38,
              tileToWorldZ(ev.row, gSize),
            );
            clashes.push({
              key: k,
              x: p.x,
              y: p.y,
              text: ev.text,
              variant:
                ev.kind === 'landmine_boom'
                  ? 'boom'
                  : ev.kind === 'fort_siege'
                    ? 'fort'
                    : 'clash',
            });
          }
        }

        setOverlays({
          castles,
          inspectedGarrison,
          armies,
          clashes,
        });
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (holdTimer !== null) clearTimeout(holdTimer);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', finishPointer);
      canvas.removeEventListener('pointercancel', cancelPointer);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      tileGeo.dispose();
      ringGeo.dispose();
      chokeRingGeo.dispose();
      blastRingGeo.dispose();
      normalHitGeo.dispose();
      castleHitGeo.dispose();
      invisibleHitMat.dispose();
      empowerWaveGeo.dispose();
      empowerWaveMat.dispose();
      fireParticleGeo.dispose();
      smokeParticleGeo.dispose();
      sparkParticleGeo.dispose();
      fxPool.forEach((p) => p.mat.dispose());
      activeBlastWaves.forEach((bw) => bw.mat.dispose());
      flyingArrows.forEach((fa) => disposeObject3D(fa.mesh));
      floorPlane.geometry.dispose();
      (floorPlane.material as THREE.Material).dispose();
      boardFrame.geometry.dispose();
      (boardFrame.material as THREE.Material).dispose();
      tileVisuals.forEach((tv) => {
        tv.mat.dispose();
        tv.highlightMat.dispose();
        if (tv.chokeRing) (tv.chokeRing.material as THREE.Material).dispose();
      });
      castleGroupMap.forEach((v) => disposeObject3D(v.group));
      defenderPool.forEach((v) => disposeObject3D(v.mesh));
      trapVisualMap.forEach((v) => disposeObject3D(v.mesh));
      armyVisualMap.forEach((v) => v.soldierMeshes.forEach(disposeObject3D));
      disposeObject3D(pathPreviewGroup);
      envTexture.dispose();
      renderer.dispose();
    };
  }, [gridSize]);

  return (
    <div className="relative w-full h-full bg-white overflow-hidden select-none">
      <div ref={mountRef} className="w-full h-full" />

      {/* 3D-Anchored Semantic Overlays */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {overlays.castles.map((c) => (
          <div
            key={c.id}
            className="absolute -translate-x-1/2 -translate-y-full"
            style={{ left: `${c.x}px`, top: `${c.y}px` }}
          >
            <div
              className="px-2 py-0.5 rounded-lg border-2 border-white shadow-md font-mono-num text-[11px] font-black text-white whitespace-nowrap flex items-center gap-1"
              style={{ backgroundColor: c.colorHex }}
            >
              <span>
                {c.soldiers}/{c.capacity}
              </span>
              {c.level > 0 && (
                <span className="text-[9px] bg-black/25 px-1 rounded">
                  Lv.{c.level}
                </span>
              )}
            </div>
          </div>
        ))}

        {overlays.inspectedGarrison && (
          <div
            className="absolute -translate-x-1/2 -translate-y-full"
            style={{
              left: `${overlays.inspectedGarrison.x}px`,
              top: `${overlays.inspectedGarrison.y}px`,
            }}
          >
            <span
              className="px-2 py-0.5 rounded-lg border-2 border-white shadow-md font-mono-num text-xs font-black text-white leading-none whitespace-nowrap"
              style={{ backgroundColor: overlays.inspectedGarrison.colorHex }}
            >
              {overlays.inspectedGarrison.label}
            </span>
          </div>
        )}

        {overlays.armies
          .filter((a) => !a.fighting)
          .map((a) => (
            <div
              key={a.id}
              className="absolute -translate-x-1/2 -translate-y-full"
              style={{ left: `${a.x}px`, top: `${a.y}px` }}
            >
              <span
                className="px-1.5 py-0.5 rounded-full border-2 border-white shadow-md font-mono-num text-[11px] font-black text-white leading-none"
                style={{ backgroundColor: a.colorHex }}
              >
                {a.count}
              </span>
            </div>
          ))}

        {overlays.clashes.map((cl) => (
          <div
            key={cl.key}
            className="absolute -translate-x-1/2 -translate-y-full"
            style={{ left: `${cl.x}px`, top: `${cl.y}px` }}
          >
            <span
              className={`px-2 py-0.5 rounded-lg border-2 shadow-md font-mono-num text-[11px] font-black text-white whitespace-nowrap ${
                cl.variant === 'boom'
                  ? 'bg-red-600 border-amber-200'
                  : cl.variant === 'fort'
                    ? 'bg-sky-700 border-slate-100'
                    : 'bg-orange-600 border-amber-200'
              }`}
            >
              {cl.text}
            </span>
          </div>
        ))}

        {holdRing && (
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
            style={{ left: `${holdRing.x}px`, top: `${holdRing.y}px` }}
          >
            <svg className="w-16 h-16 -rotate-90 drop-shadow-md" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="rgba(255,255,255,0.85)"
                stroke="#E2E8F0"
                strokeWidth="6"
              />
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 26}
                strokeDashoffset={2 * Math.PI * 26 * (1 - holdRing.progress)}
              />
            </svg>
            <span className="px-2 py-0.5 rounded-md bg-amber-500 text-white text-[10px] font-extrabold shadow-sm whitespace-nowrap">
              {t.buttleEmpoweringLabel}
            </span>
          </div>
        )}
      </div>

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-white text-slate-700 text-sm font-bold">
          3D Viewport recovering...
        </div>
      )}
    </div>
  );
}
