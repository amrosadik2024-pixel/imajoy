import * as THREE from 'three';
import type { ButtleGateDir } from '../types/game.ts';

export const TILE_STEP = 1.48;
export const TILE_SIZE = 1.36;
export const TILE_TOP_Y = 0.22;

export function tileToWorldX(col: number, gridSize = 6): number {
  return (col - (gridSize - 1) / 2) * TILE_STEP;
}

export function tileToWorldZ(row: number, gridSize = 6): number {
  return (row - (gridSize - 1) / 2) * TILE_STEP;
}

export function getBoardFrameSize(gridSize = 6): number {
  return gridSize * TILE_STEP + 0.52;
}

function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const half = size / 2;
  const r = Math.min(radius, half * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-half + r, -half);
  s.lineTo(half - r, -half);
  s.quadraticCurveTo(half, -half, half, -half + r);
  s.lineTo(half, half - r);
  s.quadraticCurveTo(half, half, half - r, half);
  s.lineTo(-half + r, half);
  s.quadraticCurveTo(-half, half, -half, half - r);
  s.lineTo(-half, -half + r);
  s.quadraticCurveTo(-half, -half, -half + r, -half);
  return s;
}

export function createBevelTileGeometry(size = TILE_SIZE, height = 0.18): THREE.ExtrudeGeometry {
  const shape = createRoundedSquareShape(size, 0.14);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.04, 0);
  geo.computeVertexNormals();
  return geo;
}

function gateDirToAngle(dir: ButtleGateDir): number {
  switch (dir) {
    case 'right':
      return Math.PI / 2; // +X
    case 'down':
      return 0; // +Z
    case 'left':
      return -Math.PI / 2; // -X
    case 'up':
      return Math.PI; // -Z
  }
}

export function createCornerCastle3D(
  colorHex: string,
  gateDir: ButtleGateDir,
  level: number,
): THREE.Group {
  const root = new THREE.Group();
  const baseY = TILE_TOP_Y;

  const teamMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.34,
    metalness: 0.18,
  });
  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.72,
    metalness: 0.05,
  });
  const slateTrimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.55,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.2,
    metalness: 0.88,
  });

  // 1. Stepped stone foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.18, 1.24), ivoryMat);
  plinth.position.y = baseY + 0.09;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  // 2. Main curtain wall fortress body
  const keepWall = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.78, 1.02), teamMat);
  keepWall.position.y = baseY + 0.18 + 0.39;
  keepWall.castShadow = true;
  keepWall.receiveShadow = true;
  root.add(keepWall);

  // 3. White parapet collar band
  const collar = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.11, 1.08), ivoryMat);
  collar.position.y = baseY + 0.96;
  collar.castShadow = true;
  root.add(collar);

  // 4. Four corner turrets + pointed roofs
  const towerOffsets: Array<[number, number]> = [
    [-0.44, -0.44],
    [0.44, -0.44],
    [-0.44, 0.44],
    [0.44, 0.44],
  ];
  const towerGeo = new THREE.CylinderGeometry(0.17, 0.2, 1.15, 16);
  const roofGeo = new THREE.ConeGeometry(0.22, 0.36, 16);

  for (const [tx, tz] of towerOffsets) {
    const tower = new THREE.Mesh(towerGeo, ivoryMat);
    tower.position.set(tx, baseY + 0.65, tz);
    tower.castShadow = true;
    tower.receiveShadow = true;
    root.add(tower);

    const roof = new THREE.Mesh(roofGeo, teamMat);
    roof.position.set(tx, baseY + 1.4, tz);
    roof.castShadow = true;
    root.add(roof);
  }

  // 5. Tall central citadel keep (grows with upgrade level)
  const levelBoost = Math.min(level, 6) * 0.09;
  const centerKeep = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.35, 1.25 + levelBoost, 20),
    teamMat,
  );
  centerKeep.position.y = baseY + 0.75 + levelBoost * 0.5;
  centerKeep.castShadow = true;
  root.add(centerKeep);

  const centerRoof = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.48, 20),
    slateTrimMat,
  );
  centerRoof.position.y = baseY + 1.62 + levelBoost;
  centerRoof.castShadow = true;
  root.add(centerRoof);

  // 6. Golden spire & pennant flag
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 8), goldMat);
  pole.position.y = baseY + 2.02 + levelBoost;
  root.add(pole);

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), goldMat);
  finial.position.y = baseY + 2.28 + levelBoost;
  root.add(finial);

  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.03), teamMat);
  flag.position.set(0.14, baseY + 2.15 + levelBoost, 0);
  root.add(flag);

  // 7. Upgrade crown ring visible from Lv.1+
  if (level > 0) {
    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.045, 12, 36),
      goldMat,
    );
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.y = baseY + 0.05;
    root.add(auraRing);
  }

  // 8. Directional Gate Archway + Glowing Exit Arrow pointing toward gateDir
  const gateGroup = new THREE.Group();
  gateGroup.rotation.y = gateDirToAngle(gateDir);

  const archFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.22), goldMat);
  archFrame.position.set(0, baseY + 0.36, 0.54);
  archFrame.castShadow = true;
  gateGroup.add(archFrame);

  const archVoid = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.38, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9, metalness: 0.1 }),
  );
  archVoid.position.set(0, baseY + 0.3, 0.55);
  gateGroup.add(archVoid);

  // Clean directional chevron arrow on the threshold pointing straight out of the gate
  const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.24), goldMat);
  arrowShaft.position.set(0, baseY + 0.05, 0.72);
  const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.24, 4), goldMat);
  arrowTip.rotation.x = Math.PI / 2;
  arrowTip.rotation.y = Math.PI / 4;
  arrowTip.position.set(0, baseY + 0.05, 0.9);
  gateGroup.add(arrowShaft, arrowTip);

  root.add(gateGroup);
  return root;
}

export interface BlackCastleHandles {
  group: THREE.Group;
  orb: THREE.Mesh;
  orbMat: THREE.MeshStandardMaterial;
  crestCanvas: HTMLCanvasElement;
  crestCtx: CanvasRenderingContext2D;
  crestTex: THREE.CanvasTexture;
}

export function updateBlackCastlePowerCrest(
  handles: BlackCastleHandles,
  hp: number,
  maxHp: number,
): void {
  const { crestCanvas, crestCtx, crestTex } = handles;
  const w = crestCanvas.width;
  const h = crestCanvas.height;

  crestCtx.clearRect(0, 0, w, h);

  // Obsidian shield backdrop with crisp gold/emerald border
  crestCtx.fillStyle = '#090D16';
  crestCtx.fillRect(0, 0, w, h);

  const isOpen = hp <= 0;
  crestCtx.strokeStyle = isOpen ? '#10B981' : '#F59E0B';
  crestCtx.lineWidth = 14;
  crestCtx.strokeRect(10, 10, w - 20, h - 20);

  // Top caption
  crestCtx.fillStyle = isOpen ? '#6EE7B7' : '#FCD34D';
  crestCtx.font = '800 34px system-ui, -apple-system, sans-serif';
  crestCtx.textAlign = 'center';
  crestCtx.textBaseline = 'middle';
  crestCtx.fillText(isOpen ? 'OPEN' : 'POWER', w / 2, 56);

  // Huge bold power number
  crestCtx.fillStyle = '#FFFFFF';
  crestCtx.font = isOpen
    ? '900 72px system-ui, -apple-system, sans-serif'
    : '900 116px system-ui, -apple-system, sans-serif';
  crestCtx.fillText(isOpen ? '0' : `${hp}`, w / 2, 145);

  // Subtle HP bar at bottom
  const barX = 34;
  const barY = h - 42;
  const barW = w - 68;
  const barH = 14;
  crestCtx.fillStyle = '#1E293B';
  crestCtx.fillRect(barX, barY, barW, barH);
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  crestCtx.fillStyle = isOpen ? '#10B981' : '#F59E0B';
  crestCtx.fillRect(barX, barY, Math.max(6, barW * ratio), barH);

  crestTex.needsUpdate = true;
}

export function createBlackCastle3D(
  doorColors: [string, string, string, string],
  maxAnisotropy: number,
): BlackCastleHandles {
  const root = new THREE.Group();
  const baseY = TILE_TOP_Y;

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f17,
    roughness: 0.68,
    metalness: 0.15,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.28,
    metalness: 0.82,
  });
  const jetTrimMat = new THREE.MeshStandardMaterial({
    color: 0x05070b,
    roughness: 0.5,
    metalness: 0.35,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.88,
  });

  // 1. Massive stepped 2x2 obsidian pedestal
  const plinthOuter = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.24, 2.74), obsidianMat);
  plinthOuter.position.y = baseY + 0.12;
  plinthOuter.castShadow = true;
  plinthOuter.receiveShadow = true;
  root.add(plinthOuter);

  const plinthInner = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.22, 2.38), darkSteelMat);
  plinthInner.position.y = baseY + 0.34;
  plinthInner.castShadow = true;
  plinthInner.receiveShadow = true;
  root.add(plinthInner);

  // 2. Fortress central keep block
  const citadelBody = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.15, 1.96), obsidianMat);
  citadelBody.position.y = baseY + 0.98;
  citadelBody.castShadow = true;
  citadelBody.receiveShadow = true;
  root.add(citadelBody);

  // 3. Crenellated battlement rim
  const crownRim = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 2.1), darkSteelMat);
  crownRim.position.y = baseY + 1.56;
  crownRim.castShadow = true;
  root.add(crownRim);

  // 4. Four corner obsidian towers with sharp metallic spires
  const bastions: Array<[number, number]> = [
    [-0.98, -0.98],
    [0.98, -0.98],
    [0.98, 0.98],
    [-0.98, 0.98],
  ];
  const bastionGeo = new THREE.CylinderGeometry(0.28, 0.34, 1.65, 8);
  const spireGeo = new THREE.ConeGeometry(0.32, 0.65, 8);

  for (const [bx, bz] of bastions) {
    const tower = new THREE.Mesh(bastionGeo, obsidianMat);
    tower.position.set(bx, baseY + 0.95, bz);
    tower.castShadow = true;
    tower.receiveShadow = true;
    root.add(tower);

    const spire = new THREE.Mesh(spireGeo, darkSteelMat);
    spire.position.set(bx, baseY + 2.08, bz);
    spire.castShadow = true;
    root.add(spire);
  }

  // 5. Central Grand Obsidian Spire
  const mainSpireBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.72, 0.85, 8),
    jetTrimMat,
  );
  mainSpireBase.position.y = baseY + 1.95;
  mainSpireBase.castShadow = true;
  root.add(mainSpireBase);

  const mainSpireRoof = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 0.78, 8),
    obsidianMat,
  );
  mainSpireRoof.position.y = baseY + 2.66;
  mainSpireRoof.castShadow = true;
  root.add(mainSpireRoof);

  // 6. Four colored quadrant gates matching player slots (0: NW, 1: NE, 2: SE, 3: SW)
  const doorCoords: Array<{ x: number; z: number; rotY: number; color: string }> = [
    { x: -0.72, z: -1.04, rotY: Math.PI, color: doorColors[0] }, // slot 0 (3,3)
    { x: 0.72, z: -1.04, rotY: Math.PI, color: doorColors[1] }, // slot 1 (3,4)
    { x: 0.72, z: 1.04, rotY: 0, color: doorColors[2] }, // slot 2 (4,4)
    { x: -0.72, z: 1.04, rotY: 0, color: doorColors[3] }, // slot 3 (4,3)
  ];

  for (const dc of doorCoords) {
    const doorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(dc.color),
      emissive: new THREE.Color(dc.color),
      emissiveIntensity: 0.32,
      roughness: 0.3,
      metalness: 0.35,
    });
    const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.66, 0.24), darkSteelMat);
    gateFrame.position.set(dc.x, baseY + 0.56, dc.z);
    gateFrame.rotation.y = dc.rotY;
    root.add(gateFrame);

    const portal = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.28), doorMat);
    portal.position.set(dc.x, baseY + 0.5, dc.z);
    portal.rotation.y = dc.rotY;
    root.add(portal);
  }

  // 7. Floating Energy Orb above main spire
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.7,
    roughness: 0.15,
    metalness: 0.6,
  });
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), orbMat);
  orb.position.y = baseY + 3.24;
  root.add(orb);

  // 8. High-DPI 3D Power Number Crest mounted prominently on the southern & upper face
  const crestCanvas = document.createElement('canvas');
  crestCanvas.width = 256;
  crestCanvas.height = 256;
  const crestCtx = crestCanvas.getContext('2d')!;
  const crestTex = new THREE.CanvasTexture(crestCanvas);
  crestTex.colorSpace = THREE.SRGBColorSpace;
  crestTex.anisotropy = maxAnisotropy;

  const crestMat = new THREE.MeshStandardMaterial({
    map: crestTex,
    roughness: 0.3,
    metalness: 0.1,
  });
  const crestBackMat = goldAccentMat;

  const plaqueGeo = new THREE.BoxGeometry(1.16, 1.16, 0.12);
  const plaque = new THREE.Mesh(plaqueGeo, [
    crestBackMat,
    crestBackMat,
    crestBackMat,
    crestBackMat,
    crestMat, // front (+Z facing camera)
    crestBackMat,
  ]);
  plaque.position.set(0, baseY + 1.88, 1.06);
  plaque.rotation.x = -0.35; // tilted slightly upward toward camera for instant readability
  plaque.castShadow = true;
  root.add(plaque);

  const handles: BlackCastleHandles = {
    group: root,
    orb,
    orbMat,
    crestCanvas,
    crestCtx,
    crestTex,
  };
  updateBlackCastlePowerCrest(handles, 50, 50);

  return handles;
}

export function createSoldier3D(colorHex: string, isDefender = false): THREE.Group {
  const root = new THREE.Group();

  const teamMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.35,
    metalness: 0.15,
  });
  const armorSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.26,
    metalness: 0.78,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.68,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.65,
    metalness: 0.05,
  });

  const scale = isDefender ? 0.92 : 1.0;

  // 1. Grounded disc plinth
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * scale, 0.25 * scale, 0.06, 16),
    teamMat,
  );
  plinth.position.y = 0.03;
  plinth.castShadow = true;
  root.add(plinth);

  // Articulated upper body group for marching bob & stride
  const body = new THREE.Group();
  root.userData.body = body;

  // 2. Armored tunic torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13 * scale, 0.18 * scale, 0.34 * scale, 12),
    teamMat,
  );
  torso.position.y = 0.23 * scale;
  torso.castShadow = true;
  body.add(torso);

  // 3. Head + Steel Helmet
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 12, 10), skinMat);
  head.position.y = 0.48 * scale;
  body.add(head);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.125 * scale, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    armorSteelMat,
  );
  helmet.position.y = 0.5 * scale;
  helmet.castShadow = true;
  body.add(helmet);

  // Plume crest on helmet
  const plume = new THREE.Mesh(
    new THREE.BoxGeometry(0.04 * scale, 0.08 * scale, 0.14 * scale),
    teamMat,
  );
  plume.position.y = 0.63 * scale;
  body.add(plume);

  // 4. Shield on left side
  const shield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13 * scale, 0.13 * scale, 0.04 * scale, 12),
    armorSteelMat,
  );
  shield.rotation.z = Math.PI / 2;
  shield.position.set(-0.18 * scale, 0.28 * scale, 0.06 * scale);
  shield.castShadow = true;
  body.add(shield);

  // 5. Raised Spear on right side
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02 * scale, 0.02 * scale, 0.58 * scale, 8),
    darkMetalMat,
  );
  shaft.position.set(0.18 * scale, 0.38 * scale, 0.05 * scale);
  shaft.rotation.x = 0.16;
  body.add(shaft);

  const spearTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.045 * scale, 0.14 * scale, 8),
    armorSteelMat,
  );
  spearTip.position.set(0.18 * scale, 0.68 * scale, 0.1 * scale);
  spearTip.rotation.x = 0.16;
  body.add(spearTip);

  root.add(body);
  return root;
}

export function createLandmine3D(): THREE.Group {
  const root = new THREE.Group();

  const casingMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.55,
  });
  const oliveRimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.72,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.2,
  });
  root.userData.beaconMat = beaconMat;

  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.3, 0.08, 18),
    casingMat,
  );
  baseDisc.position.y = 0.04;
  baseDisc.castShadow = true;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.19, 0.05, 16),
    oliveRimMat,
  );
  collar.position.y = 0.095;
  collar.castShadow = true;
  root.add(collar);

  const prongGeo = new THREE.BoxGeometry(0.032, 0.06, 0.032);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const prong = new THREE.Mesh(prongGeo, oliveRimMat);
    prong.position.set(Math.cos(a) * 0.15, 0.12, Math.sin(a) * 0.15);
    prong.rotation.y = -a;
    root.add(prong);
  }

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 12, 10),
    beaconMat,
  );
  beacon.position.y = 0.135;
  root.add(beacon);

  return root;
}

export function createFortification3D(colorHex: string): THREE.Group {
  const root = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.78,
    metalness: 0.06,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.65,
    metalness: 0.12,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.75,
    metalness: 0.05,
  });
  const teamMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.35,
    metalness: 0.18,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.65,
    metalness: 0.05,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.28,
    metalness: 0.75,
  });

  // 1. Raised perimeter stone ramparts around the square
  const wallLong = new THREE.BoxGeometry(1.16, 0.42, 0.18);
  const wallSide = new THREE.BoxGeometry(0.18, 0.42, 0.84);
  const rampartCoords: Array<{ x: number; z: number; geo: THREE.BoxGeometry }> = [
    { x: 0, z: -0.49, geo: wallLong },
    { x: 0, z: 0.49, geo: wallLong },
    { x: -0.49, z: 0, geo: wallSide },
    { x: 0.49, z: 0, geo: wallSide },
  ];
  for (const rc of rampartCoords) {
    const wall = new THREE.Mesh(rc.geo, stoneMat);
    wall.position.set(rc.x, 0.21, rc.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    root.add(wall);
  }

  // 2. Corner stone bastions + crenellation teeth
  const bastionGeo = new THREE.BoxGeometry(0.24, 0.54, 0.24);
  const corners: Array<[number, number]> = [
    [-0.49, -0.49],
    [0.49, -0.49],
    [-0.49, 0.49],
    [0.49, 0.49],
  ];
  for (const [cx, cz] of corners) {
    const b = new THREE.Mesh(bastionGeo, darkStoneMat);
    b.position.set(cx, 0.27, cz);
    b.castShadow = true;
    root.add(b);
  }

  const merlonGeo = new THREE.BoxGeometry(0.15, 0.12, 0.16);
  const merlonOffsets: Array<[number, number]> = [
    [-0.22, -0.49],
    [0.22, -0.49],
    [-0.22, 0.49],
    [0.22, 0.49],
    [-0.49, -0.2],
    [-0.49, 0.2],
    [0.49, -0.2],
    [0.49, 0.2],
  ];
  for (const [mx, mz] of merlonOffsets) {
    const merlon = new THREE.Mesh(merlonGeo, darkStoneMat);
    merlon.position.set(mx, 0.48, mz);
    merlon.castShadow = true;
    root.add(merlon);
  }

  // 3. Elevated wooden archery deck inside parapet + team banner
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 0.84), timberMat);
  deck.position.y = 0.14;
  deck.receiveShadow = true;
  root.add(deck);

  const bannerPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.72, 8),
    timberMat,
  );
  bannerPole.position.set(0.38, 0.64, -0.38);
  root.add(bannerPole);

  const bannerFlag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.03), teamMat);
  bannerFlag.position.set(0.5, 0.88, -0.38);
  root.add(bannerFlag);

  // 4. Two parapet shooters with drawn bows standing atop the ramparts
  const archers: THREE.Group[] = [];
  const archerSpots: Array<{ x: number; y: number; z: number; yaw: number }> = [
    { x: -0.24, y: 0.44, z: 0.46, yaw: 0 },
    { x: 0.26, y: 0.44, z: -0.46, yaw: Math.PI },
  ];

  for (const sp of archerSpots) {
    const archer = new THREE.Group();
    archer.position.set(sp.x, sp.y, sp.z);
    archer.rotation.y = sp.yaw;

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.115, 0.24, 10),
      teamMat,
    );
    torso.position.y = 0.12;
    torso.castShadow = true;
    archer.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
    head.position.y = 0.29;
    archer.add(head);

    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.11, 10),
      teamMat,
    );
    hood.position.y = 0.35;
    archer.add(hood);

    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.016, 6, 12, Math.PI * 1.15),
      timberMat,
    );
    bow.position.set(0.09, 0.18, 0.11);
    bow.rotation.y = Math.PI / 2;
    bow.rotation.z = -Math.PI * 0.55;
    archer.add(bow);

    const readyArrow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6),
      steelMat,
    );
    readyArrow.rotation.x = Math.PI / 2;
    readyArrow.position.set(0.09, 0.18, 0.16);
    archer.add(readyArrow);

    root.add(archer);
    archers.push(archer);
  }
  root.userData.archers = archers;

  return root;
}

export function createArrow3D(): THREE.Group {
  const arrow = new THREE.Group();

  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.65,
    metalness: 0.05,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.85,
  });
  const fletchMat = new THREE.MeshStandardMaterial({
    color: 0xfef2f2,
    emissive: 0xef4444,
    emissiveIntensity: 0.35,
    roughness: 0.5,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6),
    shaftMat,
  );
  shaft.rotation.x = Math.PI / 2;
  arrow.add(shaft);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.1, 6), tipMat);
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.25;
  arrow.add(tip);

  const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.1), fletchMat);
  fletch.position.z = -0.18;
  arrow.add(fletch);

  return arrow;
}
