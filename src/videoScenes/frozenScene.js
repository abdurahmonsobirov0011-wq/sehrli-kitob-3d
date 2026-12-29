import * as THREE from 'three';
import {
  createRng,
  createParticleBuffer,
  buildAsciiLetterLayer,
} from './particleBookShared.js';

/**
 * PAGE 8 (`8 / 10`): FROZEN ICE PALACE & AURORA BOREALIS (Pure Crisp ASCII Letters!)
 * 1-to-1 procedural recreation of sample video 4 (@kodakku.ascii):
 *  Exact assembly sequence:
 *   1. Swirling giant luminous 6-pointed snowflake crest (pure ASCII letters)
 *   2. Deep sapphire-blue ornate book with silver-gold snowflake medallion
 *   3. Book hinges open flat revealing dense crisp written ASCII pages
 *   4. Elsa appears left + sweeping cyan crystalline ice staircase/ribbon
 *   5. Snowy pine forest + emerald-green Aurora Borealis shimmering across sky
 *   6. Tall faceted Ice Palace crystallizes up (indigo/violet/cyan facets,
 *      warm rose-pink doorway glow, snowflake emblem, parting double gates!)
 */
export function createFrozenStage() {
  const root = new THREE.Group();
  root.name = 'FrozenAsciiStage';

  const rng = createRng(4004);

  function scat(rad = 2.8, yBase = 2.0) {
    const a = rng() * Math.PI * 2;
    const r = 0.7 + rng() * rad;
    return [Math.cos(a) * r, yBase + (rng() - 0.5) * 3.0, Math.sin(a) * r];
  }

  // 1) INTRO GIANT 6-POINTED SNOWFLAKE CREST (fades smoothly into closed book!)
  const crestBuf = createParticleBuffer();
  for (let arm = 0; arm < 6; arm++) {
    const a = (arm / 6) * Math.PI * 2;
    const len = 1.95;
    for (let s = 0; s < 62; s++) {
      const t = s / 61;
      const r = t * len;
      const x = Math.cos(a) * r;
      const y = 2.55 + Math.sin(a) * r;
      const isTip = t > 0.72;
      crestBuf.push(
        x, y, (rng() - 0.5) * 0.08,
        isTip ? 0.96 : 0.48 + t * 0.42,
        isTip ? 0.98 : 0.80 + t * 0.18,
        1.0,
        2.15, rng(), 1, 6 + Math.floor(rng() * 8),
        x * 1.4, y, 0.2
      );
      // Chevron side branches
      if (t > 0.28 && t < 0.86 && s % 6 === 0) {
        [-1, 1].forEach((side) => {
          const ba = a + side * 0.95;
          const bLen = (1 - Math.abs(t - 0.55)) * 0.56;
          for (let k = 1; k <= 12; k++) {
            const bt = k / 12;
            const bx = x + Math.cos(ba) * bLen * bt;
            const by = y + Math.sin(ba) * bLen * bt;
            crestBuf.push(
              bx, by, (rng() - 0.5) * 0.06,
              bt > 0.7 ? 1.0 : 0.62,
              bt > 0.7 ? 0.90 : 0.86,
              bt > 0.7 ? 0.66 : 1.0,
              1.95, rng(), 1, 4 + Math.floor(rng() * 8),
              bx * 1.35, by, 0.15
            );
          }
        });
      }
    }
  }
  const crestLayer = buildAsciiLetterLayer(crestBuf, {
    additive: true,
    pointScale: 24.0,
    minSize: 5.5,
    maxSize: 16.0,
    alphaMul: 0.98,
    renderOrder: 18,
  });
  root.add(crestLayer.points);

  // 2) SAPPHIRE-BLUE ASCII BOOK WITH SILVER-GOLD SNOWFLAKE MEDALLION
  const bookGroup = new THREE.Group();
  const bookW = 2.02;
  const bookD = 2.28;
  const coverThick = 0.07;
  const pageThick = 0.22;

  function addBlueCover(buf, isFront) {
    const nx = 28;
    const nz = 32;
    for (let i = 0; i <= nx; i++) {
      const u = i / nx;
      for (let j = 0; j <= nz; j++) {
        const v = j / nz;
        const x = 0.03 + u * (bookW - 0.03);
        const z = (v - 0.5) * bookD;
        const border = Math.min(u, 1 - u, v, 1 - v);
        const isTrim = border < 0.05 || (border > 0.08 && border < 0.10);
        const sh = 0.82 + 0.34 * rng();
        const [sx, sy, sz] = scat(2.0, 0.5);
        buf.push(
          x, isFront ? coverThick * 0.5 : -coverThick * 0.5, z,
          isTrim ? 0.78 * sh : 0.14 * sh,
          isTrim ? 0.86 * sh : 0.28 * sh,
          isTrim ? 0.96 * sh : 0.62 * sh,
          isTrim ? 1.85 : 1.72,
          rng(), 0,
          isTrim ? 14 : 6 + Math.floor(rng() * 7),
          sx, sy, sz
        );
      }
    }
    if (isFront) {
      const cx = bookW * 0.52;
      const cz = 0;
      const medR = 0.66;
      const y = coverThick * 0.5 + 0.02;
      [medR, medR * 0.84, medR * 0.32].forEach((r, ri) => {
        const cnt = ri === 2 ? 28 : 68;
        for (let k = 0; k < cnt; k++) {
          const a = (k / cnt) * Math.PI * 2;
          buf.push(
            cx + Math.cos(a) * r, y, cz + Math.sin(a) * r,
            ri === 1 ? 0.96 : 0.66,
            ri === 1 ? 0.84 : 0.88,
            ri === 1 ? 0.52 : 1.0,
            1.88, rng(), 1, 13
          );
        }
      });
      for (let arm = 0; arm < 6; arm++) {
        const a = (arm / 6) * Math.PI * 2;
        for (let s = 1; s <= 18; s++) {
          const r = (s / 18) * medR * 0.92;
          buf.push(
            cx + Math.cos(a) * r, y + 0.01, cz + Math.sin(a) * r,
            0.94, 0.96, 1.0, 1.9, rng(), 1, 10
          );
        }
      }
    }
  }

  function addWrittenPages(buf, side) {
    const pw = bookW - 0.12;
    const pd = bookD - 0.18;
    const cols = 30;
    const rows = 36;
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const arch = Math.sin(u * Math.PI * 0.92) * 0.13;
      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        const x = (0.03 + u * pw) * side;
        const z = (v - 0.5) * pd;
        const y = pageThick + arch;
        const inMargin = u < 0.09 || u > 0.91 || v < 0.08 || v > 0.92;
        const isLine = !inMargin && Math.sin(v * Math.PI * 24) > 0.12;
        const sh = 0.78 + 0.28 * rng();
        const [sx, sy, sz] = scat(2.0, 0.5);
        buf.push(
          x, y, z,
          (isLine ? 0.52 : 0.80) * sh,
          (isLine ? 0.56 : 0.84) * sh,
          (isLine ? 0.64 : 0.90) * sh,
          1.68, rng(), 0,
          isLine ? 6 + Math.floor(rng() * 7) : 1,
          sx, sy, sz
        );
      }
    }
    // Gilded front page edge lines
    for (let l = 0; l < 5; l++) {
      const ly = (l / 4) * pageThick + 0.02;
      for (let i = 0; i < 28; i++) {
        const u = i / 27;
        buf.push(
          (0.03 + u * pw) * side, ly, pd * 0.5,
          0.74, 0.82, 0.94, 1.55, rng(), 0, 3
        );
      }
    }
  }

  const rightBookBuf = createParticleBuffer();
  addBlueCover(rightBookBuf, false);
  addWrittenPages(rightBookBuf, 1);
  const rightBookLayer = buildAsciiLetterLayer(rightBookBuf, {
    additive: false, pointScale: 31.0, minSize: 7.0, maxSize: 16.0, renderOrder: 6,
  });
  bookGroup.add(rightBookLayer.points);

  const frontHinge = new THREE.Group();
  const closedY = coverThick + pageThick * 1.4;
  frontHinge.position.set(0, closedY, 0);
  const frontBookBuf = createParticleBuffer();
  addBlueCover(frontBookBuf, true);
  const frontBookLayer = buildAsciiLetterLayer(frontBookBuf, {
    additive: false, pointScale: 31.5, minSize: 7.0, maxSize: 16.5, renderOrder: 7,
  });
  frontHinge.add(frontBookLayer.points);
  bookGroup.add(frontHinge);

  const leftPagesBuf = createParticleBuffer();
  addWrittenPages(leftPagesBuf, -1);
  const leftPagesLayer = buildAsciiLetterLayer(leftPagesBuf, {
    additive: false, pointScale: 31.0, minSize: 7.0, maxSize: 16.0, renderOrder: 6,
  });
  bookGroup.add(leftPagesLayer.points);

  bookGroup.rotation.x = 0.09;
  root.add(bookGroup);

  const bookTopY = pageThick + 0.14;

  // 3) ELSA + SWEEPING ICE MAGIC STAIRCASE / RIBBON
  const magicBuf = createParticleBuffer();

  // Elsa silhouette on the left facing right toward the palace
  const ex = -1.34;
  const ez = 0.24;
  // Ice-blue flowing satin gown + translucent cape
  for (let i = 0; i < 650; i++) {
    const t = rng(); // 0 = hem, 1 = shoulders
    const y = bookTopY + t * 1.02;
    const w = THREE.MathUtils.lerp(0.28, 0.08, Math.pow(t, 0.72));
    const a = rng() * Math.PI * 2;
    const px = ex + Math.cos(a) * w * (0.7 + rng() * 0.3);
    const pz = ez + Math.sin(a) * w * 0.65;
    const isCape = Math.cos(a) < -0.25 && t < 0.92;
    magicBuf.push(
      px - (isCape ? (1 - t) * 0.42 : 0),
      y, pz,
      isCape ? 0.66 : 0.44 + t * 0.38,
      isCape ? 0.90 : 0.80 + t * 0.18,
      1.0,
      isCape ? 1.85 : 1.78,
      rng(), isCape ? 2 : 0,
      isCape ? 5 : 8 + Math.floor(rng() * 5),
      px, y - 0.3, pz
    );
  }
  // Head + platinum blonde braid
  for (let i = 0; i < 160; i++) {
    const u = rng() * Math.PI * 2;
    const v = rng() * Math.PI;
    const r = 0.095;
    const hx = ex + Math.sin(v) * Math.cos(u) * r;
    const hy = bookTopY + 1.12 + Math.cos(v) * r;
    const isHair = Math.cos(v) > 0.25 || Math.cos(u) < 0;
    magicBuf.push(
      hx, hy, ez + Math.sin(v) * Math.sin(u) * r,
      isHair ? 0.96 : 0.96,
      isHair ? 0.92 : 0.80,
      isHair ? 0.72 : 0.74,
      1.78, rng(), 0, 10
    );
  }
  // Raised magic hand extending right + sweeping ice staircase curve!
  const stairCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(ex + 0.18, bookTopY + 0.88, ez),
    new THREE.Vector3(-0.72, bookTopY + 0.64, 0.35),
    new THREE.Vector3(0.18, bookTopY + 0.32, 0.48),
    new THREE.Vector3(1.12, bookTopY + 0.38, 0.32),
    new THREE.Vector3(0.95, bookTopY + 0.82, -0.05),
    new THREE.Vector3(0.05, bookTopY + 0.76, -0.10),
  ]);
  for (let i = 0; i < 1100; i++) {
    const t = i / 1099;
    const p = stairCurve.getPoint(t);
    const width = 0.12 + Math.sin(t * Math.PI) * 0.24;
    const ox = (rng() - 0.5) * width;
    const oy = (rng() - 0.5) * width * 0.55;
    const oz = (rng() - 0.5) * width * 0.7;
    const foam = rng() > 0.62;
    magicBuf.push(
      p.x + ox, p.y + oy, p.z + oz,
      foam ? 0.92 : 0.22 + t * 0.32,
      foam ? 0.98 : 0.72 + t * 0.22,
      1.0,
      foam ? 2.0 : 1.75,
      t, 2,
      foam ? 14 : 6 + Math.floor(rng() * 6),
      p.x - 0.4, p.y - 0.4, p.z
    );
  }
  const magicLayer = buildAsciiLetterLayer(magicBuf, {
    additive: true, pointScale: 30.0, minSize: 6.5, maxSize: 16.5, renderOrder: 12,
  });
  root.add(magicLayer.points);

  // 4) EMERALD-GREEN AURORA BOREALIS + SNOWY PINE FOREST
  const auroraBuf = createParticleBuffer();
  // Shimmering vivid emerald-teal Aurora curtain arching across the upper sky
  for (let col = 0; col < 120; col++) {
    const u = col / 119;
    const ax = -3.0 + u * 6.0;
    const baseY = 4.15 + Math.sin(u * Math.PI * 1.45 - 0.5) * 0.58;
    const az = -1.35 - Math.cos(u * Math.PI * 2) * 0.3;
    const ribbonH = 0.72 + Math.sin(u * 6.0) * 0.25;
    for (let row = 0; row < 16; row++) {
      const v = row / 15;
      const ay = baseY + v * ribbonH;
      const fade = (1 - v * 0.78) * Math.sin(u * Math.PI);
      const isCyanEdge = v < 0.28;
      auroraBuf.push(
        ax, ay, az,
        isCyanEdge ? 0.28 * fade : 0.16 * fade,
        (isCyanEdge ? 1.0 : 0.96) * fade,
        (isCyanEdge ? 0.92 : 0.52) * fade,
        2.6, u * 3.0 + v, 3,
        v < 0.45 ? 14 : 10
      );
    }
  }
  // Twinkling winter stars
  for (let i = 0; i < 240; i++) {
    auroraBuf.push(
      (rng() - 0.5) * 7.2, 2.2 + rng() * 3.6, -1.6 - rng() * 0.8,
      0.82, 0.92, 1.0, 1.5 + rng() * 1.2, rng(), 1, 5
    );
  }
  const auroraLayer = buildAsciiLetterLayer(auroraBuf, {
    additive: true, pointScale: 32.0, minSize: 6.5, maxSize: 18.0, alphaMul: 1.0, renderOrder: 5,
  });
  root.add(auroraLayer.points);

  // Snowy evergreen pine trees along the back corners
  const pineBuf = createParticleBuffer();
  function addPine(px, pz, h) {
    for (let i = 0; i < 65; i++) {
      const t = rng();
      const spread = (1 - t) * h * 0.34;
      const a = rng() * Math.PI * 2;
      const isSnow = rng() > 0.55;
      pineBuf.push(
        px + Math.cos(a) * spread * rng(),
        bookTopY + t * h,
        pz + Math.sin(a) * spread * rng(),
        isSnow ? 0.72 : 0.12,
        isSnow ? 0.88 : 0.34,
        isSnow ? 0.98 : 0.46,
        1.75, rng(), 0, isSnow ? 13 : 9
      );
    }
  }
  [-1.78, -1.48, -1.18, 1.18, 1.48, 1.78].forEach((px, idx) => {
    addPine(px, -0.68 - (idx % 2) * 0.25, 0.85 + rng() * 0.48);
  });
  const pineLayer = buildAsciiLetterLayer(pineBuf, {
    additive: false, pointScale: 21.0, minSize: 4.5, maxSize: 13.0, renderOrder: 8,
  });
  root.add(pineLayer.points);

  // 5) TOWERING FACETED CRYSTAL ICE PALACE (violet/lavender outer + cyan ribs + pink doorway glow + snowflake crest!)
  const palaceBuf = createParticleBuffer();
  const palBaseY = bookTopY + 0.36;
  const palZ = -0.32;

  function addCrystalSpire(cx, baseY, cz, rBase, h, tint = 0.0) {
    const facets = 6;
    const rings = Math.round(h * 16);
    for (let iy = 0; iy <= rings; iy++) {
      const t = iy / rings;
      const rr = rBase * (1 - Math.pow(t, 0.88));
      const y = baseY + t * h;
      const segs = Math.max(facets, Math.round(rr * 38));
      for (let k = 0; k < segs; k++) {
        const a = (k / segs) * Math.PI * 2;
        const facetRidge = Math.abs(Math.sin(a * facets * 0.5)) < 0.14;
        const px = cx + Math.cos(a) * rr;
        const pz = cz + Math.sin(a) * rr * 0.62;
        // Harmonious Frozen crystal palette: violet-indigo outer facets -> cyan-white glowing edges!
        let cr, cg, cb;
        if (facetRidge || t > 0.86) {
          cr = 0.78; cg = 0.96; cb = 1.0;
        } else {
          cr = 0.50 + tint * 0.28 + (1 - t) * 0.16;
          cg = 0.58 + (1 - tint) * 0.28 + t * 0.18;
          cb = 0.96;
        }
        palaceBuf.push(
          px, y, pz,
          Math.min(1, cr), Math.min(1, cg), Math.min(1, cb),
          facetRidge ? 1.95 : 1.72,
          rng(), facetRidge ? 1 : 0,
          facetRidge ? 14 : 6 + Math.floor(rng() * 7),
          px, baseY - 0.5, pz
        );
      }
    }
  }

  // Soaring symmetrical gothic ice palace spire crown!
  addCrystalSpire(0.0, palBaseY, palZ, 0.58, 3.85, 0.15); // central towering cathedral spire
  addCrystalSpire(-0.62, palBaseY, palZ + 0.05, 0.34, 2.75, 0.55); // violet-tinted left flank
  addCrystalSpire(0.62, palBaseY, palZ + 0.05, 0.34, 2.75, 0.55);  // violet-tinted right flank
  addCrystalSpire(-1.05, palBaseY, palZ + 0.10, 0.24, 1.95, 0.28);
  addCrystalSpire(1.05, palBaseY, palZ + 0.10, 0.24, 1.95, 0.28);
  addCrystalSpire(-0.34, palBaseY, palZ + 0.18, 0.18, 2.25, 0.05);
  addCrystalSpire(0.34, palBaseY, palZ + 0.18, 0.18, 2.25, 0.05);

  // Soft warm rose-pink inner crystal sanctuary doorway glow!
  for (let i = 0; i < 360; i++) {
    const t = rng();
    const ang = (rng() - 0.5) * Math.PI;
    const rad = Math.sqrt(rng()) * 0.34;
    const dx = Math.sin(ang) * rad;
    const dy = palBaseY + 0.05 + t * 1.12;
    const pinkGlow = 1 - t * 0.35;
    palaceBuf.push(
      dx, dy, palZ + 0.28,
      1.0 * pinkGlow,
      0.56 * pinkGlow,
      0.78,
      2.0, rng(), 1, 12,
      dx, palBaseY, palZ
    );
  }

  // Iconic luminous white-cyan snowflake crest centered above the palace gates!
  const emblemY = palBaseY + 1.65;
  for (let arm = 0; arm < 6; arm++) {
    const a = (arm / 6) * Math.PI * 2;
    for (let s = 1; s <= 12; s++) {
      const r = (s / 12) * 0.34;
      palaceBuf.push(
        Math.cos(a) * r, emblemY + Math.sin(a) * r, palZ + 0.44,
        0.92, 0.98, 1.0, 2.05, rng(), 1, 14,
        0, emblemY, palZ
      );
    }
  }

  // Falling gentle ice snow flurries in ASCII characters
  for (let i = 0; i < 160; i++) {
    palaceBuf.push(
      (rng() - 0.5) * 5.8,
      bookTopY + rng() * 4.5,
      -0.8 + rng() * 1.6,
      0.76, 0.92, 1.0, 1.55, rng(), 3, 5
    );
  }

  const palaceLayer = buildAsciiLetterLayer(palaceBuf, {
    additive: false, pointScale: 31.0, minSize: 7.0, maxSize: 16.5, renderOrder: 10,
  });
  root.add(palaceLayer.points);
  root.position.y = 0.36;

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

      // Exact sequential video assembly!
      // 0.00..0.24: giant rotating snowflake crest
      const crestIn = Math.min(1, p / 0.14);
      const crestOut = 1 - Math.max(0, Math.min(1, (p - 0.18) / 0.14));
      crestLayer.setAssemble(crestIn);
      crestLayer.setOpacity(crestIn * crestOut);

      // 0.18..0.40: sapphire book appears closed & opens flat
      const bookAsm = Math.max(0, Math.min(1, (p - 0.18) / 0.18));
      const bookOpen = Math.max(0, Math.min(1, (p - 0.34) / 0.22));
      const easeOpen = bookOpen < 0.5 ? 2 * bookOpen * bookOpen : 1 - Math.pow(-2 * bookOpen + 2, 2) / 2;
      frontHinge.rotation.z = Math.PI * easeOpen;
      frontHinge.position.y = THREE.MathUtils.lerp(closedY, coverThick * 0.5, easeOpen);
      bookGroup.position.x = THREE.MathUtils.lerp(-bookW * 0.5, 0, easeOpen);
      rightBookLayer.setAssemble(bookAsm);
      rightBookLayer.setOpacity(bookAsm);
      frontBookLayer.setAssemble(bookAsm);
      frontBookLayer.setOpacity(bookAsm * (1 - Math.max(0, easeOpen - 0.55) * 0.4));
      leftPagesLayer.setAssemble(bookAsm);
      leftPagesLayer.setOpacity(bookAsm * Math.max(0, (easeOpen - 0.14) / 0.35));

      // 0.46..0.72: Elsa + sweeping ice magic staircase
      const magicAsm = Math.max(0, Math.min(1, (p - 0.46) / 0.26));
      magicLayer.setAssemble(magicAsm);
      magicLayer.setOpacity(magicAsm);

      // 0.58..0.82: Pine forest + Aurora Borealis
      const aurAsm = Math.max(0, Math.min(1, (p - 0.58) / 0.24));
      auroraLayer.setAssemble(aurAsm);
      auroraLayer.setOpacity(aurAsm);
      pineLayer.setAssemble(aurAsm);
      pineLayer.setOpacity(aurAsm);

      // 0.68..1.00: Faceted Crystal Ice Palace rises!
      const palAsm = Math.max(0, Math.min(1, (p - 0.68) / 0.32));
      palaceLayer.setAssemble(palAsm);
      palaceLayer.setOpacity(palAsm);
    },
    update(dt, elapsed) {
      if (!root.visible) return;
      if (isPlaying) localTime += dt;
      crestLayer.update(localTime);
      crestLayer.points.rotation.z = localTime * 0.35;
      rightBookLayer.update(localTime);
      frontBookLayer.update(localTime);
      leftPagesLayer.update(localTime);
      magicLayer.update(localTime);
      auroraLayer.update(localTime);
      pineLayer.update(localTime);
      palaceLayer.update(localTime);
      root.rotation.y = Math.sin(elapsed * 0.14) * 0.028;
    },
    dispose() {
      crestLayer.dispose();
      rightBookLayer.dispose();
      frontBookLayer.dispose();
      leftPagesLayer.dispose();
      magicLayer.dispose();
      auroraLayer.dispose();
      pineLayer.dispose();
      palaceLayer.dispose();
    },
  };
}
