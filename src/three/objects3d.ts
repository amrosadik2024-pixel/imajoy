import * as THREE from 'three';

function createPedestal(accentColor: number): THREE.Group {
  const baseGroup = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.12,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.25,
    metalness: 0.65,
  });

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.82, 0.12, 32),
    baseMat,
  );
  disc.position.y = 0.06;
  disc.castShadow = true;
  disc.receiveShadow = true;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.035, 16, 48),
    rimMat,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.12;

  baseGroup.add(disc, ring);
  return baseGroup;
}

export function build3DObjectGroup(objectId: string): THREE.Group {
  const root = new THREE.Group();

  switch (objectId) {
    case 'mahkota': {
      root.add(createPedestal(0xf59e0b));
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.18,
        metalness: 0.92,
      });
      const velvetMat = new THREE.MeshStandardMaterial({
        color: 0xdb2777,
        roughness: 0.78,
        metalness: 0.05,
      });
      const gemBlueMat = new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        roughness: 0.1,
        metalness: 0.1,
        clearcoat: 1.0,
      });
      const gemGreenMat = new THREE.MeshPhysicalMaterial({
        color: 0x10b981,
        roughness: 0.1,
        metalness: 0.1,
        clearcoat: 1.0,
      });

      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.42, 0.24, 32),
        goldMat,
      );
      band.position.y = 0.26;
      band.castShadow = true;

      const cushion = new THREE.Mesh(
        new THREE.SphereGeometry(0.39, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        velvetMat,
      );
      cushion.position.y = 0.34;

      root.add(band, cushion);

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.44, 16),
          goldMat,
        );
        spire.position.set(Math.cos(angle) * 0.41, 0.56, Math.sin(angle) * 0.41);
        spire.castShadow = true;

        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 16, 16),
          i % 2 === 0 ? gemBlueMat : gemGreenMat,
        );
        orb.position.set(Math.cos(angle) * 0.41, 0.81, Math.sin(angle) * 0.41);

        root.add(spire, orb);
      }

      const topOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        gemBlueMat,
      );
      topOrb.position.y = 0.82;
      root.add(topOrb);
      break;
    }

    case 'kristal-hijau': {
      root.add(createPedestal(0x10b981));
      const emeraldMat = new THREE.MeshPhysicalMaterial({
        color: 0x10b981,
        roughness: 0.12,
        metalness: 0.15,
        clearcoat: 1.0,
      });
      const darkJadeMat = new THREE.MeshStandardMaterial({
        color: 0x047857,
        roughness: 0.3,
        metalness: 0.4,
      });
      const goldTrim = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.2,
        metalness: 0.9,
      });

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.48, 0.14, 6),
        darkJadeMat,
      );
      collar.position.y = 0.2;

      const mainCrystal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0, 0.3, 0.92, 6),
        emeraldMat,
      );
      mainCrystal.position.y = 0.72;
      mainCrystal.castShadow = true;

      const baseFacet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.22, 0.35, 6),
        emeraldMat,
      );
      baseFacet.position.y = 0.38;

      const side1 = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.56, 6),
        emeraldMat,
      );
      side1.position.set(-0.28, 0.44, 0.12);
      side1.rotation.z = 0.32;

      const side2 = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.48, 6),
        emeraldMat,
      );
      side2.position.set(0.28, 0.4, -0.1);
      side2.rotation.z = -0.28;

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.025, 12, 32),
        goldTrim,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.27;

      root.add(collar, baseFacet, mainCrystal, side1, side2, ring);
      break;
    }

    case 'roket-biru': {
      root.add(createPedestal(0x0ea5e9));
      const hullMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.24,
        metalness: 0.35,
      });
      const noseMat = new THREE.MeshStandardMaterial({
        color: 0xec4899,
        roughness: 0.22,
        metalness: 0.3,
      });
      const metalMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.2,
        metalness: 0.85,
      });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1.0,
      });

      const pts = [
        new THREE.Vector2(0.18, 0),
        new THREE.Vector2(0.28, 0.18),
        new THREE.Vector2(0.29, 0.48),
        new THREE.Vector2(0.21, 0.72),
        new THREE.Vector2(0, 0.96),
      ];
      const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), hullMat);
      body.position.y = 0.24;
      body.castShadow = true;

      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.3, 28), noseMat);
      nose.position.y = 1.05;

      const nozzle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.2, 0.16, 20),
        metalMat,
      );
      nozzle.position.y = 0.2;

      const portholeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.025, 12, 24),
        metalMat,
      );
      portholeRing.position.set(0, 0.68, 0.25);

      const portholeGlass = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 16, 16),
        glassMat,
      );
      portholeGlass.position.set(0, 0.68, 0.23);

      root.add(body, nose, nozzle, portholeRing, portholeGlass);

      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2;
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.3, 0.22),
          noseMat,
        );
        fin.position.set(Math.cos(angle) * 0.28, 0.36, Math.sin(angle) * 0.28);
        fin.rotation.y = -angle + Math.PI / 2;
        root.add(fin);
      }
      break;
    }

    case 'berlian-pink': {
      root.add(createPedestal(0xec4899));
      const pinkGem = new THREE.MeshPhysicalMaterial({
        color: 0xec4899,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1.0,
      });
      const silverMat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.15,
        metalness: 0.92,
      });

      const pavilion = new THREE.Mesh(
        new THREE.ConeGeometry(0.44, 0.54, 8),
        pinkGem,
      );
      pavilion.rotation.x = Math.PI;
      pavilion.position.y = 0.5;
      pavilion.castShadow = true;

      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.44, 0.22, 8),
        pinkGem,
      );
      crown.position.y = 0.88;
      crown.castShadow = true;

      const settingRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.04, 14, 32),
        silverMat,
      );
      settingRing.rotation.x = Math.PI / 2;
      settingRing.position.y = 0.26;

      root.add(pavilion, crown, settingRing);

      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const prong = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.035, 0.56, 12),
          silverMat,
        );
        prong.position.set(Math.cos(angle) * 0.32, 0.52, Math.sin(angle) * 0.32);
        prong.rotation.z = Math.cos(angle) * -0.25;
        prong.rotation.x = Math.sin(angle) * 0.25;
        root.add(prong);
      }
      break;
    }

    case 'benteng-catur': {
      root.add(createPedestal(0x0284c7));
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.45,
        metalness: 0.18,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        roughness: 0.25,
        metalness: 0.55,
      });

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.48, 0.18, 24),
        stoneMat,
      );
      base.position.y = 0.22;

      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.36, 0.58, 24),
        stoneMat,
      );
      tower.position.y = 0.58;
      tower.castShadow = true;

      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.32, 0.18, 24),
        trimMat,
      );
      crown.position.y = 0.92;

      root.add(base, tower, crown);

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const merlon = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.16, 0.11),
          stoneMat,
        );
        merlon.position.set(Math.cos(angle) * 0.3, 1.08, Math.sin(angle) * 0.3);
        merlon.rotation.y = -angle + Math.PI / 2;
        root.add(merlon);
      }
      break;
    }

    case 'bintang-kejora': {
      root.add(createPedestal(0x10b981));
      const starMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        roughness: 0.2,
        metalness: 0.72,
      });
      const goldCore = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.18,
        metalness: 0.9,
      });

      const starShape = new THREE.Shape();
      const spikes = 5;
      const outerR = 0.48;
      const innerR = 0.21;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) starShape.moveTo(x, y);
        else starShape.lineTo(x, y);
      }
      starShape.closePath();

      const starGeo = new THREE.ExtrudeGeometry(starShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 3,
      });
      starGeo.center();

      const starMesh = new THREE.Mesh(starGeo, starMat);
      starMesh.position.y = 0.72;
      starMesh.rotation.z = Math.PI;
      starMesh.castShadow = true;

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.16, 0.26, 20),
        goldCore,
      );
      stem.position.y = 0.26;

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.028, 12, 40),
        goldCore,
      );
      halo.position.y = 0.72;

      root.add(starMesh, stem, halo);
      break;
    }

    case 'lentera-kubah': {
      root.add(createPedestal(0xf59e0b));
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.25,
        metalness: 0.85,
      });
      const glowMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.6,
        roughness: 0.2,
        metalness: 0.1,
      });

      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.44, 16),
        glowMat,
      );
      core.position.y = 0.46;

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        brassMat,
      );
      dome.position.y = 0.68;

      const finial = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.22, 16),
        brassMat,
      );
      finial.position.y = 1.08;

      const ringBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.38, 0.12, 8),
        brassMat,
      );
      ringBase.position.y = 0.19;

      root.add(core, dome, finial, ringBase);

      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.48, 10),
          brassMat,
        );
        pillar.position.set(Math.cos(a) * 0.3, 0.46, Math.sin(a) * 0.3);
        root.add(pillar);
      }
      break;
    }

    case 'piala-juara': {
      root.add(createPedestal(0x0ea5e9));
      const silverMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.16,
        metalness: 0.92,
      });
      const sapphireMat = new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        roughness: 0.15,
        metalness: 0.35,
        clearcoat: 1.0,
      });

      const cupPoints = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.24, 0.0),
        new THREE.Vector2(0.1, 0.14),
        new THREE.Vector2(0.09, 0.32),
        new THREE.Vector2(0.32, 0.56),
        new THREE.Vector2(0.36, 0.84),
        new THREE.Vector2(0.31, 0.84),
        new THREE.Vector2(0.24, 0.56),
        new THREE.Vector2(0.0, 0.42),
      ];
      const cup = new THREE.Mesh(
        new THREE.LatheGeometry(cupPoints, 32),
        silverMat,
      );
      cup.position.y = 0.14;
      cup.castShadow = true;

      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.33, 0.032, 12, 32),
        sapphireMat,
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.78;

      const handleLeft = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.03, 12, 24, Math.PI),
        silverMat,
      );
      handleLeft.position.set(-0.33, 0.72, 0);
      handleLeft.rotation.z = Math.PI / 2;

      const handleRight = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.03, 12, 24, Math.PI),
        silverMat,
      );
      handleRight.position.set(0.33, 0.72, 0);
      handleRight.rotation.z = -Math.PI / 2;

      root.add(cup, band, handleLeft, handleRight);
      break;
    }

    case 'kompas-pelaut': {
      root.add(createPedestal(0x059669));
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.22,
        metalness: 0.88,
      });
      const dialMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.5,
        metalness: 0.05,
      });
      const northMat = new THREE.MeshStandardMaterial({
        color: 0xec4899,
        roughness: 0.3,
        metalness: 0.3,
      });
      const southMat = new THREE.MeshStandardMaterial({
        color: 0x059669,
        roughness: 0.3,
        metalness: 0.3,
      });

      const housing = new THREE.Group();
      housing.position.y = 0.62;
      housing.rotation.x = 0.35;

      const bezel = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.055, 16, 40),
        brassMat,
      );
      const backplate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 0.06, 32),
        dialMat,
      );
      backplate.rotation.x = Math.PI / 2;

      const needleN = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.32, 4),
        northMat,
      );
      needleN.position.set(0, 0.16, 0.05);

      const needleS = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.32, 4),
        southMat,
      );
      needleS.rotation.z = Math.PI;
      needleS.position.set(0, -0.16, 0.05);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 16, 16),
        brassMat,
      );
      cap.position.z = 0.06;

      housing.add(bezel, backplate, needleN, needleS, cap);

      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.14, 0.24, 16),
        brassMat,
      );
      stand.position.y = 0.22;

      root.add(housing, stand);
      break;
    }

    case 'teratai-mekar':
    default: {
      root.add(createPedestal(0xec4899));
      const petalMat = new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        roughness: 0.32,
        metalness: 0.1,
      });
      const innerPetalMat = new THREE.MeshStandardMaterial({
        color: 0xec4899,
        roughness: 0.28,
        metalness: 0.15,
      });
      const pearlMat = new THREE.MeshPhysicalMaterial({
        color: 0xfef08a,
        roughness: 0.12,
        metalness: 0.2,
        clearcoat: 1.0,
      });

      const pearl = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 24, 24),
        pearlMat,
      );
      pearl.position.y = 0.44;
      root.add(pearl);

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const outerPetal = new THREE.Mesh(
          new THREE.ConeGeometry(0.16, 0.48, 12),
          petalMat,
        );
        outerPetal.scale.set(1, 1, 0.45);
        outerPetal.position.set(
          Math.cos(angle) * 0.34,
          0.36,
          Math.sin(angle) * 0.34,
        );
        outerPetal.rotation.y = -angle;
        outerPetal.rotation.z = -0.95;
        root.add(outerPetal);
      }

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const innerPetal = new THREE.Mesh(
          new THREE.ConeGeometry(0.13, 0.42, 12),
          innerPetalMat,
        );
        innerPetal.scale.set(1, 1, 0.45);
        innerPetal.position.set(
          Math.cos(angle) * 0.22,
          0.46,
          Math.sin(angle) * 0.22,
        );
        innerPetal.rotation.y = -angle;
        innerPetal.rotation.z = -0.52;
        root.add(innerPetal);
      }
      break;
    }
  }

  return root;
}
