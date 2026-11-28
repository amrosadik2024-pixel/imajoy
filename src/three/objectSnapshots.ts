import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OBJECTS_3D } from '../types/game.ts';
import { build3DObjectGroup } from './objects3d.ts';

let cachedSnapshots: Record<string, string> | null = null;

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

export function getObjectSnapshots(): Record<string, string> {
  if (cachedSnapshots) return cachedSnapshots;

  const result: Record<string, string> = {};
  if (typeof document === 'undefined') return result;

  const size = 256;
  const isSoftwareGl = detectSoftwareGl();

  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(size, size);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.8);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.2);
    keyLight.position.set(2.5, 4.0, 3.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf472b6, 0.9);
    rimLight.position.set(-2.5, 2.0, -2.5);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
    camera.position.set(1.65, 1.45, 2.05);
    camera.lookAt(0, 0.52, 0);

    for (const def of OBJECTS_3D) {
      const group = build3DObjectGroup(def.id);
      group.rotation.y = 0.38;
      scene.add(group);
      renderer.render(scene, camera);
      result[def.id] = renderer.domElement.toDataURL('image/png');
      scene.remove(group);
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
    }

    envTex.dispose();
    cachedSnapshots = result;
  } catch (err) {
    console.warn('WebGL snapshot fallback:', err);
  } finally {
    renderer?.dispose();
  }

  return result;
}
