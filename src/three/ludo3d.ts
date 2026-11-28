import * as THREE from 'three';
import type { LudoColorId } from '../types/game.ts';
import {
  LUDO_COLOR_THEME,
  LUDO_HOME_COLUMNS,
  LUDO_STAR_GLOBAL_INDICES,
  LUDO_START_TRACK_INDEX,
  LUDO_TRACK_COORDS,
  LUDO_YARD_SLOTS,
} from '../utils/ludoRules.ts';

export const LUDO_CELL_STEP = 1.0;
export const LUDO_BOARD_TOP_Y = 0.24;

export function boardGridToWorld(row: number, col: number): { x: number; z: number } {
  return {
    x: (col - 7) * LUDO_CELL_STEP,
    z: (row - 7) * LUDO_CELL_STEP,
  };
}

function createStarDecalTexture(bgHex: string, starHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle inner frame
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 112, 112);

  // 5-point star
  const cx = 64;
  const cy = 64;
  const outerR = 36;
  const innerR = 16;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = starHex;
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createArrowTileTexture(
  bgHex: string,
  arrowHex: string,
  angleRad: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 128);

  ctx.save();
  ctx.translate(64, 64);
  ctx.rotate(angleRad);
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(24, 6);
  ctx.lineTo(10, 6);
  ctx.lineTo(10, 28);
  ctx.lineTo(-10, 28);
  ctx.lineTo(-10, 6);
  ctx.lineTo(-24, 6);
  ctx.closePath();
  ctx.fillStyle = arrowHex;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildLudoBoard3D(): THREE.Group {
  const root = new THREE.Group();

  // Base soft porcelain plinth
  const plinthGeo = new THREE.BoxGeometry(16.2, 0.36, 16.2);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: '#F1F5F9',
    roughness: 0.45,
    metalness: 0.02,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.02;
  root.add(plinth);

  // Comfortable slate grout bed under tiles
  const bedGeo = new THREE.BoxGeometry(15.16, 0.14, 15.16);
  const bedMat = new THREE.MeshStandardMaterial({
    color: '#94A3B8',
    roughness: 0.65,
    metalness: 0.0,
  });
  const bed = new THREE.Mesh(bedGeo, bedMat);
  bed.position.y = 0.12;
  root.add(bed);

  // Subtle perimeter accent rim
  const rimGeo = new THREE.BoxGeometry(15.54, 0.08, 15.54);
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#CBD5E1',
    roughness: 0.45,
    metalness: 0.04,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.y = 0.14;
  root.add(rim);

  const whiteTileMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    roughness: 0.62,
    metalness: 0.0,
  });

  const colorMats: Record<LudoColorId, THREE.MeshStandardMaterial> = {
    red: new THREE.MeshStandardMaterial({
      color: LUDO_COLOR_THEME.red.hex,
      roughness: 0.56,
      metalness: 0.0,
    }),
    green: new THREE.MeshStandardMaterial({
      color: LUDO_COLOR_THEME.green.hex,
      roughness: 0.56,
      metalness: 0.0,
    }),
    yellow: new THREE.MeshStandardMaterial({
      color: LUDO_COLOR_THEME.yellow.hex,
      roughness: 0.54,
      metalness: 0.0,
    }),
    blue: new THREE.MeshStandardMaterial({
      color: LUDO_COLOR_THEME.blue.hex,
      roughness: 0.56,
      metalness: 0.0,
    }),
  };

  const starPlainTex = createStarDecalTexture('#FEF3C7', '#B45309');
  const starPlainMat = new THREE.MeshStandardMaterial({
    map: starPlainTex,
    roughness: 0.55,
    metalness: 0.0,
  });

  const startStarMats: Record<LudoColorId, THREE.MeshStandardMaterial> = {
    red: new THREE.MeshStandardMaterial({
      map: createStarDecalTexture(LUDO_COLOR_THEME.red.hex, '#F8FAFC'),
      roughness: 0.55,
      metalness: 0.0,
    }),
    green: new THREE.MeshStandardMaterial({
      map: createStarDecalTexture(LUDO_COLOR_THEME.green.hex, '#F8FAFC'),
      roughness: 0.55,
      metalness: 0.0,
    }),
    yellow: new THREE.MeshStandardMaterial({
      map: createStarDecalTexture(LUDO_COLOR_THEME.yellow.hex, '#F8FAFC'),
      roughness: 0.55,
      metalness: 0.0,
    }),
    blue: new THREE.MeshStandardMaterial({
      map: createStarDecalTexture(LUDO_COLOR_THEME.blue.hex, '#F8FAFC'),
      roughness: 0.55,
      metalness: 0.0,
    }),
  };

  const cellGeo = new THREE.BoxGeometry(0.92, 0.1, 0.92);

  // Outer 52-square track
  const startLookup = new Map<number, LudoColorId>([
    [LUDO_START_TRACK_INDEX.red, 'red'],
    [LUDO_START_TRACK_INDEX.green, 'green'],
    [LUDO_START_TRACK_INDEX.yellow, 'yellow'],
    [LUDO_START_TRACK_INDEX.blue, 'blue'],
  ]);

  const entryAngles: Record<number, number> = {
    50: Math.PI / 2, // Red entry arrow right
    11: Math.PI, // Green entry arrow down
    24: -Math.PI / 2, // Yellow entry arrow left
    37: 0, // Blue entry arrow up
  };
  const entryColors: Record<number, LudoColorId> = {
    50: 'red',
    11: 'green',
    24: 'yellow',
    37: 'blue',
  };

  LUDO_TRACK_COORDS.forEach((pt, idx) => {
    const startColor = startLookup.get(idx);
    let mat: THREE.Material = whiteTileMat;
    if (startColor) {
      mat = startStarMats[startColor];
    } else if (LUDO_STAR_GLOBAL_INDICES.has(idx)) {
      mat = starPlainMat;
    } else if (entryColors[idx]) {
      const c = entryColors[idx];
      mat = new THREE.MeshStandardMaterial({
        map: createArrowTileTexture('#FFFFFF', LUDO_COLOR_THEME[c].hex, entryAngles[idx]),
        roughness: 0.36,
        metalness: 0.05,
      });
    }

    const tile = new THREE.Mesh(cellGeo, mat);
    const pos = boardGridToWorld(pt.row, pt.col);
    tile.position.set(pos.x, 0.19, pos.z);
    tile.receiveShadow = true;
    root.add(tile);
  });

  // 4 Home Columns (5 squares each)
  (['red', 'green', 'yellow', 'blue'] as LudoColorId[]).forEach((c) => {
    LUDO_HOME_COLUMNS[c].forEach((pt) => {
      const tile = new THREE.Mesh(cellGeo, colorMats[c]);
      const pos = boardGridToWorld(pt.row, pt.col);
      tile.position.set(pos.x, 0.19, pos.z);
      tile.receiveShadow = true;
      root.add(tile);
    });
  });

  // 4 Corner Yards (6×6 outer base + crisp white courtyard + 4 circular pawn sockets)
  const yardCenters: Record<LudoColorId, { row: number; col: number }> = {
    red: { row: 2.5, col: 2.5 },
    green: { row: 2.5, col: 11.5 },
    yellow: { row: 11.5, col: 11.5 },
    blue: { row: 11.5, col: 2.5 },
  };
  const yardBoxGeo = new THREE.BoxGeometry(5.9, 0.12, 5.9);
  const courtyardGeo = new THREE.BoxGeometry(3.85, 0.08, 3.85);
  const socketGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.05, 24);
  const socketRingGeo = new THREE.TorusGeometry(0.43, 0.04, 10, 24);

  (['red', 'green', 'yellow', 'blue'] as LudoColorId[]).forEach((c) => {
    const center = boardGridToWorld(yardCenters[c].row, yardCenters[c].col);
    const yard = new THREE.Mesh(yardBoxGeo, colorMats[c]);
    yard.position.set(center.x, 0.19, center.z);
    yard.receiveShadow = true;
    root.add(yard);

    const courtyard = new THREE.Mesh(courtyardGeo, whiteTileMat);
    courtyard.position.set(center.x, 0.25, center.z);
    courtyard.receiveShadow = true;
    root.add(courtyard);

    LUDO_YARD_SLOTS[c].forEach((slot) => {
      const sPos = boardGridToWorld(slot.row, slot.col);
      const sock = new THREE.Mesh(socketGeo, colorMats[c]);
      sock.position.set(sPos.x, 0.275, sPos.z);
      sock.receiveShadow = true;
      root.add(sock);

      const ring = new THREE.Mesh(socketRingGeo, whiteTileMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(sPos.x, 0.3, sPos.z);
      root.add(ring);
    });
  });

  // Center 3×3 Home Finish with 4 colored triangles meeting at (0,0)
  const makeTriangleWedge = (
    p1: [number, number],
    p2: [number, number],
    mat: THREE.Material,
  ) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(p1[0], p1[1]);
    shape.lineTo(p2[0], p2[1]);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.14;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Note: rotateX(-PI/2) maps shape (x, y) -> world (x, -y)
  // So world Z- (top=green) corresponds to shape +Y, world Z+ (bottom=blue) -> shape -Y
  const half = 1.46;
  root.add(makeTriangleWedge([-half, -half], [-half, half], colorMats.red)); // Left (-X)
  root.add(makeTriangleWedge([-half, half], [half, half], colorMats.green)); // Top (-Z)
  root.add(makeTriangleWedge([half, half], [half, -half], colorMats.yellow)); // Right (+X)
  root.add(makeTriangleWedge([half, -half], [-half, -half], colorMats.blue)); // Bottom (+Z)

  // Center gold emblem disc
  const centerMedallionGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.08, 24);
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#FBBF24',
    roughness: 0.25,
    metalness: 0.72,
  });
  const medallion = new THREE.Mesh(centerMedallionGeo, goldMat);
  medallion.position.set(0, 0.27, 0);
  root.add(medallion);

  return root;
}

export interface LudoPawn3DHandle {
  group: THREE.Group;
  ring: THREE.Mesh;
  hitMesh: THREE.Mesh;
}

export function createLudoPawn3D(
  color: LudoColorId,
  tokenId: string,
  playerId: string,
  tokenIndex: number,
): LudoPawn3DHandle {
  const theme = LUDO_COLOR_THEME[color];
  const group = new THREE.Group();
  group.userData = { tokenId, playerId, tokenIndex, color };

  const bodyMat = new THREE.MeshStandardMaterial({
    color: theme.hex,
    roughness: 0.32,
    metalness: 0.06,
  });

  const darkRimMat = new THREE.MeshStandardMaterial({
    color: theme.darkHex,
    roughness: 0.4,
    metalness: 0.1,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.25,
    metalness: 0.25,
  });

  // 1. Wide stable beveled base with darker color rim for contrast on white tiles
  const baseFootGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.06, 22);
  const baseFootMesh = new THREE.Mesh(baseFootGeo, darkRimMat);
  baseFootMesh.position.y = 0.03;
  baseFootMesh.castShadow = true;
  group.add(baseFootMesh);

  const baseGeo = new THREE.CylinderGeometry(0.24, 0.3, 0.09, 22);
  const baseMesh = new THREE.Mesh(baseGeo, bodyMat);
  baseMesh.position.y = 0.08;
  baseMesh.castShadow = true;
  group.add(baseMesh);

  // 2. Lathe tapered body
  const points = [
    new THREE.Vector2(0.0, 0.09),
    new THREE.Vector2(0.23, 0.09),
    new THREE.Vector2(0.17, 0.24),
    new THREE.Vector2(0.11, 0.44),
    new THREE.Vector2(0.15, 0.5),
    new THREE.Vector2(0.0, 0.52),
  ];
  const latheGeo = new THREE.LatheGeometry(points, 22);
  const bodyMesh = new THREE.Mesh(latheGeo, bodyMat);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // 3. Crisp white/silver collar ring
  const collarGeo = new THREE.TorusGeometry(0.12, 0.028, 10, 22);
  const collarMesh = new THREE.Mesh(collarGeo, trimMat);
  collarMesh.rotation.x = Math.PI / 2;
  collarMesh.position.y = 0.49;
  group.add(collarMesh);

  // 4. Glossy spherical head
  const headGeo = new THREE.SphereGeometry(0.165, 22, 18);
  const headMesh = new THREE.Mesh(headGeo, bodyMat);
  headMesh.position.y = 0.64;
  headMesh.castShadow = true;
  group.add(headMesh);

  // 5. Movable glow selection ring
  const ringGeo = new THREE.TorusGeometry(0.4, 0.055, 10, 28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#0F172A',
    transparent: true,
    opacity: 0.9,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  ring.visible = false;
  group.add(ring);

  // 6. Invisible generous hit target cylinder for effortless mobile & desktop tapping
  const hitGeo = new THREE.CylinderGeometry(0.52, 0.52, 1.05, 14);
  const hitMat = new THREE.MeshBasicMaterial({
    visible: false,
  });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.y = 0.48;
  hitMesh.userData = { tokenId, playerId, tokenIndex, color };
  group.add(hitMesh);

  return { group, ring, hitMesh };
}
