import * as THREE from 'three';

/**
 * PAGE 10 (`10 / 10`): CRASHING OCEAN WAVE (PURE LIVE ASCII CHARACTER GRID!)
 * 1-to-1 procedural recreation of sample video 6 (@kodakku.ascii):
 *  - High-contrast crisp monospace ASCII character ocean wave floating cleanly
 *    in deep black space with harmonious sea-glass colors:
 *      #08142b deep navy trough -> #114070 royal cobalt -> #1c7aa2 cerulean
 *      -> #38b8c2 backlit translucent turquoise -> #8cf0ea luminous cyan lip
 *      -> #e9fbfd / #ffffff blazing pearl-white breaking foam & airborne spray!
 *  - Continuous hypnotic looping curl, crest, refraction shimmer & spray burst!
 */
export function createOceanWaveStage() {
  const root = new THREE.Group();
  root.name = 'OceanWaveAsciiStage';

  const cols = 104;
  const rows = 68;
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

  const planeW = 6.2;
  const planeH = planeW * (canvas.height / canvas.width);
  const geo = new THREE.PlaneGeometry(planeW, planeH, 16, 10);
  // Subtle concave cinema curve for extra 3D ocean grandeur
  const posAttr = geo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    posAttr.setZ(i, (x * x) * 0.045);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 2.35, 0);
  root.add(mesh);

  const ASCII_RAMP = ' .:-=+*o#%@';

  function lerpColor(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
    return [
      Math.floor(c1[0] + (c2[0] - c1[0]) * k),
      Math.floor(c1[1] + (c2[1] - c1[1]) * k),
      Math.floor(c1[2] + (c2[2] - c1[2]) * k),
    ];
  }

  // Exact harmonious @kodakku.ascii wave color ramp!
  const cAbyss = [8, 22, 48];
  const cNavy = [16, 56, 102];
  const cCobalt = [28, 104, 146];
  const cTeal = [48, 164, 178];
  const cAqua = [118, 228, 222];
  const cFoam = [235, 250, 255];

  let reveal = 0;
  let localTime = 0;
  let isPlaying = true;
  let lastDraw = -1;

  // Deterministic spray droplets bursting forward off the curling crest
  const sprays = Array.from({ length: 110 }, (_, i) => ({
    ox: (i * 0.37) % 1,
    oy: ((i * 0.71) % 1),
    spd: 0.7 + ((i * 19) % 10) * 0.14,
    ph: i * 0.43,
  }));

  function drawWave(t, rev) {
    ctx.fillStyle = '#010308';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.font = 'bold 11px "Consolas", "Courier New", monospace';
    ctx.textBaseline = 'top';

    const scanReveal = Math.max(0, Math.min(1, rev * 1.15));
    const phase = t * 0.9;
    const swellShift = Math.sin(phase * 0.55) * 6.0;

    for (let r = 0; r < rows; r++) {
      const v = r / (rows - 1); // 0 = top sky, 1 = deep ocean foreground
      // Smooth wave scan-in assembly matching the video!
      if (1 - v > scanReveal * 1.08) continue;

      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1);

        // Sculpt the iconic curling barrel wave profile (higher on right, curling left-to-right!)
        const crestCenter = 0.64 + Math.sin(phase * 0.45) * 0.06;
        const barrelDist = (u - crestCenter);
        const mainWave =
          0.62 -
          0.36 * Math.exp(-Math.pow((u - 0.58) / 0.34, 2)) +
          0.08 * Math.sin(u * 11.0 - phase * 1.4) +
          0.03 * Math.cos(u * 23.0 + phase * 2.1);

        // Inner curling dark hollow tunnel on the right side of the wave!
        const tunnelX = (u - (0.68 + swellShift * 0.008)) / 0.19;
        const tunnelY = (v - 0.48) / 0.19;
        const tunnelDist = Math.hypot(tunnelX, tunnelY);
        const inTunnel = tunnelDist < 1.0 && v > 0.36;

        // Curling overhanging foam lip arcing over the tunnel!
        const lipArc =
          Math.exp(-Math.pow(u - (0.56 + Math.sin(phase * 0.6) * 0.04), 2) / 0.075) *
          Math.exp(-Math.pow(v - (0.28 + 0.08 * Math.cos(u * 9 - phase)), 2) / 0.012);

        if (v < mainWave && lipArc < 0.18) {
          // Dark misty horizon sky band right behind crest
          if (v > mainWave - 0.12) {
            const haze = 1 - (mainWave - v) / 0.12;
            ctx.fillStyle = `rgba(18, 42, 68, ${haze * 0.55})`;
            ctx.fillText('.', c * cellW, r * cellH);
          }
          continue;
        }

        // Compute dynamic water surface ripples & backlit translucency!
        const depth = Math.max(0, Math.min(1, (v - mainWave) / (1 - mainWave)));
        const ripple =
          0.5 +
          0.28 * Math.sin(u * 30.0 - phase * 2.4 + v * 14.0) +
          0.22 * Math.cos(v * 38.0 + u * 12.0 + phase * 1.7);

        // Sunlit translucent sea-glass glow directly through the thin upper curling wall!
        const backlit =
          Math.exp(-Math.pow((u - 0.54) / 0.24, 2)) *
          Math.exp(-Math.pow((v - 0.42) / 0.16, 2));

        // White rolling seafoam crest across the wave ridge & crashing foreground
        const ridgeFoam =
          Math.exp(-Math.pow((v - mainWave) / 0.042, 2)) * (0.65 + 0.5 * ripple) +
          lipArc * 1.25 +
          (v > 0.72 && ripple > 0.80 ? (v - 0.68) * 1.25 : 0);

        // Horizontal crisp @kodakku.ascii motion streaks
        let rgb;
        let luma;
        if (ridgeFoam > 0.68) {
          rgb = lerpColor(cAqua, cFoam, Math.min(1, (ridgeFoam - 0.68) / 0.48));
          luma = 0.86 + Math.min(0.14, ridgeFoam * 0.14);
        } else if (inTunnel) {
          rgb = lerpColor(cAbyss, cCobalt, Math.max(0, tunnelDist * 0.75 + ripple * 0.22));
          luma = 0.22 + tunnelDist * 0.35;
        } else if (backlit > 0.22) {
          rgb = lerpColor(cTeal, cAqua, Math.min(1, backlit * 1.15 + ripple * 0.22));
          luma = 0.55 + backlit * 0.35;
        } else if (depth < 0.38) {
          rgb = lerpColor(cCobalt, cTeal, (1 - depth / 0.38) * 0.75 + ripple * 0.25);
          luma = 0.42 + ripple * 0.26;
        } else {
          rgb = lerpColor([14, 38, 78], [26, 86, 138], (1 - depth) * 0.85 + ripple * 0.32);
          luma = 0.38 + ripple * 0.32;
        }

        const charIdx = Math.max(1, Math.min(ASCII_RAMP.length - 1, Math.floor(luma * (ASCII_RAMP.length - 1))));
        const ch = ridgeFoam > 0.85 ? '@' : ASCII_RAMP[charIdx];

        // Subtle vignette edge fade matching the sample video cinema frame!
        const edgeX = Math.min(u, 1 - u) / 0.08;
        const edgeY = Math.min(v, 1 - v) / 0.10;
        const vig = Math.max(0.15, Math.min(1, edgeX, edgeY));

        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${vig})`;
        ctx.fillText(ch, c * cellW, r * cellH);
      }
    }

    // Crashing airborne white-cyan seafoam spray droplets flying up & right!
    if (scanReveal > 0.55) {
      const sprayVis = (scanReveal - 0.55) / 0.45;
      for (const sp of sprays) {
        const life = (t * sp.spd * 0.48 + sp.ph) % 1;
        const sx = 0.34 + sp.ox * 0.56 + life * 0.12;
        const sy = 0.30 - Math.sin(life * Math.PI) * (0.18 + sp.oy * 0.16);
        const c = Math.floor(sx * cols);
        const r = Math.floor(sy * rows);
        if (c >= 2 && c < cols - 2 && r >= 2 && r < rows - 2) {
          const alpha = Math.sin(life * Math.PI) * sprayVis;
          ctx.fillStyle = sp.oy > 0.5
            ? `rgba(232, 252, 255, ${alpha})`
            : `rgba(116, 226, 232, ${alpha * 0.9})`;
          ctx.fillText(alpha > 0.55 ? '#' : '*', c * cellW, r * cellH);
        }
      }
    }

    tex.needsUpdate = true;
  }

  drawWave(0, 1);

  return {
    group: root,
    setPlaying(v) {
      isPlaying = Boolean(v);
    },
    setReveal(progress) {
      reveal = Math.max(0, Math.min(1, progress));
      root.visible = reveal > 0.005;
      mat.opacity = Math.min(1, reveal * 1.8);
      drawWave(localTime, reveal);
    },
    update(dt, elapsed) {
      if (!root.visible) return;
      if (isPlaying) localTime += dt;
      if (Math.abs(localTime - lastDraw) > 0.036) {
        lastDraw = localTime;
        drawWave(localTime, reveal);
      }
      root.rotation.y = Math.sin(elapsed * 0.18) * 0.028;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}
