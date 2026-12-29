import * as THREE from 'three';
import {
  createRng,
  createParticleBuffer,
  buildParticleLayer,
} from './particleBookShared.js';

/**
 * PAGE 6 (`6 / 7`): HOGWARTS EXPRESS & CASTLE
 * 1-to-1 procedural 3D particle recreation of sample video 2:
 *  - Sweeping curved stone multi-arch viaduct bridge base with warm golden trim
 *  - Classic crimson & brass Hogwarts Express locomotive + glowing carriages
 *    gliding smoothly along the viaduct arc with puffing silver steam!
 *  - Towering gothic Hogwarts Castle spires, steep slate conical roofs, Great Hall,
 *    glowing golden Rose/Clock Window centerpiece, and warm twinkling windows
 *  - Misty blue-grey pine forest lining the cliffside beside the viaduct
 *  - Silver-blue cratered Full Moon upper right
 *  - Golden winged Snitch/firefly soaring gracefully in an arc leaving ember sparks!
 */
export function createHogwartsStage() {
  const root = new THREE.Group();
  root.name = 'HogwartsParticleStage';

  const rng = createRng(2002);

  function scat(rad = 3.2, yBase = 2.0) {
    const a = rng() * Math.PI * 2;
    const r = 0.8 + rng() * rad;
    return [Math.cos(a) * r, yBase + (rng() - 0.5) * 3.0, Math.sin(a) * r];
  }

  const solidBuf = createParticleBuffer();
  const glowBuf = createParticleBuffer();

  // Viaduct geometry parameters (curved semicircular sweeping bridge front)
  const bridgeR = 2.38;
  const bridgeY = 1.05;
  const bridgeZCenter = -0.35;

  function railPoint(angle) {
    return new THREE.Vector3(
      Math.sin(angle) * bridgeR,
      bridgeY + 0.04,
      bridgeZCenter + Math.cos(angle) * bridgeR * 0.42
    );
  }

  // 1) SWEEPING STONE MULTI-ARCH VIADUCT BRIDGE
  const numArches = 7;
  const spanMin = -1.24;
  const spanMax = 1.24;
  for (let i = 0; i <= 160; i++) {
    const u = i / 160;
    const ang = THREE.MathUtils.lerp(spanMin, spanMax, u);
    const p = railPoint(ang);
    const archPhase = (u * numArches) % 1;
    // Arched opening cutout underneath deck
    const archDist = Math.abs(archPhase - 0.5) * 2; // 0 center of arch, 1 pier center
    const archCutH = archDist < 0.72 ? Math.sqrt(Math.max(0, 1 - Math.pow(archDist / 0.72, 2))) * 0.62 : 0;

    for (let j = 0; j < 18; j++) {
      const fy = (j / 17) * bridgeY;
      if (fy < archCutH + 0.14 && archDist < 0.72) continue;
      // Rich warm pewter-gold stone piers so every arch stands out sharply!
      const stoneShade = 0.72 + 0.36 * rng();
      const warmEdge = fy > bridgeY - 0.14 ? 0.35 : 0.10;
      const [sx, sy, sz] = scat(2.8, 0.8);
      solidBuf.push(
        p.x,
        fy,
        p.z + (rng() - 0.5) * 0.16,
        Math.min(1, (0.48 + warmEdge * 0.85) * stoneShade),
        Math.min(1, (0.44 + warmEdge * 0.58) * stoneShade),
        Math.min(1, (0.46 + warmEdge * 0.10) * stoneShade),
        1.78,
        rng(),
        0,
        rng() > 0.4 ? 5 : 4,
        sx,
        sy,
        sz
      );
    }

    // Golden-bronze parapet trim along top deck + reflective rail lip
    const [sx, sy, sz] = scat(2.5, 1.0);
    solidBuf.push(p.x, bridgeY + 0.06, p.z + 0.11, 0.86, 0.64, 0.32, 1.65, rng(), 1, 4, sx, sy, sz);
    solidBuf.push(p.x, bridgeY + 0.06, p.z - 0.11, 0.64, 0.48, 0.26, 1.5, rng(), 0, 4, sx, sy, sz);
    // Warm golden glow along base footing
    if (i % 2 === 0) {
      glowBuf.push(p.x, 0.08, p.z + 0.08, 0.78, 0.54, 0.24, 2.2, rng(), 3, 0);
    }
  }

  // Dark misty rocky cliff pedestal supporting castle behind the viaduct
  for (let i = 0; i < 1600; i++) {
    const x = (rng() - 0.5) * 4.4;
    const z = -0.35 - rng() * 1.1;
    const peakH = 1.48 + Math.exp(-Math.pow(x * 0.65, 2)) * 0.55;
    const y = rng() * peakH;
    const cool = 0.28 + 0.34 * (y / peakH) + rng() * 0.12;
    const [sx, sy, sz] = scat(3.0, 1.3);
    solidBuf.push(x, y, z, cool * 0.72, cool * 0.78, cool * 0.96, 1.6, rng(), 0, 3, sx, sy, sz);
  }

  // 2) TOWERING HOGWARTS CASTLE (gothic slate spires, rose clock window, warm lit windows!)
  function addCastleWall(cx, cy, cz, w, h, d, winRows = 4, winCols = 4) {
    const count = Math.round((w * h) * 720);
    for (let i = 0; i < count; i++) {
      const lx = (rng() - 0.5) * w;
      const ly = rng() * h;
      const lz = (rng() > 0.5 ? 1 : -1) * d * 0.5;
      const stone = 0.32 + 0.32 * (ly / h) + 0.16 * rng();
      const [sx, sy, sz] = scat(3.2, 2.6);
      solidBuf.push(
        cx + lx,
        cy + ly,
        cz + lz + (rng() - 0.5) * 0.04,
        stone * 0.82,
        stone * 0.84,
        stone * 0.98,
        1.52,
        rng(),
        0,
        rng() > 0.4 ? 5 : 4,
        sx,
        sy,
        sz
      );
    }
    // Warm amber glowing gothic arched windows
    for (let r = 0; r < winRows; r++) {
      for (let c = 0; c < winCols; c++) {
        if (rng() < 0.14) continue;
        const wx = cx + ((c + 0.5) / winCols - 0.5) * (w * 0.78);
        const wy = cy + ((r + 0.55) / winRows) * (h * 0.82);
        const wz = cz + d * 0.5 + 0.03;
        for (let p = 0; p < 12; p++) {
          const [sx, sy, sz] = scat(2.8, 2.6);
          glowBuf.push(
            wx + (rng() - 0.5) * 0.055,
            wy + (rng() - 0.5) * 0.09,
            wz,
            1.0,
            0.80 + rng() * 0.16,
            0.34,
            2.05 + rng() * 0.9,
            rng(),
            1,
            0,
            sx,
            sy,
            sz
          );
        }
      }
    }
  }

  function addGothicTower(tx, ty, tz, r, hBody, hRoof, winLevels = 5) {
    // Cylindrical masonry shaft
    const bodyPts = Math.round(r * hBody * 2400);
    for (let i = 0; i < bodyPts; i++) {
      const a = rng() * Math.PI * 2;
      const y = rng() * hBody;
      const lit = 0.28 + 0.42 * (0.45 + 0.55 * Math.sin(a + 0.9));
      const moonRim = Math.cos(a - 0.5) > 0.55 ? 0.2 : 0.0;
      const [sx, sy, sz] = scat(3.2, 2.8);
      solidBuf.push(
        tx + Math.cos(a) * r,
        ty + y,
        tz + Math.sin(a) * r,
        (lit + moonRim * 0.5) * 0.85,
        (lit + moonRim * 0.7) * 0.86,
        (lit + moonRim) * 1.0,
        1.5,
        rng(),
        0,
        rng() > 0.45 ? 4 : 5,
        sx,
        sy,
        sz
      );
    }
    // Tall steep conical slate roof with moonlight highlights
    const roofPts = Math.round(r * hRoof * 2100);
    for (let i = 0; i < roofPts; i++) {
      const t = Math.pow(rng(), 0.65);
      const rr = r * 1.18 * (1 - t);
      const a = rng() * Math.PI * 2;
      const y = ty + hBody + t * hRoof;
      const edge = 0.22 + 0.48 * Math.max(0, Math.cos(a - 0.5)) + t * 0.25;
      const [sx, sy, sz] = scat(3.3, 3.6);
      solidBuf.push(
        tx + Math.cos(a) * rr,
        y,
        tz + Math.sin(a) * rr,
        edge * 0.64,
        edge * 0.76,
        edge * 1.0,
        1.48,
        rng(),
        0,
        rng() > 0.5 ? 2 : 3,
        sx,
        sy,
        sz
      );
    }
    // Tiny pointed gold pinnacle tip
    for (let p = 0; p < 10; p++) {
      glowBuf.push(tx, ty + hBody + hRoof + p * 0.032, tz, 0.92, 0.88, 0.78, 1.5, rng(), 1, 0);
    }
    // Twinkling warm turret windows
    for (let lvl = 0; lvl < winLevels; lvl++) {
      const wy = ty + ((lvl + 0.5) / winLevels) * hBody * 0.88;
      for (let side = -1; side <= 1; side++) {
        if (rng() < 0.28) continue;
        const wa = side * 0.48 + Math.PI * 0.5;
        const wx = tx + Math.cos(wa) * (r + 0.02);
        const wz = tz + Math.sin(wa) * (r + 0.02);
        for (let k = 0; k < 6; k++) {
          glowBuf.push(
            wx + (rng() - 0.5) * 0.03,
            wy + (rng() - 0.5) * 0.06,
            wz + (rng() - 0.5) * 0.02,
            1.0,
            0.82,
            0.35,
            2.1,
            rng(),
            1,
            0
          );
        }
      }
    }
  }

  // Main Grand Central Keep & Astronomy Spires (matching video 2 skyline!)
  addCastleWall(0.0, 1.38, -0.58, 1.55, 1.38, 0.72, 4, 7);
  addCastleWall(0.86, 1.32, -0.52, 1.15, 0.92, 0.62, 3, 5); // Great Hall right wing
  addCastleWall(-0.92, 1.34, -0.54, 0.98, 0.86, 0.58, 3, 4); // West Courtyard wing

  // Iconic tallest central spire + flanking spires & slender turrets
  addGothicTower(-0.08, 1.5, -0.56, 0.42, 1.98, 1.68, 7); // Grand Tower!
  addGothicTower(0.58, 1.48, -0.48, 0.28, 1.45, 1.15, 5);
  addGothicTower(-0.68, 1.42, -0.52, 0.25, 1.28, 1.02, 5);
  addGothicTower(-1.12, 1.36, -0.44, 0.19, 1.06, 0.88, 4);
  addGothicTower(1.18, 1.36, -0.42, 0.21, 1.08, 0.86, 4);
  addGothicTower(0.28, 1.62, -0.34, 0.15, 1.12, 0.86, 4);
  addGothicTower(-0.38, 1.58, -0.32, 0.14, 1.02, 0.78, 3);
  addGothicTower(1.52, 1.28, -0.48, 0.16, 0.76, 0.66, 3);
  addGothicTower(-1.46, 1.28, -0.46, 0.15, 0.72, 0.62, 3);

  // Iconic glowing GOLDEN ROSE / CLOCK WINDOW centerpiece on main tower!
  const rwX = -0.06;
  const rwY = 2.68;
  const rwZ = -0.10;
  const rwR = 0.25;
  for (let k = 0; k < 120; k++) {
    const a = (k / 120) * Math.PI * 2;
    glowBuf.push(rwX + Math.cos(a) * rwR, rwY + Math.sin(a) * rwR, rwZ, 1.0, 0.86, 0.36, 2.2, rng(), 1, 0);
    if (k % 10 === 0) {
      for (let s = 0.15; s < 1.0; s += 0.15) {
        glowBuf.push(rwX + Math.cos(a) * rwR * s, rwY + Math.sin(a) * rwR * s, rwZ, 1.0, 0.90, 0.52, 1.75, rng(), 1, 0);
      }
    }
  }
  for (let k = 0; k < 80; k++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * rwR * 0.88;
    glowBuf.push(rwX + Math.cos(a) * r, rwY + Math.sin(a) * r, rwZ - 0.01, 1.0, 0.74, 0.25, 2.4, rng(), 1, 0);
  }

  // Misty icy pine trees clustering along left & right rocky banks
  function addPineTree(px, py, pz, h) {
    for (let i = 0; i < 62; i++) {
      const t = rng();
      const spread = (1 - t) * h * 0.34;
      const a = rng() * Math.PI * 2;
      solidBuf.push(
        px + Math.cos(a) * spread * rng(),
        py + t * h,
        pz + Math.sin(a) * spread * rng(),
        0.18 + t * 0.2,
        0.28 + t * 0.24,
        0.38 + t * 0.28,
        1.55,
        rng(),
        0,
        3
      );
    }
  }
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = side * (1.2 + rng() * 0.9);
    addPineTree(tx, bridgeY + 0.05 + rng() * 0.25, -0.35 - rng() * 0.55, 0.42 + rng() * 0.42);
  }

  // 3) TEXTURED SILVER-BLUE FULL MOON upper right (cleanly cleared above right spire!)
  const moonX = 1.62;
  const moonY = 4.58;
  const moonZ = -0.95;
  const moonR = 0.56;
  for (let i = 0; i < 2000; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * moonR;
    const mx = moonX + Math.cos(a) * r;
    const my = moonY + Math.sin(a) * r;
    const crater = Math.sin(mx * 13.0) * Math.cos(my * 11.0) * 0.12;
    const v = Math.max(0.42, Math.min(1, 0.78 + (1 - r / moonR) * 0.22 + crater));
    solidBuf.push(mx, my, moonZ, v * 0.80, v * 0.90, v * 1.0, 1.95 + rng() * 0.9, rng(), 1, 0);
  }

  // Starfield backdrop particles
  for (let i = 0; i < 580; i++) {
    glowBuf.push(
      (rng() - 0.5) * 7.6,
      1.2 + rng() * 4.8,
      -2.0 + rng() * 2.2,
      0.78 + rng() * 0.22,
      0.86 + rng() * 0.14,
      1.0,
      1.2 + rng() * 1.9,
      rng(),
      1,
      0
    );
  }

  const solidLayer = buildParticleLayer(solidBuf, {
    additive: false,
    pointScale: 24.5,
    minSize: 2.1,
    maxSize: 12.5,
    alphaMul: 0.99,
    renderOrder: 10,
    scatterSwirl: 1.6,
  });
  const glowLayer = buildParticleLayer(glowBuf, {
    additive: true,
    pointScale: 21.0,
    minSize: 1.8,
    maxSize: 13.5,
    alphaMul: 0.78,
    renderOrder: 12,
    scatterSwirl: 1.2,
  });
  root.add(solidLayer.points);
  root.add(glowLayer.points);

  // 4) ANIMATED HOGWARTS EXPRESS STEAM TRAIN (moving smoothly along the viaduct arc!)
  const trainGroup = new THREE.Group();
  const trainCarCount = 4; // locomotive + 3 glowing passenger carriages
  const cars = [];

  function buildTrainCar(isEngine) {
    const g = new THREE.Group();
    const buf = createParticleBuffer();
    const len = isEngine ? 0.82 : 0.78;
    const h = isEngine ? 0.48 : 0.42;
    const w = 0.30;

    if (isEngine) {
      // Classic crimson/black boiler barrel
      for (let i = 0; i < 420; i++) {
        const lx = -0.35 + rng() * 0.52;
        const a = rng() * Math.PI * 2;
        const rr = 0.16;
        const isBrass = Math.abs(lx + 0.18) < 0.03 || Math.abs(lx - 0.05) < 0.03;
        buf.push(
          lx,
          0.26 + Math.sin(a) * rr,
          Math.cos(a) * rr * 0.92,
          isBrass ? 1.0 : 0.88 + rng() * 0.12,
          isBrass ? 0.84 : 0.22 + rng() * 0.08,
          isBrass ? 0.30 : 0.14,
          isBrass ? 2.1 : 1.9,
          rng(),
          isBrass ? 1 : 0,
          isBrass ? 0 : 4
        );
      }
      // Tall black chimney smokestack on front right
      for (let i = 0; i < 90; i++) {
        const a = rng() * Math.PI * 2;
        const y = 0.38 + rng() * 0.26;
        buf.push(0.24 + Math.cos(a) * 0.055, y, Math.sin(a) * 0.055, 0.24, 0.22, 0.24, 1.55, rng(), 0, 4);
      }
      // Cab with warm amber glowing window
      for (let i = 0; i < 220; i++) {
        const lx = -0.44 + rng() * 0.24;
        const ly = 0.14 + rng() * 0.42;
        const lz = (rng() > 0.5 ? 1 : -1) * 0.16;
        const isWin = ly > 0.32 && ly < 0.48 && lx > -0.38 && lx < -0.24;
        buf.push(
          lx,
          ly,
          lz,
          isWin ? 1.0 : 0.62,
          isWin ? 0.84 : 0.14,
          isWin ? 0.32 : 0.10,
          isWin ? 2.4 : 1.55,
          rng(),
          isWin ? 1 : 0,
          isWin ? 0 : 4
        );
      }
      // Bright GOLDEN FRONT HEADLAMP!
      for (let i = 0; i < 55; i++) {
        const r = rng() * 0.08;
        const a = rng() * Math.PI * 2;
        buf.push(0.39 + rng() * 0.03, 0.26 + Math.sin(a) * r, Math.cos(a) * r, 1.0, 0.94, 0.64, 2.8, rng(), 1, 0);
      }
      // Brass spoked driving wheels tucked cleanly under boiler chassis
      [-0.26, -0.04, 0.18].forEach((wx) => {
        for (let k = 0; k < 20; k++) {
          const a = (k / 20) * Math.PI * 2;
          buf.push(wx + Math.cos(a) * 0.072, 0.11 + Math.sin(a) * 0.072, 0.16, 0.96, 0.78, 0.30, 1.45, rng(), 0, 0);
          buf.push(wx + Math.cos(a) * 0.072, 0.11 + Math.sin(a) * 0.072, -0.16, 0.96, 0.78, 0.30, 1.45, rng(), 0, 0);
        }
      });
    } else {
      // Classic Hogwarts Express crimson carriage with glowing amber windows!
      for (let i = 0; i < 520; i++) {
        const lx = (rng() - 0.5) * len;
        const ly = 0.1 + rng() * (h - 0.08);
        const lz = (rng() > 0.5 ? 1 : -1) * w * 0.5;
        const winSlot = Math.sin(lx * 18.0);
        const isWin = ly > 0.22 && ly < 0.36 && winSlot > 0.22;
        const isRoof = ly > h - 0.06;
        if (isWin) {
          buf.push(lx, ly, lz + (lz > 0 ? 0.015 : -0.015), 1.0, 0.85, 0.36, 2.35, rng(), 1, 0);
        } else if (isRoof) {
          buf.push(lx, ly, (rng() - 0.5) * w, 0.32, 0.30, 0.34, 1.48, rng(), 0, 4);
        } else {
          buf.push(lx, ly, lz, 0.86 + rng() * 0.14, 0.22 + rng() * 0.08, 0.14, 1.85, rng(), 0, 4);
        }
      }
      // Subtle brass roof trim
      for (let lx = -len * 0.48; lx <= len * 0.48; lx += 0.06) {
        buf.push(lx, 0.11, w * 0.51, 0.88, 0.68, 0.28, 1.45, rng(), 0, 0);
      }
    }

    const layer = buildParticleLayer(buf, {
      additive: false,
      pointScale: 24.0,
      minSize: 2.1,
      maxSize: 12.0,
      alphaMul: 0.99,
      renderOrder: 13,
    });
    g.add(layer.points);
    return { group: g, layer };
  }

  for (let i = 0; i < trainCarCount; i++) {
    const car = buildTrainCar(i === 0);
    trainGroup.add(car.group);
    cars.push(car);
  }
  root.add(trainGroup);

  // Soft billowing steam trail rising from the locomotive chimney
  const steamBuf = createParticleBuffer();
  const steamCount = 260;
  for (let i = 0; i < steamCount; i++) {
    const t = i / (steamCount - 1);
    steamBuf.push(
      -t * 1.45 + (rng() - 0.5) * (0.08 + t * 0.45),
      0.66 + t * 0.72 + (rng() - 0.5) * (0.08 + t * 0.25),
      (rng() - 0.5) * (0.1 + t * 0.28),
      0.78 + rng() * 0.2,
      0.84 + rng() * 0.14,
      0.96,
      (1.8 + t * 3.8) * (0.7 + rng() * 0.6),
      t + rng() * 0.5,
      3,
      0
    );
  }
  const steamLayer = buildParticleLayer(steamBuf, {
    additive: true,
    pointScale: 13.5,
    minSize: 1.5,
    maxSize: 13.0,
    alphaMul: 0.32,
    renderOrder: 14,
    useGlyphs: false,
  });
  cars[0].group.add(steamLayer.points);

  // 5) GOLDEN WINGED SNITCH / FIREFLY soaring with trailing sparks!
  const snitchGroup = new THREE.Group();
  const snitchBuf = createParticleBuffer();
  // Radiant golden orb core
  for (let i = 0; i < 65; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * 0.11;
    snitchBuf.push(Math.cos(a) * r, Math.sin(a) * r, (rng() - 0.5) * 0.08, 1.0, 0.90, 0.48, 2.5, rng(), 1, 0);
  }
  // Delicate outstretched shimmering wings
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 75; i++) {
      const t = rng();
      const wx = side * (0.09 + t * 0.34);
      const wy = Math.sin(t * Math.PI * 0.9) * 0.14 + (rng() - 0.5) * 0.05;
      snitchBuf.push(wx, wy, (rng() - 0.5) * 0.04, 1.0, 0.88, 0.56, 1.9, rng(), 2, 0);
    }
  });
  // Spark trail curving downward behind it
  for (let i = 0; i < 95; i++) {
    const t = i / 94;
    snitchBuf.push(
      -t * 0.72 + (rng() - 0.5) * (0.06 + t * 0.25),
      -t * 0.98 + Math.sin(t * 5.0) * 0.14 + (rng() - 0.5) * 0.12,
      (rng() - 0.5) * 0.12,
      1.0,
      0.72 + (1 - t) * 0.24,
      0.24,
      (1 - t * 0.55) * 2.6,
      rng(),
      2,
      0
    );
  }
  const snitchLayer = buildParticleLayer(snitchBuf, {
    additive: true,
    pointScale: 14.5,
    minSize: 1.5,
    maxSize: 11.0,
    alphaMul: 0.92,
    renderOrder: 16,
    useGlyphs: false,
  });
  snitchGroup.add(snitchLayer.points);
  root.add(snitchGroup);

  let isPlaying = true;
  let localTime = 0;

  function updateTrainPosition(t) {
    // Graceful continuous pass left -> right along the viaduct arc!
    const leadAngle = THREE.MathUtils.lerp(-0.92, 0.95, 0.5 + 0.48 * Math.sin(t * 0.24));
    for (let i = 0; i < cars.length; i++) {
      const ang = leadAngle - i * 0.36;
      const p = railPoint(ang);
      const pAhead = railPoint(ang + 0.02);
      cars[i].group.position.copy(p);
      cars[i].group.rotation.y = Math.atan2(-(pAhead.z - p.z), pAhead.x - p.x);
      cars[i].group.visible = Math.abs(ang) < 1.32;
    }
  }
  updateTrainPosition(1.6);

  return {
    group: root,
    setPlaying(v) {
      isPlaying = Boolean(v);
    },
    setReveal(progress) {
      const p = Math.max(0, Math.min(1, progress));
      root.visible = p > 0.005;
      const bridgeAsm = Math.min(1, p / 0.45);
      const castleAsm = Math.max(0, Math.min(1, (p - 0.16) / 0.84));
      solidLayer.setAssemble(bridgeAsm);
      solidLayer.setOpacity(Math.min(1, p * 1.3));
      glowLayer.setAssemble(castleAsm);
      glowLayer.setOpacity(Math.min(1, castleAsm * 1.35));
      cars.forEach((c) => {
        c.layer.setAssemble(bridgeAsm);
        c.layer.setOpacity(Math.min(1, bridgeAsm * 1.25));
      });
      steamLayer.setOpacity(Math.max(0, (p - 0.35) / 0.65));
      snitchLayer.setOpacity(Math.max(0, (p - 0.5) / 0.5));
    },
    update(dt, elapsed) {
      if (!root.visible) return;
      if (isPlaying) localTime += dt;
      solidLayer.update(localTime);
      glowLayer.update(localTime);
      steamLayer.update(localTime);
      snitchLayer.update(localTime);
      cars.forEach((c) => c.layer.update(localTime));

      updateTrainPosition(localTime + 1.6);

      // Golden Snitch soars in a dramatic looping arc above the castle left spires!
      snitchGroup.position.set(
        -1.38 + Math.sin(localTime * 0.52) * 0.65,
        4.35 + Math.cos(localTime * 0.78) * 0.35,
        0.15 + Math.sin(localTime * 0.4) * 0.25
      );
      snitchGroup.rotation.z = Math.sin(localTime * 4.5) * 0.08 + 0.18;
      root.rotation.y = Math.sin(elapsed * 0.14) * 0.025;
    },
    dispose() {
      solidLayer.dispose();
      glowLayer.dispose();
      steamLayer.dispose();
      snitchLayer.dispose();
      cars.forEach((c) => c.layer.dispose());
    },
  };
}
