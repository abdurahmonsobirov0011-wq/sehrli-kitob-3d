import * as THREE from 'three';

/**
 * Generates crisp procedural leather, gold-embossed ornament, spine, and
 * gilded-parchment textures + 3D brass book hardware and the Phase 1
 * glowing circular golden magic ornament.
 */
export function createBookTextures(maxAnisotropy = 4) {
  // 1. Rich Burgundy Pebbled Leather + Embossed Gold Cover Filigree
  const coverSize = 1024;
  const coverCanvas = document.createElement('canvas');
  coverCanvas.width = coverSize;
  coverCanvas.height = coverSize;
  const c = coverCanvas.getContext('2d');

  // Deep wine-burgundy gradient
  const bg = c.createRadialGradient(512, 512, 80, 512, 512, 680);
  bg.addColorStop(0, '#5d1425');
  bg.addColorStop(0.55, '#3e0c18');
  bg.addColorStop(1, '#23060d');
  c.fillStyle = bg;
  c.fillRect(0, 0, coverSize, coverSize);

  // Fine pebbled leather grain
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6000; i++) {
    const x = rand() * coverSize;
    const y = rand() * coverSize;
    const r = 1 + rand() * 3.2;
    const dark = rand() > 0.5;
    c.fillStyle = dark ? 'rgba(10, 2, 5, 0.22)' : 'rgba(130, 35, 55, 0.16)';
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }

  // Embossed bump & metalness canvas for crisp antique gold foil sheen
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = coverSize;
  bumpCanvas.height = coverSize;
  const b = bumpCanvas.getContext('2d');
  b.fillStyle = '#555555';
  b.fillRect(0, 0, coverSize, coverSize);

  for (let i = 0; i < 5500; i++) {
    const x = rand() * coverSize;
    const y = rand() * coverSize;
    const r = 1.2 + rand() * 3.0;
    b.fillStyle = rand() > 0.5 ? '#6d6d6d' : '#3a3a3a';
    b.beginPath();
    b.arc(x, y, r, 0, Math.PI * 2);
    b.fill();
  }

  // Helper to stroke both cover (gold) and bump (raised relief)
  const drawGold = (fn, lineWidth = 4) => {
    c.save();
    c.strokeStyle = '#d9ae52';
    c.lineWidth = lineWidth;
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 4;
    fn(c);
    c.restore();

    b.save();
    b.strokeStyle = '#eeeeee';
    b.lineWidth = lineWidth + 2;
    fn(b);
    b.restore();
  };

  // Outer & inner ornate rectangular frames
  drawGold((ctx) => ctx.strokeRect(52, 52, 920, 920), 10);
  drawGold((ctx) => ctx.strokeRect(76, 76, 872, 872), 3.5);
  drawGold((ctx) => ctx.strokeRect(108, 108, 808, 808), 6);

  // Corner arabesque filigree
  const drawCorner = (ctx, cx, cy, sx, sy) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(95, 12, 125, 125);
    ctx.moveTo(12, 0);
    ctx.quadraticCurveTo(12, 95, 125, 125);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(44, 44, 24, 0, Math.PI * 2);
    ctx.stroke();

    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(44 + Math.cos(a) * 14, 44 + Math.sin(a) * 14);
      ctx.lineTo(44 + Math.cos(a) * 32, 44 + Math.sin(a) * 32);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(110, 26);
    ctx.bezierCurveTo(165, 26, 172, 74, 224, 48);
    ctx.moveTo(26, 110);
    ctx.bezierCurveTo(26, 165, 74, 172, 48, 224);
    ctx.stroke();
    ctx.restore();
  };

  drawGold((ctx) => {
    drawCorner(ctx, 112, 112, 1, 1);
    drawCorner(ctx, 912, 112, -1, 1);
    drawCorner(ctx, 112, 912, 1, -1);
    drawCorner(ctx, 912, 912, -1, -1);
  }, 5);

  // Subtle repeating diamond dots inside border band
  drawGold((ctx) => {
    ctx.fillStyle = '#e6c26c';
    for (let p = 148; p <= 876; p += 48) {
      [92, 932].forEach((py) => {
        ctx.beginPath();
        ctx.arc(p, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      });
      [92, 932].forEach((px) => {
        ctx.beginPath();
        ctx.arc(px, p, 3.6, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }, 2);

  // Central Royal Mandala Medallion (geometric star/celestial, NO flowers)
  drawGold((ctx) => {
    ctx.translate(512, 512);
    [255, 232, 188, 134, 82, 34].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = idx % 2 === 0 ? 5.5 : 3;
      ctx.stroke();
    });

    // 16-pointed star filigree rays
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      const aNext = a + Math.PI / 16;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 84, Math.sin(a) * 84);
      ctx.quadraticCurveTo(Math.cos(aNext) * 145, Math.sin(aNext) * 145, Math.cos(a) * 230, Math.sin(a) * 230);
      ctx.stroke();
    }

    // Dual interlocking rotated squares (classic royal emblem)
    [0, Math.PI / 4].forEach((rot) => {
      ctx.save();
      ctx.rotate(rot);
      ctx.strokeRect(-118, -118, 236, 236);
      ctx.restore();
    });

    // 24 tiny celestial beads around medallion ring
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 244, Math.sin(a) * 244, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = ctx === c ? '#f3cf7b' : '#ffffff';
      ctx.fill();
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }, 4);

  // Subtle gold inner border shine on burgundy cover
  const coverMap = new THREE.CanvasTexture(coverCanvas);
  coverMap.colorSpace = THREE.SRGBColorSpace;
  coverMap.anisotropy = maxAnisotropy;

  const coverBump = new THREE.CanvasTexture(bumpCanvas);
  coverBump.anisotropy = maxAnisotropy;

  // 2. Spine texture with raised bands & gold filigree
  const spineCanvas = document.createElement('canvas');
  spineCanvas.width = 256;
  spineCanvas.height = 1024;
  const s = spineCanvas.getContext('2d');
  const sg = s.createLinearGradient(0, 0, 256, 0);
  sg.addColorStop(0, '#1e050b');
  sg.addColorStop(0.5, '#4c101e');
  sg.addColorStop(1, '#1e050b');
  s.fillStyle = sg;
  s.fillRect(0, 0, 256, 1024);

  s.strokeStyle = '#dfb559';
  s.lineWidth = 6;
  const bands = [110, 285, 512, 739, 914];
  bands.forEach((y) => {
    s.fillStyle = '#c89b3e';
    s.fillRect(10, y - 10, 236, 6);
    s.fillRect(10, y + 8, 236, 6);
  });
  s.strokeRect(24, 34, 208, 956);
  // Decorative diamond emblems between spine bands
  [198, 398, 626, 826].forEach((y) => {
    s.save();
    s.translate(128, y);
    s.rotate(Math.PI / 4);
    s.strokeStyle = '#e8c471';
    s.lineWidth = 4;
    s.strokeRect(-26, -26, 52, 52);
    s.strokeRect(-12, -12, 24, 24);
    s.restore();
  });

  const spineMap = new THREE.CanvasTexture(spineCanvas);
  spineMap.colorSpace = THREE.SRGBColorSpace;
  spineMap.anisotropy = maxAnisotropy;

  // 3. Antique Parchment Page Texture (subtle warm ivory fibers + golden geometric margin)
  const pageCanvas = document.createElement('canvas');
  pageCanvas.width = 512;
  pageCanvas.height = 768;
  const p = pageCanvas.getContext('2d');
  const pg = p.createLinearGradient(0, 0, 512, 0);
  pg.addColorStop(0, '#c8ae82');
  pg.addColorStop(0.1, '#e8d8b6');
  pg.addColorStop(0.65, '#f2e5c9');
  pg.addColorStop(0.95, '#e2cfab');
  pg.addColorStop(1, '#c3a779');
  p.fillStyle = pg;
  p.fillRect(0, 0, 512, 768);

  // Subtle parchment fibers & aging speckles
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 512;
    const y = rand() * 768;
    p.fillStyle = rand() > 0.45 ? 'rgba(138, 104, 58, 0.08)' : 'rgba(255, 250, 236, 0.14)';
    p.fillRect(x, y, 1 + rand() * 3, 1 + rand() * 1.5);
  }

  // Subtle antique gold hairline margin (clean parchment — no distracting text lines or watermarks!)
  p.strokeStyle = 'rgba(182, 134, 52, 0.36)';
  p.lineWidth = 2;
  p.strokeRect(28, 30, 456, 708);

  const pageMap = new THREE.CanvasTexture(pageCanvas);
  pageMap.colorSpace = THREE.SRGBColorSpace;
  pageMap.anisotropy = maxAnisotropy;

  // 4. Gilded stacked page-edge texture
  const edgeCanvas = document.createElement('canvas');
  edgeCanvas.width = 256;
  edgeCanvas.height = 128;
  const e = edgeCanvas.getContext('2d');
  const eg = e.createLinearGradient(0, 0, 0, 128);
  eg.addColorStop(0, '#c89b3b');
  eg.addColorStop(0.5, '#f2d98c');
  eg.addColorStop(1, '#9e7424');
  e.fillStyle = eg;
  e.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 3) {
    e.fillStyle = y % 6 === 0 ? 'rgba(65, 42, 12, 0.36)' : 'rgba(255, 245, 210, 0.28)';
    e.fillRect(0, y, 256, 1.2);
  }
  const edgeMap = new THREE.CanvasTexture(edgeCanvas);
  edgeMap.colorSpace = THREE.SRGBColorSpace;

  return {
    coverMap,
    coverBump,
    spineMap,
    pageMap,
    edgeMap,
    dispose() {
      coverMap.dispose();
      coverBump.dispose();
      spineMap.dispose();
      pageMap.dispose();
      edgeMap.dispose();
    },
  };
}

/**
 * Shared brushed antique gold material factory.
 */
export function createGoldMaterial() {
  return new THREE.MeshStandardMaterial({
    color: '#d9ae4d',
    metalness: 0.92,
    roughness: 0.24,
    envMapIntensity: 1.55,
  });
}

/**
 * Attaches sculpted 3D antique gold corner guards, raised bezel rails,
 * decorative central medallion ring, and ornate brass clasp nubs to a cover group.
 */
export function buildCoverHardware(coverW, coverD, coverThickness, goldMat, isFront = true) {
  const group = new THREE.Group();
  const yTop = isFront ? coverThickness / 2 + 0.012 : -coverThickness / 2 - 0.012;
  const dir = isFront ? 1 : -1;

  // Raised golden frame bars along the outer cover edge
  const barThick = 0.045;
  const barH = 0.022;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(coverW - 0.14, barH, barThick), goldMat);
  topBar.position.set(coverW / 2, yTop, -coverD / 2 + 0.09);
  const botBar = topBar.clone();
  botBar.position.z = coverD / 2 - 0.09;
  const outerBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, barH, coverD - 0.14), goldMat);
  outerBar.position.set(coverW - 0.09, yTop, 0);
  const spineBar = outerBar.clone();
  spineBar.position.x = 0.11;
  group.add(topBar, botBar, outerBar, spineBar);

  // 3D Metallic corner protectors wrapping the two outer corners
  const cornerSize = 0.36;
  const cornerLip = 0.032;
  [-1, 1].forEach((sz) => {
    const corner = new THREE.Group();
    const plateA = new THREE.Mesh(new THREE.BoxGeometry(cornerSize, cornerLip, 0.14), goldMat);
    plateA.position.set(coverW - cornerSize / 2, yTop + dir * 0.006, sz * (coverD / 2 - 0.06));
    const plateB = new THREE.Mesh(new THREE.BoxGeometry(0.14, cornerLip, cornerSize), goldMat);
    plateB.position.set(coverW - 0.06, yTop + dir * 0.006, sz * (coverD / 2 - cornerSize / 2));
    const wrapEdge = new THREE.Mesh(new THREE.BoxGeometry(0.06, coverThickness + 0.055, cornerSize), goldMat);
    wrapEdge.position.set(coverW + 0.004, 0, sz * (coverD / 2 - cornerSize / 2));

    // Tiny corner brass rivet sphere
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 12), goldMat);
    rivet.position.set(coverW - 0.095, yTop + dir * 0.022, sz * (coverD / 2 - 0.095));

    corner.add(plateA, plateB, wrapEdge, rivet);
    group.add(corner);
  });

  // Raised ornate circular medallion ring & inner diamond jewel on front cover
  if (isFront) {
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.028, 12, 48), goldMat);
    ringOuter.rotation.x = Math.PI / 2;
    ringOuter.position.set(coverW * 0.52, yTop + 0.012, 0);

    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 10, 40), goldMat);
    ringInner.rotation.x = Math.PI / 2;
    ringInner.position.set(coverW * 0.52, yTop + 0.016, 0);

    const jewelGeo = new THREE.SphereGeometry(0.11, 24, 16);
    const jewelMat = new THREE.MeshStandardMaterial({
      color: '#e5b94c',
      emissive: '#6e3d0a',
      emissiveIntensity: 0.35,
      metalness: 0.9,
      roughness: 0.22,
    });
    const jewel = new THREE.Mesh(jewelGeo, jewelMat);
    jewel.scale.set(1, 0.34, 1);
    jewel.position.set(coverW * 0.52, yTop + 0.022, 0);

    // Vintage clasp tab on front edge
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.44), goldMat);
    clasp.position.set(coverW + 0.04, -0.02, 0);

    // 8 tiny perimeter studs around medallion
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), goldMat);
      stud.position.set(coverW * 0.52 + Math.cos(a) * 0.68, yTop + 0.028, Math.sin(a) * 0.68);
      group.add(stud);
    }

    group.add(ringOuter, ringInner, jewel, clasp);
  }

  return group;
}

/**
 * Phase 1 Magical Introduction Ornament:
 * Luminous floating golden circular mandala symbol that forms in darkness
 * before dissolving into the enchanted antique book.
 */
export function createMagicIntroOrnament() {
  const group = new THREE.Group();
  group.position.set(0, 1.45, 0);
  group.name = 'MagicIntroOrnament';

  const glowMat = new THREE.MeshBasicMaterial({
    color: '#d99e32',
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.011, 12, 96), glowMat.clone());
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.0085, 12, 72), glowMat.clone());
  midRing.material.color.set('#e8b84f');
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.0075, 10, 56), glowMat.clone());
  innerRing.material.color.set('#f0c869');

  // Interlocking geometric square frames
  const createSquareLine = (half) => {
    const pts = [
      new THREE.Vector3(-half, -half, 0),
      new THREE.Vector3(half, -half, 0),
      new THREE.Vector3(half, half, 0),
      new THREE.Vector3(-half, half, 0),
      new THREE.Vector3(-half, -half, 0),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({
        color: '#ffd978',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
  };

  const sqA = createSquareLine(0.61);
  const sqB = createSquareLine(0.61);
  sqB.rotation.z = Math.PI / 4;

  // Center luminous core sprite
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 256;
  cCanvas.height = 256;
  const ctx = cCanvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 250, 224, 1)');
  g.addColorStop(0.22, 'rgba(255, 206, 92, 0.8)');
  g.addColorStop(0.55, 'rgba(218, 146, 40, 0.18)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const coreTex = new THREE.CanvasTexture(cCanvas);
  const coreSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: coreTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coreSprite.scale.set(1.65, 1.65, 1);

  // 12 orbital tiny star beads
  const beads = new THREE.Group();
  const beadGeo = new THREE.OctahedronGeometry(0.036, 0);
  const beadMat = new THREE.MeshBasicMaterial({
    color: '#fff1c1',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    const bead = new THREE.Mesh(beadGeo, beadMat);
    bead.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0);
    beads.add(bead);
  }

  group.add(outerRing, midRing, innerRing, sqA, sqB, coreSprite, beads);

  const setOpacity = (val) => {
    const clamped = Math.max(0, Math.min(1, val));
    outerRing.material.opacity = clamped * 0.92;
    midRing.material.opacity = clamped * 0.78;
    innerRing.material.opacity = clamped * 0.86;
    sqA.material.opacity = clamped * 0.68;
    sqB.material.opacity = clamped * 0.68;
    coreSprite.material.opacity = clamped * 0.95;
    beadMat.opacity = clamped * 0.9;
    group.visible = clamped > 0.005;
  };

  setOpacity(0);

  return {
    group,
    setOpacity,
    update(elapsed) {
      if (!group.visible) return;
      outerRing.rotation.z = elapsed * 0.42;
      midRing.rotation.z = -elapsed * 0.65;
      innerRing.rotation.z = elapsed * 0.9;
      sqA.rotation.z = elapsed * 0.25;
      sqB.rotation.z = Math.PI / 4 - elapsed * 0.25;
      beads.rotation.z = elapsed * 0.52;
      const pulse = 1 + Math.sin(elapsed * 3.8) * 0.06;
      coreSprite.scale.set(1.65 * pulse, 1.65 * pulse, 1);
    },
    dispose() {
      outerRing.geometry.dispose();
      outerRing.material.dispose();
      midRing.geometry.dispose();
      midRing.material.dispose();
      innerRing.geometry.dispose();
      innerRing.material.dispose();
      sqA.geometry.dispose();
      sqA.material.dispose();
      sqB.geometry.dispose();
      sqB.material.dispose();
      coreTex.dispose();
      coreSprite.material.dispose();
      beadGeo.dispose();
      beadMat.dispose();
    },
  };
}
