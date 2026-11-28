import * as THREE from 'three';
import { LOMBA_COLORS, type LombaColorDef } from '../utils/lombaConfig.ts';
import type { LombaColorId } from '../types/game.ts';

export interface FormulaCarGroup extends THREE.Group {
  userData: {
    frontLeftWheel: THREE.Object3D;
    frontRightWheel: THREE.Object3D;
    rearLeftWheel: THREE.Object3D;
    rearRightWheel: THREE.Object3D;
    frontLeftAssembly: THREE.Object3D;
    frontRightAssembly: THREE.Object3D;
    chassisGroup: THREE.Group;
    exhaustFlames: THREE.Object3D[];
    brakeLightMat: THREE.MeshStandardMaterial;
    bodyMaterial: THREE.MeshStandardMaterial;
    accentMaterial: THREE.MeshStandardMaterial;
    colorId: LombaColorId;
  };
}

/**
 * Creates a detailed, multi-part Formula 1 style race car Group.
 * Composite structure includes nose, cockpit, helmet, front/rear wings, sidepods,
 * 4 exposed wheels with rims, suspension struts, and exhaust flame jets.
 */
export function createFormulaCar3D(colorId: LombaColorId = 'red'): FormulaCarGroup {
  const carGroup = new THREE.Group() as FormulaCarGroup;
  const colorDef: LombaColorDef = LOMBA_COLORS[colorId] || LOMBA_COLORS.red;

  const carColor = new THREE.Color(colorDef.hex);
  const secondaryColor = new THREE.Color(colorDef.secondaryHex);
  const darkCarbon = new THREE.Color(0x18181b);
  const tireColor = new THREE.Color(0x1a1a1e);
  const rimColor = new THREE.Color(0xd4d4d8);
  const chromeColor = new THREE.Color(0xe4e4e7);
  const goldColor = new THREE.Color(0xf59e0b);

  // Materials
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: carColor,
    roughness: 0.25,
    metalness: 0.85,
  });

  const secondaryMaterial = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    roughness: 0.35,
    metalness: 0.7,
  });

  const carbonMaterial = new THREE.MeshStandardMaterial({
    color: darkCarbon,
    roughness: 0.6,
    metalness: 0.3,
  });

  const tireMaterial = new THREE.MeshStandardMaterial({
    color: tireColor,
    roughness: 0.85,
    metalness: 0.1,
  });

  const rimMaterial = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.2,
    metalness: 0.9,
  });

  const suspensionMaterial = new THREE.MeshStandardMaterial({
    color: chromeColor,
    roughness: 0.2,
    metalness: 0.95,
  });

  const visorMaterial = new THREE.MeshStandardMaterial({
    color: goldColor,
    roughness: 0.1,
    metalness: 0.95,
  });

  const flameMaterial = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });

  // Chassis root group (allows subtle body roll and pitch)
  const chassis = new THREE.Group();
  carGroup.add(chassis);

  // 1. Main Monocoque Hull (Length: 3.2m, Width: 0.9m, Height: 0.45m)
  const mainHullGeo = new THREE.BoxGeometry(0.85, 0.35, 2.2);
  const mainHull = new THREE.Mesh(mainHullGeo, bodyMaterial);
  mainHull.position.set(0, 0.3, 0.1);
  mainHull.castShadow = true;
  mainHull.receiveShadow = true;
  chassis.add(mainHull);

  // 2. Front Tapered Nose Cone
  const noseGeo = new THREE.ConeGeometry(0.38, 1.3, 5);
  const nose = new THREE.Mesh(noseGeo, bodyMaterial);
  nose.rotation.x = -Math.PI / 2;
  nose.rotation.y = Math.PI / 5;
  nose.position.set(0, 0.24, 1.6);
  nose.scale.set(1.1, 1.0, 0.6);
  nose.castShadow = true;
  chassis.add(nose);

  // 3. Front Spoiler Wing & Endplates
  const frontWingGeo = new THREE.BoxGeometry(1.9, 0.05, 0.4);
  const frontWing = new THREE.Mesh(frontWingGeo, carbonMaterial);
  frontWing.position.set(0, 0.12, 2.05);
  frontWing.castShadow = true;
  chassis.add(frontWing);

  // Front Wing Endplates
  const frontEndplateGeo = new THREE.BoxGeometry(0.04, 0.22, 0.42);
  const frontLeftPlate = new THREE.Mesh(frontEndplateGeo, secondaryMaterial);
  frontLeftPlate.position.set(-0.95, 0.18, 2.05);
  chassis.add(frontLeftPlate);

  const frontRightPlate = new THREE.Mesh(frontEndplateGeo, secondaryMaterial);
  frontRightPlate.position.set(0.95, 0.18, 2.05);
  chassis.add(frontRightPlate);

  // 4. Cockpit & Driver Helmet
  const cockpitHoleGeo = new THREE.BoxGeometry(0.5, 0.2, 0.7);
  const cockpitHole = new THREE.Mesh(cockpitHoleGeo, carbonMaterial);
  cockpitHole.position.set(0, 0.45, 0.2);
  chassis.add(cockpitHole);

  // Driver Helmet
  const helmetGeo = new THREE.SphereGeometry(0.16, 16, 16);
  const helmet = new THREE.Mesh(helmetGeo, secondaryMaterial);
  helmet.position.set(0, 0.52, 0.22);
  chassis.add(helmet);

  // Helmet Visor
  const visorGeo = new THREE.BoxGeometry(0.18, 0.07, 0.14);
  const visor = new THREE.Mesh(visorGeo, visorMaterial);
  visor.position.set(0, 0.54, 0.32);
  chassis.add(visor);

  // Safety Roll Hoop & Overhead Air Intake
  const airIntakeGeo = new THREE.BoxGeometry(0.3, 0.35, 0.55);
  const airIntake = new THREE.Mesh(airIntakeGeo, bodyMaterial);
  airIntake.position.set(0, 0.6, -0.2);
  airIntake.castShadow = true;
  chassis.add(airIntake);

  // F1 Cockpit Halo Bar
  const haloArchGeo = new THREE.TorusGeometry(0.28, 0.032, 8, 16, Math.PI);
  const haloArch = new THREE.Mesh(haloArchGeo, carbonMaterial);
  haloArch.rotation.x = Math.PI / 2;
  haloArch.position.set(0, 0.63, 0.25);
  chassis.add(haloArch);

  const haloStemGeo = new THREE.CylinderGeometry(0.025, 0.03, 0.22, 8);
  const haloStem = new THREE.Mesh(haloStemGeo, carbonMaterial);
  haloStem.rotation.x = -0.35;
  haloStem.position.set(0, 0.54, 0.51);
  chassis.add(haloStem);

  // 5. Side Pods (Left & Right Radiators)
  const sidePodGeo = new THREE.BoxGeometry(0.38, 0.3, 1.2);
  const leftSidePod = new THREE.Mesh(sidePodGeo, bodyMaterial);
  leftSidePod.position.set(-0.58, 0.26, 0.1);
  leftSidePod.castShadow = true;
  chassis.add(leftSidePod);

  const rightSidePod = new THREE.Mesh(sidePodGeo, bodyMaterial);
  rightSidePod.position.set(0.58, 0.26, 0.1);
  rightSidePod.castShadow = true;
  chassis.add(rightSidePod);

  // Side pod air intakes (dark mesh)
  const intakeVentGeo = new THREE.PlaneGeometry(0.34, 0.24);
  const leftVent = new THREE.Mesh(intakeVentGeo, carbonMaterial);
  leftVent.position.set(-0.58, 0.26, 0.71);
  chassis.add(leftVent);

  const rightVent = new THREE.Mesh(intakeVentGeo, carbonMaterial);
  rightVent.position.set(0.58, 0.26, 0.71);
  chassis.add(rightVent);

  // 6. Rear High-Downforce Spoiler Wing
  const rearWingPillarGeo = new THREE.BoxGeometry(0.06, 0.45, 0.06);
  const leftPillar = new THREE.Mesh(rearWingPillarGeo, carbonMaterial);
  leftPillar.position.set(-0.25, 0.62, -1.05);
  chassis.add(leftPillar);

  const rightPillar = new THREE.Mesh(rearWingPillarGeo, carbonMaterial);
  rightPillar.position.set(0.25, 0.62, -1.05);
  chassis.add(rightPillar);

  const rearWingPlaneGeo = new THREE.BoxGeometry(1.6, 0.06, 0.36);
  const rearWing = new THREE.Mesh(rearWingPlaneGeo, bodyMaterial);
  rearWing.position.set(0, 0.85, -1.05);
  rearWing.rotation.x = -0.08;
  rearWing.castShadow = true;
  chassis.add(rearWing);

  // Rear Wing Endplates
  const rearPlateGeo = new THREE.BoxGeometry(0.04, 0.36, 0.42);
  const rearLeftPlate = new THREE.Mesh(rearPlateGeo, secondaryMaterial);
  rearLeftPlate.position.set(-0.8, 0.85, -1.05);
  chassis.add(rearLeftPlate);

  const rearRightPlate = new THREE.Mesh(rearPlateGeo, secondaryMaterial);
  rearRightPlate.position.set(0.8, 0.85, -1.05);
  chassis.add(rearRightPlate);

  // Rear Diffuser
  const diffuserGeo = new THREE.BoxGeometry(0.85, 0.12, 0.3);
  const diffuser = new THREE.Mesh(diffuserGeo, carbonMaterial);
  diffuser.position.set(0, 0.14, -1.1);
  chassis.add(diffuser);

  // 7. Rear Exhaust Pipes & Nitro Flame Jets
  const exhaustPipeGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.2, 8);
  const leftPipe = new THREE.Mesh(exhaustPipeGeo, rimMaterial);
  leftPipe.rotation.x = Math.PI / 2;
  leftPipe.position.set(-0.12, 0.28, -1.05);
  chassis.add(leftPipe);

  const rightPipe = new THREE.Mesh(exhaustPipeGeo, rimMaterial);
  rightPipe.rotation.x = Math.PI / 2;
  rightPipe.position.set(0.12, 0.28, -1.05);
  chassis.add(rightPipe);

  const flameGeo = new THREE.ConeGeometry(0.09, 0.45, 8);
  const leftFlame = new THREE.Mesh(flameGeo, flameMaterial);
  leftFlame.rotation.x = -Math.PI / 2;
  leftFlame.position.set(-0.12, 0.28, -1.35);
  leftFlame.visible = false;
  chassis.add(leftFlame);

  const rightFlame = new THREE.Mesh(flameGeo, flameMaterial);
  rightFlame.rotation.x = -Math.PI / 2;
  rightFlame.position.set(0.12, 0.28, -1.35);
  rightFlame.visible = false;
  chassis.add(rightFlame);

  // Rear Rain / Brake LED Light
  const brakeLightGeo = new THREE.BoxGeometry(0.16, 0.08, 0.05);
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xef4444,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const brakeLight = new THREE.Mesh(brakeLightGeo, brakeLightMat);
  brakeLight.position.set(0, 0.24, -1.24);
  chassis.add(brakeLight);

  // 8. Wheels & Suspension Assembly
  function makeWheel(radius: number, width: number) {
    const wheelGroup = new THREE.Group();
    // Tire
    const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 16);
    const tire = new THREE.Mesh(tireGeo, tireMaterial);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheelGroup.add(tire);

    // Rim & Spokes
    const rimOuterGeo = new THREE.CylinderGeometry(radius * 0.65, radius * 0.65, width + 0.01, 16);
    const rim = new THREE.Mesh(rimOuterGeo, rimMaterial);
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(rim);

    // Center cap
    const capGeo = new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, width + 0.03, 8);
    const cap = new THREE.Mesh(capGeo, secondaryMaterial);
    cap.rotation.z = Math.PI / 2;
    wheelGroup.add(cap);

    return wheelGroup;
  }

  // Front Wheels (Radius: 0.26m, Width: 0.26m)
  const frontRadius = 0.26;
  const frontWidth = 0.26;
  const frontTrackX = 0.88;
  const frontPosZ = 1.35;

  // Front Left Steering Assembly
  const frontLeftAssembly = new THREE.Group();
  frontLeftAssembly.position.set(-frontTrackX, frontRadius, frontPosZ);
  const frontLeftWheel = makeWheel(frontRadius, frontWidth);
  frontLeftAssembly.add(frontLeftWheel);
  carGroup.add(frontLeftAssembly);

  // Front Right Steering Assembly
  const frontRightAssembly = new THREE.Group();
  frontRightAssembly.position.set(frontTrackX, frontRadius, frontPosZ);
  const frontRightWheel = makeWheel(frontRadius, frontWidth);
  frontRightAssembly.add(frontRightWheel);
  carGroup.add(frontRightAssembly);

  // Front Wishbone Suspension Struts
  const frontWishboneGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.45);
  const frontLeftWishbone = new THREE.Mesh(frontWishboneGeo, suspensionMaterial);
  frontLeftWishbone.rotation.z = Math.PI / 2.3;
  frontLeftWishbone.position.set(-0.58, 0.25, frontPosZ);
  chassis.add(frontLeftWishbone);

  const frontRightWishbone = new THREE.Mesh(frontWishboneGeo, suspensionMaterial);
  frontRightWishbone.rotation.z = -Math.PI / 2.3;
  frontRightWishbone.position.set(0.58, 0.25, frontPosZ);
  chassis.add(frontRightWishbone);

  // Rear Wheels (Radius: 0.29m, Width: 0.36m, wider for traction)
  const rearRadius = 0.29;
  const rearWidth = 0.36;
  const rearTrackX = 0.94;
  const rearPosZ = -0.75;

  const rearLeftWheel = makeWheel(rearRadius, rearWidth);
  rearLeftWheel.position.set(-rearTrackX, rearRadius, rearPosZ);
  carGroup.add(rearLeftWheel);

  const rearRightWheel = makeWheel(rearRadius, rearWidth);
  rearRightWheel.position.set(rearTrackX, rearRadius, rearPosZ);
  carGroup.add(rearRightWheel);

  // Rear Wishbone Suspension Struts
  const rearWishboneGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.5);
  const rearLeftWishbone = new THREE.Mesh(rearWishboneGeo, suspensionMaterial);
  rearLeftWishbone.rotation.z = Math.PI / 2.3;
  rearLeftWishbone.position.set(-0.62, 0.28, rearPosZ);
  chassis.add(rearLeftWishbone);

  const rearRightWishbone = new THREE.Mesh(rearWishboneGeo, suspensionMaterial);
  rearRightWishbone.rotation.z = -Math.PI / 2.3;
  rearRightWishbone.position.set(0.62, 0.28, rearPosZ);
  chassis.add(rearRightWishbone);

  // Contact shadow disc on the ground directly below car
  const shadowGeo = new THREE.PlaneGeometry(2.3, 4.0);
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d');
  if (sctx) {
    const grad = sctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.65)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.3)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);
  }
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.7,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, 0.015, 0.3);
  carGroup.add(shadowMesh);

  // Store references in userData for high-efficiency animation loops
  carGroup.userData = {
    frontLeftWheel,
    frontRightWheel,
    rearLeftWheel,
    rearRightWheel,
    frontLeftAssembly,
    frontRightAssembly,
    chassisGroup: chassis,
    exhaustFlames: [leftFlame, rightFlame],
    brakeLightMat,
    bodyMaterial,
    accentMaterial: secondaryMaterial,
    colorId,
  };

  return carGroup;
}

/**
 * Updates wheel rotation, front steering angle, chassis roll, spin-out, brake LED, and boost flame effects.
 */
export function updateFormulaCarVisuals(
  carGroup: FormulaCarGroup,
  state: {
    speedKmh: number;
    steerAngle: number;
    throttle?: number;
    spinTimer: number;
    boostTimer: number;
    deltaSec: number;
  },
) {
  const {
    frontLeftWheel,
    frontRightWheel,
    rearLeftWheel,
    rearRightWheel,
    frontLeftAssembly,
    frontRightAssembly,
    chassisGroup,
    exhaustFlames,
    brakeLightMat,
  } = carGroup.userData;

  // Wheel rolling speed (rad/s = velocity / radius)
  const speedMs = (state.speedKmh * 1000) / 3600;
  const wheelAngularVel = (speedMs / 0.28) * state.deltaSec;

  frontLeftWheel.rotation.x += wheelAngularVel;
  frontRightWheel.rotation.x += wheelAngularVel;
  rearLeftWheel.rotation.x += wheelAngularVel;
  rearRightWheel.rotation.x += wheelAngularVel;

  // Front Wheel Steering Yaw
  frontLeftAssembly.rotation.y = -state.steerAngle;
  frontRightAssembly.rotation.y = -state.steerAngle;

  // Chassis slight roll during cornering (centrifugal lean)
  chassisGroup.rotation.z = THREE.MathUtils.damp(
    chassisGroup.rotation.z,
    state.steerAngle * 0.14,
    12,
    state.deltaSec,
  );
  // Pitch squat during gas/boost or nose-dive when braking
  const isBraking = (state.throttle ?? 0) < 0 && state.speedKmh > 5;
  const pitchTarget = isBraking ? 0.045 : state.boostTimer > 0 ? -0.035 : state.speedKmh > 40 ? -0.018 : 0.0;
  chassisGroup.rotation.x = THREE.MathUtils.damp(
    chassisGroup.rotation.x,
    pitchTarget,
    10,
    state.deltaSec,
  );

  // Brake light intensity
  brakeLightMat.emissiveIntensity = isBraking ? 2.4 : 0.35;

  // Spin out 360 degrees smoothly on chassis while keeping root aligned to track
  if (state.spinTimer > 0) {
    chassisGroup.rotation.y += Math.PI * 4.5 * state.deltaSec;
  } else {
    // Wrap rotation.y into [-PI, PI] and smoothly damp back to 0
    let ry = chassisGroup.rotation.y % (Math.PI * 2);
    if (ry > Math.PI) ry -= Math.PI * 2;
    if (ry < -Math.PI) ry += Math.PI * 2;
    chassisGroup.rotation.y = THREE.MathUtils.damp(ry, 0, 10, state.deltaSec);
  }

  // Exhaust flame display when boosting
  const isBoosting = state.boostTimer > 0;
  for (const flame of exhaustFlames) {
    flame.visible = isBoosting;
    if (isBoosting) {
      const flicker = 0.85 + Math.random() * 0.45;
      flame.scale.set(flicker, flicker * 1.5, flicker);
    }
  }
}

/**
 * Creates a procedural 3D Front Rocket projectile
 */
export function createRocketProjectile3D(colorHex: string = '#EF4444'): THREE.Group {
  const rocketGroup = new THREE.Group();

  const rocketMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.3,
    metalness: 0.8,
  });

  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.9,
  });

  const finMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.4,
  });

  // Cylindrical fuselage
  const bodyGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.9, 12);
  const body = new THREE.Mesh(bodyGeo, rocketMat);
  body.rotation.x = Math.PI / 2;
  rocketGroup.add(body);

  // Nose cone tip
  const noseGeo = new THREE.ConeGeometry(0.12, 0.35, 12);
  const nose = new THREE.Mesh(noseGeo, tipMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.55;
  rocketGroup.add(nose);

  // Stabilizer tail fins (4 cruciform fins)
  const finGeo = new THREE.BoxGeometry(0.5, 0.02, 0.2);
  const fin1 = new THREE.Mesh(finGeo, finMat);
  fin1.position.z = -0.35;
  rocketGroup.add(fin1);

  const fin2 = new THREE.Mesh(finGeo, finMat);
  fin2.rotation.z = Math.PI / 2;
  fin2.position.z = -0.35;
  rocketGroup.add(fin2);

  // Fiery rocket exhaust trail
  const flameGeo = new THREE.ConeGeometry(0.1, 0.5, 8);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.rotation.x = -Math.PI / 2;
  flame.position.z = -0.65;
  rocketGroup.add(flame);

  return rocketGroup;
}

/**
 * Creates a procedural 3D Rear Oil Trap
 */
export function createOilTrap3D(): THREE.Group {
  const trapGroup = new THREE.Group();

  // Dark reflective puddle disc
  const puddleGeo = new THREE.CylinderGeometry(1.1, 1.25, 0.04, 16);
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.05,
    metalness: 0.95,
  });
  const puddle = new THREE.Mesh(puddleGeo, puddleMat);
  puddle.position.y = 0.02;
  trapGroup.add(puddle);

  // Danger warning ring around puddle
  const ringGeo = new THREE.RingGeometry(1.2, 1.35, 16);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.8,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  trapGroup.add(ring);

  return trapGroup;
}

/**
 * Creates a procedural 3D Mystery Bonus Crate / Diamond
 */
export function createBonusCrate3D(kind: 'rocket' | 'trap' | 'boost' = 'rocket'): THREE.Group {
  const group = new THREE.Group();

  let accentColor = 0x38bdf8;
  if (kind === 'rocket') accentColor = 0xef4444;
  if (kind === 'trap') accentColor = 0xf59e0b;
  if (kind === 'boost') accentColor = 0x10b981;

  // Floating rotating crystalline diamond
  const diamondGeo = new THREE.OctahedronGeometry(0.5, 0);
  const diamondMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.1,
    metalness: 0.9,
    emissive: accentColor,
    emissiveIntensity: 0.35,
  });
  const diamond = new THREE.Mesh(diamondGeo, diamondMat);
  diamond.position.y = 0.8;
  group.add(diamond);

  // Outer wireframe halo
  const haloGeo = new THREE.TorusGeometry(0.65, 0.03, 8, 24);
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.y = 0.8;
  halo.rotation.x = Math.PI / 2;
  group.add(halo);

  return group;
}
