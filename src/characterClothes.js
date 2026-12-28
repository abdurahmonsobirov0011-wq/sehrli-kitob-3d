import * as THREE from 'three';

/**
 * Generates shimmering procedural satin, chiffon-pleat, and tailored tuxedo
 * fabrics for the romantic waltzing couple inspired by the iconic snow globe:
 * - Gentleman: sleek midnight-black velvet tuxedo jacket, satin lapels,
 *   crisp ivory dress shirt, slim tailored trousers, polished black shoes.
 * - Lady: ethereal blush-pink pleated princess ballgown with soft satin sheen,
 *   layered translucent chiffon skirt pleats, romantic satin back bow,
 *   and delicate rosy-champagne neckline shimmer.
 */
export function createCoupleMaterials() {
  // Subtle pleated blush-pink chiffon texture for the lady's flowing ballgown
  const skirtCanvas = document.createElement('canvas');
  skirtCanvas.width = 512;
  skirtCanvas.height = 512;
  const ctx = skirtCanvas.getContext('2d');

  // Vertical soft blush-to-rose-cream ombre
  const vg = ctx.createLinearGradient(0, 0, 0, 512);
  vg.addColorStop(0.0, '#f4bcc8');
  vg.addColorStop(0.32, '#eab0bf');
  vg.addColorStop(0.75, '#e29fb4');
  vg.addColorStop(0.92, '#f0c6d3');
  vg.addColorStop(1.0, '#fbe6ec');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 512, 512);

  // Soft vertical accordion gown pleats with gentle highlights & shadows
  const pleats = 32;
  for (let i = 0; i < pleats; i++) {
    const x = (i / pleats) * 512;
    const w = 512 / pleats;
    const pg = ctx.createLinearGradient(x, 0, x + w, 0);
    pg.addColorStop(0.0, 'rgba(130, 58, 82, 0.24)');
    pg.addColorStop(0.35, 'rgba(255, 240, 245, 0.28)');
    pg.addColorStop(0.7, 'rgba(215, 130, 156, 0.08)');
    pg.addColorStop(1.0, 'rgba(120, 52, 76, 0.26)');
    ctx.fillStyle = pg;
    ctx.fillRect(x, 0, w + 1, 512);
  }

  // Delicate shimmering hem lace edge (subtle horizontal satin scallop lines)
  ctx.strokeStyle = 'rgba(255, 242, 246, 0.48)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 482);
  ctx.lineTo(512, 482);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 496);
  ctx.lineTo(512, 496);
  ctx.stroke();

  const skirtTex = new THREE.CanvasTexture(skirtCanvas);
  skirtTex.colorSpace = THREE.SRGBColorSpace;
  skirtTex.wrapS = THREE.RepeatWrapping;
  skirtTex.wrapT = THREE.ClampToEdgeWrapping;

  const gownMat = new THREE.MeshPhysicalMaterial({
    map: skirtTex,
    color: '#fbd9e2',
    roughness: 0.46,
    metalness: 0.04,
    sheen: 0.85,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#ffe8ef'),
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
  });

  const gownTulleMat = new THREE.MeshPhysicalMaterial({
    color: '#f8ccd8',
    transparent: true,
    opacity: 0.42,
    roughness: 0.55,
    metalness: 0.02,
    sheen: 0.9,
    sheenColor: new THREE.Color('#fff0f5'),
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const bodiceMat = new THREE.MeshPhysicalMaterial({
    color: '#f0b2c2',
    roughness: 0.4,
    metalness: 0.06,
    sheen: 0.75,
    sheenColor: new THREE.Color('#ffe4ec'),
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: '#f7cfd9',
    roughness: 0.3,
    metalness: 0.14,
  });

  // Gentleman's tailored classic black/deep-plum velvet tuxedo
  const suitMat = new THREE.MeshPhysicalMaterial({
    color: '#1b1822',
    roughness: 0.54,
    metalness: 0.12,
    sheen: 0.45,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#4a3854'),
    envMapIntensity: 0.85,
  });

  const lapelMat = new THREE.MeshStandardMaterial({
    color: '#120f17',
    roughness: 0.24,
    metalness: 0.32,
    envMapIntensity: 1.25,
  });

  const shirtMat = new THREE.MeshStandardMaterial({
    color: '#f5efe8',
    roughness: 0.5,
    metalness: 0.02,
  });

  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#141016',
    roughness: 0.2,
    metalness: 0.38,
    envMapIntensity: 1.2,
  });

  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: '#e5bf69',
    metalness: 0.92,
    roughness: 0.22,
  });

  return {
    gownMat,
    gownTulleMat,
    bodiceMat,
    ribbonMat,
    suitMat,
    lapelMat,
    shirtMat,
    shoeMat,
    goldAccentMat,
    dispose() {
      skirtTex.dispose();
      gownMat.dispose();
      gownTulleMat.dispose();
      bodiceMat.dispose();
      ribbonMat.dispose();
      suitMat.dispose();
      lapelMat.dispose();
      shirtMat.dispose();
      shoeMat.dispose();
      goldAccentMat.dispose();
    },
  };
}

/**
 * Creates a richly sculpted, organically fluted floor-length princess ballgown
 * skirt whose vertices gently ripple & billow in real time as the couple waltzes!
 */
export function createRippledBallgownSkirt(mats) {
  const height = 0.72;
  const radialSegs = 64;
  const heightSegs = 28;

  // Bell-curve flared profile: narrow cinched waist -> romantic swept lower flare
  const pts = [];
  for (let i = 0; i <= heightSegs; i++) {
    const t = i / heightSegs; // 0 = bottom hem, 1 = cinched waist
    const inv = 1 - t; // 0 = waist, 1 = hem
    const r = 0.095 + Math.pow(inv, 1.28) * 0.35 + Math.sin(inv * Math.PI) * 0.032;
    pts.push(new THREE.Vector2(r, t * height));
  }

  const geo = new THREE.LatheGeometry(pts, radialSegs);
  const pos = geo.attributes.position;
  const baseCoords = new Float32Array(pos.array.length);

  // Add organic vertical accordion pleat waves & slight trailing romantic sweep toward back (-Z)
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const inv = 1 - y / height;
    const angle = Math.atan2(z, x);

    // Multi-harmonic fabric folds
    const fold =
      Math.sin(angle * 16.0) * 0.016 * Math.pow(inv, 1.15) +
      Math.cos(angle * 9.0 + 0.5) * 0.014 * Math.pow(inv, 1.25) +
      Math.sin(angle * 5.0 - 0.8) * 0.012 * inv;

    const rLen = Math.sqrt(x * x + z * z) || 1;
    const newR = rLen + fold;
    x = (x / rLen) * newR;
    z = (z / rLen) * newR;

    // Gentle romantic rear train flare (slightly longer & fuller behind her)
    if (z < 0) {
      z *= 1.0 + inv * 0.36;
    }

    pos.setXYZ(i, x, y, z);
    baseCoords[i * 3] = x;
    baseCoords[i * 3 + 1] = y;
    baseCoords[i * 3 + 2] = z;
  }
  geo.computeVertexNormals();

  const skirtMesh = new THREE.Mesh(geo, mats.gownMat);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;

  // Sheer soft outer tulle overlay catching backlight glow just like the reference image!
  const overlayGeo = geo.clone();
  const overlayMesh = new THREE.Mesh(overlayGeo, mats.gownTulleMat);
  overlayMesh.scale.set(1.035, 0.995, 1.035);
  overlayMesh.position.y = 0.004;
  overlayMesh.renderOrder = 12;

  const group = new THREE.Group();
  group.add(skirtMesh, overlayMesh);

  // Subtle romantic sculpted inner hem petticoat glow peeking at bottom rim
  const hemRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.435, 0.016, 10, 48),
    mats.gownTulleMat
  );
  hemRing.rotation.x = Math.PI / 2;
  hemRing.position.y = 0.012;
  group.add(hemRing);

  return {
    group,
    updateFlow(time, swayAmount, turnVelocity = 0) {
      const pAttr = geo.attributes.position;
      for (let i = 0; i < pAttr.count; i++) {
        const bx = baseCoords[i * 3];
        const by = baseCoords[i * 3 + 1];
        const bz = baseCoords[i * 3 + 2];
        const inv = 1 - by / height;
        const weight = inv * inv;
        const angle = Math.atan2(bz, bx);
        const ripple = Math.sin(angle * 4.0 - time * 2.2) * 0.018 * weight;
        // Gown trails softly behind left/right turn velocity for lifelike momentum!
        const trailX = (swayAmount * 0.052 - turnVelocity * 0.068 + ripple) * weight;
        const trailZ = (Math.cos(angle * 3.0 - time * 1.9) * 0.015 + Math.abs(turnVelocity) * 0.025) * weight;
        pAttr.setX(i, bx + trailX);
        pAttr.setZ(i, bz + trailZ);
      }
      pAttr.needsUpdate = true;
      overlayMesh.rotation.y = Math.sin(time * 1.4) * 0.042 - turnVelocity * 0.08;
    },
    dispose() {
      geo.dispose();
      overlayGeo.dispose();
      hemRing.geometry.dispose();
    },
  };
}
