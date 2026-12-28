import * as THREE from 'three';

/**
 * Multi-tiered circular antique gold decorative pedestal that rises
 * majestically from the center of the open enchanted book.
 * Includes Mughal-inspired arched molding, burgundy velvet inlay band,
 * pearl bead trims, sculpted filigree brackets, and tiny crystal jewels.
 */
export function createGoldenPedestal() {
  const group = new THREE.Group();
  group.name = 'GoldenPedestal';

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#deb352',
    metalness: 0.94,
    roughness: 0.2,
    envMapIntensity: 1.75,
  });

  const antiqueGoldMat = new THREE.MeshStandardMaterial({
    color: '#b4832b',
    metalness: 0.88,
    roughness: 0.32,
    envMapIntensity: 1.4,
  });

  const velvetMat = new THREE.MeshStandardMaterial({
    color: '#5a1120',
    roughness: 0.82,
    metalness: 0.08,
    envMapIntensity: 0.65,
  });

  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#fff6de',
    emissive: '#ffd580',
    emissiveIntensity: 0.45,
    metalness: 0.25,
    roughness: 0.08,
  });

  // Main stepped lathe profile (height 0.0 -> 0.56)
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(1.42, 0.0),
    new THREE.Vector2(1.42, 0.05),
    new THREE.Vector2(1.36, 0.08),
    new THREE.Vector2(1.24, 0.13),
    new THREE.Vector2(1.24, 0.18),
    new THREE.Vector2(1.16, 0.22),
    new THREE.Vector2(1.09, 0.28),
    new THREE.Vector2(1.09, 0.41),
    new THREE.Vector2(1.16, 0.44),
    new THREE.Vector2(1.18, 0.48),
    new THREE.Vector2(1.06, 0.53),
    new THREE.Vector2(0.96, 0.56),
    new THREE.Vector2(0.01, 0.56),
  ];
  const bodyGeo = new THREE.LatheGeometry(pts, 72);
  const bodyMesh = new THREE.Mesh(bodyGeo, goldMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Deep burgundy velvet recessed gallery ring
  const velvetRing = new THREE.Mesh(new THREE.CylinderGeometry(1.105, 1.105, 0.11, 64, 1, true), velvetMat);
  velvetRing.position.y = 0.345;
  group.add(velvetRing);

  // Raised antique gold ornamental trim bands
  const lowerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.022, 12, 64), antiqueGoldMat);
  lowerTrim.rotation.x = Math.PI / 2;
  lowerTrim.position.y = 0.14;
  const upperTrim = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.024, 12, 64), goldMat);
  upperTrim.rotation.x = Math.PI / 2;
  upperTrim.position.y = 0.44;
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(1.01, 0.022, 12, 64), goldMat);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.y = 0.54;
  group.add(lowerTrim, upperTrim, collarTrim);

  // Pearl bead circles around lower & upper galleries
  const beadGeo = new THREE.SphereGeometry(0.026, 10, 10);
  const beadCount = 32;
  for (let i = 0; i < beadCount; i++) {
    const a = (i * Math.PI * 2) / beadCount;
    const lowerBead = new THREE.Mesh(beadGeo, goldMat);
    lowerBead.position.set(Math.cos(a) * 1.35, 0.075, Math.sin(a) * 1.35);
    group.add(lowerBead);

    const upperBead = new THREE.Mesh(beadGeo, goldMat);
    upperBead.scale.setScalar(0.85);
    upperBead.position.set(Math.cos(a) * 1.165, 0.475, Math.sin(a) * 1.165);
    group.add(upperBead);
  }

  // Geometric diamond relief medallions + glowing cabochon jewels on velvet band
  const diamondGeo = new THREE.OctahedronGeometry(0.044, 0);
  const jewelGeo = new THREE.OctahedronGeometry(0.026, 0);
  const frameCount = 12;
  for (let i = 0; i < frameCount; i++) {
    const a = (i * Math.PI * 2) / frameCount;
    const holder = new THREE.Group();
    holder.position.set(Math.cos(a) * 1.115, 0.345, Math.sin(a) * 1.115);
    holder.lookAt(0, 0.345, 0);

    const plate = new THREE.Mesh(diamondGeo, antiqueGoldMat);
    plate.scale.set(0.88, 1.0, 0.36);
    const jewel = new THREE.Mesh(jewelGeo, crystalMat);
    jewel.scale.set(0.75, 0.85, 0.42);
    jewel.position.z = -0.015;

    // Ornate scalloped crest below rim
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.01, 8, 20, Math.PI), goldMat);
    crest.rotation.z = Math.PI;
    crest.position.set(0, -0.06, -0.01);

    holder.add(plate, jewel, crest);
    group.add(holder);
  }

  // Engraved radial mandala top plate where globe rests
  const sealCanvas = document.createElement('canvas');
  sealCanvas.width = 512;
  sealCanvas.height = 512;
  const ctx = sealCanvas.getContext('2d');
  ctx.fillStyle = '#d3a544';
  ctx.fillRect(0, 0, 512, 512);
  ctx.translate(256, 256);
  ctx.strokeStyle = '#754e16';
  ctx.lineWidth = 4;
  [230, 195, 145, 95].forEach((r) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 95, Math.sin(a) * 95);
    ctx.lineTo(Math.cos(a) * 230, Math.sin(a) * 230);
    ctx.stroke();
  }
  const sealTex = new THREE.CanvasTexture(sealCanvas);
  sealTex.colorSpace = THREE.SRGBColorSpace;
  const sealPlate = new THREE.Mesh(
    new THREE.CircleGeometry(1.02, 64),
    new THREE.MeshStandardMaterial({
      map: sealTex,
      metalness: 0.9,
      roughness: 0.25,
    })
  );
  sealPlate.rotation.x = -Math.PI / 2;
  sealPlate.position.y = 0.562;
  group.add(sealPlate);

  // Warm golden magic ring glowing underneath pedestal on the book spread
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 256;
  glowCanvas.height = 256;
  const gctx = glowCanvas.getContext('2d');
  const grad = gctx.createRadialGradient(128, 128, 30, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255, 212, 112, 0.95)');
  grad.addColorStop(0.55, 'rgba(232, 162, 54, 0.45)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 256, 256);

  const glowTex = new THREE.CanvasTexture(glowCanvas);
  const underGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.55, 3.55),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  underGlow.rotation.x = -Math.PI / 2;
  underGlow.position.y = 0.015;
  group.add(underGlow);

  return {
    group,
    topY: 0.56,
    setReveal(progress) {
      const p = Math.max(0, Math.min(1, progress));
      const ease = 1 - Math.pow(1 - p, 3);
      group.visible = p > 0.005;
      group.position.y = THREE.MathUtils.lerp(-0.26, 0.33, ease);
      group.scale.setScalar(THREE.MathUtils.lerp(0.68, 1.0, ease));
      underGlow.material.opacity = ease * 0.62;
    },
    dispose() {
      bodyGeo.dispose();
      beadGeo.dispose();
      diamondGeo.dispose();
      jewelGeo.dispose();
      sealTex.dispose();
      glowTex.dispose();
      goldMat.dispose();
      antiqueGoldMat.dispose();
      velvetMat.dispose();
      crystalMat.dispose();
    },
  };
}
