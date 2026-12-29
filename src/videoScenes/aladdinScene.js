import * as THREE from 'three';
import {
  createRng,
  createParticleBuffer,
  buildParticleLayer,
  buildParticleBook,
} from './particleBookShared.js';

/**
 * PAGE 5 (`5 / 7`): ALADDIN & THE MAGIC LAMP
 * 1-to-1 procedural 3D particle recreation of sample video 1:
 *  - Antique deep sapphire-navy & gold embossed particle book (opens flat)
 *  - Ornate sculpted golden Genie Lamp resting on a ruby cushion strip
 *  - Flickering sapphire/cyan flame dancing from the curved lamp spout
 *  - Swirling S-curve electric-blue magic smoke flowing upward & wrapping the palace
 *  - Glowing golden Agrabah Palace (fluted onion domes, minarets, arched windows)
 *  - Giant translucent luminous blue Genie emerging on the upper right
 *  - Textured glowing golden Full Moon upper left with gliding flying carpet
 *    silhouette of Aladdin & Jasmine passing gracefully across its face
 */
export function createAladdinStage() {
  const root = new THREE.Group();
  root.name = 'AladdinParticleStage';

  const rng = createRng(1001);

  // 1) Deep navy-charcoal antique ornate particle book matching video 1!
  const book = buildParticleBook({
    seed: 101,
    leatherColor: [0.16, 0.22, 0.44],
    leatherHighlight: [0.30, 0.42, 0.72],
    goldColor: [1.0, 0.84, 0.38],
    pageColor: [0.92, 0.88, 0.78],
    inkColor: [0.28, 0.25, 0.22],
    width: 1.98,
    depth: 2.38,
    pageThick: 0.26,
  });
  root.add(book.group);

  const bookTopY = book.topY;

  function scat(rad = 2.6, yBase = 1.6) {
    const a = rng() * Math.PI * 2;
    const r = 0.6 + rng() * rad;
    return [Math.cos(a) * r, yBase + (rng() - 0.5) * 2.8, Math.sin(a) * r];
  }

  // 2) Ruby silk tassel cushion strip beneath the lamp
  const solidBuf = createParticleBuffer();
  const glowBuf = createParticleBuffer();

  for (let i = 0; i < 420; i++) {
    const u = rng() * 2 - 1;
    const v = rng() * 2 - 1;
    const rx = u * 0.68;
    const rz = v * 0.42;
    const mound = (1 - (u * u * 0.5 + v * v * 0.5)) * 0.11;
    const isTrim = Math.abs(u) > 0.9 || Math.abs(v) > 0.88;
    const [sx, sy, sz] = scat(1.8, 0.6);
    solidBuf.push(
      rx,
      bookTopY + 0.03 + Math.max(0, mound),
      rz,
      isTrim ? 0.96 : 0.62 + rng() * 0.24,
      isTrim ? 0.76 : 0.08 + rng() * 0.06,
      isTrim ? 0.26 : 0.14 + rng() * 0.08,
      isTrim ? 1.55 : 1.45,
      rng(),
      0,
      isTrim ? 4 : 3,
      sx,
      sy,
      sz
    );
  }

  // 3) ORNATE GOLDEN GENIE LAMP (3D Lathe body + S-curve spout + scroll handle + domed lid)
  const lampBaseY = bookTopY + 0.11;

  function addLampGold(x, y, z, shade = 1.0, sz = 1.6, glyph = 4, jewel = false) {
    const [sx, sy, szS] = scat(2.0, 1.0);
    if (jewel) {
      solidBuf.push(x, y, z, 0.98, 0.22, 0.34, sz * 1.15, rng(), 1, 0, sx, sy, szS);
    } else {
      const shimmer = 0.86 + 0.28 * rng();
      solidBuf.push(
        x,
        y,
        z,
        Math.min(1, 0.98 * shade * shimmer),
        Math.min(1, 0.78 * shade * shimmer),
        Math.min(1, 0.24 * shade * shimmer),
        sz,
        rng(),
        shade > 1.08 ? 1 : 0,
        glyph,
        sx,
        sy,
        szS
      );
    }
  }

  // Lamp pedestal & bulbous ribbed body (centered x=0.14)
  const lampX = 0.14;
  const lampProfile = [
    [0.0, 0.0], [0.42, 0.0], [0.48, 0.06], [0.36, 0.12],
    [0.24, 0.20], [0.22, 0.28], [0.42, 0.36], [0.76, 0.50],
    [0.92, 0.66], [0.84, 0.84], [0.58, 0.98], [0.38, 1.05],
    [0.34, 1.12], [0.28, 1.24], [0.16, 1.36], [0.06, 1.46], [0.02, 1.56],
  ];
  const segsY = 48;
  for (let iy = 0; iy < segsY; iy++) {
    const ft = (iy / (segsY - 1)) * (lampProfile.length - 1);
    const i0 = Math.min(lampProfile.length - 2, Math.floor(ft));
    const lt = ft - i0;
    const rad = THREE.MathUtils.lerp(lampProfile[i0][0], lampProfile[i0 + 1][0], lt);
    const py = THREE.MathUtils.lerp(lampProfile[i0][1], lampProfile[i0 + 1][1], lt) * 0.86;
    const ringCount = Math.max(10, Math.round(rad * 68));
    for (let k = 0; k < ringCount; k++) {
      const a = (k / ringCount) * Math.PI * 2;
      // Fluted ribs on the belly
      const rib = py > 0.32 && py < 0.78 ? 1 + 0.055 * Math.cos(a * 14) : 1.0;
      const rr = rad * rib;
      const px = lampX + Math.cos(a) * rr * 1.16; // elongate slightly left-right like iconic Arabic lamp
      const pz = Math.sin(a) * rr * 0.78;
      // Warm rim highlight on front-top facing viewer
      const light = 0.62 + 0.52 * Math.max(0, Math.sin(a) * 0.55 + Math.cos(a - 0.8) * 0.3 + 0.35);
      const isEngraved = Math.abs(Math.sin(py * 28.0 + Math.cos(a * 8.0))) < 0.14;
      const isJewel = Math.abs(py - 0.56) < 0.028 && k % Math.max(6, Math.round(ringCount / 6)) === 0;
      addLampGold(px, lampBaseY + py, pz, isEngraved ? light * 1.24 : light, isJewel ? 2.2 : 1.68, isEngraved ? 5 : 4, isJewel);
    }
  }

  // Sweeping S-curve spout curving left & upward to spout tip (-1.28, lampBaseY + 1.08, 0)
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(lampX - 0.72, lampBaseY + 0.44, 0),
    new THREE.Vector3(lampX - 1.02, lampBaseY + 0.54, 0),
    new THREE.Vector3(lampX - 1.22, lampBaseY + 0.78, 0),
    new THREE.Vector3(lampX - 1.40, lampBaseY + 0.94, 0),
    new THREE.Vector3(lampX - 1.48, lampBaseY + 1.02, 0),
  ]);
  for (let i = 0; i <= 54; i++) {
    const t = i / 54;
    const c = spoutCurve.getPoint(t);
    const tubeR = THREE.MathUtils.lerp(0.24, 0.055, Math.pow(t, 0.72));
    const ringN = Math.max(10, Math.round(tubeR * 72));
    for (let k = 0; k < ringN; k++) {
      const a = (k / ringN) * Math.PI * 2;
      const px = c.x + Math.cos(a) * tubeR * 0.35;
      const py = c.y + Math.sin(a) * tubeR;
      const pz = Math.cos(a) * tubeR * 0.85;
      const light = 0.7 + 0.45 * (Math.sin(a) * 0.5 + 0.5);
      addLampGold(px, py, pz, light, 1.55, 4);
    }
  }
  const spoutTip = spoutCurve.getPoint(1);

  // Ornate sweeping looped handle on the right side
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(lampX + 0.82, lampBaseY + 0.72, 0),
    new THREE.Vector3(lampX + 1.24, lampBaseY + 0.98, 0),
    new THREE.Vector3(lampX + 1.46, lampBaseY + 0.72, 0),
    new THREE.Vector3(lampX + 1.32, lampBaseY + 0.34, 0),
    new THREE.Vector3(lampX + 0.92, lampBaseY + 0.38, 0),
    new THREE.Vector3(lampX + 0.68, lampBaseY + 0.48, 0),
  ]);
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const c = handleCurve.getPoint(t);
    const tubeR = 0.072 + 0.025 * Math.sin(t * Math.PI);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      addLampGold(
        c.x + Math.cos(a) * tubeR * 0.6,
        c.y + Math.sin(a) * tubeR,
        Math.sin(a + 1.2) * tubeR * 0.7,
        0.78 + 0.36 * Math.sin(a),
        1.5,
        4
      );
    }
  }

  // Soft warm golden glow reflection underneath the lamp on the book pages
  for (let i = 0; i < 200; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * 1.15;
    glowBuf.push(
      lampX + Math.cos(a) * r * 1.3,
      lampBaseY + 0.1 + rng() * 0.45,
      Math.sin(a) * r * 0.75,
      1.0,
      0.78,
      0.26,
      2.6 + rng() * 1.8,
      rng(),
      1,
      0
    );
  }

  // 4) FLICKERING SAPPHIRE-CYAN FLAME AT THE SPOUT TIP (separate animated layer!)
  const flameBuf = createParticleBuffer();
  for (let i = 0; i < 420; i++) {
    const t = Math.pow(rng(), 0.75);
    const sway = Math.sin(t * 4.5) * 0.08 * t;
    const spread = (1 - t) * 0.18 + 0.025;
    const fx = spoutTip.x - t * 0.46 + (rng() - 0.5) * spread;
    const fy = spoutTip.y + t * 0.38 + sway + (rng() - 0.5) * spread;
    const fz = (rng() - 0.5) * spread;
    // White-cyan hot core -> electric blue outer lick
    const hot = 1 - t;
    flameBuf.push(
      fx,
      fy,
      fz,
      0.25 + hot * 0.75,
      0.62 + hot * 0.38,
      1.0,
      2.4 + hot * 2.2,
      rng(),
      2,
      0
    );
  }
  const flameLayer = buildParticleLayer(flameBuf, {
    additive: true,
    pointScale: 13.5,
    minSize: 1.5,
    maxSize: 11.0,
    alphaMul: 0.9,
    renderOrder: 14,
    useGlyphs: false,
  });
  root.add(flameLayer.points);

  // 5) SWIRLING MAGIC ELECTRIC-BLUE SMOKE RIBBON (spout -> palace cradle -> Genie torso!)
  const smokeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(spoutTip.x - 0.18, spoutTip.y + 0.16, 0.05),
    new THREE.Vector3(-1.82, 1.85, -0.1),
    new THREE.Vector3(-1.35, 2.28, -0.25),
    new THREE.Vector3(-0.22, 2.18, -0.18),
    new THREE.Vector3(0.95, 2.26, -0.15),
    new THREE.Vector3(1.66, 2.75, -0.12),
    new THREE.Vector3(1.38, 3.38, -0.05),
  ]);
  const smokeCount = 2400;
  for (let i = 0; i < smokeCount; i++) {
    const t = rng();
    const p = smokeCurve.getPoint(t);
    const width = 0.14 + Math.sin(t * Math.PI) * 0.55 + t * 0.25;
    const ang = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.7) * width;
    const sx = p.x + Math.cos(ang) * rad * 0.85;
    const sy = p.y + Math.sin(ang) * rad * 0.58;
    const sz = p.z + (rng() - 0.5) * rad * 0.9;
    const core = Math.max(0, 1 - rad / width);
    const [scx, scy, scz] = scat(2.8, 2.4);
    glowBuf.push(
      sx,
      sy,
      sz,
      0.08 + core * 0.42,
      0.48 + core * 0.44,
      0.98,
      1.6 + core * 2.2 + rng() * 1.1,
      rng(),
      3,
      rng() > 0.65 ? 0 : 1,
      scx,
      scy,
      scz
    );
  }

  // 6) AGRABAH GOLDEN PALACE floating in the swirling blue mist!
  const palY = 2.40;
  const palZ = 0.08;

  function addPalaceGold(x, y, z, glow = 0.95, sz = 1.6) {
    const [sx, sy, szS] = scat(2.6, 2.9);
    const sh = 0.88 + 0.24 * rng();
    solidBuf.push(
      x,
      y,
      z,
      Math.min(1, 0.98 * glow * sh),
      Math.min(1, 0.76 * glow * sh),
      Math.min(1, 0.28 * glow * sh),
      sz,
      rng(),
      glow > 1.05 ? 1 : 0,
      rng() > 0.5 ? 4 : 5,
      sx,
      sy,
      szS
    );
  }

  function addOnionDome(cx, cy, cz, radius, height, density = 1.0) {
    const rings = Math.round(24 * density);
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      // Classic fluted Mughal/Arabic onion dome profile
      const profile = Math.sin(Math.pow(t, 0.72) * Math.PI) * (1 + 0.24 * Math.sin(t * Math.PI * 1.4) * (1 - t));
      const r = Math.max(0.015, radius * profile);
      const y = cy + t * height;
      const n = Math.max(6, Math.round(r * 58 * density));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const flute = 1 + 0.06 * Math.cos(a * 12);
        const lit = 0.65 + 0.52 * (0.4 + 0.6 * Math.sin(a + 0.6));
        addPalaceGold(cx + Math.cos(a) * r * flute, y, cz + Math.sin(a) * r * flute, lit * (t > 0.75 ? 1.15 : 0.95), 1.55);
      }
    }
    // Tall slender finial spire atop dome
    for (let s = 0; s < 14; s++) {
      addPalaceGold(cx, cy + height + (s / 13) * (height * 0.48), cz, 1.18, s < 4 ? 1.9 : 1.4);
    }
  }

  function addMinaret(mx, my, mz, rBase, h) {
    for (let i = 0; i < 36; i++) {
      const t = i / 35;
      const r = rBase * (1 - t * 0.28);
      const y = my + t * h;
      const ring = 12;
      for (let k = 0; k < ring; k++) {
        const a = (k / ring) * Math.PI * 2;
        addPalaceGold(mx + Math.cos(a) * r, y, mz + Math.sin(a) * r, 0.72 + 0.35 * Math.sin(a), 1.42);
      }
      // Balcony ring near top
      if (Math.abs(t - 0.76) < 0.03) {
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          addPalaceGold(mx + Math.cos(a) * (r * 1.6), y, mz + Math.sin(a) * (r * 1.6), 1.1, 1.55);
        }
      }
    }
    addOnionDome(mx, my + h, mz, rBase * 1.15, h * 0.28, 0.55);
  }

  // Palace terraced foundation & glowing arched gallery wall
  for (let i = 0; i < 65; i++) {
    const x = -1.16 + (i / 64) * 2.32;
    const hWall = Math.abs(x) < 0.48 ? 0.58 : Math.abs(x) < 0.9 ? 0.46 : 0.34;
    for (let j = 0; j < 18; j++) {
      const y = palY + (j / 17) * hWall;
      const arch = Math.sin((x + 1.2) * 14.5);
      const isWindow = j >= 3 && j <= 10 && arch > 0.36;
      const frontZ = palZ + 0.24;
      if (isWindow) {
        // Warm luminous golden palace window!
        const [sx, sy, szS] = scat(2.4, 2.8);
        glowBuf.push(x, y, frontZ + 0.02, 1.0, 0.88, 0.42, 2.2, rng(), 1, 0, sx, sy, szS);
      } else {
        addPalaceGold(x, y, frontZ, 0.68 + (j / 17) * 0.36, 1.48);
        addPalaceGold(x, y, palZ - 0.22, 0.58, 1.38);
      }
    }
  }
  // Golden palace upper parapet deck & colonnades
  for (let x = -1.18; x <= 1.18; x += 0.06) {
    addPalaceGold(x, palY + (Math.abs(x) < 0.48 ? 0.60 : 0.47), palZ + 0.25, 1.05, 1.55);
  }

  // Grand central golden onion dome + flanking twin domes + corner cupolas
  addOnionDome(0.0, palY + 0.58, palZ, 0.36, 0.62, 1.2);
  addOnionDome(-0.56, palY + 0.46, palZ + 0.05, 0.21, 0.42, 0.9);
  addOnionDome(0.56, palY + 0.46, palZ + 0.05, 0.21, 0.42, 0.9);
  addOnionDome(-0.92, palY + 0.34, palZ + 0.06, 0.14, 0.28, 0.7);
  addOnionDome(0.92, palY + 0.34, palZ + 0.06, 0.14, 0.28, 0.7);

  // Slender tall minarets framing the palace
  addMinaret(-1.12, palY + 0.1, palZ - 0.04, 0.075, 0.96);
  addMinaret(-0.78, palY + 0.1, palZ - 0.12, 0.068, 1.08);
  addMinaret(0.78, palY + 0.1, palZ - 0.12, 0.068, 1.08);
  addMinaret(1.12, palY + 0.1, palZ - 0.04, 0.075, 0.96);

  // 7) GIANT TRANSLUCENT BLUE GENIE rising gracefully on the upper right!
  const genieX = 1.08;
  const genieY = 4.28;
  const genieZ = -0.35;

  function addGeniePt(x, y, z, bright = 0.85, sz = 1.9, isAdditive = false) {
    const [sx, sy, szS] = scat(3.0, 4.1);
    const r = Math.min(1, 0.08 + bright * 0.42);
    const g = Math.min(1, 0.46 + bright * 0.46);
    const b = Math.min(1, 0.96 + bright * 0.04);
    const target = isAdditive ? glowBuf : solidBuf;
    target.push(x, y, z, r, g, b, sz, rng(), isAdditive ? 3 : 1, isAdditive ? 0 : 3, sx, sy, szS);
  }

  // Sculpted genie profile head (facing left toward moon & palace) — DENSE luminous volume!
  for (let i = 0; i < 4200; i++) {
    const u = rng() * Math.PI * 2;
    const v = Math.acos(2 * rng() - 1);
    const fill = rng() < 0.38 ? Math.pow(rng(), 0.45) : 1.0; // dense inner glow fill!
    let rx = Math.sin(v) * Math.cos(u) * 0.58 * fill;
    let ry = Math.cos(v) * 0.72 * fill;
    let rz = Math.sin(v) * Math.sin(u) * 0.54 * fill;

    // Gentle elongated smiling chin & prominent friendly nose pointing left
    if (ry < -0.25) {
      rx *= 0.86;
      if (rx < -0.1) rx -= 0.12 * (-ry);
    }
    if (rx < -0.22 && ry > -0.15 && ry < 0.25 && Math.abs(rz) < 0.28) {
      rx -= 0.16 * Math.cos((ry - 0.05) * 6.0);
    }
    const moonLit = Math.max(0.25, -rx * 1.4 + ry * 0.35 + 0.45);
    const isSmile = rx < -0.16 && ry > -0.34 && ry < -0.19 && Math.abs(rz) < 0.30;
    const isEye = rx < -0.16 && ry > 0.11 && ry < 0.25 && Math.abs(rz - 0.18) < 0.12;

    if (isEye) {
      glowBuf.push(genieX + rx - 0.04, genieY + ry, genieZ + rz + 0.10, 0.96, 1.0, 1.0, 2.8, rng(), 1, 0);
    } else if (isSmile) {
      glowBuf.push(genieX + rx - 0.03, genieY + ry, genieZ + rz, 0.92, 0.98, 1.0, 2.4, rng(), 1, 0);
    } else {
      addGeniePt(
        genieX + rx,
        genieY + ry,
        genieZ + rz,
        0.48 + moonLit * 0.62,
        1.85 + rng() * 0.8,
        rng() > 0.68
      );
    }
  }

  // Iconic genie topknot ponytail sweeping up & backward
  const knotCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(genieX + 0.16, genieY + 0.72, genieZ),
    new THREE.Vector3(genieX + 0.36, genieY + 1.05, genieZ),
    new THREE.Vector3(genieX + 0.62, genieY + 1.18, genieZ),
    new THREE.Vector3(genieX + 0.84, genieY + 0.88, genieZ),
  ]);
  for (let i = 0; i < 360; i++) {
    const t = rng();
    const p = knotCurve.getPoint(t);
    const w = 0.06 + Math.sin(t * Math.PI) * 0.11;
    // Gold tie band near base
    if (t < 0.12) {
      addLampGold(p.x + (rng() - 0.5) * 0.14, p.y + (rng() - 0.5) * 0.08, p.z + (rng() - 0.5) * 0.14, 1.1, 1.7, 0);
    } else {
      addGeniePt(p.x + (rng() - 0.5) * w, p.y + (rng() - 0.5) * w, p.z + (rng() - 0.5) * w, 0.72 + (1 - t) * 0.35, 1.8, true);
    }
  }

  // Broad muscular genie shoulders & torso tapering smoothly into the swirling blue smoke!
  for (let i = 0; i < 2000; i++) {
    const t = rng(); // 0 = neck, 1 = lower waist merging into smoke
    const y = genieY - 0.62 - t * 1.48;
    const wX = THREE.MathUtils.lerp(0.82, 0.34, Math.pow(t, 1.15)) + Math.sin(t * Math.PI) * 0.16;
    const wZ = THREE.MathUtils.lerp(0.46, 0.28, t);
    const a = rng() * Math.PI * 2;
    const r = 0.72 + 0.28 * rng();
    const px = genieX + 0.18 + Math.cos(a) * wX * r;
    const pz = genieZ + Math.sin(a) * wZ * r;
    const lit = Math.max(0, -Math.cos(a) * 0.7 + 0.35) * (1 - t * 0.4);
    addGeniePt(px, y, pz, 0.26 + lit * 0.68, 1.8 + (1 - t) * 0.9, t > 0.45 || rng() > 0.4);
  }

  // Pointed genie ear + golden earring loop
  for (let i = 0; i < 90; i++) {
    const t = i / 89;
    addGeniePt(genieX + 0.52 + t * 0.18, genieY - 0.04 + t * 0.24, genieZ + 0.12, 0.95, 1.65, true);
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    addLampGold(genieX + 0.56 + Math.cos(a) * 0.08, genieY - 0.22 + Math.sin(a) * 0.08, genieZ + 0.12, 1.15, 1.6, 0);
  }

  // 8) GLOWING GOLDEN FULL MOON upper left — crisp dense filled disc!
  const moonX = -1.08;
  const moonY = 4.22;
  const moonZ = -0.62;
  const moonR = 1.0;

  for (let i = 0; i < 4600; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * moonR;
    const mx = moonX + Math.cos(a) * r;
    const my = moonY + Math.sin(a) * r;
    const zDome = Math.sqrt(Math.max(0, moonR * moonR - r * r)) * 0.12;
    const crater = Math.sin(mx * 9.5) * Math.cos(my * 8.2) * 0.10 + Math.sin(mx * 21.0 + my * 17.0) * 0.05;
    const rim = Math.max(0, 1 - r / moonR);
    const val = Math.min(1, 0.78 + rim * 0.22 + crater);
    const [sx, sy, szS] = scat(3.0, 4.1);
    solidBuf.push(
      mx,
      my,
      moonZ + zDome,
      Math.min(1, val * 1.08),
      Math.min(1, val * 0.92),
      Math.min(1, val * 0.46),
      2.1 + rng() * 1.1,
      rng(),
      1,
      0,
      sx,
      sy,
      szS
    );
  }
  // Tight warm golden edge glow halo (no wide messy scatter!)
  for (let i = 0; i < 320; i++) {
    const a = rng() * Math.PI * 2;
    const r = moonR * (0.96 + rng() * 0.14);
    glowBuf.push(
      moonX + Math.cos(a) * r,
      moonY + Math.sin(a) * r,
      moonZ - 0.06,
      0.98,
      0.80,
      0.38,
      2.8 + rng() * 1.6,
      rng(),
      3,
      0
    );
  }

  // 9) FLYING CARPET SILHOUETTE (Aladdin & Jasmine gliding across the golden moon!)
  const carpetGroup = new THREE.Group();
  carpetGroup.position.set(moonX, moonY + 0.08, moonZ + 0.26);
  const carpetBuf = createParticleBuffer();

  // Flowing curved magic carpet base
  for (let i = 0; i < 340; i++) {
    const u = rng() * 2 - 1;
    const v = rng() * 2 - 1;
    const cx = u * 0.52;
    const cy = Math.sin(u * 3.1) * 0.045 - 0.14 + v * 0.045;
    carpetBuf.push(cx, cy, (rng() - 0.5) * 0.08, 0.06, 0.04, 0.02, 2.2, rng(), 0, 0);
    // Tiny golden tassels on corners
    if (Math.abs(u) > 0.9 && rng() > 0.5) {
      carpetBuf.push(cx + (u > 0 ? 0.05 : -0.05), cy - 0.04, 0.02, 0.98, 0.82, 0.34, 1.8, rng(), 2, 0);
    }
  }
  // Aladdin silhouette (left figure leaning affectionately)
  for (let i = 0; i < 190; i++) {
    const t = rng();
    const ang = rng() * Math.PI * 2;
    if (t < 0.32) {
      // Head + fez hat silhouette
      const rad = Math.sqrt(rng()) * 0.085;
      carpetBuf.push(-0.18 + Math.cos(ang) * rad, 0.18 + Math.sin(ang) * rad, 0.02, 0.05, 0.03, 0.02, 2.2, rng(), 0, 0);
    } else {
      // Seated torso & billowing trousers
      const by = -0.1 + (rng() * 0.24);
      const bx = -0.19 + (rng() - 0.5) * (0.14 + (0.14 - by) * 0.45);
      carpetBuf.push(bx, by, 0.02, 0.05, 0.03, 0.02, 2.3, rng(), 0, 0);
    }
  }
  // Jasmine silhouette (right figure with iconic high ponytail)
  for (let i = 0; i < 210; i++) {
    const t = rng();
    const ang = rng() * Math.PI * 2;
    if (t < 0.28) {
      const rad = Math.sqrt(rng()) * 0.08;
      carpetBuf.push(0.14 + Math.cos(ang) * rad, 0.16 + Math.sin(ang) * rad, 0.02, 0.05, 0.03, 0.02, 2.2, rng(), 0, 0);
    } else if (t < 0.44) {
      // Flowing ponytail silhouette
      const pt = (t - 0.28) / 0.16;
      carpetBuf.push(0.20 + pt * 0.18, 0.18 - pt * 0.16 + Math.sin(pt * 5) * 0.03, 0.02, 0.05, 0.03, 0.02, 2.1, rng(), 0, 0);
    } else {
      const by = -0.11 + rng() * 0.23;
      const bx = 0.15 + (rng() - 0.5) * (0.12 + (0.12 - by) * 0.48);
      carpetBuf.push(bx, by, 0.02, 0.05, 0.03, 0.02, 2.3, rng(), 0, 0);
    }
  }
  const carpetLayer = buildParticleLayer(carpetBuf, {
    additive: false,
    pointScale: 24.5,
    minSize: 3.0,
    maxSize: 13.0,
    alphaMul: 0.99,
    renderOrder: 15,
    useGlyphs: false,
  });
  carpetGroup.add(carpetLayer.points);
  root.add(carpetGroup);

  // 10) Ambient shimmering blue & golden stars swirling around the entire scene
  for (let i = 0; i < 650; i++) {
    const x = (rng() - 0.5) * 7.2;
    const y = 0.9 + rng() * 5.2;
    const z = -1.8 + rng() * 2.6;
    const isGold = rng() > 0.48;
    glowBuf.push(
      x,
      y,
      z,
      isGold ? 1.0 : 0.42,
      isGold ? 0.85 : 0.78,
      isGold ? 0.36 : 1.0,
      1.3 + rng() * 2.2,
      rng(),
      1,
      0
    );
  }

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
    maxSize: 14.0,
    alphaMul: 0.72,
    renderOrder: 12,
    scatterSwirl: 1.4,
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
      // Smooth sequence matching sample video:
      // 0.00..0.32 -> book particles gather closed
      // 0.28..0.60 -> antique book hinges open flat
      // 0.42..1.00 -> magic lamp, smoke, palace, genie, moon & carpet rise!
      const bookAsm = Math.min(1, p / 0.36);
      const bookOpen = Math.max(0, Math.min(1, (p - 0.22) / 0.34));
      const worldAsm = Math.max(0, Math.min(1, (p - 0.36) / 0.64));

      book.setState({ assemble: bookAsm, open: bookOpen, opacity: p > 0.01 ? 1 : 0 });
      solidLayer.setAssemble(worldAsm);
      solidLayer.setOpacity(Math.min(1, worldAsm * 1.4));
      glowLayer.setAssemble(worldAsm);
      glowLayer.setOpacity(Math.min(1, worldAsm * 1.2));
      flameLayer.setAssemble(worldAsm);
      flameLayer.setOpacity(Math.max(0, (worldAsm - 0.2) / 0.8));
      carpetLayer.setAssemble(worldAsm);
      carpetLayer.setOpacity(Math.max(0, (worldAsm - 0.35) / 0.65));
    },
    update(dt, elapsed) {
      if (!root.visible) return;
      if (isPlaying) localTime += dt;
      book.update(localTime);
      solidLayer.update(localTime);
      glowLayer.update(localTime);
      flameLayer.update(localTime);
      carpetLayer.update(localTime);

      // Flying carpet glides gently across the golden moon face!
      carpetGroup.position.x = moonX + Math.sin(localTime * 0.48) * 0.34;
      carpetGroup.position.y = moonY + 0.08 + Math.sin(localTime * 1.15) * 0.08;
      carpetGroup.rotation.z = Math.sin(localTime * 0.85) * 0.045;
      // Subtle atmospheric breath on the whole floating diorama
      root.rotation.y = Math.sin(elapsed * 0.16) * 0.03;
    },
    dispose() {
      book.dispose();
      solidLayer.dispose();
      glowLayer.dispose();
      flameLayer.dispose();
      carpetLayer.dispose();
    },
  };
}
