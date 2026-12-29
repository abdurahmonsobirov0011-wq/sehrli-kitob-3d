import * as THREE from 'three';
import {
  createRng,
  createParticleBuffer,
  buildParticleLayer,
  buildParticleBook,
} from './particleBookShared.js';

/**
 * PAGE 7 (`7 / 7`): THE LITTLE PRINCE (KICHKINA SHAHZODA)
 * 1-to-1 procedural 3D particle recreation of sample video 3:
 *  - Warm aged antique dark-umber & gold embossed particle book (opens flat)
 *  - Cratered golden-ochre & deep-indigo Asteroid B-612 hovering above the book
 *  - The Little Prince standing atop the asteroid (emerald coat, curly golden hair,
 *    flowing sunlit yellow scarf rippling in space, arm gently pointing to a star)
 *  - The iconic Red Rose protected beneath a shimmering glass cloche dome
 *  - The warm ginger-orange Little Fox companion seated beside him
 *  - Sweeping deep-space royal-blue/violet Milky Way nebula sky, sparkling stars,
 *    and a radiant golden-white streaking comet / shooting star!
 */
export function createLittlePrinceStage() {
  const root = new THREE.Group();
  root.name = 'LittlePrinceParticleStage';

  const rng = createRng(3003);

  // 1) Warm antique aged brown/bronze leather particle book matching video 3!
  const book = buildParticleBook({
    seed: 303,
    leatherColor: [0.36, 0.22, 0.13],
    leatherHighlight: [0.60, 0.38, 0.22],
    goldColor: [1.0, 0.84, 0.38],
    pageColor: [0.94, 0.89, 0.78],
    inkColor: [0.30, 0.22, 0.16],
    width: 1.98,
    depth: 2.38,
    pageThick: 0.26,
  });
  root.add(book.group);

  function scat(rad = 2.6, yBase = 2.0) {
    const a = rng() * Math.PI * 2;
    const r = 0.7 + rng() * rad;
    return [Math.cos(a) * r, yBase + (rng() - 0.5) * 2.8, Math.sin(a) * r];
  }

  const solidBuf = createParticleBuffer();
  const glowBuf = createParticleBuffer();

  // 2) ASTEROID B-612 (dramatic sunlit golden-ochre & charcoal-indigo cratered sphere!)
  const astY = 1.95;
  const astR = 1.24;

  // Define deterministic raised volcanic craters across the front hemisphere
  const craters = [
    { x: -0.35, y: 0.25, z: 0.9, r: 0.24 },
    { x: 0.42, y: -0.22, z: 0.88, r: 0.28 },
    { x: -0.15, y: -0.52, z: 0.84, r: 0.22 },
    { x: 0.62, y: 0.36, z: 0.7, r: 0.18 },
    { x: -0.76, y: -0.14, z: 0.62, r: 0.20 },
    { x: 0.05, y: 0.62, z: 0.78, r: 0.16 },
    { x: 0.18, y: 0.04, z: 0.98, r: 0.19 },
  ];

  const sunDir = new THREE.Vector3(0.42, 0.68, 0.60).normalize();
  const astCount = 9200;
  for (let i = 0; i < astCount; i++) {
    const u = rng();
    const v = rng();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const nx = Math.sin(phi) * Math.cos(theta);
    const ny = Math.cos(phi);
    const nz = Math.sin(phi) * Math.sin(theta);

    // Organic rocky relief + crater indentations with raised rims
    let rockBump =
      Math.sin(nx * 9.0 + ny * 7.0) * 0.022 +
      Math.cos(nz * 13.0 - nx * 6.0) * 0.015 +
      (rng() - 0.5) * 0.012;

    let craterRim = 0;
    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      const dx = nx - cr.x;
      const dy = ny - cr.y;
      const dz = nz - cr.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < cr.r) {
        const nt = dist / cr.r;
        // Raised lip around crater, smooth depressed bowl inside
        if (nt > 0.72) {
          craterRim = (1 - Math.abs(nt - 0.86) / 0.14) * 0.045;
          rockBump += craterRim;
        } else {
          rockBump -= (1 - nt / 0.72) * 0.042;
        }
      }
    }

    const r = astR + rockBump;
    const px = nx * r;
    const py = astY + ny * r;
    const pz = nz * r;

    // Dramatic warm sunlit amber-gold crescent vs rich charcoal-indigo shadow!
    const ndl = nx * sunDir.x + ny * sunDir.y + nz * sunDir.z;
    const light = Math.max(0.08, Math.min(1, ndl * 0.92 + 0.36));
    const warmR = (0.28 + 0.72 * Math.pow(light, 0.78)) * (0.9 + craterRim * 3.4);
    const warmG = (0.24 + 0.62 * Math.pow(light, 0.92)) * (0.9 + craterRim * 2.8);
    const warmB = (0.26 + 0.32 * Math.pow(light, 1.32));

    const grain = 0.86 + 0.28 * rng();
    const [sx, sy, sz] = scat(2.8, astY);
    solidBuf.push(
      px,
      py,
      pz,
      Math.min(1, warmR * grain),
      Math.min(1, warmG * grain),
      Math.min(1, warmB * grain),
      1.92 + (light > 0.62 ? 0.38 : 0),
      rng(),
      0,
      rng() > 0.35 ? 3 : 5,
      sx,
      sy,
      sz
    );
  }

  // Subtle crown rim glow halo along the top sunlit horizon of Asteroid B-612
  for (let i = 0; i < 240; i++) {
    const a = (rng() - 0.5) * Math.PI * 1.1;
    const rr = astR + 0.04 + rng() * 0.08;
    glowBuf.push(
      Math.sin(a) * rr,
      astY + Math.cos(a) * rr,
      (rng() - 0.5) * 0.35,
      0.98,
      0.86,
      0.56,
      2.6 + rng() * 1.4,
      rng(),
      1,
      0
    );
  }

  // 3) THE LITTLE PRINCE standing on the top crown of Asteroid B-612!
  const crownY = astY + astR - 0.02;
  const princeX = 0.08;
  const princeZ = 0.06;

  // Classic emerald green coat / tunic + golden buttons + boots
  for (let i = 0; i < 820; i++) {
    const t = rng(); // 0 = feet, 1 = shoulders
    const y = crownY + t * 0.56;
    const skirtW = t < 0.3 ? 0.095 : THREE.MathUtils.lerp(0.165, 0.115, (t - 0.3) / 0.7);
    const a = rng() * Math.PI * 2;
    const rx = Math.cos(a) * skirtW * (0.7 + rng() * 0.3);
    const rz = Math.sin(a) * skirtW * 0.68;
    const isGold = Math.abs(t - 0.42) < 0.03 || (t > 0.5 && Math.abs(rx) < 0.015 && rz > 0.04);
    const [sx, sy, sz] = scat(2.0, crownY + 0.4);
    if (t < 0.14) {
      // Dark brown boots
      solidBuf.push(princeX + rx * 0.85, y, princeZ + rz, 0.28, 0.18, 0.12, 1.55, rng(), 0, 3, sx, sy, sz);
    } else if (isGold) {
      solidBuf.push(princeX + rx, y, princeZ + rz, 0.96, 0.80, 0.32, 1.65, rng(), 1, 0, sx, sy, sz);
    } else {
      const shade = 0.7 + 0.42 * (rz / skirtW + 0.5);
      solidBuf.push(princeX + rx, y, princeZ + rz, 0.16 * shade, 0.54 * shade, 0.32 * shade, 1.58, rng(), 0, 4, sx, sy, sz);
    }
  }

  // Head & rosy cheeks
  const headY = crownY + 0.69;
  for (let i = 0; i < 340; i++) {
    const u = rng() * Math.PI * 2;
    const v = Math.acos(2 * rng() - 1);
    const r = 0.125;
    const px = Math.sin(v) * Math.cos(u) * r;
    const py = Math.cos(v) * r * 1.05;
    const pz = Math.sin(v) * Math.sin(u) * r;
    const [sx, sy, sz] = scat(1.8, headY);
    solidBuf.push(princeX + px, headY + py, princeZ + pz, 0.95, 0.78, 0.62, 1.58, rng(), 0, 0, sx, sy, sz);
  }

  // Iconic spiky golden curly hair crown catching sunlit highlights!
  for (let i = 0; i < 520; i++) {
    const u = rng() * Math.PI * 2;
    const v = rng() * Math.PI * 0.72;
    const lockSpike = 1 + 0.26 * Math.sin(u * 7.0) * Math.sin(v * 3.0);
    const r = 0.135 * lockSpike;
    const px = Math.sin(v) * Math.cos(u) * r;
    const py = Math.cos(v) * r * 0.96 + 0.04;
    const pz = Math.sin(v) * Math.sin(u) * r;
    const sun = 0.8 + 0.36 * (py * 3 + 0.5);
    const [sx, sy, sz] = scat(2.0, headY + 0.1);
    solidBuf.push(
      princeX + px,
      headY + py,
      princeZ + pz,
      Math.min(1, 0.98 * sun),
      Math.min(1, 0.80 * sun),
      Math.min(1, 0.28 * sun),
      1.72,
      rng(),
      1,
      4,
      sx,
      sy,
      sz
    );
  }

  // Extended right arm pointing tenderly skyward toward the comet!
  for (let i = 0; i < 110; i++) {
    const t = i / 109;
    solidBuf.push(
      princeX + 0.12 + t * 0.34,
      crownY + 0.46 + t * 0.12,
      princeZ + 0.02 + (rng() - 0.5) * 0.05,
      t > 0.85 ? 0.95 : 0.18,
      t > 0.85 ? 0.78 : 0.58,
      t > 0.85 ? 0.62 : 0.34,
      1.6,
      rng(),
      0,
      4
    );
  }

  // Animated flowing golden silk scarf rippling gracefully in the cosmic breeze!
  const scarfBuf = createParticleBuffer();
  for (let i = 0; i < 420; i++) {
    const t = rng();
    const width = (0.045 + t * 0.032) * (rng() - 0.5) * 2;
    const sx = princeX - 0.06 - t * 0.78;
    const sy = crownY + 0.56 + Math.sin(t * 5.2) * 0.06 + width * 0.8 - t * 0.08;
    const sz = princeZ + 0.04 + (rng() - 0.5) * 0.05;
    scarfBuf.push(sx, sy, sz, 0.99, 0.82 - t * 0.12, 0.22, 1.75, t, 2, 0);
  }
  const scarfLayer = buildParticleLayer(scarfBuf, {
    additive: false,
    pointScale: 24.5,
    minSize: 2.2,
    maxSize: 12.0,
    alphaMul: 0.99,
    renderOrder: 13,
  });
  root.add(scarfLayer.points);

  // 4) THE RED ROSE UNDER A SHIMMERING GLASS DOME (front-left near the Prince!)
  const roseX = -0.14;
  const roseY = astY + astR - 0.06;
  const roseZ = 0.42;

  // Emerald stem + two curved leaves
  for (let i = 0; i < 65; i++) {
    const t = i / 64;
    solidBuf.push(
      roseX + Math.sin(t * 3.0) * 0.015,
      roseY + t * 0.26,
      roseZ,
      0.16,
      0.66,
      0.30,
      1.5,
      rng(),
      0,
      0
    );
  }
  // Tiny crimson layered rose petals!
  for (let i = 0; i < 140; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * 0.068;
    const y = roseY + 0.27 + (rng() - 0.5) * 0.06;
    glowBuf.push(
      roseX + Math.cos(a) * r,
      y,
      roseZ + Math.sin(a) * r,
      1.0,
      0.18 + rng() * 0.12,
      0.22,
      2.1,
      rng(),
      1,
      0
    );
  }
  // Transparent glass cloche dome rim & specular sheen!
  for (let i = 0; i < 320; i++) {
    const t = rng(); // 0 = base, 1 = arched top
    const a = rng() * Math.PI * 2;
    const domeR = t < 0.62 ? 0.125 : Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.62) / 0.38, 2))) * 0.125;
    const py = roseY + t * 0.42;
    const px = roseX + Math.cos(a) * domeR;
    const pz = roseZ + Math.sin(a) * domeR;
    // Highlight vertical specular reflection streak + outer rim!
    const isRim = Math.abs(Math.cos(a)) > 0.85 || (Math.cos(a - 0.8) > 0.9);
    glowBuf.push(
      px,
      py,
      pz,
      isRim ? 0.88 : 0.45,
      isRim ? 0.95 : 0.72,
      1.0,
      isRim ? 1.85 : 1.25,
      rng(),
      1,
      0
    );
  }

  // 5) THE LITTLE FOX (companion seated prominently on the upper left of the asteroid!)
  const foxX = -0.58;
  const foxY = astY + Math.sqrt(Math.max(0, astR * astR - foxX * foxX)) - 0.08;
  const foxZ = 0.14;
  for (let i = 0; i < 680; i++) {
    const t = rng();
    let px = 0, py = 0, pz = 0, r = 1.0, g = 0.50, b = 0.14;
    if (t < 0.46) {
      const bt = t / 0.46;
      const rad = THREE.MathUtils.lerp(0.16, 0.11, bt);
      const a = rng() * Math.PI * 2;
      px = Math.cos(a) * rad * 0.92;
      py = bt * 0.45;
      pz = Math.sin(a) * rad * 0.82;
      if (pz > 0.04 && Math.abs(px) < 0.065) {
        r = 1.0; g = 0.95; b = 0.85;
      }
    } else if (t < 0.72) {
      const u = rng() * Math.PI * 2;
      const v = rng() * Math.PI;
      px = 0.04 + Math.sin(v) * Math.cos(u) * 0.115;
      py = 0.51 + Math.cos(v) * 0.10;
      pz = Math.sin(v) * Math.sin(u) * 0.10;
      if (rng() > 0.78) {
        py += 0.11 + rng() * 0.07;
        px += (rng() > 0.5 ? 1 : -1) * 0.055;
      }
    } else {
      const tt = (t - 0.72) / 0.28;
      px = -0.08 - tt * 0.34;
      py = 0.08 + Math.sin(tt * Math.PI) * 0.22;
      pz = (rng() - 0.5) * 0.08;
      if (tt > 0.68) {
        r = 1.0; g = 0.95; b = 0.88;
      }
    }
    const [sx, sy, sz] = scat(2.0, foxY + 0.2);
    solidBuf.push(foxX + px, foxY + py, foxZ + pz, r, g, b, 1.9, rng(), 0, 4, sx, sy, sz);
  }

  // 6) DEEP-SPACE MILKY WAY NEBULA & TWINKLING STARFIELD!
  for (let i = 0; i < 2400; i++) {
    const x = (rng() - 0.5) * 7.8;
    // Diagonal cosmic nebula band arching behind the asteroid!
    const bandY = 3.55 + x * 0.26 + (rng() - 0.5) * 2.15;
    const bandZ = -1.65 - rng() * 1.4;
    const inCore = Math.exp(-Math.pow((bandY - (3.55 + x * 0.26)) * 1.35, 2));
    const mixViolet = rng();
    const r = (0.14 + mixViolet * 0.34 + inCore * 0.25);
    const g = (0.28 + (1 - mixViolet) * 0.36 + inCore * 0.32);
    const b = (0.86 + inCore * 0.14);
    glowBuf.push(
      x,
      Math.max(1.2, bandY),
      bandZ,
      Math.min(1, r),
      Math.min(1, g),
      Math.min(1, b),
      (inCore > 0.55 ? 2.6 : 1.5) + rng() * 2.4,
      rng(),
      1,
      0
    );
  }
  // Crisp bright hero stars across the velvet sky
  for (let i = 0; i < 360; i++) {
    const sx = (rng() - 0.5) * 7.5;
    const sy = 1.6 + rng() * 4.4;
    const sz = -1.1 - rng() * 1.2;
    const hero = rng() > 0.92;
    glowBuf.push(
      sx,
      sy,
      sz,
      hero ? 1.0 : 0.85,
      hero ? 0.95 : 0.90,
      1.0,
      hero ? 4.8 : 1.6 + rng() * 1.8,
      rng(),
      1,
      0
    );
  }

  // 7) ANIMATED SHOOTING STAR / COMET streaking diagonally across the upper sky!
  const cometGroup = new THREE.Group();
  const cometBuf = createParticleBuffer();
  // Blazing golden-white comet head
  for (let i = 0; i < 85; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * 0.13;
    cometBuf.push(Math.cos(a) * r, Math.sin(a) * r, (rng() - 0.5) * 0.08, 1.0, 0.94, 0.72, 3.2, rng(), 1, 0);
  }
  // Long glittering fanned stardust tail streaming back-left
  for (let i = 0; i < 380; i++) {
    const t = Math.pow(rng(), 0.72);
    const spread = 0.04 + t * 0.36;
    cometBuf.push(
      -t * 2.45 + (rng() - 0.5) * 0.08,
      t * 0.52 + (rng() - 0.5) * spread,
      (rng() - 0.5) * spread * 0.5,
      0.58 + (1 - t) * 0.42,
      0.82 + (1 - t) * 0.18,
      1.0,
      (1 - t * 0.58) * 3.0,
      rng(),
      2,
      0
    );
  }
  const cometLayer = buildParticleLayer(cometBuf, {
    additive: true,
    pointScale: 14.5,
    minSize: 1.4,
    maxSize: 13.0,
    alphaMul: 0.9,
    renderOrder: 14,
    useGlyphs: false,
  });
  cometGroup.add(cometLayer.points);
  root.add(cometGroup);

  const solidLayer = buildParticleLayer(solidBuf, {
    additive: false,
    pointScale: 25.0,
    minSize: 2.2,
    maxSize: 13.0,
    alphaMul: 0.99,
    renderOrder: 10,
    scatterSwirl: 1.8,
  });
  const glowLayer = buildParticleLayer(glowBuf, {
    additive: true,
    pointScale: 21.0,
    minSize: 1.8,
    maxSize: 13.5,
    alphaMul: 0.72,
    renderOrder: 12,
    scatterSwirl: 1.3,
  });
  root.add(solidLayer.points);
  root.add(glowLayer.points);

  let isPlaying = true;
  let localTime = 0;

  return {
    group: root,
    setPlaying(v) {
      isPlaying = Boolean(v);
    },
    setReveal(progress) {
      const p = Math.max(0, Math.min(1, progress));
      root.visible = p > 0.005;
      const bookAsm = Math.min(1, p / 0.36);
      const bookOpen = Math.max(0, Math.min(1, (p - 0.22) / 0.34));
      const worldAsm = Math.max(0, Math.min(1, (p - 0.36) / 0.64));

      book.setState({ assemble: bookAsm, open: bookOpen, opacity: p > 0.01 ? 1 : 0 });
      solidLayer.setAssemble(worldAsm);
      solidLayer.setOpacity(Math.min(1, worldAsm * 1.4));
      glowLayer.setAssemble(worldAsm);
      glowLayer.setOpacity(Math.min(1, worldAsm * 1.18));
      scarfLayer.setAssemble(worldAsm);
      scarfLayer.setOpacity(Math.max(0, (worldAsm - 0.25) / 0.75));
      cometLayer.setOpacity(Math.max(0, (worldAsm - 0.35) / 0.65));
    },
    update(dt, elapsed) {
      if (!root.visible) return;
      if (isPlaying) localTime += dt;
      book.update(localTime);
      solidLayer.update(localTime);
      glowLayer.update(localTime);
      scarfLayer.update(localTime);
      cometLayer.update(localTime);

      // Comet drifts serenely across the starry upper sky on a soft loop
      const cCycle = (localTime * 0.14) % 1;
      cometGroup.position.set(
        THREE.MathUtils.lerp(-1.5, 2.35, cCycle),
        THREE.MathUtils.lerp(4.95, 4.15, cCycle),
        -0.85
      );
      cometLayer.setOpacity(Math.sin(cCycle * Math.PI) * 0.95);

      root.rotation.y = Math.sin(elapsed * 0.15) * 0.028;
    },
    dispose() {
      book.dispose();
      solidLayer.dispose();
      glowLayer.dispose();
      scarfLayer.dispose();
      cometLayer.dispose();
    },
  };
}
