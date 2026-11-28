import * as THREE from 'three';
import type {
  KingdomWarColorId,
  KingdomWarCornerSlot,
  KingdomWarUnitType,
} from '../types/game.ts';
import {
  KINGDOM_BRIDGES,
  KINGDOM_COLOR_THEME,
  KINGDOM_CORNER_ZONES,
  KINGDOM_HILLS,
  KINGDOM_MAP_HALF,
  getKingdomTerrainHeight,
  getRiverCenterZ,
  isOnBridge,
} from '../utils/kingdomWarRules.ts';

export interface KingdomCastle3DHandle {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  flagMat: THREE.MeshStandardMaterial;
  hpFillMesh: THREE.Mesh;
  hpBgMesh: THREE.Mesh;
  hpBarGroup: THREE.Group;
  ruinsGroup: THREE.Group;
  keepGroup: THREE.Group;
}

export interface KingdomZoneOverlayHandle {
  slot: KingdomWarCornerSlot;
  borderGroup: THREE.Group;
  fogMesh: THREE.Mesh;
  fogMat: THREE.MeshBasicMaterial;
}

export interface KingdomStrategicMarkerHandle {
  id: string;
  ringMat: THREE.MeshBasicMaterial;
  flagMat: THREE.MeshStandardMaterial;
  flagMesh: THREE.Mesh;
}

export interface KingdomBattalion3DHandle {
  group: THREE.Group;
  figuresGroup: THREE.Group;
  figures: THREE.Group[];
  catapultArms: THREE.Group[];
  selectionRing: THREE.Mesh;
  rangeRing: THREE.Mesh;
  hitMesh: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpFillMesh: THREE.Mesh;
  countSprite: THREE.Sprite;
  countTex: THREE.CanvasTexture;
  lastRenderedCount: number;
  lastHpRatio: number;
}

export interface KingdomWorld3DResult {
  worldGroup: THREE.Group;
  terrainMesh: THREE.Mesh;
  waterMesh: THREE.Mesh;
  strategicMarkers: Map<string, KingdomStrategicMarkerHandle>;
  zoneOverlays: Map<KingdomWarCornerSlot, KingdomZoneOverlayHandle>;
}

const _tmpColor = new THREE.Color();

export function buildKingdomWorld3D(): KingdomWorld3DResult {
  const worldGroup = new THREE.Group();

  // 1. Expansive continuous surrounding horizon plain (seamless natural world, no floating void edge)
  const outerGroundGeo = new THREE.PlaneGeometry(340, 340);
  outerGroundGeo.rotateX(-Math.PI / 2);
  const outerGroundMat = new THREE.MeshStandardMaterial({
    color: '#93AB82',
    roughness: 0.92,
    metalness: 0.0,
  });
  const outerGround = new THREE.Mesh(outerGroundGeo, outerGroundMat);
  outerGround.position.y = -0.88;
  worldGroup.add(outerGround);

  // 2. Main 120m × 120m High-Res Open Terrain with Heightmap + Vertex Coloring
  const segs = 96;
  const terrainGeo = new THREE.PlaneGeometry(
    KINGDOM_MAP_HALF * 2,
    KINGDOM_MAP_HALF * 2,
    segs,
    segs,
  );
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);

  const cGrass = new THREE.Color('#6F9B58');
  const cCorner = new THREE.Color('#7BA663');
  const cHill = new THREE.Color('#828D6E');
  const cPeak = new THREE.Color('#9CA38E');
  const cBank = new THREE.Color('#C2AF84');
  const cRiverBed = new THREE.Color('#5A6D63');
  const cRoad = new THREE.Color('#B7A47D');

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const h = getKingdomTerrainHeight(vx, vz);
    posAttr.setY(i, h);

    const rz = getRiverCenterZ(vx);
    const rDist = Math.abs(vz - rz);
    const onCorner = Math.abs(vx) >= 24 && Math.abs(vz) >= 24;

    if (!isOnBridge(vx, vz) && rDist < 3.5) {
      _tmpColor.copy(cRiverBed).lerp(cBank, rDist / 3.5);
    } else if (!isOnBridge(vx, vz) && rDist < 5.6) {
      _tmpColor.copy(cBank).lerp(cGrass, (rDist - 3.5) / 2.1);
    } else if (h >= 2.2) {
      _tmpColor.copy(cHill).lerp(cPeak, Math.min(1, (h - 2.2) / 1.4));
    } else if (h >= 0.85) {
      _tmpColor.copy(cGrass).lerp(cHill, (h - 0.85) / 1.35);
    } else if (onCorner) {
      _tmpColor.copy(cCorner);
    } else {
      // Subtle dirt trails leading toward bridges
      const nearBridgeRoad = KINGDOM_BRIDGES.some(
        (b) => Math.abs(vx - b.x) < 2.2 && Math.abs(vz) < 26,
      );
      _tmpColor.copy(nearBridgeRoad ? cRoad : cGrass);
    }

    // Subtle organic variation
    const n = (Math.sin(vx * 0.31) * Math.cos(vz * 0.27)) * 0.03;
    colors[i * 3] = Math.min(1, Math.max(0, _tmpColor.r + n));
    colors[i * 3 + 1] = Math.min(1, Math.max(0, _tmpColor.g + n));
    colors[i * 3 + 2] = Math.min(1, Math.max(0, _tmpColor.b + n));
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  worldGroup.add(terrainMesh);

  // 3. Winding 3D River Water Ribbon
  const riverSteps = 120;
  const riverWidth = 8.4;
  const riverVerts: number[] = [];
  const riverUvs: number[] = [];
  const riverIndices: number[] = [];
  for (let i = 0; i <= riverSteps; i++) {
    const x = -KINGDOM_MAP_HALF + (i / riverSteps) * (KINGDOM_MAP_HALF * 2);
    const cz = getRiverCenterZ(x);
    riverVerts.push(x, -0.32, cz - riverWidth / 2);
    riverVerts.push(x, -0.32, cz + riverWidth / 2);
    riverUvs.push(i / 8, 0);
    riverUvs.push(i / 8, 1);
    if (i < riverSteps) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      riverIndices.push(a, b, c, b, d, c);
    }
  }
  const waterGeo = new THREE.BufferGeometry();
  waterGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(riverVerts, 3),
  );
  waterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(riverUvs, 2));
  waterGeo.setIndex(riverIndices);
  waterGeo.computeVertexNormals();

  const waterMat = new THREE.MeshStandardMaterial({
    color: '#2B87A8',
    roughness: 0.16,
    metalness: 0.22,
    transparent: true,
    opacity: 0.88,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  worldGroup.add(waterMesh);

  // 4. Three Arched 3D Stone & Timber Bridges
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#78716C',
    roughness: 0.78,
    metalness: 0.06,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: '#8B5A2B',
    roughness: 0.72,
    metalness: 0.04,
  });
  const trimStoneMat = new THREE.MeshStandardMaterial({
    color: '#A8A29E',
    roughness: 0.7,
    metalness: 0.08,
  });

  for (const bridge of KINGDOM_BRIDGES) {
    const cz = getRiverCenterZ(bridge.x);
    const bGroup = new THREE.Group();
    bGroup.position.set(bridge.x, 0, cz);

    const spanZ = 10.6;
    const widthX = bridge.halfWidth * 1.9;

    const deckGeo = new THREE.BoxGeometry(widthX, 0.45, spanZ);
    const deck = new THREE.Mesh(deckGeo, timberMat);
    deck.position.y = 0.75;
    bGroup.add(deck);

    // Stone arch side parapets & posts
    const wallGeo = new THREE.BoxGeometry(0.55, 0.95, spanZ);
    const leftWall = new THREE.Mesh(wallGeo, stoneMat);
    leftWall.position.set(-widthX / 2 + 0.2, 1.05, 0);
    bGroup.add(leftWall);

    const rightWall = new THREE.Mesh(wallGeo, stoneMat);
    rightWall.position.set(widthX / 2 - 0.2, 1.05, 0);
    bGroup.add(rightWall);

    const pillarGeo = new THREE.BoxGeometry(0.85, 1.5, 0.85);
    for (const px of [-widthX / 2 + 0.2, widthX / 2 - 0.2]) {
      for (const pz of [-spanZ / 2 + 0.45, 0, spanZ / 2 - 0.45]) {
        const pillar = new THREE.Mesh(pillarGeo, trimStoneMat);
        pillar.position.set(px, 1.2, pz);
        bGroup.add(pillar);
      }
    }

    worldGroup.add(bGroup);
  }

  // 5. Strategic Landmarks + Capture Rings
  const strategicMarkers = new Map<string, KingdomStrategicMarkerHandle>();
  const addStrategicLandmark = (
    id: string,
    x: number,
    z: number,
    radius: number,
  ) => {
    const y = getKingdomTerrainHeight(x, z);
    const mGroup = new THREE.Group();
    mGroup.position.set(x, y, z);

    const ringGeo = new THREE.RingGeometry(radius - 0.45, radius, 40);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#F8FAFC',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.18;
    mGroup.add(ring);

    const poleGeo = new THREE.CylinderGeometry(0.09, 0.11, 5.2, 10);
    const poleMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      metalness: 0.4,
      roughness: 0.5,
    });
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 2.6;
    mGroup.add(pole);

    const flagGeo = new THREE.BoxGeometry(1.9, 1.1, 0.08);
    const flagMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.6,
    });
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(0.95, 4.5, 0);
    mGroup.add(flagMesh);

    if (id === 'watchtower') {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 2.1, 3.6, 8),
        stoneMat,
      );
      base.position.set(-2.6, 1.8, 0);
      mGroup.add(base);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.15, 1.8, 8),
        timberMat,
      );
      roof.position.set(-2.6, 4.4, 0);
      mGroup.add(roof);
    } else if (id === 'bastion') {
      const keep = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 2.2, 3.4),
        stoneMat,
      );
      keep.position.set(2.8, 1.1, 0);
      mGroup.add(keep);
      const topRim = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.45, 3.8),
        trimStoneMat,
      );
      topRim.position.set(2.8, 2.35, 0);
      mGroup.add(topRim);
    } else if (id === 'oasis') {
      const pool = new THREE.Mesh(
        new THREE.CylinderGeometry(2.7, 2.7, 0.14, 22),
        waterMat,
      );
      pool.position.set(-2.4, 0.1, 1.4);
      mGroup.add(pool);

      const tentMat = new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        roughness: 0.7,
      });
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.8, 4), tentMat);
      tent.position.set(2.4, 0.9, -1.2);
      tent.rotation.y = Math.PI / 4;
      mGroup.add(tent);
    }

    worldGroup.add(mGroup);
    strategicMarkers.set(id, { id, ringMat, flagMat, flagMesh });
  };

  addStrategicLandmark('watchtower', 0, -26, 7.5);
  addStrategicLandmark('bridge', 0, getRiverCenterZ(0), 6.5);
  addStrategicLandmark('bastion', 0, 26, 7.5);
  addStrategicLandmark('oasis', 31, -6, 7.2);

  // 6. Natural Environmental Props (Trees & Granite Rocks along hills/edges)
  const trunkMat = new THREE.MeshStandardMaterial({
    color: '#6B4423',
    roughness: 0.85,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: '#3B7A4A',
    roughness: 0.78,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#78827C',
    roughness: 0.85,
  });

  const treeCoords: Array<[number, number, number]> = [
    [-16, -24, 1.1],
    [16, -24, 1.0],
    [-15, 25, 1.15],
    [16, 25, 0.95],
    [-38, 12, 1.2],
    [-35, -10, 1.05],
    [39, 8, 1.1],
    [35, -13, 1.0],
    [-12, -39, 1.1],
    [12, -41, 1.0],
    [-13, 40, 1.05],
    [13, 39, 1.15],
    [-55, -2, 1.2],
    [55, 2, 1.15],
  ];

  for (const [tx, tz, s] of treeCoords) {
    const ty = getKingdomTerrainHeight(tx, tz);
    const tree = new THREE.Group();
    tree.position.set(tx, ty, tz);
    tree.scale.setScalar(s);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.34, 1.6, 8),
      trunkMat,
    );
    trunk.position.y = 0.8;
    tree.add(trunk);

    const crown1 = new THREE.Mesh(
      new THREE.ConeGeometry(1.35, 2.2, 8),
      foliageMat,
    );
    crown1.position.y = 2.3;
    tree.add(crown1);

    const crown2 = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 1.7, 8),
      foliageMat,
    );
    crown2.position.y = 3.4;
    tree.add(crown2);

    worldGroup.add(tree);
  }

  for (const hill of KINGDOM_HILLS) {
    for (let k = 0; k < 3; k++) {
      const ang = k * 2.1 + hill.x * 0.1;
      const rx = hill.x + Math.cos(ang) * (hill.radius * 0.65);
      const rz = hill.z + Math.sin(ang) * (hill.radius * 0.65);
      const ry = getKingdomTerrainHeight(rx, rz);
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.75 + (k % 2) * 0.35, 0),
        rockMat,
      );
      rock.position.set(rx, ry + 0.35, rz);
      rock.rotation.set(k * 0.5, k * 1.2, 0.2);
      worldGroup.add(rock);
    }
  }

  // 7. Territory Border Walls & Fog-of-War Veils for Prep Phase
  const zoneOverlays = new Map<KingdomWarCornerSlot, KingdomZoneOverlayHandle>();
  ([0, 1, 2, 3] as KingdomWarCornerSlot[]).forEach((slot) => {
    const zone = KINGDOM_CORNER_ZONES[slot];
    const borderGroup = new THREE.Group();
    const spanX = zone.maxX - zone.minX;
    const spanZ = zone.maxZ - zone.minZ;
    const cx = (zone.minX + zone.maxX) / 2;
    const cz = (zone.minZ + zone.maxZ) / 2;

    const wallMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B',
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const addBorderEdge = (
      px: number,
      pz: number,
      len: number,
      rotY: number,
    ) => {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.6), wallMat);
      wall.position.set(px, 0.95, pz);
      wall.rotation.y = rotY;
      borderGroup.add(wall);
    };

    // Inner-facing borders separating corner from middle battlefield
    const innerX = zone.castleX < 0 ? zone.maxX : zone.minX;
    const innerZ = zone.castleZ < 0 ? zone.maxZ : zone.minZ;
    addBorderEdge(cx, innerZ, spanX, 0);
    addBorderEdge(innerX, cz, spanZ, Math.PI / 2);

    const fogGeo = new THREE.BoxGeometry(spanX, 5.2, spanZ);
    const fogMat = new THREE.MeshBasicMaterial({
      color: '#CBD5E1',
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const fogMesh = new THREE.Mesh(fogGeo, fogMat);
    fogMesh.position.set(cx, 2.75, cz);
    fogMesh.visible = false;

    worldGroup.add(borderGroup);
    worldGroup.add(fogMesh);
    zoneOverlays.set(slot, { slot, borderGroup, fogMesh, fogMat });
  });

  return {
    worldGroup,
    terrainMesh,
    waterMesh,
    strategicMarkers,
    zoneOverlays,
  };
}

export function buildKingdomCastle3D(
  playerId: string,
  color: KingdomWarColorId,
  x: number,
  z: number,
): KingdomCastle3DHandle {
  const theme = KINGDOM_COLOR_THEME[color];
  const group = new THREE.Group();
  const baseY = getKingdomTerrainHeight(x, z);
  group.position.set(x, baseY, z);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#CBD5E1',
    roughness: 0.68,
    metalness: 0.06,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: '#64748B',
    roughness: 0.74,
    metalness: 0.08,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: theme.hex,
    roughness: 0.45,
    metalness: 0.08,
  });
  const flagMat = new THREE.MeshStandardMaterial({
    color: theme.bannerHex,
    roughness: 0.5,
  });
  const gateMat = new THREE.MeshStandardMaterial({
    color: '#78350F',
    roughness: 0.78,
  });

  const keepGroup = new THREE.Group();
  group.add(keepGroup);

  // Courtyard stone plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.65, 9.6),
    darkStoneMat,
  );
  plinth.position.y = 0.32;
  keepGroup.add(plinth);

  // Central keep
  const keep = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 4.4, 5.2),
    stoneMat,
  );
  keep.position.y = 2.6;
  keepGroup.add(keep);

  // Keep roof
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(4.1, 2.6, 4), roofMat);
  keepRoof.position.y = 6.1;
  keepRoof.rotation.y = Math.PI / 4;
  keepGroup.add(keepRoof);

  // Wooden gate facing center of battlefield
  const towardCenterAngle = Math.atan2(-x, -z);
  const gate = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.3, 0.5), gateMat);
  gate.position.set(
    Math.sin(towardCenterAngle) * 2.6,
    1.65,
    Math.cos(towardCenterAngle) * 2.6,
  );
  gate.rotation.y = towardCenterAngle;
  keepGroup.add(gate);

  // 4 Corner Towers
  for (const tx of [-3.6, 3.6]) {
    for (const tz of [-3.6, 3.6]) {
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.35, 5.2, 10),
        stoneMat,
      );
      tower.position.set(tx, 2.8, tz);
      keepGroup.add(tower);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.8, 10), roofMat);
      cap.position.set(tx, 6.2, tz);
      keepGroup.add(cap);
    }
  }

  // Flagpole & Royal Banner
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 3.4, 8),
    darkStoneMat,
  );
  pole.position.y = 8.4;
  keepGroup.add(pole);

  const banner = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 0.1), flagMat);
  banner.position.set(1.2, 9.4, 0);
  keepGroup.add(banner);

  // Ruins group (shown when castle destroyed)
  const ruinsGroup = new THREE.Group();
  ruinsGroup.visible = false;
  const charMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.92,
  });
  for (let i = 0; i < 6; i++) {
    const rubble = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.2 + (i % 3) * 0.5, 0),
      charMat,
    );
    const a = (i / 6) * Math.PI * 2;
    rubble.position.set(Math.cos(a) * 2.4, 0.85, Math.sin(a) * 2.4);
    ruinsGroup.add(rubble);
  }
  group.add(ruinsGroup);

  // World-space Castle HP Bar
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, 11.4, 0);
  const hpBgMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 0.8),
    new THREE.MeshBasicMaterial({ color: '#0F172A', side: THREE.DoubleSide }),
  );
  hpBarGroup.add(hpBgMesh);

  const hpFillMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 0.54),
    new THREE.MeshBasicMaterial({ color: '#10B981', side: THREE.DoubleSide }),
  );
  hpFillMesh.position.z = 0.03;
  hpBarGroup.add(hpFillMesh);
  group.add(hpBarGroup);

  // Generous clickable hit box for Offer Collaboration / Target Castle
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.6, 10.5, 14),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 5.2;
  hitMesh.userData = { kind: 'castle', playerId };
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    flagMat,
    hpFillMesh,
    hpBgMesh,
    hpBarGroup,
    ruinsGroup,
    keepGroup,
  };
}

// Shared low-poly soldier geometries so even 16 battalions × 20 soldiers run effortlessly at 60fps
const sharedBodyGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.62, 8);
const sharedHeadGeo = new THREE.SphereGeometry(0.17, 10, 8);
const sharedShieldGeo = new THREE.BoxGeometry(0.08, 0.44, 0.34);
const sharedSwordGeo = new THREE.BoxGeometry(0.06, 0.54, 0.07);
const sharedHalberdGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.96, 6);
const sharedHelmGeo = new THREE.CylinderGeometry(0.19, 0.2, 0.16, 8);
const sharedBowGeo = new THREE.TorusGeometry(0.24, 0.03, 6, 10, Math.PI);
const sharedWoodBox = new THREE.BoxGeometry(0.9, 0.24, 1.3);
const sharedWheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10);
const sharedArmGeo = new THREE.BoxGeometry(0.12, 0.95, 0.12);
const sharedBoulderGeo = new THREE.DodecahedronGeometry(0.22, 0);

function drawBattalionCountBadge(
  ctx: CanvasRenderingContext2D,
  count: number,
  colorHex: string,
  unitType: KingdomWarUnitType,
) {
  ctx.clearRect(0, 0, 128, 64);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(14, 8, 100, 48, 14);
  ctx.fill();

  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 4;
  ctx.stroke();

  const icon =
    unitType === 'catapult'
      ? '⚙'
      : unitType === 'archer'
        ? '➴'
        : unitType === 'armored'
          ? '⛨'
          : '⚔';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${count}`, 64, 33);
}

export function createKingdomBattalion3D(
  battalionId: string,
  ownerId: string,
  unitType: KingdomWarUnitType,
  color: KingdomWarColorId,
  initialCount: number,
  rangeMeters: number,
): KingdomBattalion3DHandle {
  const theme = KINGDOM_COLOR_THEME[color];
  const group = new THREE.Group();
  group.userData = { kind: 'battalion', battalionId, ownerId };

  const tunicMat = new THREE.MeshStandardMaterial({
    color: theme.hex,
    roughness: 0.5,
    metalness: 0.06,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#F1C29B',
    roughness: 0.65,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#CBD5E1',
    roughness: 0.26,
    metalness: 0.72,
  });
  const darkArmorMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.32,
    metalness: 0.68,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#7C4A22',
    roughness: 0.74,
  });
  const fireRockMat = new THREE.MeshStandardMaterial({
    color: '#F97316',
    emissive: '#EA580C',
    emissiveIntensity: 0.7,
    roughness: 0.4,
  });

  // Selection halo under battalion
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.85, 32),
    new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    }),
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.14;
  selectionRing.visible = false;
  group.add(selectionRing);

  // Subtle range preview ring when selected (shows 10m archers or 20m catapults!)
  const rangeRing = new THREE.Mesh(
    new THREE.RingGeometry(Math.max(1, rangeMeters - 0.25), rangeMeters, 48),
    new THREE.MeshBasicMaterial({
      color: theme.hex,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  rangeRing.rotation.x = -Math.PI / 2;
  rangeRing.position.y = 0.12;
  rangeRing.visible = false;
  group.add(rangeRing);

  // Soft team base ring
  const baseDisc = new THREE.Mesh(
    new THREE.RingGeometry(1.9, 2.25, 28),
    new THREE.MeshBasicMaterial({
      color: theme.hex,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  baseDisc.rotation.x = -Math.PI / 2;
  baseDisc.position.y = 0.1;
  group.add(baseDisc);

  const figuresGroup = new THREE.Group();
  group.add(figuresGroup);

  const figures: THREE.Group[] = [];
  const catapultArms: THREE.Group[] = [];

  if (unitType === 'catapult') {
    const offsets: Array<[number, number]> = [
      [-1.1, -0.7],
      [1.1, -0.7],
      [-1.3, 0.85],
      [0, 0.85],
      [1.3, 0.85],
    ];
    for (let i = 0; i < 5; i++) {
      const cat = new THREE.Group();
      const [ox, oz] = offsets[i];
      cat.position.set(ox, 0, oz);

      const frame = new THREE.Mesh(sharedWoodBox, woodMat);
      frame.position.y = 0.32;
      cat.add(frame);

      for (const wx of [-0.52, 0.52]) {
        for (const wz of [-0.46, 0.46]) {
          const wheel = new THREE.Mesh(sharedWheelGeo, woodMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, 0.26, wz);
          cat.add(wheel);
        }
      }

      const armPivot = new THREE.Group();
      armPivot.position.set(0, 0.44, 0.3);
      const arm = new THREE.Mesh(sharedArmGeo, woodMat);
      arm.position.y = 0.45;
      armPivot.add(arm);

      const boulder = new THREE.Mesh(sharedBoulderGeo, fireRockMat);
      boulder.position.set(0, 0.95, 0);
      armPivot.add(boulder);

      armPivot.rotation.x = -0.55;
      cat.add(armPivot);
      catapultArms.push(armPivot);

      const bannerFlag = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.22, 0.04),
        tunicMat,
      );
      bannerFlag.position.set(0.35, 0.75, -0.45);
      cat.add(bannerFlag);

      figures.push(cat);
      figuresGroup.add(cat);
    }
  } else {
    // 20-soldier infantry / archer formation (5 columns × 4 rows)
    const cols = 5;
    const rows = 4;
    for (let i = 0; i < 20; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const fig = new THREE.Group();
      fig.position.set((c - 2) * 0.72, 0, (r - 1.5) * 0.72);

      const body = new THREE.Mesh(
        sharedBodyGeo,
        unitType === 'armored' ? darkArmorMat : tunicMat,
      );
      body.position.y = 0.34;
      fig.add(body);

      const head = new THREE.Mesh(sharedHeadGeo, skinMat);
      head.position.y = 0.78;
      fig.add(head);

      if (unitType === 'warrior') {
        const shield = new THREE.Mesh(sharedShieldGeo, tunicMat);
        shield.position.set(-0.24, 0.42, 0.14);
        fig.add(shield);

        const sword = new THREE.Mesh(sharedSwordGeo, steelMat);
        sword.position.set(0.24, 0.56, 0.22);
        sword.rotation.x = 0.35;
        fig.add(sword);
      } else if (unitType === 'armored') {
        const helm = new THREE.Mesh(sharedHelmGeo, steelMat);
        helm.position.y = 0.87;
        fig.add(helm);

        const shield = new THREE.Mesh(sharedShieldGeo, steelMat);
        shield.scale.set(1.2, 1.35, 1.25);
        shield.position.set(-0.27, 0.42, 0.16);
        fig.add(shield);

        const halberd = new THREE.Mesh(sharedHalberdGeo, steelMat);
        halberd.position.set(0.27, 0.68, 0.18);
        halberd.rotation.x = 0.2;
        fig.add(halberd);
      } else {
        // Archer
        const bow = new THREE.Mesh(sharedBowGeo, woodMat);
        bow.position.set(0.16, 0.52, 0.25);
        bow.rotation.y = Math.PI / 2;
        fig.add(bow);
      }

      figures.push(fig);
      figuresGroup.add(fig);
    }
  }

  // Visible count + HP bar floating cleanly above battalion
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, 2.3, 0);

  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.36),
    new THREE.MeshBasicMaterial({ color: '#0F172A', side: THREE.DoubleSide }),
  );
  hpBarGroup.add(hpBg);

  const hpFillMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 0.22),
    new THREE.MeshBasicMaterial({ color: theme.hex, side: THREE.DoubleSide }),
  );
  hpFillMesh.position.z = 0.02;
  hpBarGroup.add(hpFillMesh);
  group.add(hpBarGroup);

  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 128;
  badgeCanvas.height = 64;
  const badgeCtx = badgeCanvas.getContext('2d')!;
  drawBattalionCountBadge(badgeCtx, initialCount, theme.hex, unitType);
  const countTex = new THREE.CanvasTexture(badgeCanvas);
  countTex.colorSpace = THREE.SRGBColorSpace;
  const countSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: countTex, transparent: true }),
  );
  countSprite.position.set(0, 3.25, 0);
  countSprite.scale.set(2.4, 1.2, 1);
  group.add(countSprite);

  // Generous clickable raycast cylinder
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(2.7, 2.7, 3.4, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.6;
  hitMesh.userData = { kind: 'battalion', battalionId, ownerId };
  group.add(hitMesh);

  return {
    group,
    figuresGroup,
    figures,
    catapultArms,
    selectionRing,
    rangeRing,
    hitMesh,
    hpBarGroup,
    hpFillMesh,
    countSprite,
    countTex,
    lastRenderedCount: initialCount,
    lastHpRatio: 1,
  };
}

export function updateBattalionVisuals(
  handle: KingdomBattalion3DHandle,
  count: number,
  hp: number,
  maxHp: number,
  color: KingdomWarColorId,
  unitType: KingdomWarUnitType,
): void {
  if (handle.lastRenderedCount !== count) {
    handle.lastRenderedCount = count;
    const totalSlots = handle.figures.length;
    for (let i = 0; i < totalSlots; i++) {
      handle.figures[i].visible = i < count;
    }
    const ctx = (handle.countTex.image as HTMLCanvasElement).getContext('2d');
    if (ctx) {
      drawBattalionCountBadge(
        ctx,
        count,
        KINGDOM_COLOR_THEME[color].hex,
        unitType,
      );
      handle.countTex.needsUpdate = true;
    }
  }

  const ratio = Math.max(0.02, Math.min(1, hp / Math.max(1, maxHp)));
  if (Math.abs(handle.lastHpRatio - ratio) > 0.01) {
    handle.lastHpRatio = ratio;
    handle.hpFillMesh.scale.x = ratio;
    handle.hpFillMesh.position.x = -(1 - ratio) * 1.5;
  }
}
