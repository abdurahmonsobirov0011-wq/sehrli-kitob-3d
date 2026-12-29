import * as THREE from 'three';

/**
 * PAGE 9 (`9 / 10`): SNOWY CITY WINDOW & FLUFFY CAT (PURE CRISP ASCII!)
 * 1-to-1 procedural recreation of sample video 5 (@kodakku.ascii):
 *  - Rendered as razor-sharp monospace ASCII characters on a live CanvasTexture
 *    floating cleanly in 3D space (orbitable with subtle depth glow!)
 *  - Exact sequential assembly matching the video:
 *     1. Glowing golden-white letter beacon sparkles in darkness
 *     2. Arched twilight city portal expands revealing snowy skyscrapers,
 *        tall lit spire with pulsing red beacon, colorful glowing windows,
 *        snowy perspective avenue (red taillights left, white-gold headlights right)
 *     3. Warm bronze/umber wooden arched window frame & snowy ledge appears
 *     4. Adorable fluffy white-silver cat walks gracefully from left edge to
 *        center of the windowsill, sits down facing out, tail swaying gently!
 */
export function createSnowyWindowStage() {
  const root = new THREE.Group();
  root.name = 'SnowyWindowAsciiStage';

  const cols = 82;
  const rows = 96;
  const cellW = 10;
  const cellH = 11;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const planeH = 4.65;
  const planeW = planeH * (canvas.width / canvas.height);
  const geo = new THREE.PlaneGeometry(planeW, planeH);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 2.38, 0);
  root.add(mesh);

  // Subtle glowing warm window back rim
  const backLight = new THREE.PointLight('#ffdca8', 0, 5.0, 1.5);
  backLight.position.set(0, 2.2, 1.2);
  root.add(backLight);

  // Pre-seed deterministic buildings, windows, stars & snowflakes
  let seed = 5505;
  const rng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const ASCII_RAMP = ' .:-=+*#%@';
  const CODE_GLYPHS = 'abcdefghmnorstuvxyz0123456789+*#%@';

  // Generate city skyline columns across cols
  const buildings = [];
  let cx = 6;
  while (cx < cols - 6) {
    const bw = 3 + Math.floor(rng() * 6);
    const distFromCenter = Math.abs(cx + bw * 0.5 - cols * 0.44) / (cols * 0.5);
    const bh = 16 + Math.floor((0.45 + rng() * 0.55) * (18 + (1 - distFromCenter) * 14));
    const wins = [];
    for (let wy = 2; wy < bh - 2; wy += 2) {
      for (let wx = 1; wx < bw - 1; wx += 1) {
        if (rng() > 0.34) {
          const palette = ['#ffd47a', '#fff1c2', '#70cfff', '#ff9ab8', '#ffa94d'];
          wins.push({
            wx: cx + wx,
            wy,
            col: palette[Math.floor(rng() * palette.length)],
            ph: rng() * Math.PI * 2,
          });
        }
      }
    }
    buildings.push({ x0: cx, x1: Math.min(cols - 6, cx + bw), h: bh, tone: 0.4 + rng() * 0.4, wins });
    cx += bw + (rng() > 0.72 ? 1 : 0);
  }

  // Stars & falling snowflakes
  const stars = Array.from({ length: 65 }, () => ({
    x: 8 + rng() * (cols - 16),
    y: 4 + rng() * 44,
    ph: rng() * Math.PI * 2,
    big: rng() > 0.85,
  }));
  const snow = Array.from({ length: 120 }, () => ({
    x: 6 + rng() * (cols - 12),
    y: 2 + rng() * (rows - 16),
    spd: 2.2 + rng() * 4.5,
    ph: rng() * Math.PI * 2,
  }));

  function insideArchWindow(col, row) {
    const nx = (col - cols * 0.5) / (cols * 0.39);
    const sillRow = rows - 12;
    if (row > sillRow) return { inside: false, frame: false, sill: row <= sillRow + 5 && Math.abs(nx) < 1.18 };
    const archCenterY = 35;
    if (row < archCenterY) {
      const ny = (archCenterY - row) / 31;
      const d = Math.sqrt(nx * nx + ny * ny);
      return {
        inside: d < 0.94,
        frame: d >= 0.94 && d < 1.14,
        sill: false,
        archDist: d,
      };
    }
    const ax = Math.abs(nx);
    return {
      inside: ax < 0.94,
      frame: ax >= 0.94 && ax < 1.14,
      sill: false,
      archDist: ax,
    };
  }

  let reveal = 0;
  let localTime = 0;
  let isPlaying = true;
  let lastDraw = -1;

  function drawFrame(t, rev) {
    ctx.fillStyle = '#010205';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.font = 'bold 11px "Consolas", "Courier New", monospace';
    ctx.textBaseline = 'top';

    // Assembly phases matching video 5!
    const beaconP = Math.min(1, rev / 0.22);
    const portalRadius = Math.max(0.0, Math.min(1.5, (rev - 0.14) / 0.38) * 1.45);
    const frameP = Math.max(0, Math.min(1, (rev - 0.40) / 0.24));
    const catProgress = Math.max(0, Math.min(1, (rev - 0.56) / 0.34));

    const horizonY = 62;
    const spireX = Math.floor(cols * 0.41);
    const spireTopY = 26;

    // 1) Initial glowing golden beacon before window opens!
    if (rev < 0.35) {
      const fade = 1 - Math.max(0, (rev - 0.18) / 0.17);
      for (let r = 28; r < 52; r++) {
        for (let c = 30; c < 52; c++) {
          const d = Math.hypot((c - 41) * 0.9, r - 40);
          if (d < 8.5 * beaconP) {
            const k = Math.max(0, 1 - d / 9);
            const ch = ASCII_RAMP[Math.min(9, Math.floor(k * 9))];
            ctx.fillStyle = `rgba(255, ${190 + Math.floor(k * 65)}, ${80 + Math.floor(k * 120)}, ${fade * k})`;
            ctx.fillText(ch, c * cellW, r * cellH);
          }
        }
      }
    }

    // 2) Arched snowy twilight city skyline + avenue + wooden window frame
    const sillRow = rows - 12;
    const catX = -4 + (cols * 0.52 + 4) * (catProgress < 0.85 ? catProgress / 0.85 : 1);
    const isCatSeated = catProgress >= 0.85;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const w = insideArchWindow(c, r);

        // Reveal clip circle expanding out from city spire!
        const portalDist = Math.hypot((c - spireX) / (cols * 0.48), (r - 44) / 48);
        const showScene = w.inside && portalDist < portalRadius;

        if (w.frame && frameP > 0.01) {
          // Warm textured golden-umber carved wooden arched window frame!
          const woodGrain = 0.72 + 0.28 * Math.sin(r * 0.65 + c * 0.35);
          const innerRim = Math.max(0, 1 - Math.abs(w.archDist - 0.94) / 0.12);
          const cr = Math.min(255, Math.floor((118 + innerRim * 115) * woodGrain * frameP));
          const cg = Math.min(255, Math.floor((76 + innerRim * 84) * woodGrain * frameP));
          const cb = Math.min(255, Math.floor((42 + innerRim * 42) * woodGrain * frameP));
          ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
          const ch = innerRim > 0.55 ? '#' : CODE_GLYPHS[(c * 3 + r * 7) % CODE_GLYPHS.length];
          ctx.fillText(ch, c * cellW, r * cellH);
          continue;
        }

        if (w.sill && frameP > 0.01) {
          // Snowy ledge top row + warm wooden apron below
          const isSnowTop = r === sillRow + 1 || r === sillRow + 2;
          ctx.fillStyle = isSnowTop
            ? `rgba(218, 228, 245, ${frameP})`
            : `rgba(${Math.floor(110 * frameP)}, ${Math.floor(72 * frameP)}, ${Math.floor(48 * frameP)}, ${frameP})`;
          ctx.fillText(isSnowTop ? '=' : '#', c * cellW, r * cellH);
          continue;
        }

        if (!showScene) continue;

        // Sky gradient (deep midnight navy -> soft dusty blue horizon!)
        if (r < horizonY) {
          const sy = r / horizonY;
          const sr = Math.floor(20 + sy * 62);
          const sg = Math.floor(34 + sy * 74);
          const sb = Math.floor(82 + sy * 108);
          ctx.fillStyle = `rgb(${sr},${sg},${sb})`;
          ctx.fillText((c + r) % 3 === 0 ? ':' : '.', c * cellW, r * cellH);

          // Tall central illuminated spire with glowing red star beacon!
          if (Math.abs(c - spireX) <= 1 && r >= spireTopY + 1 && r < horizonY) {
            const spW = Math.floor((r - spireTopY) / 14);
            if (Math.abs(c - spireX) <= spW) {
              ctx.fillStyle = '#d8e4ff';
              ctx.fillText('#', c * cellW, r * cellH);
            }
          }
          if (Math.abs(c - spireX) <= 1 && Math.abs(r - spireTopY) <= 1) {
            const pulse = 0.7 + 0.3 * Math.sin(t * 4.5);
            ctx.fillStyle = `rgba(255, ${Math.floor(68 * pulse)}, ${Math.floor(54 * pulse)}, 1)`;
            ctx.fillText('@', c * cellW, r * cellH);
          }
        } else {
          // Perspective snowy avenue leading straight to the spire!
          const roadT = (r - horizonY) / (sillRow - horizonY);
          const roadCenter = spireX + (c - spireX) * 0.08;
          const dx = c - roadCenter;
          const halfW = 3 + roadT * 24;
          if (Math.abs(dx) < halfW) {
            // Left lane warm RED taillights, right lane crisp WHITE-GOLD headlights!
            const inCarBand = (r % 3 === 0) && Math.abs(dx) > halfW * 0.22 && Math.abs(dx) < halfW * 0.85;
            if (inCarBand && dx < 0) {
              ctx.fillStyle = Math.sin(t * 3 + r) > -0.2 ? '#ff5442' : '#ff9268';
              ctx.fillText('*', c * cellW, r * cellH);
            } else if (inCarBand && dx > 0) {
              ctx.fillStyle = '#fff1be';
              ctx.fillText('*', c * cellW, r * cellH);
            } else {
              // Soft snowy road reflections
              const lit = Math.max(0, 1 - Math.abs(dx) / halfW);
              const rv = Math.floor(65 + lit * 95);
              ctx.fillStyle = `rgb(${Math.floor(rv * 0.92)}, ${Math.floor(rv * 0.95)}, ${Math.min(255, Math.floor(rv * 1.15))})`;
              ctx.fillText(lit > 0.55 ? '=' : '-', c * cellW, r * cellH);
            }
          } else {
            // Sidewalk snowy rooftops & warm amber streetlights
            ctx.fillStyle = '#2d3a5c';
            ctx.fillText(':', c * cellW, r * cellH);
          }
        }
      }
    }

    // Draw crisp city skyscrapers & colorful twinkling windows!
    if (portalRadius > 0.15) {
      for (const b of buildings) {
        const bTop = horizonY - b.h;
        for (let r = Math.max(8, bTop); r < horizonY; r++) {
          for (let c = b.x0; c < b.x1; c++) {
            const w = insideArchWindow(c, r);
            if (!w.inside) continue;
            const pd = Math.hypot((c - spireX) / (cols * 0.48), (r - 44) / 48);
            if (pd > portalRadius) continue;
            const br = Math.floor(24 + b.tone * 28);
            const bg = Math.floor(28 + b.tone * 36);
            const bb = Math.floor(54 + b.tone * 58);
            ctx.fillStyle = `rgb(${br},${bg},${bb})`;
            ctx.fillText('a', c * cellW, r * cellH);
          }
        }
        for (const win of b.wins) {
          const r = horizonY - win.wy;
          const c = win.wx;
          const w = insideArchWindow(c, r);
          if (!w.inside) continue;
          const pd = Math.hypot((c - spireX) / (cols * 0.48), (r - 44) / 48);
          if (pd > portalRadius) continue;
          const twinkle = 0.72 + 0.28 * Math.sin(t * 2.2 + win.ph);
          if (twinkle > 0.55) {
            ctx.fillStyle = win.col;
            ctx.fillText('#', c * cellW, r * cellH);
          }
        }
      }

      // Twinkling stars
      for (const st of stars) {
        const r = Math.floor(st.y);
        const c = Math.floor(st.x);
        if (!insideArchWindow(c, r).inside) continue;
        const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + st.ph);
        if (tw > 0.35) {
          ctx.fillStyle = st.big ? '#fff9d6' : '#cfe3ff';
          ctx.fillText(st.big && tw > 0.72 ? '*' : '+', c * cellW, r * cellH);
        }
      }

      // Gently drifting ASCII snowflakes across the night window
      for (const fl of snow) {
        const fy = (fl.y + t * fl.spd) % (sillRow - 4);
        const fx = fl.x + Math.sin(t * 1.4 + fl.ph) * 1.8;
        const r = Math.floor(fy);
        const c = Math.floor(fx);
        if (insideArchWindow(c, r).inside) {
          ctx.fillStyle = 'rgba(235, 245, 255, 0.9)';
          ctx.fillText('*', c * cellW, r * cellH);
        }
      }
    }

    // 4) Fluffy white-silver CAT sitting on the snowy windowsill watching the city!
    if (catProgress > 0.02) {
      const catBaseY = sillRow;
      const cxInt = Math.floor(catX);
      const bob = !isCatSeated ? Math.abs(Math.sin(t * 9.0)) * 0.8 : 0;

      const drawCatPt = (dx, dy, shade, ch) => {
        const rx = cxInt + Math.round(dx);
        const ry = catBaseY - Math.round(dy + bob);
        if (rx < 6 || rx >= cols - 6 || ry < 10 || ry >= rows - 2) return;
        const v = Math.min(255, Math.floor(175 + shade * 80));
        ctx.fillStyle = `rgb(${v}, ${Math.min(255, Math.floor(v * 0.98))}, ${Math.min(255, Math.floor(v * 1.04))})`;
        ctx.fillText(ch, rx * cellW, ry * cellH);
      };

      // Body
      for (let dy = 0; dy <= 10; dy++) {
        const hw = dy < 3 ? 4.4 : dy < 7 ? 3.8 : 2.8;
        for (let dx = -hw; dx <= hw; dx += 0.85) {
          const rim = Math.abs(dx) > hw - 1.1 || dy > 8 ? 0.95 : 0.48 + (dy / 10) * 0.25;
          drawCatPt(dx, dy, rim, rim > 0.72 ? '@' : 'o');
        }
      }
      // Head
      for (let dy = 11; dy <= 15; dy++) {
        const hw = dy === 15 ? 2.4 : 3.2;
        for (let dx = -hw; dx <= hw; dx += 0.85) {
          const rim = Math.abs(dx) > hw - 1.0 || dy === 15 ? 0.98 : 0.52;
          drawCatPt(dx, dy, rim, rim > 0.72 ? '@' : '#');
        }
      }
      // Alert pointed ears!
      drawCatPt(-2.4, 16, 0.95, 'A');
      drawCatPt(-2.0, 17, 1.0, '^');
      drawCatPt(2.2, 16, 0.95, 'A');
      drawCatPt(2.0, 17, 1.0, '^');

      // Swaying fluffy curled tail on the right!
      const sway = Math.sin(t * 2.1) * 1.1;
      for (let k = 0; k < 12; k++) {
        const tt = k / 11;
        drawCatPt(3.8 + tt * 5.2, 0.8 + Math.sin(tt * Math.PI * 0.7) * 1.8 + tt * sway, 0.92, k > 8 ? '@' : '*');
      }
    }

    tex.needsUpdate = true;
  }

  drawFrame(0, 1);

  return {
    group: root,
    setPlaying(v) {
      isPlaying = Boolean(v);
    },
    setReveal(progress) {
      reveal = Math.max(0, Math.min(1, progress));
      root.visible = reveal > 0.005;
      mat.opacity = Math.min(1, reveal * 2.0);
      backLight.intensity = reveal * 2.6;
      drawFrame(localTime, reveal);
    },
    update(dt, elapsed) {
      if (!root.visible) return;
      if (isPlaying) localTime += dt;
      // Redraw ASCII canvas smoothly at ~25 FPS for authentic crisp retro motion!
      if (Math.abs(localTime - lastDraw) > 0.04) {
        lastDraw = localTime;
        drawFrame(localTime, reveal);
      }
      root.rotation.y = Math.sin(elapsed * 0.14) * 0.025;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}
