import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  type KingdomBattalion3DHandle,
  type KingdomCastle3DHandle,
  buildKingdomCastle3D,
  buildKingdomWorld3D,
  createKingdomBattalion3D,
  updateBattalionVisuals,
} from '../three/kingdomWar3d.ts';
import type {
  KingdomWarClientState,
  KingdomWarColorId,
  KingdomWarPoint,
} from '../types/game.ts';
import {
  KINGDOM_COLOR_THEME,
  KINGDOM_UNIT_SPECS,
  clampPointToAllowedPrepZones,
  ensurePointOutsideCastleKeep,
  getKingdomTerrainHeight,
  simplifyWaypoints,
} from '../utils/kingdomWarRules.ts';

export interface KingdomCameraDrive {
  panRight: number;
  panForward: number;
  rotateYaw: number;
  minHoldUntil: number;
}

interface KingdomWarArena3DProps {
  kingdom: KingdomWarClientState;
  myId: string;
  selectedBattalionId: string | null;
  drawModeActive: boolean;
  cameraNavMode: 'orbit' | 'pan';
  placementPoint: KingdomWarPoint | null;
  cameraDriveRef: React.MutableRefObject<KingdomCameraDrive>;
  focusRequest: { x: number; z: number; seq: number } | null;
  zoomStepRequest: { delta: number; seq: number } | null;
  onSelectBattalion: (battalionId: string | null) => void;
  onSetPlacementPoint: (point: KingdomWarPoint) => void;
  onIssuePath: (battalionId: string, waypoints: KingdomWarPoint[]) => void;
  onCastleClick: (playerId: string) => void;
}

interface ArrowProj {
  mesh: THREE.Group;
  active: boolean;
  startTime: number;
  durationMs: number;
  sx: number;
  sy: number;
  sz: number;
  tx: number;
  ty: number;
  tz: number;
}

interface BoulderProj {
  mesh: THREE.Mesh;
  active: boolean;
  startTime: number;
  durationMs: number;
  sx: number;
  sy: number;
  sz: number;
  tx: number;
  ty: number;
  tz: number;
  impacted: boolean;
}

interface SmokePuff {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  startTime: number;
  durationMs: number;
  sx: number;
  sy: number;
  sz: number;
  vx: number;
  vy: number;
  vz: number;
  startScale: number;
  endScale: number;
}

interface BlastWave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  startTime: number;
  durationMs: number;
  maxScale: number;
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh || (child as THREE.Sprite).isSprite) {
      const m = child as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => {
          (mat as THREE.MeshStandardMaterial).map?.dispose();
          mat.dispose();
        });
      } else if (m.material) {
        (m.material as THREE.MeshStandardMaterial).map?.dispose();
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

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2);
const _planeHit = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _arrowPos = new THREE.Vector3();
const _arrowNext = new THREE.Vector3();

export function KingdomWarArena3D({
  kingdom,
  myId,
  selectedBattalionId,
  drawModeActive,
  cameraNavMode,
  placementPoint,
  cameraDriveRef,
  focusRequest,
  zoomStepRequest,
  onSelectBattalion,
  onSetPlacementPoint,
  onIssuePath,
  onCastleClick,
}: KingdomWarArena3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const kingdomRef = useRef(kingdom);
  kingdomRef.current = kingdom;
  const myIdRef = useRef(myId);
  myIdRef.current = myId;
  const selectedIdRef = useRef(selectedBattalionId);
  selectedIdRef.current = selectedBattalionId;
  const drawModeRef = useRef(drawModeActive);
  drawModeRef.current = drawModeActive;
  const placementPointRef = useRef(placementPoint);
  placementPointRef.current = placementPoint;

  const onSelectBattalionRef = useRef(onSelectBattalion);
  onSelectBattalionRef.current = onSelectBattalion;
  const onSetPlacementPointRef = useRef(onSetPlacementPoint);
  onSetPlacementPointRef.current = onSetPlacementPoint;
  const onIssuePathRef = useRef(onIssuePath);
  onIssuePathRef.current = onIssuePath;
  const onCastleClickRef = useRef(onCastleClick);
  onCastleClickRef.current = onCastleClick;

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const cameraGoalRef = useRef<{
    targetX: number;
    targetZ: number;
    active: boolean;
  }>({ targetX: 0, targetZ: 0, active: false });

  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    if (cameraNavMode === 'pan') {
      ctrl.mouseButtons.LEFT = THREE.MOUSE.PAN;
      ctrl.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
      ctrl.touches.ONE = THREE.TOUCH.PAN;
      ctrl.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    } else {
      ctrl.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      ctrl.mouseButtons.RIGHT = THREE.MOUSE.PAN;
      ctrl.touches.ONE = THREE.TOUCH.ROTATE;
      ctrl.touches.TWO = THREE.TOUCH.DOLLY_PAN;
    }
  }, [cameraNavMode]);

  useEffect(() => {
    if (!focusRequest) return;
    cameraGoalRef.current = {
      targetX: focusRequest.x,
      targetZ: focusRequest.z,
      active: true,
    };
  }, [focusRequest]);

  useEffect(() => {
    if (!zoomStepRequest || !cameraRef.current || !controlsRef.current) return;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const offset = cam.position.clone().sub(ctrl.target);
    const len = offset.length();
    const nextLen = THREE.MathUtils.clamp(len + zoomStepRequest.delta, 22, 132);
    offset.setLength(nextLen);
    cam.position.copy(ctrl.target).add(offset);
    ctrl.update();
  }, [zoomStepRequest]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#DAE8EF');
    scene.fog = new THREE.FogExp2('#DAE8EF', 0.0042);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 320);
    cameraRef.current = camera;

    const meInit = kingdomRef.current.players.find(
      (p) => p.id === myIdRef.current,
    );
    const startX = meInit ? meInit.castleX * 0.55 : 0;
    const startZ = meInit ? meInit.castleZ * 0.55 : 0;
    camera.position.set(startX, 58, startZ + 52);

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
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envTarget.texture;
    envScene.dispose();

    // Crisp outdoor daylight studio rig
    scene.add(new THREE.AmbientLight('#FFFFFF', 0.52));
    scene.add(new THREE.HemisphereLight('#E0F2FE', '#64748B', 0.65));

    const sunLight = new THREE.DirectionalLight('#FFF7ED', 0.72);
    sunLight.position.set(42, 72, 34);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#E0F2FE', 0.32);
    rimLight.position.set(-45, 40, -35);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.target.set(startX, 0.5, startZ);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.screenSpacePanning = false;
    controls.panSpeed = 1.15;
    controls.minDistance = 22;
    controls.maxDistance = 132;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = 1.12;
    controls.maxTargetRadius = 64;
    if (cameraNavMode === 'pan') {
      controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
      controls.touches.ONE = THREE.TOUCH.PAN;
      controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    }
    controls.update();

    controls.addEventListener('start', () => {
      cameraGoalRef.current.active = false;
    });

    // Build 3D World
    const {
      worldGroup,
      terrainMesh,
      waterMesh,
      strategicMarkers,
      zoneOverlays,
    } = buildKingdomWorld3D();
    scene.add(worldGroup);

    // Castles Map
    const castleHandles = new Map<string, KingdomCastle3DHandle>();
    const castleHitMeshes: THREE.Object3D[] = [];
    for (const pl of kingdomRef.current.players) {
      const ch = buildKingdomCastle3D(pl.id, pl.color, pl.castleX, pl.castleZ);
      castleHandles.set(pl.id, ch);
      castleHitMeshes.push(ch.hitMesh);
      scene.add(ch.group);
    }

    // Dynamic Battalions Map
    const battalionHandles = new Map<string, KingdomBattalion3DHandle>();
    const battalionRenderPos = new Map<
      string,
      { x: number; z: number; facing: number; recoilUntil: number }
    >();
    const battalionHitMeshes: THREE.Object3D[] = [];

    // Active Drawn Path Preview Ribbon (pre-allocated buffer — zero resize warnings or GC)
    const MAX_PREVIEW_POINTS = 256;
    const previewPosArray = new Float32Array(MAX_PREVIEW_POINTS * 3);
    const previewPosAttr = new THREE.BufferAttribute(previewPosArray, 3);
    previewPosAttr.setUsage(THREE.DynamicDrawUsage);
    const previewLineGeo = new THREE.BufferGeometry();
    previewLineGeo.setAttribute('position', previewPosAttr);
    previewLineGeo.setDrawRange(0, 0);
    const previewLineMat = new THREE.LineBasicMaterial({
      color: '#FACC15',
      linewidth: 2,
    });
    const previewLine = new THREE.Line(previewLineGeo, previewLineMat);
    previewLine.frustumCulled = false;
    previewLine.visible = false;
    scene.add(previewLine);

    // Live Selected Battalion's Existing Server Waypoints Ribbon (pre-allocated buffer)
    const MAX_WAYPOINT_POINTS = 64;
    const activeWaypointsArray = new Float32Array(MAX_WAYPOINT_POINTS * 3);
    const activeWaypointsAttr = new THREE.BufferAttribute(activeWaypointsArray, 3);
    activeWaypointsAttr.setUsage(THREE.DynamicDrawUsage);
    const activeWaypointsGeo = new THREE.BufferGeometry();
    activeWaypointsGeo.setAttribute('position', activeWaypointsAttr);
    activeWaypointsGeo.setDrawRange(0, 0);
    const activeWaypointsMat = new THREE.LineBasicMaterial({
      color: '#38BDF8',
    });
    const activeWaypointsLine = new THREE.Line(
      activeWaypointsGeo,
      activeWaypointsMat,
    );
    activeWaypointsLine.frustumCulled = false;
    activeWaypointsLine.visible = false;
    scene.add(activeWaypointsLine);

    // Prep Custom Unit Placement Beacon Marker (Glowing Ground Ring + Floating Crystal Pin)
    const placementMarkerGroup = new THREE.Group();
    const placeOuterRingGeo = new THREE.RingGeometry(1.15, 1.55, 32);
    placeOuterRingGeo.rotateX(-Math.PI / 2);
    const placeOuterRingMat = new THREE.MeshBasicMaterial({
      color: '#10B981',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const placeOuterRing = new THREE.Mesh(placeOuterRingGeo, placeOuterRingMat);
    placementMarkerGroup.add(placeOuterRing);

    const placeInnerRingGeo = new THREE.RingGeometry(0.28, 0.52, 24);
    placeInnerRingGeo.rotateX(-Math.PI / 2);
    const placeInnerRingMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const placeInnerRing = new THREE.Mesh(placeInnerRingGeo, placeInnerRingMat);
    placeInnerRing.position.y = 0.02;
    placementMarkerGroup.add(placeInnerRing);

    const placeStemGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.55, 8);
    const placeStemMat = new THREE.MeshBasicMaterial({ color: '#10B981' });
    const placeStem = new THREE.Mesh(placeStemGeo, placeStemMat);
    placeStem.position.y = 0.85;
    placementMarkerGroup.add(placeStem);

    const placeGemGeo = new THREE.OctahedronGeometry(0.42, 0);
    const placeGemMat = new THREE.MeshStandardMaterial({
      color: '#10B981',
      emissive: '#059669',
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    const placeGem = new THREE.Mesh(placeGemGeo, placeGemMat);
    placeGem.position.y = 1.95;
    placementMarkerGroup.add(placeGem);

    placementMarkerGroup.visible = false;
    scene.add(placementMarkerGroup);

    // Pooled FX: Arrows
    const arrowShaftGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6);
    arrowShaftGeo.rotateX(Math.PI / 2);
    const arrowShaftMat = new THREE.MeshBasicMaterial({ color: '#FEF3C7' });
    const arrowTipGeo = new THREE.ConeGeometry(0.11, 0.28, 6);
    arrowTipGeo.rotateX(Math.PI / 2);
    const arrowTipMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });

    const arrowPool: ArrowProj[] = Array.from({ length: 40 }, () => {
      const mesh = new THREE.Group();
      mesh.add(new THREE.Mesh(arrowShaftGeo, arrowShaftMat));
      const tip = new THREE.Mesh(arrowTipGeo, arrowTipMat);
      tip.position.z = 0.72;
      mesh.add(tip);
      mesh.visible = false;
      scene.add(mesh);
      return {
        mesh,
        active: false,
        startTime: 0,
        durationMs: 480,
        sx: 0,
        sy: 0,
        sz: 0,
        tx: 0,
        ty: 0,
        tz: 0,
      };
    });

    // Pooled FX: Catapult Flaming Boulders
    const boulderGeo = new THREE.DodecahedronGeometry(0.45, 0);
    const boulderMat = new THREE.MeshStandardMaterial({
      color: '#EA580C',
      emissive: '#F97316',
      emissiveIntensity: 0.9,
      roughness: 0.4,
    });
    const boulderPool: BoulderProj[] = Array.from({ length: 18 }, () => {
      const mesh = new THREE.Mesh(boulderGeo, boulderMat);
      mesh.visible = false;
      scene.add(mesh);
      return {
        mesh,
        active: false,
        startTime: 0,
        durationMs: 780,
        sx: 0,
        sy: 0,
        sz: 0,
        tx: 0,
        ty: 0,
        tz: 0,
        impacted: false,
      };
    });

    // Pooled FX: Fire & Smoke Plumes
    const smokeGeo = new THREE.DodecahedronGeometry(0.65, 1);
    const smokePool: SmokePuff[] = Array.from({ length: 64 }, () => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#F97316',
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(smokeGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      return {
        mesh,
        mat,
        active: false,
        startTime: 0,
        durationMs: 900,
        sx: 0,
        sy: 0,
        sz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        startScale: 0.4,
        endScale: 2.0,
      };
    });

    // Pooled FX: Impact Blast Rings
    const blastGeo = new THREE.RingGeometry(0.35, 0.85, 28);
    const blastPool: BlastWave[] = Array.from({ length: 16 }, () => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#FB923C',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(blastGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      scene.add(mesh);
      return {
        mesh,
        mat,
        active: false,
        startTime: 0,
        durationMs: 420,
        maxScale: 4.5,
      };
    });

    const spawnSmoke = (
      x: number,
      y: number,
      z: number,
      isFire: boolean,
      scaleMult = 1,
    ) => {
      const slot =
        smokePool.find((s) => !s.active) ||
        smokePool.reduce((o, c) => (c.startTime < o.startTime ? c : o));
      slot.active = true;
      slot.startTime = performance.now();
      slot.durationMs = isFire ? 650 : 1050;
      slot.sx = x + (Math.random() - 0.5) * 1.4;
      slot.sy = y;
      slot.sz = z + (Math.random() - 0.5) * 1.4;
      slot.vx = (Math.random() - 0.5) * 1.2;
      slot.vy = isFire ? 2.8 + Math.random() * 1.5 : 1.9 + Math.random() * 1.4;
      slot.vz = (Math.random() - 0.5) * 1.2;
      slot.startScale = 0.45 * scaleMult;
      slot.endScale = (isFire ? 1.45 : 2.25) * scaleMult;
      slot.mat.color.set(isFire ? '#FB923C' : '#475569');
      slot.mat.opacity = isFire ? 0.82 : 0.62;
      slot.mesh.position.set(slot.sx, slot.sy, slot.sz);
      slot.mesh.visible = true;
    };

    const spawnBlast = (x: number, z: number, colorHex: string, maxScale = 4.2) => {
      const slot =
        blastPool.find((b) => !b.active) ||
        blastPool.reduce((o, c) => (c.startTime < o.startTime ? c : o));
      slot.active = true;
      slot.startTime = performance.now();
      slot.durationMs = 420;
      slot.maxScale = maxScale;
      slot.mat.color.set(colorHex);
      slot.mat.opacity = 0.88;
      const y = getKingdomTerrainHeight(x, z) + 0.2;
      slot.mesh.position.set(x, y, z);
      slot.mesh.scale.set(0.4, 0.4, 1);
      slot.mesh.visible = true;
    };

    const seenFxIds = new Set<string>();

    const syncEntities = (now: number) => {
      const curr = kingdomRef.current;
      const me = curr.players.find((p) => p.id === myIdRef.current);
      const myTeamId = me?.teamId ?? myIdRef.current;

      // 1. Update Territory Borders & Prep Fog-of-War Veils
      for (const [slot, overlay] of zoneOverlays.entries()) {
        const ownerPlayer = curr.players.find((p) => p.cornerSlot === slot);
        if (curr.phaseStep === 'prep' && ownerPlayer) {
          overlay.borderGroup.visible = true;
          const isFriendly =
            ownerPlayer.id === myIdRef.current ||
            ownerPlayer.teamId === myTeamId;
          overlay.fogMesh.visible = !isFriendly;
        } else {
          overlay.borderGroup.visible = false;
          overlay.fogMesh.visible = false;
        }
      }

      // 2. Update Castles HP Bars & Destruction State
      for (const pl of curr.players) {
        const ch = castleHandles.get(pl.id);
        if (!ch) continue;
        const ratio = Math.max(0, Math.min(1, pl.castleHp / pl.castleMaxHp));
        ch.hpFillMesh.scale.x = Math.max(0.01, ratio);
        ch.hpFillMesh.position.x = -(1 - ratio) * 3.2;
        const hpMat = ch.hpFillMesh.material as THREE.MeshBasicMaterial;
        hpMat.color.set(
          ratio > 0.55 ? '#10B981' : ratio > 0.25 ? '#F59E0B' : '#EF4444',
        );
        ch.keepGroup.visible = pl.alive && pl.castleHp > 0;
        ch.ruinsGroup.visible = !pl.alive || pl.castleHp <= 0;
        ch.hpBarGroup.lookAt(camera.position);

        // Emit smoke/fire on damaged or fallen castles
        if (pl.castleHp < pl.castleMaxHp * 0.65 && Math.random() < 0.12) {
          const baseY = getKingdomTerrainHeight(pl.castleX, pl.castleZ);
          spawnSmoke(
            pl.castleX,
            baseY + (pl.castleHp <= 0 ? 1.5 : 4.0),
            pl.castleZ,
            pl.castleHp <= 0 || Math.random() < 0.45,
            1.4,
          );
        }
      }

      // 3. Update Strategic Marker Flags & Rings
      for (const sp of curr.strategicPoints) {
        const mh = strategicMarkers.get(sp.id);
        if (!mh) continue;
        if (sp.controlledColor) {
          const hex = KINGDOM_COLOR_THEME[sp.controlledColor].hex;
          mh.ringMat.color.set(hex);
          mh.ringMat.opacity = 0.72;
          mh.flagMat.color.set(hex);
          mh.flagMesh.position.y = 4.6 + Math.sin(now * 0.005) * 0.12;
        } else {
          mh.ringMat.color.set('#F8FAFC');
          mh.ringMat.opacity = 0.42;
          mh.flagMat.color.set('#CBD5E1');
        }
      }

      // 4. Sync Battalions
      const activeIds = new Set<string>();
      for (const bat of curr.battalions) {
        if (bat.count <= 0 || bat.hp <= 0) continue;
        activeIds.add(bat.id);

        if (!battalionHandles.has(bat.id)) {
          const spec = KINGDOM_UNIT_SPECS[bat.unitType];
          const handle = createKingdomBattalion3D(
            bat.id,
            bat.ownerId,
            bat.unitType,
            bat.color,
            bat.count,
            spec.rangeMeters,
          );
          battalionHandles.set(bat.id, handle);
          battalionHitMeshes.push(handle.hitMesh);
          const y = getKingdomTerrainHeight(bat.x, bat.z);
          handle.group.position.set(bat.x, y, bat.z);
          battalionRenderPos.set(bat.id, {
            x: bat.x,
            z: bat.z,
            facing: bat.facingRad,
            recoilUntil: 0,
          });
          scene.add(handle.group);
        }

        const handle = battalionHandles.get(bat.id)!;
        updateBattalionVisuals(
          handle,
          bat.count,
          bat.hp,
          bat.maxHp,
          bat.color,
          bat.unitType,
        );
        const isSelected = selectedIdRef.current === bat.id;
        handle.selectionRing.visible = isSelected;
        handle.rangeRing.visible = isSelected;
      }

      // Remove dead/merged battalions cleanly
      for (const [id, handle] of battalionHandles.entries()) {
        if (!activeIds.has(id)) {
          const hitIdx = battalionHitMeshes.indexOf(handle.hitMesh);
          if (hitIdx >= 0) battalionHitMeshes.splice(hitIdx, 1);
          scene.remove(handle.group);
          disposeObject3D(handle.group);
          battalionHandles.delete(id);
          battalionRenderPos.delete(id);
        }
      }

      // 5. Trigger Combat FX Events (Arrows, Catapult Boulders, Clashes, Castle Hits)
      for (const ev of curr.fxEvents) {
        if (seenFxIds.has(ev.id)) continue;
        seenFxIds.add(ev.id);

        const sy = getKingdomTerrainHeight(ev.fromX, ev.fromZ) + 1.1;
        const ty = getKingdomTerrainHeight(ev.toX, ev.toZ) + 0.7;

        if (ev.kind === 'arrow') {
          // Spawn 3 staggered arrows per archer volley for authentic battalion feel
          for (let a = 0; a < 3; a++) {
            const slot =
              arrowPool.find((p) => !p.active) ||
              arrowPool.reduce((o, c) => (c.startTime < o.startTime ? c : o));
            slot.active = true;
            slot.startTime = now + a * 55;
            slot.durationMs = 430;
            slot.sx = ev.fromX + (Math.random() - 0.5) * 1.8;
            slot.sy = sy;
            slot.sz = ev.fromZ + (Math.random() - 0.5) * 1.8;
            slot.tx = ev.toX + (Math.random() - 0.5) * 1.6;
            slot.ty = ty;
            slot.tz = ev.toZ + (Math.random() - 0.5) * 1.6;
            slot.mesh.visible = true;
          }
        } else if (ev.kind === 'catapult') {
          // Trigger throwing arm recoil on nearby firing catapults
          for (const bat of curr.battalions) {
            if (
              bat.unitType === 'catapult' &&
              Math.hypot(bat.x - ev.fromX, bat.z - ev.fromZ) < 3.0
            ) {
              const rp = battalionRenderPos.get(bat.id);
              if (rp) rp.recoilUntil = now + 450;
            }
          }
          // Fire 2 flaming boulders
          for (let b = 0; b < 2; b++) {
            const slot =
              boulderPool.find((p) => !p.active) ||
              boulderPool.reduce((o, c) => (c.startTime < o.startTime ? c : o));
            slot.active = true;
            slot.impacted = false;
            slot.startTime = now + b * 90;
            slot.durationMs = 740;
            slot.sx = ev.fromX + (Math.random() - 0.5) * 1.6;
            slot.sy = sy + 0.6;
            slot.sz = ev.fromZ + (Math.random() - 0.5) * 1.6;
            slot.tx = ev.toX + (Math.random() - 0.5) * 2.0;
            slot.ty = ty;
            slot.tz = ev.toZ + (Math.random() - 0.5) * 2.0;
            slot.mesh.visible = true;
          }
        } else if (ev.kind === 'clash') {
          spawnBlast(ev.toX, ev.toZ, KINGDOM_COLOR_THEME[ev.color].hex, 2.2);
          spawnSmoke(ev.toX, ty, ev.toZ, false, 0.85);
        } else if (ev.kind === 'castle_hit' || ev.kind === 'castle_burn') {
          spawnBlast(
            ev.toX,
            ev.toZ,
            ev.kind === 'castle_burn' ? '#EF4444' : '#F97316',
            ev.kind === 'castle_burn' ? 8.5 : 4.5,
          );
          for (let s = 0; s < (ev.kind === 'castle_burn' ? 8 : 3); s++) {
            spawnSmoke(
              ev.toX,
              ty + 1.5,
              ev.toZ,
              s % 2 === 0,
              ev.kind === 'castle_burn' ? 1.9 : 1.2,
            );
          }
        }
      }
      if (seenFxIds.size > 400) {
        const keep = new Set(curr.fxEvents.map((e) => e.id));
        for (const id of seenFxIds) {
          if (!keep.has(id)) seenFxIds.delete(id);
        }
      }
    };

    // Pointer Interaction: Tap Battalion/Castle + Draw Tactical Marching Ribbon
    let isDrawingPath = false;
    let drawingBattalionId: string | null = null;
    let rawDrawnPoints: KingdomWarPoint[] = [];
    let pointerDownClient = { x: 0, y: 0 };

    const getTerrainHitPoint = (
      clientX: number,
      clientY: number,
    ): KingdomWarPoint | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);
      const hits = _raycaster.intersectObject(terrainMesh, false);
      if (hits.length > 0) {
        return { x: hits[0].point.x, z: hits[0].point.z };
      }
      if (_raycaster.ray.intersectPlane(_groundPlane, _planeHit)) {
        return { x: _planeHit.x, z: _planeHit.z };
      }
      return null;
    };

    const updatePreviewRibbon = (pts: KingdomWarPoint[]) => {
      if (pts.length < 2) {
        previewLineGeo.setDrawRange(0, 0);
        previewLine.visible = false;
        return;
      }
      const count = Math.min(pts.length, MAX_PREVIEW_POINTS);
      for (let i = 0; i < count; i++) {
        const p = pts[i];
        const base = i * 3;
        previewPosArray[base] = p.x;
        previewPosArray[base + 1] = getKingdomTerrainHeight(p.x, p.z) + 0.45;
        previewPosArray[base + 2] = p.z;
      }
      previewPosAttr.needsUpdate = true;
      previewLineGeo.setDrawRange(0, count);
      previewLine.visible = true;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      pointerDownClient = { x: e.clientX, y: e.clientY };

      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);

      const batHits = _raycaster.intersectObjects(battalionHitMeshes, false);
      for (const hit of batHits) {
        const { battalionId, ownerId } = hit.object.userData as {
          battalionId?: string;
          ownerId?: string;
        };
        if (battalionId && ownerId === myIdRef.current) {
          onSelectBattalionRef.current(battalionId);
          isDrawingPath = true;
          drawingBattalionId = battalionId;
          controls.enabled = false;
          const bat = kingdomRef.current.battalions.find(
            (b) => b.id === battalionId,
          );
          rawDrawnPoints = bat ? [{ x: bat.x, z: bat.z }] : [];
          const gp = getTerrainHitPoint(e.clientX, e.clientY);
          if (gp) rawDrawnPoints.push(gp);
          updatePreviewRibbon(rawDrawnPoints);
          return;
        }
      }

      // If draw mode toggle is active and player already has a selected battalion, dragging anywhere draws its route
      if (drawModeRef.current && selectedIdRef.current) {
        const selBat = kingdomRef.current.battalions.find(
          (b) =>
            b.id === selectedIdRef.current && b.ownerId === myIdRef.current,
        );
        if (selBat) {
          isDrawingPath = true;
          drawingBattalionId = selBat.id;
          controls.enabled = false;
          rawDrawnPoints = [{ x: selBat.x, z: selBat.z }];
          const gp = getTerrainHitPoint(e.clientX, e.clientY);
          if (gp) rawDrawnPoints.push(gp);
          updatePreviewRibbon(rawDrawnPoints);
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isDrawingPath && drawingBattalionId) {
        const gp = getTerrainHitPoint(e.clientX, e.clientY);
        if (gp) {
          const last = rawDrawnPoints[rawDrawnPoints.length - 1];
          if (!last || Math.hypot(gp.x - last.x, gp.z - last.z) >= 1.2) {
            rawDrawnPoints.push(gp);
            updatePreviewRibbon(rawDrawnPoints);
          }
        }
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);
      const hits = _raycaster.intersectObjects(
        [...battalionHitMeshes, ...castleHitMeshes],
        false,
      );
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const handlePointerUp = (e: PointerEvent) => {
      const movedPx = Math.hypot(
        e.clientX - pointerDownClient.x,
        e.clientY - pointerDownClient.y,
      );

      if (isDrawingPath && drawingBattalionId) {
        isDrawingPath = false;
        controls.enabled = true;
        previewLine.visible = false;
        const simplified = simplifyWaypoints(rawDrawnPoints);
        if (simplified.length >= 2 || (movedPx > 12 && simplified.length >= 1)) {
          // Drop first anchor if identical to current position when user drew multiple segments
          const waypoints =
            simplified.length > 1 ? simplified.slice(1) : simplified;
          if (waypoints.length > 0) {
            onIssuePathRef.current(drawingBattalionId, waypoints);
          }
        } else if (movedPx <= 10) {
          // Was a simple tap to select the battalion
          onSelectBattalionRef.current(drawingBattalionId);
        }
        drawingBattalionId = null;
        rawDrawnPoints = [];
        return;
      }

      if (movedPx > 10) return; // Was camera pan/orbit drag

      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);

      // Check castle clicks first (Offer collaboration during 4P Prep, or March to Castle in Battle!)
      const castleHits = _raycaster.intersectObjects(castleHitMeshes, false);
      if (castleHits.length > 0) {
        const { playerId } = castleHits[0].object.userData as {
          playerId?: string;
        };
        if (playerId) {
          onCastleClickRef.current(playerId);
          return;
        }
      }

      // If a battalion is already selected and user taps terrain directly, march straight there;
      // otherwise during Prep, set custom Drop Beacon inside allowed territory!
      const gp = getTerrainHitPoint(e.clientX, e.clientY);
      if (!gp) return;

      if (selectedIdRef.current) {
        onIssuePathRef.current(selectedIdRef.current, [gp]);
        if (kingdomRef.current.phaseStep === 'prep') {
          const me = kingdomRef.current.players.find(
            (p) => p.id === myIdRef.current,
          );
          if (me) {
            const clamped = ensurePointOutsideCastleKeep(
              clampPointToAllowedPrepZones(
                gp,
                me,
                kingdomRef.current.players,
              ),
              me,
              kingdomRef.current.players,
            );
            onSetPlacementPointRef.current(clamped);
          }
        }
      } else if (kingdomRef.current.phaseStep === 'prep') {
        const me = kingdomRef.current.players.find(
          (p) => p.id === myIdRef.current,
        );
        if (me) {
          const clamped = ensurePointOutsideCastleKeep(
            clampPointToAllowedPrepZones(gp, me, kingdomRef.current.players),
            me,
            kingdomRef.current.players,
          );
          onSetPlacementPointRef.current(clamped);
        }
      }
    };

    // Keyboard WASD / Arrow Keys (Pan) + Q/E (Rotate) + +/- (Zoom)
    const pressedKeys = new Set<string>();
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (
        [
          'w',
          'a',
          's',
          'd',
          'q',
          'e',
          'arrowup',
          'arrowdown',
          'arrowleft',
          'arrowright',
        ].includes(k)
      ) {
        pressedKeys.add(k);
      } else if (e.key === '+' || e.key === '=') {
        const offset = camera.position.clone().sub(controls.target);
        offset.setLength(THREE.MathUtils.clamp(offset.length() - 10, 22, 132));
        camera.position.copy(controls.target).add(offset);
        controls.update();
      } else if (e.key === '-' || e.key === '_') {
        const offset = camera.position.clone().sub(controls.target);
        offset.setLength(THREE.MathUtils.clamp(offset.length() + 10, 22, 132));
        camera.position.copy(controls.target).add(offset);
        controls.update();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.key.toLowerCase());
    };
    const handleWindowBlur = () => {
      pressedKeys.clear();
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let pacingTimer: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;
    let lastFrameTime = performance.now();

    const renderFrame = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
      lastFrameTime = now;

      syncEntities(now);

      // Continuous Camera Pan / Rotate from UI Controls & Keyboard
      const drv = cameraDriveRef.current;
      const nowEpoch = performance.now();
      const driveActive =
        drv.panRight !== 0 ||
        drv.panForward !== 0 ||
        drv.rotateYaw !== 0 ||
        nowEpoch < drv.minHoldUntil;

      let keyForward = 0;
      let keyRight = 0;
      let keyYaw = 0;
      if (pressedKeys.has('w') || pressedKeys.has('arrowup')) keyForward += 1;
      if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) keyForward -= 1;
      if (pressedKeys.has('d') || pressedKeys.has('arrowright')) keyRight += 1;
      if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) keyRight -= 1;
      if (pressedKeys.has('q')) keyYaw += 1;
      if (pressedKeys.has('e')) keyYaw -= 1;

      const netForward = THREE.MathUtils.clamp(drv.panForward + keyForward, -1, 1);
      const netRight = THREE.MathUtils.clamp(drv.panRight + keyRight, -1, 1);
      const netYaw = THREE.MathUtils.clamp(drv.rotateYaw + keyYaw, -1, 1);

      if (driveActive && (netForward !== 0 || netRight !== 0 || netYaw !== 0)) {
        cameraGoalRef.current.active = false;
      }

      if (netForward !== 0 || netRight !== 0) {
        const camOffset = controls.target.clone().sub(camera.position);
        const horizLen = Math.hypot(camOffset.x, camOffset.z) || 1;
        const fx = camOffset.x / horizLen;
        const fz = camOffset.z / horizLen;
        const rx = -fz;
        const rz = fx;

        const distScale = THREE.MathUtils.clamp(
          camera.position.distanceTo(controls.target) / 56,
          0.65,
          1.85,
        );
        const speed = 38 * distScale * dt;
        const moveX = (fx * netForward + rx * netRight) * speed;
        const moveZ = (fz * netForward + rz * netRight) * speed;

        const nextTx = THREE.MathUtils.clamp(controls.target.x + moveX, -58, 58);
        const nextTz = THREE.MathUtils.clamp(controls.target.z + moveZ, -58, 58);
        const appliedX = nextTx - controls.target.x;
        const appliedZ = nextTz - controls.target.z;

        controls.target.x = nextTx;
        controls.target.z = nextTz;
        camera.position.x += appliedX;
        camera.position.z += appliedZ;
      }

      if (netYaw !== 0) {
        const offset = camera.position.clone().sub(controls.target);
        const angle = netYaw * 1.45 * dt;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const nx = offset.x * cos - offset.z * sin;
        const nz = offset.x * sin + offset.z * cos;
        offset.x = nx;
        offset.z = nz;
        camera.position.copy(controls.target).add(offset);
      }

      // Smooth camera quick-focus glide
      if (cameraGoalRef.current.active) {
        const gx = cameraGoalRef.current.targetX;
        const gz = cameraGoalRef.current.targetZ;
        const dx = gx - controls.target.x;
        const dz = gz - controls.target.z;
        const step = 1 - Math.exp(-8 * dt);
        controls.target.x += dx * step;
        controls.target.z += dz * step;
        camera.position.x += dx * step;
        camera.position.z += dz * step;
        if (Math.hypot(dx, dz) < 0.25) {
          cameraGoalRef.current.active = false;
        }
      }

      // Sync Custom Prep Placement Beacon
      const currPhase = kingdomRef.current.phaseStep;
      const dropPt = placementPointRef.current;
      if (currPhase === 'prep' && dropPt) {
        placementMarkerGroup.visible = true;
        const py = getKingdomTerrainHeight(dropPt.x, dropPt.z);
        placementMarkerGroup.position.set(dropPt.x, py + 0.16, dropPt.z);
        const ringPulse = 1 + Math.sin(now * 0.006) * 0.08;
        placeOuterRing.scale.set(ringPulse, ringPulse, 1);
        placeGem.position.y = 1.9 + Math.sin(now * 0.005) * 0.18;
        placeGem.rotation.y += dt * 1.8;
      } else {
        placementMarkerGroup.visible = false;
      }

      // Subtle animated water shimmer
      waterMesh.position.y = Math.sin(now * 0.0022) * 0.04;

      // Smooth battalion interpolation + marching/fighting figure animations
      const curr = kingdomRef.current;
      let selectedBatWaypoints: KingdomWarPoint[] | null = null;
      let selectedBatPos: KingdomWarPoint | null = null;

      for (const bat of curr.battalions) {
        const handle = battalionHandles.get(bat.id);
        const rp = battalionRenderPos.get(bat.id);
        if (!handle || !rp) continue;

        const lerpAlpha = 1 - Math.exp(-12 * dt);
        rp.x += (bat.x - rp.x) * lerpAlpha;
        rp.z += (bat.z - rp.z) * lerpAlpha;

        const y = getKingdomTerrainHeight(rp.x, rp.z);
        handle.group.position.set(rp.x, y, rp.z);

        // Smooth facing angle
        let dAng = bat.facingRad - rp.facing;
        while (dAng > Math.PI) dAng -= Math.PI * 2;
        while (dAng < -Math.PI) dAng += Math.PI * 2;
        rp.facing += dAng * lerpAlpha;
        handle.figuresGroup.rotation.y = rp.facing;

        // Billboard HP bar toward camera
        handle.hpBarGroup.lookAt(camera.position);

        // Animate miniature soldiers (marching step bob, sword lunge, catapult arm recoil)
        const isMoving = bat.waypoints.length > 0;
        if (bat.unitType === 'catapult') {
          const firing = now < rp.recoilUntil;
          const armAngle = firing
            ? 0.65 - ((rp.recoilUntil - now) / 450) * 1.2
            : -0.55;
          for (const arm of handle.catapultArms) {
            arm.rotation.x = armAngle;
          }
          if (isMoving) {
            handle.figuresGroup.position.y =
              Math.abs(Math.sin(now * 0.008)) * 0.07;
          } else {
            handle.figuresGroup.position.y = 0;
          }
        } else {
          for (let i = 0; i < handle.figures.length; i++) {
            const fig = handle.figures[i];
            if (!fig.visible) continue;
            if (bat.isFighting) {
              fig.position.y = Math.abs(Math.sin(now * 0.015 + i * 0.6)) * 0.14;
              fig.rotation.x = Math.sin(now * 0.018 + i) * 0.16;
            } else if (isMoving) {
              fig.position.y = Math.abs(Math.sin(now * 0.011 + i * 0.45)) * 0.1;
              fig.rotation.x = 0.08;
            } else {
              fig.position.y = 0;
              fig.rotation.x = 0;
            }
          }
        }

        if (handle.selectionRing.visible) {
          const pulse = 1 + Math.sin(now * 0.007) * 0.07;
          handle.selectionRing.scale.set(pulse, pulse, 1);
          if (bat.waypoints.length > 0) {
            selectedBatPos = { x: rp.x, z: rp.z };
            selectedBatWaypoints = bat.waypoints;
          }
        }
      }

      // Render active waypoints path ribbon for selected battalion
      if (selectedBatPos && selectedBatWaypoints && selectedBatWaypoints.length > 0) {
        const total = Math.min(1 + selectedBatWaypoints.length, MAX_WAYPOINT_POINTS);
        activeWaypointsArray[0] = selectedBatPos.x;
        activeWaypointsArray[1] =
          getKingdomTerrainHeight(selectedBatPos.x, selectedBatPos.z) + 0.45;
        activeWaypointsArray[2] = selectedBatPos.z;
        for (let i = 1; i < total; i++) {
          const w = selectedBatWaypoints[i - 1];
          const base = i * 3;
          activeWaypointsArray[base] = w.x;
          activeWaypointsArray[base + 1] =
            getKingdomTerrainHeight(w.x, w.z) + 0.45;
          activeWaypointsArray[base + 2] = w.z;
        }
        activeWaypointsAttr.needsUpdate = true;
        activeWaypointsGeo.setDrawRange(0, total);
        activeWaypointsLine.visible = true;
      } else {
        activeWaypointsGeo.setDrawRange(0, 0);
        activeWaypointsLine.visible = false;
      }

      // Animate Arrows
      for (const arr of arrowPool) {
        if (!arr.active) continue;
        if (now < arr.startTime) {
          arr.mesh.visible = false;
          continue;
        }
        arr.mesh.visible = true;
        const u = (now - arr.startTime) / arr.durationMs;
        if (u >= 1) {
          arr.active = false;
          arr.mesh.visible = false;
          continue;
        }
        const arc = Math.sin(u * Math.PI) * 3.8;
        _arrowPos.set(
          arr.sx + (arr.tx - arr.sx) * u,
          arr.sy + (arr.ty - arr.sy) * u + arc,
          arr.sz + (arr.tz - arr.sz) * u,
        );
        const u2 = Math.min(1, u + 0.05);
        const arc2 = Math.sin(u2 * Math.PI) * 3.8;
        _arrowNext.set(
          arr.sx + (arr.tx - arr.sx) * u2,
          arr.sy + (arr.ty - arr.sy) * u2 + arc2,
          arr.sz + (arr.tz - arr.sz) * u2,
        );
        arr.mesh.position.copy(_arrowPos);
        arr.mesh.lookAt(_arrowNext);
      }

      // Animate Catapult Flaming Boulders
      for (const b of boulderPool) {
        if (!b.active) continue;
        if (now < b.startTime) {
          b.mesh.visible = false;
          continue;
        }
        b.mesh.visible = true;
        const u = (now - b.startTime) / b.durationMs;
        if (u >= 1) {
          b.active = false;
          b.mesh.visible = false;
          if (!b.impacted) {
            b.impacted = true;
            spawnBlast(b.tx, b.tz, '#F97316', 4.4);
            spawnSmoke(b.tx, b.ty, b.tz, true, 1.3);
            spawnSmoke(b.tx, b.ty + 0.5, b.tz, false, 1.4);
          }
          continue;
        }
        const arc = Math.sin(u * Math.PI) * 7.8;
        b.mesh.position.set(
          b.sx + (b.tx - b.sx) * u,
          b.sy + (b.ty - b.sy) * u + arc,
          b.sz + (b.tz - b.sz) * u,
        );
        b.mesh.rotation.x += dt * 9;
        b.mesh.rotation.y += dt * 7;
      }

      // Animate Smoke & Fire Puffs
      for (const puff of smokePool) {
        if (!puff.active) continue;
        const u = (now - puff.startTime) / puff.durationMs;
        if (u >= 1) {
          puff.active = false;
          puff.mesh.visible = false;
          continue;
        }
        const t = u;
        puff.mesh.position.set(
          puff.sx + puff.vx * t,
          puff.sy + puff.vy * t,
          puff.sz + puff.vz * t,
        );
        const s = puff.startScale + (puff.endScale - puff.startScale) * t;
        puff.mesh.scale.setScalar(s);
        puff.mat.opacity = (1 - t) * 0.72;
      }

      // Animate Ground Impact Blast Waves
      for (const wave of blastPool) {
        if (!wave.active) continue;
        const u = (now - wave.startTime) / wave.durationMs;
        if (u >= 1) {
          wave.active = false;
          wave.mesh.visible = false;
          continue;
        }
        const easeOut = 1 - Math.pow(1 - u, 3);
        const s = 0.4 + easeOut * wave.maxScale;
        wave.mesh.scale.set(s, s, 1);
        wave.mat.opacity = 0.85 * (1 - u);
      }

      controls.update();
      _lookTarget.copy(controls.target);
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
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      controls.dispose();
      disposeObject3D(worldGroup);
      disposeObject3D(placementMarkerGroup);
      for (const ch of castleHandles.values()) disposeObject3D(ch.group);
      for (const bh of battalionHandles.values()) disposeObject3D(bh.group);
      previewLineGeo.dispose();
      previewLineMat.dispose();
      activeWaypointsGeo.dispose();
      activeWaypointsMat.dispose();
      arrowShaftGeo.dispose();
      arrowShaftMat.dispose();
      arrowTipGeo.dispose();
      arrowTipMat.dispose();
      boulderGeo.dispose();
      boulderMat.dispose();
      smokeGeo.dispose();
      for (const sp of smokePool) sp.mat.dispose();
      blastGeo.dispose();
      for (const bw of blastPool) bw.mat.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
    />
  );
}
