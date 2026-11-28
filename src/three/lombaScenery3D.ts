import * as THREE from 'three';
import type { LombaTrackDef } from '../utils/lombaConfig.ts';
import { getTrackSpline, getTrackWorldTransform } from '../utils/lombaEngine.ts';

const _upVec = new THREE.Vector3(0, 1, 0);

export interface BuiltTrackEnvironment {
  group: THREE.Group;
  roadWidth: number;
  waterMesh: THREE.Mesh | null;
  animatedRotors: THREE.Object3D[];
  animatedBeacons: THREE.Mesh[];
  startLightMeshes: THREE.Mesh[];
  dispose: () => void;
}

/**
 * Deterministic 2D pseudo-noise for realistic terrain hills, dunes, and canyon ridges.
 */
function terrainWave(x: number, z: number): number {
  return (
    Math.sin(x * 0.015) * Math.cos(z * 0.014) * 1.0 +
    Math.sin(x * 0.037 + 1.3) * Math.sin(z * 0.031 - 0.7) * 0.45 +
    Math.cos((x + z) * 0.008) * 0.65
  );
}

/**
 * Builds the complete 3D track ribbon, bridge viaducts, guardrails, terrain soil/hills,
 * water bodies, buildings, vegetation, and start/finish gantries for any of the 10 tracks.
 */
export function buildLombaTrackEnvironment(
  trackDef: LombaTrackDef,
  maxAnisotropy = 4,
  options?: { highDetail?: boolean },
): BuiltTrackEnvironment {
  const highDetail = options?.highDetail !== false;
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const animatedRotors: THREE.Object3D[] = [];
  const animatedBeacons: THREE.Mesh[] = [];
  const startLightMeshes: THREE.Mesh[] = [];

  const { curve } = getTrackSpline(trackDef.id);
  const roadWidth = 9.4;
  const kerbWidth = 0.8;
  const segments = highDetail ? 460 : 240;

  // Sample spline points once so terrain carving knows distance to road
  const sampleCount = 140;
  const splineSamples: THREE.Vector3[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i <= sampleCount; i++) {
    const pt = curve.getPointAt(i / sampleCount);
    splineSamples.push(pt);
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.z < minZ) minZ = pt.z;
    if (pt.z > maxZ) maxZ = pt.z;
  }

  const centerX = (minX + maxX) * 0.5;
  const centerZ = (minZ + maxZ) * 0.5;
  const spanX = maxX - minX + 900;
  const spanZ = maxZ - minZ + 900;
  const worldSpan = Math.max(spanX, spanZ, 2400);

  // 1. Sculpted 3D Terrain / Soil Mesh (depressed under water, elevated outside road corridor)
  const terrainSegs = highDetail ? 96 : 48;
  const terrainGeo = new THREE.PlaneGeometry(worldSpan, worldSpan, terrainSegs, terrainSegs);
  terrainGeo.rotateX(-Math.PI / 2);
  terrainGeo.translate(centerX, 0, centerZ);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const groundCol = new THREE.Color(trackDef.groundColor);
  const soilCol = new THREE.Color(trackDef.soilColor);
  const tmpCol = new THREE.Color();

  const hillAmplitude =
    trackDef.sceneryType === 'mountain' || trackDef.sceneryType === 'canyon'
      ? 26
      : trackDef.sceneryType === 'desert' || trackDef.sceneryType === 'sunset'
      ? 14
      : trackDef.sceneryType === 'neon' || trackDef.sceneryType === 'palace'
      ? 3.5
      : 10;

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);

    // Find closest sampled spline point to carve road corridor cleanly
    let minDistSq = Infinity;
    let nearestRoadY = 0;
    for (let s = 0; s < splineSamples.length; s++) {
      const sp = splineSamples[s];
      const dx = vx - sp.x;
      const dz = vz - sp.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minDistSq) {
        minDistSq = d2;
        nearestRoadY = sp.y;
      }
    }
    const dist = Math.sqrt(minDistSq);
    const wave = terrainWave(vx, vz);

    let y = -1.2;
    if (dist < 14) {
      // Directly under roadbed: keep slightly below road so terrain never pokes asphalt
      y = Math.min(nearestRoadY - 0.55, -0.35);
    } else if (dist < 42) {
      const t = (dist - 14) / 28;
      const naturalY =
        trackDef.waterColor !== null && wave < -0.25
          ? trackDef.waterLevel - 1.4
          : Math.max(-1.1, wave * hillAmplitude * 0.45);
      y = THREE.MathUtils.lerp(Math.min(nearestRoadY - 0.55, -0.35), naturalY, t * t);
    } else {
      if (trackDef.waterColor !== null && wave < -0.15) {
        // River / ocean basin depression below water plane
        y = trackDef.waterLevel - 1.8 + wave * 0.8;
      } else {
        y = Math.max(-0.5, (wave + 0.35) * hillAmplitude);
      }
    }
    posAttr.setY(i, y);

    const soilBlend = THREE.MathUtils.clamp((y + 1.5) / Math.max(8, hillAmplitude), 0, 1);
    tmpCol.copy(groundCol).lerp(soilCol, soilBlend * 0.78);
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // 2. Real 3D Water Plane (if track features water)
  let waterMesh: THREE.Mesh | null = null;
  if (trackDef.waterColor !== null) {
    const waterCanvas = document.createElement('canvas');
    waterCanvas.width = 128;
    waterCanvas.height = 128;
    const wctx = waterCanvas.getContext('2d');
    if (wctx) {
      wctx.fillStyle = `#${trackDef.waterColor.toString(16).padStart(6, '0')}`;
      wctx.fillRect(0, 0, 128, 128);
      wctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let y = 0; y < 128; y += 16) {
        wctx.beginPath();
        wctx.ellipse(64 + ((y * 7) % 30) - 15, y, 28, 3, 0, 0, Math.PI * 2);
        wctx.fill();
      }
    }
    const waterTex = new THREE.CanvasTexture(waterCanvas);
    waterTex.colorSpace = THREE.SRGBColorSpace;
    waterTex.wrapS = THREE.RepeatWrapping;
    waterTex.wrapT = THREE.RepeatWrapping;
    waterTex.repeat.set(45, 45);

    const waterGeo = new THREE.PlaneGeometry(worldSpan, worldSpan, 1, 1);
    waterGeo.rotateX(-Math.PI / 2);
    waterGeo.translate(centerX, trackDef.waterLevel, centerZ);
    const waterMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0xffffff,
      roughness: 0.14,
      metalness: 0.65,
      transparent: true,
      opacity: 0.88,
    });
    waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.receiveShadow = true;
    group.add(waterMesh);
    disposables.push(waterGeo, waterMat, waterTex);
  }

  // 3. Asphalt Texture & Track Ribbon + Elevated Viaduct Deck + Kerbs
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rctx = roadCanvas.getContext('2d');
  if (rctx) {
    const hexStr = `#${trackDef.roadColor.toString(16).padStart(6, '0')}`;
    rctx.fillStyle = hexStr;
    rctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      rctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.07)';
      rctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
    rctx.fillStyle = 'rgba(255,255,255,0.65)';
    rctx.fillRect(10, 0, 6, 256);
    rctx.fillRect(240, 0, 6, 256);
    rctx.fillStyle = 'rgba(255,255,255,0.78)';
    rctx.fillRect(124, 20, 8, 96);
    rctx.fillRect(124, 148, 8, 96);
  }
  const roadTex = new THREE.CanvasTexture(roadCanvas);
  roadTex.colorSpace = THREE.SRGBColorSpace;
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.wrapT = THREE.RepeatWrapping;
  roadTex.anisotropy = maxAnisotropy;

  const roadPositions: number[] = [];
  const roadNormals: number[] = [];
  const roadUvs: number[] = [];
  const roadIndices: number[] = [];

  const kerbPositions: number[] = [];
  const kerbNormals: number[] = [];
  const kerbUvs: number[] = [];
  const kerbIndices: number[] = [];

  // Under-bridge deck skirts so elevated track looks thick and solid
  const skirtPositions: number[] = [];
  const skirtNormals: number[] = [];
  const skirtIndices: number[] = [];

  const tmpTan = new THREE.Vector3();
  const tmpHoriz = new THREE.Vector3();
  const tmpNorm = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const center = curve.getPointAt(u);
    curve.getTangentAt(u, tmpTan).normalize();
    tmpHoriz.set(tmpTan.x, 0, tmpTan.z);
    if (tmpHoriz.lengthSq() < 0.0001) tmpHoriz.set(0, 0, 1);
    tmpHoriz.normalize();
    tmpNorm.crossVectors(tmpHoriz, _upVec).normalize();

    const leftX = center.x + tmpNorm.x * (roadWidth * 0.5);
    const leftZ = center.z + tmpNorm.z * (roadWidth * 0.5);
    const rightX = center.x - tmpNorm.x * (roadWidth * 0.5);
    const rightZ = center.z - tmpNorm.z * (roadWidth * 0.5);

    roadPositions.push(leftX, center.y + 0.02, leftZ);
    roadPositions.push(rightX, center.y + 0.02, rightZ);
    roadNormals.push(0, 1, 0, 0, 1, 0);
    roadUvs.push(0, u * 95, 1, u * 95);

    const outerLeftX = center.x + tmpNorm.x * (roadWidth * 0.5 + kerbWidth);
    const outerLeftZ = center.z + tmpNorm.z * (roadWidth * 0.5 + kerbWidth);
    const outerRightX = center.x - tmpNorm.x * (roadWidth * 0.5 + kerbWidth);
    const outerRightZ = center.z - tmpNorm.z * (roadWidth * 0.5 + kerbWidth);

    kerbPositions.push(outerLeftX, center.y + 0.04, outerLeftZ);
    kerbPositions.push(leftX, center.y + 0.04, leftZ);
    kerbPositions.push(rightX, center.y + 0.04, rightZ);
    kerbPositions.push(outerRightX, center.y + 0.04, outerRightZ);
    kerbNormals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    kerbUvs.push(0, u * 140, 1, u * 140, 0, u * 140, 1, u * 140);

    // Side concrete guard skirt (thickness 0.85m down from kerb edge)
    skirtPositions.push(outerLeftX, center.y + 0.04, outerLeftZ);
    skirtPositions.push(outerLeftX, center.y - 0.85, outerLeftZ);
    skirtPositions.push(outerRightX, center.y + 0.04, outerRightZ);
    skirtPositions.push(outerRightX, center.y - 0.85, outerRightZ);
    skirtNormals.push(tmpNorm.x, 0, tmpNorm.z, tmpNorm.x, 0, tmpNorm.z, -tmpNorm.x, 0, -tmpNorm.z, -tmpNorm.x, 0, -tmpNorm.z);

    if (i < segments) {
      const base = i * 2;
      roadIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);

      const kBase = i * 4;
      kerbIndices.push(kBase, kBase + 1, kBase + 4, kBase + 1, kBase + 5, kBase + 4);
      kerbIndices.push(kBase + 2, kBase + 3, kBase + 6, kBase + 3, kBase + 7, kBase + 6);

      const sBase = i * 4;
      skirtIndices.push(sBase, sBase + 1, sBase + 4, sBase + 1, sBase + 5, sBase + 4);
      skirtIndices.push(sBase + 2, sBase + 6, sBase + 3, sBase + 3, sBase + 6, sBase + 7);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(roadNormals, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeo.setIndex(roadIndices);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.72,
    metalness: 0.14,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);
  disposables.push(roadGeo, roadMat, roadTex);

  const kerbCanvas = document.createElement('canvas');
  kerbCanvas.width = 64;
  kerbCanvas.height = 64;
  const kctx = kerbCanvas.getContext('2d');
  if (kctx) {
    kctx.fillStyle = `#${trackDef.kerbColor.toString(16).padStart(6, '0')}`;
    kctx.fillRect(0, 0, 64, 32);
    kctx.fillStyle = `#${trackDef.kerbAltColor.toString(16).padStart(6, '0')}`;
    kctx.fillRect(0, 32, 64, 32);
  }
  const kerbTex = new THREE.CanvasTexture(kerbCanvas);
  kerbTex.colorSpace = THREE.SRGBColorSpace;
  kerbTex.wrapS = THREE.RepeatWrapping;
  kerbTex.wrapT = THREE.RepeatWrapping;
  kerbTex.anisotropy = maxAnisotropy;

  const kerbGeo = new THREE.BufferGeometry();
  kerbGeo.setAttribute('position', new THREE.Float32BufferAttribute(kerbPositions, 3));
  kerbGeo.setAttribute('normal', new THREE.Float32BufferAttribute(kerbNormals, 3));
  kerbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(kerbUvs, 2));
  kerbGeo.setIndex(kerbIndices);
  const kerbMat = new THREE.MeshStandardMaterial({
    map: kerbTex,
    roughness: 0.45,
    metalness: 0.25,
  });
  const kerbMesh = new THREE.Mesh(kerbGeo, kerbMat);
  group.add(kerbMesh);
  disposables.push(kerbGeo, kerbMat, kerbTex);

  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPositions, 3));
  skirtGeo.setAttribute('normal', new THREE.Float32BufferAttribute(skirtNormals, 3));
  skirtGeo.setIndex(skirtIndices);
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.85,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  group.add(skirtMesh);
  disposables.push(skirtGeo, skirtMat);

  // 4. Bridge Support Pillars underneath elevated segments + Guardrail posts
  const pillarCount = 48;
  const bridgePillarGeo = new THREE.CylinderGeometry(0.65, 0.85, 1, 8);
  const bridgePillarMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.8,
    metalness: 0.2,
  });
  const bridgePillars = new THREE.InstancedMesh(bridgePillarGeo, bridgePillarMat, pillarCount * 2);
  bridgePillars.frustumCulled = false;
  const dummy = new THREE.Object3D();
  let pIdx = 0;
  for (let i = 0; i < pillarCount; i++) {
    const u = (i + 0.5) / pillarCount;
    const pt = curve.getPointAt(u);
    curve.getTangentAt(u, tmpTan).normalize();
    tmpHoriz.set(tmpTan.x, 0, tmpTan.z).normalize();
    tmpNorm.crossVectors(tmpHoriz, _upVec).normalize();

    const height = Math.max(0.5, pt.y + 4);
    if (pt.y > 1.6) {
      for (const side of [-1, 1]) {
        dummy.position.set(
          pt.x + tmpNorm.x * side * (roadWidth * 0.45),
          pt.y - height * 0.5 - 0.5,
          pt.z + tmpNorm.z * side * (roadWidth * 0.45),
        );
        dummy.scale.set(1, height, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bridgePillars.setMatrixAt(pIdx++, dummy.matrix);
      }
    } else {
      for (let k = 0; k < 2; k++) {
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0.01, 0.01, 0.01);
        dummy.updateMatrix();
        bridgePillars.setMatrixAt(pIdx++, dummy.matrix);
      }
    }
  }
  bridgePillars.instanceMatrix.needsUpdate = true;
  group.add(bridgePillars);
  disposables.push(bridgePillarGeo, bridgePillarMat);

  // 5. Checkered Finish Strip & Start/Finish Gantries with animated start lights
  const finishCanvas = document.createElement('canvas');
  finishCanvas.width = 256;
  finishCanvas.height = 64;
  const fctx = finishCanvas.getContext('2d');
  if (fctx) {
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 16; col++) {
        fctx.fillStyle = (row + col) % 2 === 0 ? '#FFFFFF' : '#111827';
        fctx.fillRect(col * 16, row * 32, 16, 32);
      }
    }
  }
  const finishTex = new THREE.CanvasTexture(finishCanvas);
  finishTex.colorSpace = THREE.SRGBColorSpace;
  const finishMat = new THREE.MeshBasicMaterial({
    map: finishTex,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const finishGeo = new THREE.PlaneGeometry(roadWidth, 2.4);
  const finishTr = getTrackWorldTransform(trackDef.id, 0.992, 0, roadWidth);
  const finishMesh = new THREE.Mesh(finishGeo, finishMat);
  finishMesh.position.copy(finishTr.position);
  finishMesh.position.y += 0.045;
  finishMesh.rotation.order = 'YXZ';
  finishMesh.rotation.y = finishTr.yaw;
  finishMesh.rotation.x = -Math.PI / 2;
  group.add(finishMesh);
  disposables.push(finishGeo, finishMat, finishTex);

  function addGantry(u: number, isFinish: boolean) {
    const g = new THREE.Group();
    const pt = curve.getPointAt(u);
    const tan = curve.getTangentAt(u).normalize();
    g.position.copy(pt);
    g.rotation.y = Math.atan2(tan.x, tan.z);

    const pillarGeo = new THREE.CylinderGeometry(0.24, 0.28, 6.5, 8);
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.28 });
    const lp = new THREE.Mesh(pillarGeo, metalMat);
    lp.position.set(-roadWidth * 0.56, 3.25, 0);
    const rp = new THREE.Mesh(pillarGeo, metalMat);
    rp.position.set(roadWidth * 0.56, 3.25, 0);
    g.add(lp, rp);

    const beamGeo = new THREE.BoxGeometry(roadWidth + 1.8, 1.1, 0.7);
    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 256;
    bannerCanvas.height = 64;
    const bctx = bannerCanvas.getContext('2d');
    if (bctx) {
      bctx.fillStyle = isFinish ? '#DC2626' : '#0F172A';
      bctx.fillRect(0, 0, 256, 64);
      bctx.fillStyle = '#FFFFFF';
      bctx.font = 'bold 28px sans-serif';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      bctx.fillText(isFinish ? 'FINISH' : 'IMAJOY GP', 128, 32);
    }
    const bannerTex = new THREE.CanvasTexture(bannerCanvas);
    bannerTex.colorSpace = THREE.SRGBColorSpace;
    const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex });
    const beam = new THREE.Mesh(beamGeo, bannerMat);
    beam.position.set(0, 5.9, 0);
    g.add(beam);

    if (!isFinish) {
      const lampGeo = new THREE.SphereGeometry(0.26, 10, 10);
      for (let i = -1; i <= 1; i++) {
        const lampMat = new THREE.MeshStandardMaterial({
          color: 0x991b1b,
          emissive: 0xef4444,
          emissiveIntensity: 1.5,
          roughness: 0.2,
        });
        const lamp = new THREE.Mesh(lampGeo, lampMat);
        lamp.position.set(i * 1.1, 5.1, 0.38);
        g.add(lamp);
        startLightMeshes.push(lamp);
        disposables.push(lampMat);
      }
      disposables.push(lampGeo);
    }

    group.add(g);
    disposables.push(pillarGeo, metalMat, beamGeo, bannerTex, bannerMat);
  }
  addGantry(0.008, false);
  addGantry(0.992, true);

  // 6. Speed Boost Pads
  const padCanvas = document.createElement('canvas');
  padCanvas.width = 128;
  padCanvas.height = 128;
  const pctx = padCanvas.getContext('2d');
  if (pctx) {
    pctx.fillStyle = '#0f172a';
    pctx.fillRect(0, 0, 128, 128);
    pctx.fillStyle = '#facc15';
    for (let c = 0; c < 3; c++) {
      const y = 30 + c * 35;
      pctx.beginPath();
      pctx.moveTo(28, y);
      pctx.lineTo(64, y - 22);
      pctx.lineTo(100, y);
      pctx.lineTo(100, y + 14);
      pctx.lineTo(64, y - 8);
      pctx.lineTo(28, y + 14);
      pctx.closePath();
      pctx.fill();
    }
  }
  const padTex = new THREE.CanvasTexture(padCanvas);
  padTex.colorSpace = THREE.SRGBColorSpace;
  const padMat = new THREE.MeshBasicMaterial({
    map: padTex,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const padGeo = new THREE.PlaneGeometry(2.5, 4.4);
  for (const pad of trackDef.speedPadProgresses) {
    const tr = getTrackWorldTransform(trackDef.id, pad.progress, pad.lateral, roadWidth);
    const pg = new THREE.Group();
    pg.position.copy(tr.position);
    pg.rotation.order = 'YXZ';
    pg.rotation.y = tr.yaw;
    pg.rotation.x = tr.pitch;
    const mesh = new THREE.Mesh(padGeo, padMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.04;
    pg.add(mesh);
    group.add(pg);
  }
  disposables.push(padGeo, padMat, padTex);

  // 7. Helper to get road-cleared world coordinates for buildings, trees, and rocks
  function getPropPos(i: number, minDist: number, spreadDist: number) {
    const u = ((i * 0.6180339887) % 0.94) + 0.03;
    const side = i % 2 === 0 ? 1 : -1;
    const dist = roadWidth * 0.65 + minDist + ((i * 29) % spreadDist);
    const pt = curve.getPointAt(u);
    curve.getTangentAt(u, tmpTan).normalize();
    tmpHoriz.set(tmpTan.x, 0, tmpTan.z).normalize();
    tmpNorm.crossVectors(tmpHoriz, _upVec).normalize();
    const wx = pt.x + tmpNorm.x * side * dist;
    const wz = pt.z + tmpNorm.z * side * dist;
    const wave = terrainWave(wx, wz);
    const baseY = Math.max(-0.3, (wave + 0.35) * hillAmplitude * 0.6);
    return { x: wx, y: Math.min(pt.y + 4, baseY), z: wz, pt, u, side };
  }

  // 8. Theme-Specific Real 3D Buildings, Trees, Landmarks & Props
  const count = highDetail ? 96 : 48;

  if (trackDef.sceneryType === 'neon' || trackDef.sceneryType === 'midnight') {
    const isGalaxy = trackDef.sceneryType === 'midnight';
    // Skyscrapers & Sci-Fi Towers with glowing window bands
    const towerGeo = new THREE.BoxGeometry(1, 1, 1);
    const windowCanvas = document.createElement('canvas');
    windowCanvas.width = 64;
    windowCanvas.height = 128;
    const bctx = windowCanvas.getContext('2d');
    if (bctx) {
      bctx.fillStyle = isGalaxy ? '#0f172a' : '#111827';
      bctx.fillRect(0, 0, 64, 128);
      for (let y = 6; y < 122; y += 10) {
        for (let x = 6; x < 58; x += 12) {
          bctx.fillStyle = (x + y) % 3 === 0 ? (isGalaxy ? '#a855f7' : '#06b6d4') : '#f472b6';
          bctx.fillRect(x, y, 7, 5);
        }
      }
    }
    const winTex = new THREE.CanvasTexture(windowCanvas);
    winTex.colorSpace = THREE.SRGBColorSpace;
    const towerMat = new THREE.MeshStandardMaterial({
      map: winTex,
      emissive: isGalaxy ? 0x6b21a8 : 0x0e7490,
      emissiveMap: winTex,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.7,
    });
    const towers = new THREE.InstancedMesh(towerGeo, towerMat, count);
    towers.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      const p = getPropPos(i, 7, 36);
      const w = 6 + ((i * 7) % 8);
      const d = 6 + ((i * 11) % 8);
      const h = 18 + ((i * 17) % 44);
      dummy.position.set(p.x, h * 0.5 - 2, p.z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(0, ((i * 13) % 4) * (Math.PI / 2), 0);
      dummy.updateMatrix();
      towers.setMatrixAt(i, dummy.matrix);
    }
    towers.instanceMatrix.needsUpdate = true;
    group.add(towers);
    disposables.push(towerGeo, towerMat, winTex);

    // Overhead glowing highway arches spanning over track
    const archGeo = new THREE.TorusGeometry(roadWidth * 0.68, 0.28, 8, 20, Math.PI);
    const archMat = new THREE.MeshStandardMaterial({
      color: isGalaxy ? 0xc084fc : 0x38bdf8,
      emissive: isGalaxy ? 0xa855f7 : 0x06b6d4,
      emissiveIntensity: 1.4,
    });
    for (let i = 1; i <= 8; i++) {
      const u = i / 9;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.position.set(pt.x, pt.y + 0.2, pt.z);
      arch.rotation.y = Math.atan2(tan.x, tan.z);
      group.add(arch);
      animatedBeacons.push(arch);
    }
    disposables.push(archGeo, archMat);

    if (isGalaxy && highDetail) {
      // 3D Starfield sky dome
      const starGeo = new THREE.BufferGeometry();
      const starPos = new Float32Array(700 * 3);
      for (let s = 0; s < 700; s++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI * 0.45;
        const r = 950;
        starPos[s * 3] = centerX + r * Math.sin(phi) * Math.cos(theta);
        starPos[s * 3 + 1] = 80 + r * Math.cos(phi);
        starPos[s * 3 + 2] = centerZ + r * Math.sin(phi) * Math.sin(theta);
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      const starMat = new THREE.PointsMaterial({ color: 0xe9d5ff, size: 4.5, sizeAttenuation: true });
      const stars = new THREE.Points(starGeo, starMat);
      group.add(stars);
      disposables.push(starGeo, starMat);
    }
  } else if (trackDef.sceneryType === 'palace') {
    // Royal Palace Domes, Marble Colonnades & Cypress Trees
    const baseGeo = new THREE.BoxGeometry(10, 8, 10);
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e1, roughness: 0.4, metalness: 0.1 });
    const domeGeo = new THREE.SphereGeometry(4.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.22, metalness: 0.9 });
    const cypressGeo = new THREE.ConeGeometry(1.4, 8.5, 8);
    const cypressMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });

    const palaces = new THREE.InstancedMesh(baseGeo, marbleMat, 26);
    const domes = new THREE.InstancedMesh(domeGeo, goldMat, 26);
    const trees = new THREE.InstancedMesh(cypressGeo, cypressMat, count);
    palaces.frustumCulled = false;
    domes.frustumCulled = false;
    trees.frustumCulled = false;

    for (let i = 0; i < 26; i++) {
      const p = getPropPos(i * 3, 10, 26);
      const sc = 0.8 + ((i * 7) % 6) * 0.14;
      dummy.position.set(p.x, p.y + 4 * sc - 1, p.z);
      dummy.scale.setScalar(sc);
      dummy.rotation.set(0, i * 0.4, 0);
      dummy.updateMatrix();
      palaces.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 8 * sc - 1, p.z);
      dummy.updateMatrix();
      domes.setMatrixAt(i, dummy.matrix);
    }
    for (let i = 0; i < count; i++) {
      const p = getPropPos(i, 4, 18);
      dummy.position.set(p.x, p.y + 3.5, p.z);
      dummy.scale.setScalar(0.85 + ((i * 5) % 4) * 0.15);
      dummy.rotation.set(0, i, 0);
      dummy.updateMatrix();
      trees.setMatrixAt(i, dummy.matrix);
    }
    palaces.instanceMatrix.needsUpdate = true;
    domes.instanceMatrix.needsUpdate = true;
    trees.instanceMatrix.needsUpdate = true;
    group.add(palaces, domes, trees);
    disposables.push(baseGeo, marbleMat, domeGeo, goldMat, cypressGeo, cypressMat);
  } else if (trackDef.sceneryType === 'ocean' || trackDef.sceneryType === 'rainforest' || trackDef.sceneryType === 'desert') {
    const isDesert = trackDef.sceneryType === 'desert';
    const isOcean = trackDef.sceneryType === 'ocean';

    // Palm / Jungle Trees
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.48, 8, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const crownGeo = isDesert || isOcean ? new THREE.ConeGeometry(3.6, 2.0, 7) : new THREE.DodecahedronGeometry(3.6, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: isDesert ? 0x65a30d : isOcean ? 0x16a34a : 0x15803d,
      roughness: 0.78,
    });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, count);
    trunks.frustumCulled = false;
    crowns.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      const p = getPropPos(i, 4, 24);
      const sc = 0.8 + ((i * 7) % 45) / 100;
      const yBase = Math.max(trackDef.waterLevel + 0.3, p.y);
      dummy.position.set(p.x, yBase + 3.6 * sc, p.z);
      dummy.scale.setScalar(sc);
      dummy.rotation.set(0.06, i * 0.8, 0.04);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, yBase + 7.5 * sc, p.z);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    group.add(trunks, crowns);
    disposables.push(trunkGeo, trunkMat, crownGeo, crownMat);

    // Track-specific 3D Buildings (Resort Villas / Lighthouse for Ocean, Adobe Tents for Desert, Stone Temples for Rainforest)
    const bldgCount = 20;
    const bldgGeo = isDesert
      ? new THREE.ConeGeometry(5.5, 4.8, 4)
      : isOcean
      ? new THREE.BoxGeometry(8, 7, 7)
      : new THREE.BoxGeometry(9, 6.5, 9);
    const bldgMat = new THREE.MeshStandardMaterial({
      color: isDesert ? 0xfef3c7 : isOcean ? 0xf8fafc : 0x57534e,
      roughness: 0.75,
    });
    const roofGeo = new THREE.ConeGeometry(6.2, 2.8, 4);
    const roofMat = new THREE.MeshStandardMaterial({
      color: isDesert ? 0xb45309 : isOcean ? 0x0284c7 : 0x3f6212,
      roughness: 0.7,
    });
    const bldgs = new THREE.InstancedMesh(bldgGeo, bldgMat, bldgCount);
    const roofs = new THREE.InstancedMesh(roofGeo, roofMat, bldgCount);
    bldgs.frustumCulled = false;
    roofs.frustumCulled = false;

    for (let i = 0; i < bldgCount; i++) {
      const p = getPropPos(i * 4 + 1, 11, 22);
      const yBase = Math.max(trackDef.waterLevel + 0.6, p.y);
      dummy.position.set(p.x, yBase + 3.0, p.z);
      dummy.scale.setScalar(1.0);
      dummy.rotation.set(0, i * 0.75, 0);
      dummy.updateMatrix();
      bldgs.setMatrixAt(i, dummy.matrix);

      if (!isDesert) {
        dummy.position.set(p.x, yBase + 7.5, p.z);
        dummy.rotation.set(0, i * 0.75 + Math.PI / 4, 0);
        dummy.updateMatrix();
        roofs.setMatrixAt(i, dummy.matrix);
      }
    }
    bldgs.instanceMatrix.needsUpdate = true;
    roofs.instanceMatrix.needsUpdate = true;
    group.add(bldgs);
    if (!isDesert) group.add(roofs);
    disposables.push(bldgGeo, bldgMat, roofGeo, roofMat);

    // Coastal Lighthouse for Ocean Track
    if (isOcean) {
      const lhPos = getPropPos(12, 18, 12);
      const lhGroup = new THREE.Group();
      lhGroup.position.set(lhPos.x, Math.max(trackDef.waterLevel + 0.5, lhPos.y), lhPos.z);
      const lhBodyGeo = new THREE.CylinderGeometry(1.6, 2.6, 22, 12);
      const lhBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
      const lhTopGeo = new THREE.CylinderGeometry(1.8, 1.8, 3, 12);
      const lhTopMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xfacc15, emissiveIntensity: 0.8 });
      const lhBody = new THREE.Mesh(lhBodyGeo, lhBodyMat);
      lhBody.position.y = 11;
      const lhTop = new THREE.Mesh(lhTopGeo, lhTopMat);
      lhTop.position.y = 22.5;
      lhGroup.add(lhBody, lhTop);
      group.add(lhGroup);
      animatedBeacons.push(lhTop);
      disposables.push(lhBodyGeo, lhBodyMat, lhTopGeo, lhTopMat);
    }
  } else {
    // Mountain, Sunset, Canyon, Ice: 3D Rocks/Peaks + Buildings (Chalets, Windmills, Igloos) + Pine Trees
    const isIce = trackDef.sceneryType === 'ice';
    const isCanyon = trackDef.sceneryType === 'canyon';
    const isSunset = trackDef.sceneryType === 'sunset';

    const rockGeo = isIce
      ? new THREE.OctahedronGeometry(4.2, 0)
      : isCanyon
      ? new THREE.CylinderGeometry(4.5, 6.2, 14, 7)
      : new THREE.ConeGeometry(7.5, 18, 6);
    const rockMat = new THREE.MeshStandardMaterial({
      color: isIce ? 0x67e8f9 : isCanyon ? 0x9a3412 : isSunset ? 0x7c2d12 : 0x94a3b8,
      roughness: isIce ? 0.18 : 0.9,
      metalness: isIce ? 0.35 : 0.05,
    });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, Math.floor(count * 0.55));
    rocks.frustumCulled = false;

    for (let i = 0; i < Math.floor(count * 0.55); i++) {
      const p = getPropPos(i * 2, 10, 32);
      const sc = 0.85 + ((i * 11) % 14) * 0.12;
      dummy.position.set(p.x, p.y + (isCanyon ? 5 : 6) * sc, p.z);
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true;
    group.add(rocks);
    disposables.push(rockGeo, rockMat);

    // Alpine Pine Trees / Desert Cacti
    const treeGeo = isCanyon ? new THREE.CylinderGeometry(0.45, 0.5, 6, 7) : new THREE.ConeGeometry(2.2, 7.5, 7);
    const treeMat = new THREE.MeshStandardMaterial({
      color: isCanyon ? 0x15803d : isSunset ? 0xb45309 : isIce ? 0x0f766e : 0x14532d,
      roughness: 0.85,
    });
    const trees = new THREE.InstancedMesh(treeGeo, treeMat, Math.floor(count * 0.65));
    trees.frustumCulled = false;
    for (let i = 0; i < Math.floor(count * 0.65); i++) {
      const p = getPropPos(i + 5, 4, 22);
      const sc = 0.75 + ((i * 7) % 5) * 0.15;
      dummy.position.set(p.x, Math.max(trackDef.waterLevel + 0.5, p.y) + 3.2 * sc, p.z);
      dummy.scale.setScalar(sc);
      dummy.rotation.set(0, i * 0.5, 0);
      dummy.updateMatrix();
      trees.setMatrixAt(i, dummy.matrix);
    }
    trees.instanceMatrix.needsUpdate = true;
    group.add(trees);
    disposables.push(treeGeo, treeMat);

    // 3D Houses / Chalets / Igloo Research Domes / Windmills
    if (isSunset) {
      const millTowerGeo = new THREE.CylinderGeometry(1.2, 2.0, 10, 8);
      const millTowerMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
      const bladeGeo = new THREE.BoxGeometry(0.7, 9.0, 0.18);
      const bladeMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
      disposables.push(millTowerGeo, millTowerMat, bladeGeo, bladeMat);

      for (let m = 0; m < 8; m++) {
        const p = getPropPos(m * 11 + 3, 12, 18);
        const mill = new THREE.Group();
        mill.position.set(p.x, Math.max(0, p.y), p.z);
        mill.rotation.y = m * 0.8;
        const tower = new THREE.Mesh(millTowerGeo, millTowerMat);
        tower.position.y = 5;
        mill.add(tower);

        const rotor = new THREE.Group();
        rotor.position.set(0, 8.8, 1.5);
        const b1 = new THREE.Mesh(bladeGeo, bladeMat);
        const b2 = new THREE.Mesh(bladeGeo, bladeMat);
        b2.rotation.z = Math.PI / 2;
        rotor.add(b1, b2);
        mill.add(rotor);
        group.add(mill);
        animatedRotors.push(rotor);
      }
    } else {
      const houseGeo = isIce ? new THREE.SphereGeometry(3.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5) : new THREE.BoxGeometry(6, 4.5, 5.5);
      const houseMat = new THREE.MeshStandardMaterial({
        color: isIce ? 0xf1f5f9 : isCanyon ? 0x78350f : 0x92400e,
        roughness: 0.65,
      });
      const houses = new THREE.InstancedMesh(houseGeo, houseMat, 14);
      houses.frustumCulled = false;
      for (let i = 0; i < 14; i++) {
        const p = getPropPos(i * 6 + 2, 10, 18);
        dummy.position.set(p.x, Math.max(0, p.y) + (isIce ? 0 : 2.2), p.z);
        dummy.scale.setScalar(1.0);
        dummy.rotation.set(0, i * 0.6, 0);
        dummy.updateMatrix();
        houses.setMatrixAt(i, dummy.matrix);
      }
      houses.instanceMatrix.needsUpdate = true;
      group.add(houses);
      disposables.push(houseGeo, houseMat);
    }
  }

  return {
    group,
    roadWidth,
    waterMesh,
    animatedRotors,
    animatedBeacons,
    startLightMeshes,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
