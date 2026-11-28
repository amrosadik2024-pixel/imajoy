import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { LombaTrackId } from '../types/game.ts';
import { LOMBA_TRACKS } from '../utils/lombaConfig.ts';
import { getTrackWorldTransform } from '../utils/lombaEngine.ts';
import { createFormulaCar3D } from './formulaCar3D.ts';
import { buildLombaTrackEnvironment } from './lombaScenery3D.ts';

let cachedCarLogoUrl: string | null = null;
let cachedTrackPhotos: Partial<Record<LombaTrackId, string>> | null = null;

function detectSoftwareGl(): boolean {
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
}

export function getLombaCarLogoSnapshot(): string {
  if (cachedCarLogoUrl) return cachedCarLogoUrl;
  if (typeof document === 'undefined') return '';

  const isSoftwareGl = detectSoftwareGl();
  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(240, 240);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 1.1);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfffbeb, 2.0);
    key.position.set(4, 6, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.0);
    rim.position.set(-4, 3, -4);
    scene.add(rim);

    const car = createFormulaCar3D('red');
    car.rotation.y = 0.55;
    scene.add(car);

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    camera.position.set(2.55, 1.45, 3.05);
    camera.lookAt(0, 0.36, 0.15);

    renderer.render(scene, camera);
    cachedCarLogoUrl = renderer.domElement.toDataURL('image/png');

    car.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
    envTarget.dispose();
  } catch {
    return '';
  } finally {
    renderer?.dispose();
  }
  return cachedCarLogoUrl || '';
}

export function getLombaTrackSnapshots(): Partial<Record<LombaTrackId, string>> {
  if (cachedTrackPhotos) return cachedTrackPhotos;
  const result: Partial<Record<LombaTrackId, string>> = {};
  if (typeof document === 'undefined') return result;

  const isSoftwareGl = detectSoftwareGl();
  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(320, 180);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(62, 320 / 180, 0.2, 1600);

    for (const trackDef of LOMBA_TRACKS) {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(trackDef.skyColor);
      scene.fog = new THREE.FogExp2(trackDef.fogColor, 0.0018);
      scene.environment = envTarget.texture;

      const hemi = new THREE.HemisphereLight(
        trackDef.skyColor,
        trackDef.groundColor,
        trackDef.ambientIntensity,
      );
      scene.add(hemi);
      const sun = new THREE.DirectionalLight(trackDef.sunColor, 1.5);
      sun.position.set(90, 130, 80);
      scene.add(sun);

      const env = buildLombaTrackEnvironment(trackDef, 2, { highDetail: false });
      scene.add(env.group);

      // Place hero car at scenic bend (progress ~0.22) so photo shows road, curves, terrain & scenery
      const car = createFormulaCar3D('red');
      const carTr = getTrackWorldTransform(trackDef.id, 0.22, 0, env.roadWidth);
      car.position.copy(carTr.position);
      car.rotation.order = 'YXZ';
      car.rotation.y = carTr.yaw;
      car.rotation.x = carTr.pitch;
      scene.add(car);

      const camTr = getTrackWorldTransform(trackDef.id, 0.195, -0.35, env.roadWidth);
      camera.position.copy(camTr.position);
      camera.position.y += 12.5;
      const lookTr = getTrackWorldTransform(trackDef.id, 0.29, 0, env.roadWidth);
      camera.lookAt(lookTr.position.x, lookTr.position.y + 3.0, lookTr.position.z);

      renderer.render(scene, camera);
      result[trackDef.id] = renderer.domElement.toDataURL('image/jpeg', 0.85);

      car.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      env.dispose();
    }

    envTarget.dispose();
    cachedTrackPhotos = result;
  } catch {
    return result;
  } finally {
    renderer?.dispose();
  }

  return result;
}
