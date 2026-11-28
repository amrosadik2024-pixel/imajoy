import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { LombaClientState, LombaTrackId } from '../types/game.ts';
import {
  createBonusCrate3D,
  createFormulaCar3D,
  createOilTrap3D,
  createRocketProjectile3D,
  type FormulaCarGroup,
  updateFormulaCarVisuals,
} from '../three/formulaCar3D.ts';
import { buildLombaTrackEnvironment } from '../three/lombaScenery3D.ts';
import { LOMBA_TRACKS, type LombaTrackDef } from '../utils/lombaConfig.ts';
import { getTrackWorldTransformInto } from '../utils/lombaEngine.ts';

export interface LombaLiveTelemetry {
  speed: number;
  progress: number;
  boostTimer: number;
  spinTimer: number;
}

interface LombaArena3DProps {
  trackId: LombaTrackId;
  serverSnapRef: MutableRefObject<{ state: LombaClientState; receivedAt: number }>;
  myId: string;
  myInputRef: MutableRefObject<{ throttle: number; steer: number }>;
  onTelemetry?: (t: LombaLiveTelemetry) => void;
  className?: string;
}

interface SmoothCarState {
  progress: number;
  lateralOffset: number;
  speed: number;
  steerAngle: number;
  yaw: number;
  pitch: number;
  boostTimer: number;
  spinTimer: number;
  throttle: number;
}

// Pre-allocated math helpers for zero GC in render loop
const _carPos = new THREE.Vector3();
const _carTan = new THREE.Vector3();
const _carNorm = new THREE.Vector3();
const _objPos = new THREE.Vector3();
const _objTan = new THREE.Vector3();
const _objNorm = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _myCarPos = new THREE.Vector3();
const _myCarTan = new THREE.Vector3();

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  const factor = 1 - Math.exp(-lambda * dt);
  return current + diff * factor;
}

export function LombaArena3D({
  trackId,
  serverSnapRef,
  myId,
  myInputRef,
  onTelemetry,
  className = '',
}: LombaArena3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const myIdRef = useRef(myId);
  myIdRef.current = myId;
  const telemetryCbRef = useRef(onTelemetry);
  telemetryCbRef.current = onTelemetry;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(64, width / height, 0.2, 2200);

    const trackDef: LombaTrackDef =
      LOMBA_TRACKS.find((t) => t.id === trackId) || LOMBA_TRACKS[0];

    scene.background = new THREE.Color(trackDef.skyColor);
    scene.fog = new THREE.FogExp2(trackDef.fogColor, 0.0014);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(
      trackDef.skyColor,
      trackDef.groundColor,
      trackDef.ambientIntensity,
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(trackDef.sunColor, 1.55);
    sunLight.position.set(110, 180, 120);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 1024;
      sunLight.shadow.mapSize.height = 1024;
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 480;
      const d = 90;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-90, 60, -100);
    scene.add(rimLight);

    // Real 3D Track Environment (Terrain, Soil, Water, Bridges, Buildings, Landmarks)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const trackEnv = buildLombaTrackEnvironment(trackDef, maxAniso, { highDetail: true });
    scene.add(trackEnv.group);
    const roadWidth = trackEnv.roadWidth;
    const trackLength = trackDef.lengthMeters;

    // Bonus Crates
    const crateObjects = new Map<string, THREE.Group>();
    for (const crate of serverSnapRef.current.state.bonusCrates) {
      const { yaw, pitch } = getTrackWorldTransformInto(
        trackDef.id,
        crate.progress,
        crate.lateralOffset,
        roadWidth,
        _objPos,
        _objTan,
        _objNorm,
      );
      const crateMesh = createBonusCrate3D(crate.kind);
      crateMesh.position.copy(_objPos);
      crateMesh.rotation.order = 'YXZ';
      crateMesh.rotation.y = yaw;
      crateMesh.rotation.x = pitch;
      scene.add(crateMesh);
      crateObjects.set(crate.id, crateMesh);
    }

    // 3D Formula Cars + Smoothed Physics State Map
    const carObjects = new Map<string, FormulaCarGroup>();
    const smoothCars = new Map<string, SmoothCarState>();
    for (const player of serverSnapRef.current.state.players) {
      const car = createFormulaCar3D(player.color);
      scene.add(car);
      carObjects.set(player.id, car);
      const { yaw, pitch } = getTrackWorldTransformInto(
        trackDef.id,
        player.progress,
        player.lateralOffset,
        roadWidth,
        _carPos,
        _carTan,
        _carNorm,
      );
      smoothCars.set(player.id, {
        progress: player.progress,
        lateralOffset: player.lateralOffset,
        speed: player.speed,
        steerAngle: player.steerAngle,
        yaw,
        pitch,
        boostTimer: player.boostTimer,
        spinTimer: player.spinTimer,
        throttle: player.throttle,
      });
    }

    const activeRocketMeshes = new Map<string, THREE.Group>();
    const activeTrapMeshes = new Map<string, THREE.Group>();

    // Particle burst pool for rocket/oil impacts
    interface SparkBurst {
      mesh: THREE.Mesh;
      vel: THREE.Vector3;
      life: number;
    }
    const sparkBurstGeo = new THREE.SphereGeometry(0.18, 6, 6);
    const sparkBurstMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const activeSparks: SparkBurst[] = [];
    const seenFxForSparks = new Set<string>();

    function spawnBurst(pos: THREE.Vector3, colorHex: number) {
      const count = 12;
      for (let i = 0; i < count; i++) {
        const mat = sparkBurstMat.clone();
        mat.color.setHex(colorHex);
        const m = new THREE.Mesh(sparkBurstGeo, mat);
        m.position.copy(pos);
        m.position.y += 0.5;
        scene.add(m);
        activeSparks.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 14,
            3 + Math.random() * 7,
            (Math.random() - 0.5) * 14,
          ),
          life: 0.55 + Math.random() * 0.25,
        });
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Initialize camera behind player car
    const initialMe =
      serverSnapRef.current.state.players.find((p) => p.id === myIdRef.current) ||
      serverSnapRef.current.state.players[0];
    if (initialMe) {
      getTrackWorldTransformInto(
        trackDef.id,
        initialMe.progress,
        initialMe.lateralOffset,
        roadWidth,
        _carPos,
        _carTan,
        _carNorm,
      );
      camera.position.copy(_carPos).addScaledVector(_carTan, -6.0);
      camera.position.y += 2.5;
      _lookTarget.copy(_carPos).addScaledVector(_carTan, 9.0);
      _lookTarget.y += 1.0;
      camera.lookAt(_lookTarget);
    }

    let lastTime = performance.now();
    let frameId = 0;
    let lastTelemetrySent = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 65);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const snap = serverSnapRef.current;
      const currentState = snap.state;
      const elapsedSinceSnap = Math.min(0.35, Math.max(0, (now - snap.receivedAt) / 1000));
      const currentMyId = myIdRef.current;
      const isRacing = currentState.phaseStep === 'racing';

      // Animate start gantry red -> green lights
      for (const lamp of trackEnv.startLightMeshes) {
        const mat = lamp.material as THREE.MeshStandardMaterial;
        if (currentState.phaseStep === 'countdown') {
          mat.color.setHex(0x991b1b);
          mat.emissive.setHex(0xef4444);
          mat.emissiveIntensity = 1.6;
        } else {
          mat.color.setHex(0x065f46);
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = 2.0;
        }
      }

      // Animate water shimmer, windmill rotors, and neon/lighthouse beacons
      if (trackEnv.waterMesh) {
        const wMat = trackEnv.waterMesh.material as THREE.MeshStandardMaterial;
        if (wMat.map) {
          wMat.map.offset.x += 0.015 * dt;
          wMat.map.offset.y += 0.008 * dt;
        }
      }
      for (const rotor of trackEnv.animatedRotors) {
        rotor.rotation.z += 1.4 * dt;
      }
      if (trackEnv.animatedBeacons.length > 0) {
        const pulse = 0.9 + Math.sin(now * 0.004) * 0.4;
        for (const b of trackEnv.animatedBeacons) {
          const mat = b.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = pulse;
        }
      }

      let myCarFound = false;

      for (const player of currentState.players) {
        let carGroup = carObjects.get(player.id);
        if (!carGroup) {
          carGroup = createFormulaCar3D(player.color);
          scene.add(carGroup);
          carObjects.set(player.id, carGroup);
        }

        let sc = smoothCars.get(player.id);
        if (!sc) {
          const tr = getTrackWorldTransformInto(
            currentState.trackId,
            player.progress,
            player.lateralOffset,
            roadWidth,
            _carPos,
            _carTan,
            _carNorm,
          );
          sc = {
            progress: player.progress,
            lateralOffset: player.lateralOffset,
            speed: player.speed,
            steerAngle: player.steerAngle,
            yaw: tr.yaw,
            pitch: tr.pitch,
            boostTimer: player.boostTimer,
            spinTimer: player.spinTimer,
            throttle: player.throttle,
          };
          smoothCars.set(player.id, sc);
        }

        const isMe = player.id === currentMyId;
        const srvSpeedMs = (player.speed * 1000) / 3600;
        const extrapolatedProg =
          isRacing && !player.finished
            ? player.progress + (srvSpeedMs * elapsedSinceSnap) / trackLength
            : player.progress;

        if (isMe && isRacing && !player.finished) {
          // Local 60-120fps responsive physics prediction for zero input lag
          const input = myInputRef.current;
          sc.throttle = input.throttle;
          sc.boostTimer = player.boostTimer;
          sc.spinTimer = player.spinTimer;

          const maxSpd = sc.boostTimer > 0 ? 290 : 220;
          const accRate = sc.boostTimer > 0 ? 140 : 92;

          if (sc.spinTimer <= 0) {
            if (input.throttle > 0) {
              sc.speed = Math.min(maxSpd, sc.speed + accRate * dt);
            } else if (input.throttle < 0) {
              sc.speed = Math.max(0, sc.speed - 185 * dt);
            } else {
              sc.speed = Math.max(0, sc.speed - 36 * dt);
            }
          } else {
            sc.speed = Math.max(20, sc.speed - 120 * dt);
          }

          const turnSens = Math.min(1.0, 0.25 + sc.speed / 55);
          sc.lateralOffset = THREE.MathUtils.clamp(
            sc.lateralOffset + input.steer * 1.15 * turnSens * dt,
            -0.92,
            0.92,
          );
          sc.steerAngle = THREE.MathUtils.damp(sc.steerAngle, input.steer * 0.45, 16, dt);

          const mySpeedMs = (sc.speed * 1000) / 3600;
          sc.progress += (mySpeedMs * dt) / trackLength;

          // Gentle invisible drift correction toward extrapolated server state
          const progErr = extrapolatedProg - sc.progress;
          if (Math.abs(progErr) > 0.06) {
            sc.progress = extrapolatedProg;
          } else {
            sc.progress += progErr * (1 - Math.exp(-3.5 * dt));
          }
          const latErr = player.lateralOffset - sc.lateralOffset;
          if (Math.abs(latErr) > 0.45) {
            sc.lateralOffset = THREE.MathUtils.damp(sc.lateralOffset, player.lateralOffset, 8, dt);
          }
          if (Math.abs(player.speed - sc.speed) > 45) {
            sc.speed = THREE.MathUtils.damp(sc.speed, player.speed, 10, dt);
          }
        } else {
          // Smooth dead-reckoning & damping for bots / remote players / finished cars
          sc.throttle = player.throttle;
          sc.boostTimer = player.boostTimer;
          sc.spinTimer = player.spinTimer;
          sc.speed = THREE.MathUtils.damp(sc.speed, player.speed, 10, dt);

          if (isRacing && !player.finished) {
            const localAdvance = ((sc.speed * 1000) / 3600) * dt / trackLength;
            sc.progress += localAdvance;
            const err = extrapolatedProg - sc.progress;
            if (Math.abs(err) > 0.06) {
              sc.progress = extrapolatedProg;
            } else {
              sc.progress += err * (1 - Math.exp(-8 * dt));
            }
          } else {
            sc.progress = THREE.MathUtils.damp(sc.progress, extrapolatedProg, 10, dt);
          }

          sc.lateralOffset = THREE.MathUtils.damp(sc.lateralOffset, player.lateralOffset, 10, dt);
          sc.steerAngle = THREE.MathUtils.damp(sc.steerAngle, player.steerAngle, 12, dt);
        }

        const { yaw, pitch } = getTrackWorldTransformInto(
          currentState.trackId,
          sc.progress,
          sc.lateralOffset,
          roadWidth,
          _carPos,
          _carTan,
          _carNorm,
        );

        sc.yaw = dampAngle(sc.yaw, yaw, 18, dt);
        sc.pitch = THREE.MathUtils.damp(sc.pitch, pitch, 14, dt);

        carGroup.position.copy(_carPos);
        carGroup.rotation.order = 'YXZ';
        carGroup.rotation.y = sc.yaw;
        carGroup.rotation.x = sc.pitch;

        updateFormulaCarVisuals(carGroup, {
          speedKmh: sc.speed,
          steerAngle: sc.steerAngle,
          throttle: sc.throttle,
          spinTimer: sc.spinTimer,
          boostTimer: sc.boostTimer,
          deltaSec: dt,
        });

        if (isMe || (!myCarFound && player.id === currentState.players[0]?.id)) {
          _myCarPos.copy(_carPos);
          _myCarTan.copy(_carTan);
          if (isMe) myCarFound = true;

          if (now - lastTelemetrySent > 45 && telemetryCbRef.current) {
            lastTelemetrySent = now;
            telemetryCbRef.current({
              speed: sc.speed,
              progress: sc.progress,
              boostTimer: sc.boostTimer,
              spinTimer: sc.spinTimer,
            });
          }
        }
      }

      // Smooth Chase Camera with Dynamic Boost FOV
      if (currentState.players.length > 0) {
        const mySc = smoothCars.get(currentMyId) || smoothCars.values().next().value;
        const isBoosting = (mySc?.boostTimer || 0) > 0;
        const speedNorm = Math.min(1, (mySc?.speed || 0) / 220);

        const targetFov = isBoosting ? 76 : 63 + speedNorm * 6;
        const nextFov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
        if (Math.abs(nextFov - camera.fov) > 0.03) {
          camera.fov = nextFov;
          camera.updateProjectionMatrix();
        }

        const chaseDist = isBoosting ? 6.3 : 5.4;
        const chaseHeight = 2.35;

        _camGoal.copy(_myCarPos).addScaledVector(_myCarTan, -chaseDist);
        _camGoal.y += chaseHeight;

        _lookGoal.copy(_myCarPos).addScaledVector(_myCarTan, 8.5);
        _lookGoal.y += 1.05;

        _camPos.copy(camera.position);
        _camPos.x = THREE.MathUtils.damp(_camPos.x, _camGoal.x, 12, dt);
        _camPos.y = THREE.MathUtils.damp(_camPos.y, _camGoal.y, 10, dt);
        _camPos.z = THREE.MathUtils.damp(_camPos.z, _camGoal.z, 12, dt);
        camera.position.copy(_camPos);

        _lookTarget.x = THREE.MathUtils.damp(_lookTarget.x, _lookGoal.x, 16, dt);
        _lookTarget.y = THREE.MathUtils.damp(_lookTarget.y, _lookGoal.y, 14, dt);
        _lookTarget.z = THREE.MathUtils.damp(_lookTarget.z, _lookGoal.z, 16, dt);
        camera.lookAt(_lookTarget);
      }

      // Bobbing + Rotating Bonus Crates
      for (const crate of currentState.bonusCrates) {
        const obj = crateObjects.get(crate.id);
        if (obj) {
          obj.visible = !crate.collected;
          if (obj.visible) {
            obj.rotation.y += 2.4 * dt;
            obj.children[0].position.y = 0.8 + Math.sin(now * 0.004 + crate.progress * 20) * 0.16;
          }
        }
      }

      // Smoothly extrapolated Rocket Projectiles
      const currentRocketIds = new Set(currentState.rockets.map((r) => r.id));
      for (const [id, mesh] of activeRocketMeshes.entries()) {
        if (!currentRocketIds.has(id)) {
          scene.remove(mesh);
          activeRocketMeshes.delete(id);
        }
      }
      for (const rocket of currentState.rockets) {
        let mesh = activeRocketMeshes.get(rocket.id);
        if (!mesh) {
          mesh = createRocketProjectile3D(rocket.colorHex);
          scene.add(mesh);
          activeRocketMeshes.set(rocket.id, mesh);
        }
        const rSpeedMs = (rocket.speed * 1000) / 3600;
        const rProg = rocket.progress + (rSpeedMs * elapsedSinceSnap) / trackLength;
        const { yaw, pitch } = getTrackWorldTransformInto(
          currentState.trackId,
          rProg,
          rocket.lateralOffset,
          roadWidth,
          _objPos,
          _objTan,
          _objNorm,
        );
        mesh.position.copy(_objPos);
        mesh.position.y += 0.45;
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = yaw;
        mesh.rotation.x = pitch;
      }

      // Oil Traps
      const currentTrapIds = new Set(currentState.traps.map((t) => t.id));
      for (const [id, mesh] of activeTrapMeshes.entries()) {
        if (!currentTrapIds.has(id)) {
          scene.remove(mesh);
          activeTrapMeshes.delete(id);
        }
      }
      for (const trap of currentState.traps) {
        let mesh = activeTrapMeshes.get(trap.id);
        if (!mesh) {
          mesh = createOilTrap3D();
          scene.add(mesh);
          activeTrapMeshes.set(trap.id, mesh);
        }
        const { yaw, pitch } = getTrackWorldTransformInto(
          currentState.trackId,
          trap.progress,
          trap.lateralOffset,
          roadWidth,
          _objPos,
          _objTan,
          _objNorm,
        );
        mesh.position.copy(_objPos);
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = yaw;
        mesh.rotation.x = pitch;
      }

      // Spawn 3D FX sparks for rocket hits / oil slips / boosts
      for (const fx of currentState.fxEvents) {
        if (!seenFxForSparks.has(fx.id)) {
          seenFxForSparks.add(fx.id);
          if (fx.kind === 'rocket_hit' || fx.kind === 'oil_slip' || fx.kind === 'crate_pickup') {
            getTrackWorldTransformInto(
              currentState.trackId,
              fx.progress,
              fx.lateralOffset,
              roadWidth,
              _objPos,
              _objTan,
              _objNorm,
            );
            spawnBurst(
              _objPos,
              fx.kind === 'rocket_hit' ? 0xf97316 : fx.kind === 'oil_slip' ? 0xfacc15 : 0x38bdf8,
            );
          }
        }
      }
      if (seenFxForSparks.size > 120) seenFxForSparks.clear();

      for (let i = activeSparks.length - 1; i >= 0; i--) {
        const sp = activeSparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          scene.remove(sp.mesh);
          (sp.mesh.material as THREE.Material).dispose();
          activeSparks.splice(i, 1);
        } else {
          sp.vel.y -= 18 * dt;
          sp.mesh.position.addScaledVector(sp.vel, dt);
          sp.mesh.scale.setScalar(Math.max(0.1, sp.life * 1.6));
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      for (const sp of activeSparks) {
        scene.remove(sp.mesh);
        (sp.mesh.material as THREE.Material).dispose();
      }
      sparkBurstGeo.dispose();
      sparkBurstMat.dispose();

      for (const obj of [...carObjects.values(), ...crateObjects.values(), ...activeRocketMeshes.values(), ...activeTrapMeshes.values()]) {
        obj.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = child as THREE.Mesh;
            m.geometry.dispose();
            if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
            else m.material.dispose();
          }
        });
      }

      trackEnv.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [trackId, serverSnapRef, myInputRef]);

  return (
    <div
      ref={mountRef}
      className={`w-full h-full relative overflow-hidden select-none ${className}`}
    />
  );
}
