import * as THREE from 'three';

/**
 * Generates crisp procedural textures matching the uploaded royal vintage
 * carousel photo:
 *  - Striped crimson-red & ivory-cream peaked tent roof
 *  - Royal lavender-purple & gold base skirt
 *  - Ornate octagonal core panel (blush/ivory with purple scrollwork & gold trim)
 *  - Painted vintage oval pastel sky/landscape medallions
 */
function createCarouselTextures() {
  // 1. Striped red & cream conical tent roof
  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = 512;
  roofCanvas.height = 256;
  const rctx = roofCanvas.getContext('2d');
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    const x = (i / stripes) * 512;
    const w = 512 / stripes;
    rctx.fillStyle = i % 2 === 0 ? '#a82234' : '#f6efe0';
    rctx.fillRect(x, 0, w + 1, 256);
    // Subtle gold seam pinstripe
    rctx.fillStyle = '#d9ae4d';
    rctx.fillRect(x - 1.5, 0, 3, 256);
  }
  const rg = rctx.createLinearGradient(0, 0, 0, 256);
  rg.addColorStop(0, 'rgba(255,244,216,0.22)');
  rg.addColorStop(0.85, 'rgba(40,12,20,0.08)');
  rg.addColorStop(1, 'rgba(40,12,20,0.32)');
  rctx.fillStyle = rg;
  rctx.fillRect(0, 0, 512, 256);
  const roofTex = new THREE.CanvasTexture(roofCanvas);
  roofTex.colorSpace = THREE.SRGBColorSpace;
  roofTex.wrapS = THREE.RepeatWrapping;

  // 2. Royal purple-magenta lower skirt band with gold ornamental border
  const skirtCanvas = document.createElement('canvas');
  skirtCanvas.width = 512;
  skirtCanvas.height = 128;
  const sctx = skirtCanvas.getContext('2d');
  const sg = sctx.createLinearGradient(0, 0, 0, 128);
  sg.addColorStop(0, '#9c4e98');
  sg.addColorStop(0.5, '#6e2e6d');
  sg.addColorStop(1, '#4c1a4c');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 512, 128);
  sctx.strokeStyle = '#e8c064';
  sctx.lineWidth = 6;
  sctx.beginPath();
  sctx.moveTo(0, 12);
  sctx.lineTo(512, 12);
  sctx.moveTo(0, 114);
  sctx.lineTo(512, 114);
  sctx.stroke();
  for (let i = 0; i < 16; i++) {
    const cx = (i + 0.5) * (512 / 16);
    sctx.beginPath();
    sctx.arc(cx, 64, 18, 0, Math.PI * 2);
    sctx.lineWidth = 3;
    sctx.strokeStyle = 'rgba(244, 212, 126, 0.65)';
    sctx.stroke();
  }
  const skirtTex = new THREE.CanvasTexture(skirtCanvas);
  skirtTex.colorSpace = THREE.SRGBColorSpace;
  skirtTex.wrapS = THREE.RepeatWrapping;

  // 3. Central octagonal column baroque panel texture (blush-ivory + purple filigree + gold frame)
  const colCanvas = document.createElement('canvas');
  colCanvas.width = 256;
  colCanvas.height = 512;
  const cctx = colCanvas.getContext('2d');
  const cg = cctx.createLinearGradient(0, 0, 0, 512);
  cg.addColorStop(0, '#f3dce6');
  cg.addColorStop(0.5, '#e8cbd9');
  cg.addColorStop(1, '#dfc0d2');
  cctx.fillStyle = cg;
  cctx.fillRect(0, 0, 256, 512);

  // Gold borders
  cctx.strokeStyle = '#d4a342';
  cctx.lineWidth = 10;
  cctx.strokeRect(12, 12, 232, 488);
  cctx.lineWidth = 4;
  cctx.strokeRect(28, 28, 200, 456);

  // Royal purple baroque scrollwork mirrors the photo's central drum
  cctx.strokeStyle = '#7e3375';
  cctx.lineWidth = 7;
  for (const [cy, dir] of [
    [220, 1],
    [370, -1],
  ]) {
    cctx.beginPath();
    cctx.arc(92, cy, 34, 0, Math.PI * 1.45 * dir);
    cctx.stroke();
    cctx.beginPath();
    cctx.arc(164, cy, 34, Math.PI * 0.55, Math.PI * 2);
    cctx.stroke();
    cctx.beginPath();
    cctx.moveTo(128, cy - 62);
    cctx.quadraticCurveTo(60, cy, 128, cy + 62);
    cctx.quadraticCurveTo(196, cy, 128, cy - 62);
    cctx.stroke();
  }

  // Painted oval crest near top of panel
  const pg = cctx.createLinearGradient(0, 62, 0, 128);
  pg.addColorStop(0, '#6a96c9');
  pg.addColorStop(0.55, '#d6a4c2');
  pg.addColorStop(1, '#4c3e73');
  cctx.fillStyle = pg;
  cctx.beginPath();
  cctx.ellipse(128, 95, 62, 32, 0, 0, Math.PI * 2);
  cctx.fill();
  cctx.strokeStyle = '#e8c166';
  cctx.lineWidth = 6;
  cctx.stroke();

  const columnTex = new THREE.CanvasTexture(colCanvas);
  columnTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Painted vintage oval landscape medallion texture for canopy rounding boards
  const medCanvas = document.createElement('canvas');
  medCanvas.width = 256;
  medCanvas.height = 160;
  const mctx = medCanvas.getContext('2d');
  const mg = mctx.createLinearGradient(0, 0, 0, 160);
  mg.addColorStop(0, '#4f86c6');
  mg.addColorStop(0.45, '#a6c6e8');
  mg.addColorStop(0.7, '#d9b5d0');
  mg.addColorStop(1, '#3e5e5e');
  mctx.fillStyle = mg;
  mctx.fillRect(0, 0, 256, 160);
  // Soft rolling hills silhouette
  mctx.fillStyle = '#334d6e';
  mctx.beginPath();
  mctx.moveTo(0, 118);
  mctx.quadraticCurveTo(64, 78, 128, 108);
  mctx.quadraticCurveTo(192, 82, 256, 112);
  mctx.lineTo(256, 160);
  mctx.lineTo(0, 160);
  mctx.closePath();
  mctx.fill();
  const medallionTex = new THREE.CanvasTexture(medCanvas);
  medallionTex.colorSpace = THREE.SRGBColorSpace;

  return {
    roofTex,
    skirtTex,
    columnTex,
    medallionTex,
    dispose() {
      roofTex.dispose();
      skirtTex.dispose();
      columnTex.dispose();
      medallionTex.dispose();
    },
  };
}

/**
 * Sculpts a charming, ornate vintage prancing carousel horse entirely
 * from Three.js geometric primitives (head, muzzle, ears, arched neck,
 * rounded chest/barrel/haunches, flowing mane & tail, 4 dynamic galloping legs,
 * saddle blanket, bridle, and brass hooves).
 */
function buildCarouselHorse(palette, goldMat) {
  const horse = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: palette.body,
    roughness: 0.24,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.16,
  });

  const maneMat = new THREE.MeshStandardMaterial({
    color: palette.mane,
    roughness: 0.36,
    metalness: 0.18,
  });

  const saddleMat = new THREE.MeshStandardMaterial({
    color: palette.saddle,
    roughness: 0.32,
    metalness: 0.22,
  });

  const hoofMat = goldMat;

  // Barrel torso oriented facing +Z (tangent direction around carousel deck!)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.19, 10, 18), bodyMat);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(0.86, 1.0, 0.96);
  torso.castShadow = true;
  horse.add(torso);

  // Muscular chest & rounded haunches
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), bodyMat);
  chest.scale.set(0.86, 0.98, 1.05);
  chest.position.set(0, 0.012, 0.11);
  horse.add(chest);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.074, 16, 14), bodyMat);
  rump.scale.set(0.9, 0.96, 1.08);
  rump.position.set(0, 0.014, -0.11);
  horse.add(rump);

  // Gracefully arched royal neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.058, 0.165, 14), bodyMat);
  neck.position.set(0, 0.118, 0.162);
  neck.rotation.x = 0.52;
  neck.castShadow = true;
  horse.add(neck);

  // Sculpted head & tapered muzzle
  const head = new THREE.Group();
  head.position.set(0, 0.188, 0.215);
  head.rotation.x = 0.55;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), bodyMat);
  skull.scale.set(0.82, 0.9, 1.15);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.095, 12), bodyMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, -0.014, 0.068);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), bodyMat);
  nose.position.set(0, -0.014, 0.115);

  // Pointed alert ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.042, 8), bodyMat);
    ear.position.set(side * 0.022, 0.048, -0.008);
    ear.rotation.set(-0.22, 0, side * -0.18);
    head.add(ear);

    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.0065, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#1a0f12' })
    );
    eye.position.set(side * 0.031, 0.008, 0.026);
    head.add(eye);
  });

  // Ornate golden bridle straps
  const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0045, 6, 14), goldMat);
  bridle.position.set(0, -0.012, 0.072);
  head.add(skull, muzzle, nose, bridle);
  horse.add(head);

  // Flowing sculpted mane curving down arched neck
  for (let i = 0; i < 4; i++) {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.026 - i * 0.002, 10, 8), maneMat);
    tuft.scale.set(0.55, 1.25, 0.9);
    tuft.position.set(0, 0.19 - i * 0.032, 0.155 - i * 0.02);
    tuft.rotation.x = 0.52;
    horse.add(tuft);
  }

  // Sweeping flowing royal tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.022, -0.175);
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.032 - i * 0.004, 10, 8), maneMat);
    seg.scale.set(0.68, 1.28, 0.85);
    seg.position.set(0, -i * 0.042, -0.022 - i * 0.018);
    seg.rotation.x = -0.35;
    tailGroup.add(seg);
  }
  horse.add(tailGroup);

  // Ornate painted saddle blanket & gold-trimmed seat
  const blanket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.074, 0.074, 0.15, 18, 1, false, Math.PI * 0.18, Math.PI * 1.64),
    saddleMat
  );
  blanket.rotation.z = Math.PI / 2;
  blanket.rotation.y = Math.PI / 2;
  blanket.scale.set(0.95, 1.0, 0.88);
  blanket.position.set(0, 0.014, 0.0);
  horse.add(blanket);

  const saddleTop = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.026, 0.095), goldMat);
  saddleTop.position.set(0, 0.068, 0.0);
  horse.add(saddleTop);

  // Decorative breast collar strap
  const collarStrap = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.008, 8, 18), saddleMat);
  collarStrap.position.set(0, 0.022, 0.125);
  collarStrap.rotation.x = 0.65;
  horse.add(collarStrap);

  // 4 Prancing Galloping Legs (dynamic mid-stride carousel silhouette!)
  function buildLeg(x, y, z, upperRotX, lowerRotX) {
    const leg = new THREE.Group();
    leg.position.set(x, y, z);
    leg.rotation.x = upperRotX;

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.115, 10), bodyMat);
    upper.position.y = -0.056;
    leg.add(upper);

    const knee = new THREE.Group();
    knee.position.y = -0.11;
    knee.rotation.x = lowerRotX;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.11, 10), bodyMat);
    lower.position.y = -0.054;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.022, 10), hoofMat);
    hoof.position.y = -0.11;
    knee.add(lower, hoof);
    leg.add(knee);

    horse.add(leg);
  }

  // Front legs raised gracefully forward, back legs sweeping powerfully back
  buildLeg(-0.042, -0.025, 0.12, -0.78, 0.92);
  buildLeg(0.042, -0.025, 0.12, -0.45, 0.55);
  buildLeg(-0.044, -0.025, -0.115, 0.48, 0.35);
  buildLeg(0.044, -0.025, -0.115, 0.25, 0.28);

  return horse;
}

/**
 * Builds the complete Grand Royal Horse Carousel inspired by the uploaded photo!
 * Sits right on top of the open Enchanted Book (between the two vintage candles)
 * as Page 2 (`2 / 2`) of the interactive pop-up book!
 */
export function createRoyalCarousel() {
  const root = new THREE.Group();
  root.name = 'RoyalHorseCarousel';

  const textures = createCarouselTextures();

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#e0b44f',
    metalness: 0.94,
    roughness: 0.2,
    envMapIntensity: 1.75,
  });

  const pearlMat = new THREE.MeshStandardMaterial({
    color: '#f5ece0',
    roughness: 0.34,
    metalness: 0.08,
    envMapIntensity: 1.0,
  });

  const purpleTrimMat = new THREE.MeshStandardMaterial({
    color: '#8e3d8b',
    roughness: 0.38,
    metalness: 0.18,
  });

  const crimsonMat = new THREE.MeshStandardMaterial({
    color: '#a82236',
    roughness: 0.36,
    metalness: 0.14,
  });

  const bulbOffMat = new THREE.MeshBasicMaterial({ color: '#ffefb8' });

  // Fixed lower base skirt sitting cleanly on the open book pages (y = 0.33)
  const deckRadius = 1.46;
  const deckHeight = 0.15;

  const baseSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(deckRadius + 0.03, deckRadius + 0.06, deckHeight, 48, 1, true),
    new THREE.MeshStandardMaterial({
      map: textures.skirtTex,
      roughness: 0.38,
      metalness: 0.2,
    })
  );
  baseSkirt.position.y = deckHeight / 2;
  root.add(baseSkirt);

  const lowerRim = new THREE.Mesh(new THREE.TorusGeometry(deckRadius + 0.055, 0.02, 10, 56), goldMat);
  lowerRim.rotation.x = Math.PI / 2;
  lowerRim.position.y = 0.022;
  root.add(lowerRim);

  // Rotating carousel assembly!
  const spinner = new THREE.Group();
  spinner.name = 'CarouselSpinner';
  root.add(spinner);

  // Cream-ivory circular deck floor
  const deckTop = new THREE.Mesh(new THREE.CylinderGeometry(deckRadius, deckRadius + 0.02, 0.04, 56), pearlMat);
  deckTop.position.y = deckHeight;
  deckTop.receiveShadow = true;
  deckTop.castShadow = true;
  spinner.add(deckTop);

  const deckEdgeRing = new THREE.Mesh(new THREE.TorusGeometry(deckRadius + 0.015, 0.024, 10, 56), goldMat);
  deckEdgeRing.rotation.x = Math.PI / 2;
  deckEdgeRing.position.y = deckHeight + 0.01;
  spinner.add(deckEdgeRing);

  // Subtle decorative inner stepped gold ring
  const innerDeckRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.014, 8, 48), goldMat);
  innerDeckRing.rotation.x = Math.PI / 2;
  innerDeckRing.position.y = deckHeight + 0.022;
  spinner.add(innerDeckRing);

  // Central octagonal baroque column drum
  const colHeight = 1.06;
  const centerDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.48, colHeight, 8),
    new THREE.MeshStandardMaterial({
      map: textures.columnTex,
      roughness: 0.36,
      metalness: 0.14,
    })
  );
  centerDrum.position.y = deckHeight + colHeight / 2 + 0.01;
  centerDrum.castShadow = true;
  centerDrum.receiveShadow = true;
  spinner.add(centerDrum);

  // Vertical golden corner strips + tiny glowing lights along octagonal drum
  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.019, 8, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8 + Math.PI / 8;
    const strip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, colHeight + 0.02, 8), goldMat);
    strip.position.set(Math.cos(a) * 0.485, deckHeight + colHeight / 2 + 0.01, Math.sin(a) * 0.485);
    spinner.add(strip);

    for (let b = 0; b < 5; b++) {
      const bm = bulbOffMat.clone();
      const bulb = new THREE.Mesh(bulbGeo, bm);
      bulb.position.set(Math.cos(a) * 0.505, deckHeight + 0.14 + b * 0.21, Math.sin(a) * 0.505);
      bulb.userData.phase = i * 0.6 + b * 0.5;
      spinner.add(bulb);
      bulbs.push(bulb);
    }
  }

  // --- ORNATE CANOPY, SCALLOPED ROUNDING BOARDS & STRIPED TENT ROOF ---
  const canopyY = deckHeight + colHeight + 0.01;
  const canopyGroup = new THREE.Group();
  canopyGroup.position.y = canopyY;
  spinner.add(canopyGroup);

  // Flat underside ceiling ring with radial golden ribs & glowing marquee bulbs
  const ceilingDisc = new THREE.Mesh(new THREE.CircleGeometry(deckRadius + 0.04, 48), pearlMat);
  ceilingDisc.rotation.x = Math.PI / 2;
  ceilingDisc.position.y = 0.01;
  canopyGroup.add(ceilingDisc);

  const canopyLowerTrim = new THREE.Mesh(new THREE.TorusGeometry(deckRadius + 0.04, 0.026, 10, 56), goldMat);
  canopyLowerTrim.rotation.x = Math.PI / 2;
  canopyLowerTrim.position.y = 0.0;
  canopyGroup.add(canopyLowerTrim);

  // Radial gold ceiling beams + marquee light bulbs underneath canopy!
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(deckRadius - 0.42, 0.022, 0.028), goldMat);
    rib.position.set(Math.cos(a) * 0.96, -0.005, Math.sin(a) * 0.96);
    rib.rotation.y = -a;
    canopyGroup.add(rib);

    for (let k = 0; k < 3; k++) {
      const rr = 0.68 + k * 0.31;
      const bm = bulbOffMat.clone();
      const bulb = new THREE.Mesh(bulbGeo, bm);
      bulb.position.set(Math.cos(a) * rr, -0.022, Math.sin(a) * rr);
      bulb.userData.phase = i * 0.45 + k * 0.9;
      canopyGroup.add(bulb);
      bulbs.push(bulb);
    }
  }

  // 12 Scalloped Arched Rounding Boards (matching photo: white/purple/crimson arches + painted oval medallions + golden shields!)
  const boardCount = 12;
  const boardW = (2 * Math.PI * (deckRadius + 0.04)) / boardCount;
  const medMat = new THREE.MeshStandardMaterial({
    map: textures.medallionTex,
    roughness: 0.32,
    metalness: 0.14,
  });

  for (let i = 0; i < boardCount; i++) {
    const a = (i * Math.PI * 2) / boardCount;
    const panel = new THREE.Group();
    panel.position.set(Math.cos(a) * (deckRadius + 0.03), 0.18, Math.sin(a) * (deckRadius + 0.03));
    panel.rotation.y = -a + Math.PI / 2;

    // White-pearl main rounding arch
    const board = new THREE.Mesh(new THREE.BoxGeometry(boardW * 0.96, 0.34, 0.045), pearlMat);
    board.castShadow = true;
    panel.add(board);

    // Royal lavender-purple arched trim ribbon
    const archTrim = new THREE.Mesh(
      new THREE.TorusGeometry(boardW * 0.34, 0.024, 8, 22, Math.PI),
      purpleTrimMat
    );
    archTrim.position.set(0, -0.02, 0.022);
    panel.add(archTrim);

    // Lower crimson-red scalloped drop flourish
    const dropL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), crimsonMat);
    dropL.scale.set(1.3, 0.72, 0.45);
    dropL.position.set(-boardW * 0.32, -0.175, 0.015);
    const dropR = dropL.clone();
    dropR.position.x = boardW * 0.32;
    panel.add(dropL, dropR);

    // Central framed oval pastel landscape medallion!
    const medFrame = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 8, 24), goldMat);
    medFrame.scale.set(1.32, 0.85, 0.85);
    medFrame.position.set(0, 0.01, 0.028);
    const med = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), medMat);
    med.scale.set(1.26, 0.82, 1);
    med.position.set(0, 0.01, 0.032);
    panel.add(medFrame, med);

    // Raised ornate golden crest shield between each pair of rounding boards
    const shieldA = a + Math.PI / boardCount;
    const shield = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), goldMat);
    shield.scale.set(0.75, 1.35, 0.42);
    shield.position.set(
      Math.cos(shieldA) * (deckRadius + 0.07),
      0.16,
      Math.sin(shieldA) * (deckRadius + 0.07)
    );
    shield.rotation.y = -shieldA + Math.PI / 2;
    canopyGroup.add(shield);

    // Tiny glowing finial pearl bulb atop every arch
    const bm = bulbOffMat.clone();
    const topBulb = new THREE.Mesh(bulbGeo, bm);
    topBulb.position.set(0, 0.21, 0.03);
    topBulb.userData.phase = i * 0.8;
    panel.add(topBulb);
    bulbs.push(topBulb);

    canopyGroup.add(panel);
  }

  // Conical crimson-red & ivory-cream striped carousel tent roof!
  const roofCone = new THREE.Mesh(
    new THREE.ConeGeometry(deckRadius + 0.07, 0.62, 48, 1, false),
    new THREE.MeshStandardMaterial({
      map: textures.roofTex,
      roughness: 0.44,
      metalness: 0.08,
    })
  );
  roofCone.position.y = 0.65;
  roofCone.castShadow = true;
  canopyGroup.add(roofCone);

  // Upper turret crown & tapered finial spire topped with ruby-red globe!
  const crownPts = [
    new THREE.Vector2(0.01, 0.9),
    new THREE.Vector2(0.32, 0.92),
    new THREE.Vector2(0.28, 1.0),
    new THREE.Vector2(0.22, 1.04),
    new THREE.Vector2(0.18, 1.12),
    new THREE.Vector2(0.09, 1.24),
    new THREE.Vector2(0.032, 1.48),
    new THREE.Vector2(0.01, 1.5),
  ];
  const turret = new THREE.Mesh(new THREE.LatheGeometry(crownPts, 32), pearlMat);
  canopyGroup.add(turret);

  const crownGoldBand = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 10, 36), goldMat);
  crownGoldBand.rotation.x = Math.PI / 2;
  crownGoldBand.position.y = 0.99;
  const crownUpperBand = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.016, 8, 32), goldMat);
  crownUpperBand.rotation.x = Math.PI / 2;
  crownUpperBand.position.y = 1.11;
  canopyGroup.add(crownGoldBand, crownUpperBand);

  const rubyFinial = new THREE.Mesh(
    new THREE.SphereGeometry(0.056, 16, 14),
    new THREE.MeshStandardMaterial({
      color: '#c91f38',
      emissive: '#590814',
      emissiveIntensity: 0.4,
      roughness: 0.16,
      metalness: 0.35,
    })
  );
  rubyFinial.position.y = 1.52;
  const finialCap = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.075, 12), goldMat);
  finialCap.position.y = 1.6;
  canopyGroup.add(rubyFinial, finialCap);

  // --- 8 VERTICAL BRASS POLES & PRANCING SCULPTED CAROUSEL HORSES ---
  const palettes = [
    { body: '#f8f5fc', mane: '#6b4ca8', saddle: '#4cb6c9' }, // White + royal violet + turquoise
    { body: '#fbf6eb', mane: '#e6b83e', saddle: '#e86f9e' }, // Ivory + gold + rose-pink
    { body: '#f7f2f4', mane: '#b8253f', saddle: '#d9a43e' }, // Cream + crimson + antique gold
    { body: '#f2f3fa', mane: '#7c3c94', saddle: '#e68fb2' }, // Dove-white + purple + blush
  ];

  const horses = [];
  const poleCount = 8;
  const poleGeo = new THREE.CylinderGeometry(0.018, 0.018, colHeight + 0.02, 12);
  const cuffGeo = new THREE.CylinderGeometry(0.04, 0.052, 0.07, 14);

  for (let i = 0; i < poleCount; i++) {
    const a = (i * Math.PI * 2) / poleCount;
    const isOuter = i % 2 === 0;
    const radius = isOuter ? 1.18 : 0.84;

    const poleGroup = new THREE.Group();
    poleGroup.position.set(Math.cos(a) * radius, deckHeight + 0.01, Math.sin(a) * radius);

    const pole = new THREE.Mesh(poleGeo, goldMat);
    pole.position.y = colHeight / 2;
    const baseCuff = new THREE.Mesh(cuffGeo, goldMat);
    baseCuff.position.y = 0.035;
    poleGroup.add(pole, baseCuff);

    const horse = buildCarouselHorse(palettes[i % palettes.length], goldMat);
    horse.scale.setScalar(isOuter ? 1.0 : 0.88);
    // Align horse tangentially along forward direction of rotation!
    horse.rotation.y = -a;
    horse.position.y = 0.42;
    poleGroup.add(horse);

    spinner.add(poleGroup);
    horses.push({
      mesh: horse,
      baseY: 0.42,
      phase: i * ((Math.PI * 2) / poleCount) * 2,
    });
  }

  // Warm central carousel interior PointLight making the gold poles & pastel horses glow magically!
  const carouselLight = new THREE.PointLight('#ffd27f', 0.0, 6.2, 1.5);
  carouselLight.position.set(0, deckHeight + 0.88, 0);
  root.add(carouselLight);

  let spinTime = 0;
  let isPlaying = true;
  let revealProgress = 0;

  return {
    group: root,
    setPlaying(playing) {
      isPlaying = Boolean(playing);
    },
    isPlaying: () => isPlaying,
    setReveal(progress) {
      revealProgress = Math.max(0, Math.min(1, progress));
      const ease = 1 - Math.pow(1 - revealProgress, 3);
      root.visible = revealProgress > 0.005;
      root.position.y = THREE.MathUtils.lerp(-0.55, 0.33, ease);
      root.scale.setScalar(THREE.MathUtils.lerp(0.55, 0.96, ease));
      carouselLight.intensity = ease * 5.2;
    },
    update(dt, elapsed) {
      if (!root.visible) return;
      if (isPlaying) {
        spinTime += Math.min(dt, 0.05);
      }

      // Smooth majestic dreamy FORWARD carousel spin (negative Y rotates along +a, matching horse +Z forward nose!)
      spinner.rotation.y = -spinTime * 0.3;

      // Graceful slower sinusoidal up-and-down galloping bob on each horse along its brass pole
      horses.forEach((h) => {
        const wave = Math.sin(spinTime * 1.45 + h.phase);
        h.mesh.position.y = h.baseY + wave * 0.13;
        h.mesh.rotation.x = Math.cos(spinTime * 1.45 + h.phase) * 0.04;
      });

      // Gentle fairy marquee bulb chase twinkle
      bulbs.forEach((b) => {
        const tw = 0.7 + 0.3 * Math.sin(elapsed * 5.2 + b.userData.phase);
        b.material.color.setRGB(1.0 * tw, 0.9 * tw, 0.62 * tw);
      });
    },
    dispose() {
      textures.dispose();
      poleGeo.dispose();
      cuffGeo.dispose();
      bulbGeo.dispose();
      goldMat.dispose();
      pearlMat.dispose();
      purpleTrimMat.dispose();
      crimsonMat.dispose();
      medMat.dispose();
      bulbOffMat.dispose();
      bulbs.forEach((b) => b.material.dispose());
    },
  };
}
