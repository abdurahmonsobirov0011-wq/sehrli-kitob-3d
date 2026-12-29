import * as THREE from 'three';

/**
 * Deterministic PRNG (Mulberry32) so every particle sculpture builds identically
 * and smoothly on every load with zero flicker or layout drift.
 */
export function createRng(seed = 1337) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Creates a crisp procedural ASCII-inspired micro-glyph texture atlas (8x1 grid)
 * matching the glowing stippled character/dot aesthetic of the sample videos.
 * Keeping cells clean and balanced prevents harsh blocky squares while giving
 * authentic intricate texture when zoomed in.
 */
let cachedGlyphAtlas = null;
export function getGlyphAtlasTexture() {
  if (cachedGlyphAtlas) return cachedGlyphAtlas;
  const cells = 8;
  const cellSize = 64;
  const canvas = document.createElement('canvas');
  canvas.width = cellSize * cells;
  canvas.height = cellSize;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const glyphs = ['', '.', ':', '+', '*', 'o', '#', '@'];
  for (let i = 0; i < cells; i++) {
    const cx = i * cellSize + cellSize / 2;
    const cy = cellSize / 2;

    if (i === 0) {
      // Pure luminous soft circle dot
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 28);
      g.addColorStop(0.0, 'rgba(255,255,255,1)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.88)');
      g.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.fill();
    } else if (i === 1) {
      // Crisp bright micro bead with subtle halo
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 26);
      g.addColorStop(0.0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.7, 'rgba(255,255,255,0.28)');
      g.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(i * cellSize, 0, cellSize, cellSize);
    } else {
      // Bold luminous core + crisp glowing glyph so every particle shines brightly
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30);
      g.addColorStop(0.0, 'rgba(255,255,255,0.92)');
      g.addColorStop(0.42, 'rgba(255,255,255,0.68)');
      g.addColorStop(0.78, 'rgba(255,255,255,0.22)');
      g.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 50px "Courier New", monospace';
      ctx.fillText(glyphs[i], cx, cy + 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  cachedGlyphAtlas = tex;
  return tex;
}

/**
 * PURE, RAZOR-SHARP 16-glyph ASCII letter/symbol atlas (no blurry halo dots!).
 * Used by Pages 8–10 so every single element looks authentically built out of
 * crisp, colorful monospace letters & symbols just like @kodakku.ascii videos!
 */
export const ASCII_CHARS_16 = ['.', ':', '-', '=', '+', '*', 'i', 'c', 'o', 's', 'a', 'e', 'n', 'x', '#', '@'];
let cachedPureAsciiAtlas = null;
export function getPureAsciiAtlasTexture() {
  if (cachedPureAsciiAtlas) return cachedPureAsciiAtlas;
  const cells = 16;
  const cellSize = 64;
  const canvas = document.createElement('canvas');
  canvas.width = cellSize * cells;
  canvas.height = cellSize;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px "Consolas", "Courier New", monospace';

  for (let i = 0; i < cells; i++) {
    const cx = i * cellSize + cellSize / 2;
    const cy = cellSize / 2 + 2;
    ctx.fillText(ASCII_CHARS_16[i], cx, cy);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  cachedPureAsciiAtlas = tex;
  return tex;
}

/**
 * High-clarity 3D ASCII letter particle layer using the pure 16-glyph letter atlas
 * (ZERO blurry circle blobs — crisp readable letters & exact harmonious colors!).
 */
export function buildAsciiLetterLayer(buf, {
  additive = false,
  pointScale = 24.0,
  minSize = 4.5,
  maxSize = 18.0,
  alphaMul = 1.0,
  renderOrder = 10,
  depthWrite = false,
  scatterSwirl = 0.0,
} = {}) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('aScatter', new THREE.Float32BufferAttribute(buf.scatter, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(buf.col, 3));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(buf.size, 1));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(buf.phase, 1));
  geo.setAttribute('aType', new THREE.Float32BufferAttribute(buf.type, 1));
  geo.setAttribute('aGlyph', new THREE.Float32BufferAttribute(buf.glyph, 1));

  const atlas = getPureAsciiAtlasTexture();

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uAssemble: { value: 1 },
      uOpacity: { value: 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      uPointScale: { value: pointScale },
      uMinSize: { value: minSize },
      uMaxSize: { value: maxSize },
      uAlphaMul: { value: alphaMul },
      uAtlas: { value: atlas },
      uScatterSwirl: { value: scatterSwirl },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aScatter;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aType;
      attribute float aGlyph;

      uniform float uTime;
      uniform float uAssemble;
      uniform float uPixelRatio;
      uniform float uPointScale;
      uniform float uMinSize;
      uniform float uMaxSize;
      uniform float uScatterSwirl;

      varying vec3 vColor;
      varying float vAlpha;
      varying float vGlyph;

      void main() {
        float e = clamp(uAssemble, 0.0, 1.0);
        float smoothE = e * e * (3.0 - 2.0 * e);
        vec3 p = mix(aScatter, position, smoothE);

        if (uScatterSwirl > 0.001 && smoothE < 0.999) {
          float ang = (1.0 - smoothE) * uScatterSwirl;
          float ca = cos(ang);
          float sa = sin(ang);
          p.xz = mat2(ca, -sa, sa, ca) * p.xz;
        }

        float twinkle = 1.0;
        float alphaVar = 1.0;
        float glyphShift = 0.0;
        if (aType > 0.5 && aType < 1.5) {
          // Twinkling stars, crystal glints, windows
          twinkle = 0.80 + 0.36 * sin(uTime * (2.4 + fract(aPhase) * 2.6) + aPhase * 6.2831);
          alphaVar = 0.72 + 0.28 * sin(uTime * (2.0 + fract(aPhase) * 2.0) + aPhase * 4.2);
          if (sin(uTime * 3.0 + aPhase * 12.0) > 0.78) glyphShift = 1.0;
        } else if (aType >= 1.5 && aType < 2.5) {
          // Shimmering magic swirl / ice sparkles
          p.y += sin(uTime * 3.4 + aPhase * 6.2831) * 0.022 * smoothE;
          p.x += cos(uTime * 2.6 + aPhase * 5.3) * 0.014 * smoothE;
          twinkle = 0.9 + 0.28 * sin(uTime * 4.5 + aPhase * 6.2831);
        } else if (aType >= 2.5) {
          // Aurora ripple / gently drifting snowflakes
          p.y += sin(uTime * 1.4 + aPhase * 6.2831) * 0.04 * smoothE;
          p.x += cos(uTime * 1.0 + aPhase * 4.1) * 0.025 * smoothE;
          alphaVar = 0.78 + 0.22 * sin(uTime * 1.8 + aPhase * 5.2);
        }

        vColor = aColor * twinkle;
        vAlpha = alphaVar * clamp(uAssemble * 1.4, 0.0, 1.0);
        vGlyph = mod(aGlyph + glyphShift, 16.0);

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(2.0, -mvPos.z);
        gl_PointSize = clamp(aSize * uPointScale * uPixelRatio / dist, uMinSize, uMaxSize);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform float uOpacity;
      uniform float uAlphaMul;

      varying vec3 vColor;
      varying float vAlpha;
      varying float vGlyph;

      void main() {
        float cell = floor(clamp(vGlyph, 0.0, 15.99));
        vec2 uv = vec2((gl_PointCoord.x + cell) / 16.0, gl_PointCoord.y);
        float shape = texture2D(uAtlas, uv).a;
        float a = shape * vAlpha * uOpacity * uAlphaMul;
        if (a < 0.08) discard;
        gl_FragColor = vec4(vColor, a);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.renderOrder = renderOrder;
  points.frustumCulled = false;

  return {
    points,
    geo,
    mat,
    update(time) {
      mat.uniforms.uTime.value = time;
    },
    setAssemble(v) {
      mat.uniforms.uAssemble.value = Math.max(0, Math.min(1, v));
    },
    setOpacity(v) {
      mat.uniforms.uOpacity.value = Math.max(0, Math.min(1, v));
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Helper to accumulate structured particle arrays cleanly.
 */
export function createParticleBuffer() {
  return {
    pos: [],
    scatter: [],
    col: [],
    size: [],
    phase: [],
    type: [],
    glyph: [],
    push(x, y, z, r, g, b, sz = 1.0, phase = 0, type = 0, glyph = 0, sx = 0, sy = 0, szScat = 0) {
      this.pos.push(x, y, z);
      this.scatter.push(sx, sy, szScat);
      this.col.push(r, g, b);
      this.size.push(sz);
      this.phase.push(phase);
      this.type.push(type);
      this.glyph.push(glyph);
    },
    get count() {
      return this.size.length;
    },
  };
}

/**
 * Builds a high-performance custom GLSL THREE.Points layer from a particle buffer.
 * Supports:
 *  - uAssemble (0..1): organic cosmic convergence from scatter positions
 *  - uOpacity (0..1): smooth fade in/out
 *  - uTime: shimmering, twinkling, drifting motion depending on aType:
 *      0 = solid sculpture dot (tiny micro-breath)
 *      1 = twinkling light/window/star
 *      2 = glowing flame/spark/magic flicker
 *      3 = gentle floating mist/smoke bob
 */
export function buildParticleLayer(buf, {
  additive = false,
  pointScale = 14.5,
  minSize = 1.2,
  maxSize = 14.0,
  alphaMul = 0.95,
  renderOrder = 10,
  depthWrite = false,
  useGlyphs = true,
  scatterSwirl = 0.0,
} = {}) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('aScatter', new THREE.Float32BufferAttribute(buf.scatter, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(buf.col, 3));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(buf.size, 1));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(buf.phase, 1));
  geo.setAttribute('aType', new THREE.Float32BufferAttribute(buf.type, 1));
  geo.setAttribute('aGlyph', new THREE.Float32BufferAttribute(buf.glyph, 1));

  const atlas = getGlyphAtlasTexture();

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uAssemble: { value: 1 },
      uOpacity: { value: 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      uPointScale: { value: pointScale },
      uMinSize: { value: minSize },
      uMaxSize: { value: maxSize },
      uAlphaMul: { value: alphaMul },
      uAtlas: { value: atlas },
      uUseGlyphs: { value: useGlyphs ? 1.0 : 0.0 },
      uScatterSwirl: { value: scatterSwirl },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aScatter;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aType;
      attribute float aGlyph;

      uniform float uTime;
      uniform float uAssemble;
      uniform float uPixelRatio;
      uniform float uPointScale;
      uniform float uMinSize;
      uniform float uMaxSize;
      uniform float uScatterSwirl;

      varying vec3 vColor;
      varying float vAlpha;
      varying float vGlyph;

      void main() {
        float e = clamp(uAssemble, 0.0, 1.0);
        float smoothE = e * e * (3.0 - 2.0 * e);
        vec3 p = mix(aScatter, position, smoothE);

        // Optional spiral swirl during convergence
        if (uScatterSwirl > 0.001 && smoothE < 0.999) {
          float ang = (1.0 - smoothE) * uScatterSwirl;
          float ca = cos(ang);
          float sa = sin(ang);
          p.xz = mat2(ca, -sa, sa, ca) * p.xz;
        }

        float twinkle = 1.0;
        float alphaVar = 1.0;
        if (aType > 0.5 && aType < 1.5) {
          // Twinkling stars, windows, palace lights
          twinkle = 0.72 + 0.42 * sin(uTime * (2.1 + fract(aPhase) * 2.4) + aPhase * 6.2831);
          alphaVar = 0.68 + 0.32 * sin(uTime * (1.8 + fract(aPhase) * 1.9) + aPhase * 4.2);
        } else if (aType >= 1.5 && aType < 2.5) {
          // Dancing magic flame / sparks / glow
          p.y += sin(uTime * 5.2 + aPhase * 6.2831) * 0.018 * smoothE;
          p.x += cos(uTime * 4.1 + aPhase * 5.1) * 0.012 * smoothE;
          twinkle = 0.85 + 0.38 * sin(uTime * 6.5 + aPhase * 6.2831);
          alphaVar = 0.78 + 0.22 * sin(uTime * 4.8 + aPhase * 3.7);
        } else if (aType >= 2.5) {
          // Soft billowing smoke / steam / cosmic dust
          p.y += sin(uTime * 1.6 + aPhase * 6.2831) * 0.028 * smoothE;
          p.x += cos(uTime * 1.15 + aPhase * 4.7) * 0.022 * smoothE;
          twinkle = 0.88 + 0.22 * sin(uTime * 1.9 + aPhase * 6.2831);
          alphaVar = 0.72 + 0.28 * sin(uTime * 1.4 + aPhase * 3.9);
        }

        vColor = aColor * twinkle;
        vAlpha = alphaVar;
        vGlyph = aGlyph;

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(1.8, -mvPos.z);
        gl_PointSize = clamp(aSize * uPointScale * uPixelRatio / dist, uMinSize, uMaxSize);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform float uOpacity;
      uniform float uAlphaMul;
      uniform float uUseGlyphs;

      varying vec3 vColor;
      varying float vAlpha;
      varying float vGlyph;

      void main() {
        float shape;
        if (uUseGlyphs > 0.5) {
          float cell = floor(clamp(vGlyph, 0.0, 7.99));
          vec2 uv = vec2((gl_PointCoord.x + cell) / 8.0, gl_PointCoord.y);
          shape = texture2D(uAtlas, uv).a;
        } else {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          shape = smoothstep(0.5, 0.06, d);
        }
        float a = shape * vAlpha * uOpacity * uAlphaMul;
        if (a < 0.02) discard;
        gl_FragColor = vec4(vColor, a);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.renderOrder = renderOrder;
  points.frustumCulled = false;

  return {
    points,
    geo,
    mat,
    update(time) {
      mat.uniforms.uTime.value = time;
    },
    setAssemble(v) {
      mat.uniforms.uAssemble.value = Math.max(0, Math.min(1, v));
    },
    setOpacity(v) {
      mat.uniforms.uOpacity.value = Math.max(0, Math.min(1, v));
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Builds the iconic glowing 3D particle antique book seen in both the Aladdin
 * and Little Prince sample videos:
 *  - Dark navy/charcoal (Aladdin) or aged dark-umber (Little Prince) leather covers
 *  - Circular golden compass/starburst medallion embossed on the front cover
 *  - Thick gilded page blocks and dense luminous calligraphic open pages
 *  - Smooth hinged opening from closed -> flat open (0..1)
 */
export function buildParticleBook({
  seed = 42,
  leatherColor = [0.09, 0.14, 0.28],
  leatherHighlight = [0.22, 0.30, 0.48],
  goldColor = [0.95, 0.76, 0.32],
  pageColor = [0.84, 0.79, 0.67],
  inkColor = [0.24, 0.20, 0.16],
  width = 1.92, // half-book width (open span = 2 * width = 3.84)
  depth = 2.48,
  pageThick = 0.24,
  coverThick = 0.07,
} = {}) {
  const rng = createRng(seed);
  const group = new THREE.Group();
  group.name = 'ParticleEnchantedBook';

  function jitterScatter(rad = 2.4) {
    const a = rng() * Math.PI * 2;
    const r = 0.8 + rng() * rad;
    return [Math.cos(a) * r, 0.5 + (rng() - 0.3) * 2.2, Math.sin(a) * r];
  }

  // Shared helper for a leather cover half (x: 0..width)
  function addCoverPoints(buf, isFront) {
    // Leather board surface (top + bottom + edges)
    const nx = 34;
    const nz = 42;
    for (let i = 0; i <= nx; i++) {
      const u = i / nx;
      for (let j = 0; j <= nz; j++) {
        const v = j / nz;
        const x = 0.03 + u * (width - 0.03);
        const z = (v - 0.5) * depth;

        // Subtle pebbled leather grain noise
        const pebble = 0.82 + 0.36 * rng();
        const borderDist = Math.min(u, 1 - u, v, 1 - v);
        const isGoldBorder = borderDist < 0.045 || (borderDist > 0.07 && borderDist < 0.088);
        const isCorner = (u < 0.14 || u > 0.86) && (v < 0.12 || v > 0.88);

        let r, g, b, sz = 1.5, glyph = 2 + Math.floor(rng() * 5);
        if (isGoldBorder || isCorner) {
          r = goldColor[0] * pebble;
          g = goldColor[1] * pebble;
          b = goldColor[2] * pebble;
          sz = 1.85;
          glyph = rng() > 0.4 ? 4 : 5;
        } else {
          const blend = 0.5 + 0.5 * Math.sin(u * 9.0) * Math.cos(v * 7.0);
          r = (leatherColor[0] * (1 - blend) + leatherHighlight[0] * blend) * pebble;
          g = (leatherColor[1] * (1 - blend) + leatherHighlight[1] * blend) * pebble;
          b = (leatherColor[2] * (1 - blend) + leatherHighlight[2] * blend) * pebble;
          sz = 1.55;
        }

        const [sx, sy, szS] = jitterScatter(2.3);
        const yFace = isFront ? coverThick * 0.5 : -coverThick * 0.5;
        buf.push(x, yFace, z, r, g, b, sz, rng(), 0, glyph, sx, sy, szS);

        // Opposite thin rim points along outer border
        if (i === 0 || i === nx || j === 0 || j === nz) {
          const [sx2, sy2, szS2] = jitterScatter(2.2);
          buf.push(x, 0, z, goldColor[0] * 0.78, goldColor[1] * 0.78, goldColor[2] * 0.78, 1.45, rng(), 0, 1, sx2, sy2, szS2);
        }
      }
    }

    // Iconic embossed circular GOLDEN COMPASS / STARBURST MEDALLION on front cover!
    if (isFront) {
      const cx = width * 0.52;
      const cz = 0;
      const outerR = Math.min(width, depth) * 0.34;
      const medY = coverThick * 0.5 + 0.025;

      // Double ornate concentric rings
      [outerR, outerR * 0.86, outerR * 0.62, outerR * 0.24].forEach((rad, ri) => {
        const count = ri === 3 ? 42 : 96;
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2;
          const [sx, sy, szS] = jitterScatter(2.0);
          buf.push(
            cx + Math.cos(a) * rad,
            medY + (ri === 0 ? 0.008 : 0.015),
            cz + Math.sin(a) * rad,
            Math.min(1, goldColor[0] * 1.12),
            Math.min(1, goldColor[1] * 1.12),
            Math.min(1, goldColor[2] * 1.08),
            ri === 0 ? 2.0 : 1.7,
            rng(),
            1,
            ri === 0 ? 4 : 5,
            sx,
            sy,
            szS
          );
        }
      });

      // 8-pointed compass starburst rays
      for (let ray = 0; ray < 8; ray++) {
        const a = (ray / 8) * Math.PI * 2;
        const maxLen = ray % 2 === 0 ? outerR * 1.16 : outerR * 0.84;
        const steps = ray % 2 === 0 ? 24 : 16;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const rr = t * maxLen;
          const spread = (1 - t) * (ray % 2 === 0 ? 0.085 : 0.055);
          for (let side = -1; side <= 1; side++) {
            const perp = a + Math.PI / 2;
            const px = cx + Math.cos(a) * rr + Math.cos(perp) * spread * side;
            const pz = cz + Math.sin(a) * rr + Math.sin(perp) * spread * side;
            const bright = 1.0 + (1 - t) * 0.25;
            const [sx, sy, szS] = jitterScatter(2.0);
            buf.push(
              px,
              medY + 0.025,
              pz,
              Math.min(1, goldColor[0] * bright),
              Math.min(1, goldColor[1] * bright),
              Math.min(1, goldColor[2] * bright),
              1.75,
              rng(),
              1,
              4,
              sx,
              sy,
              szS
            );
          }
        }
      }

      // Inner jewel core
      for (let k = 0; k < 28; k++) {
        const a = rng() * Math.PI * 2;
        const r = rng() * outerR * 0.16;
        const [sx, sy, szS] = jitterScatter(1.8);
        buf.push(
          cx + Math.cos(a) * r,
          medY + 0.032,
          cz + Math.sin(a) * r,
          1.0,
          0.95,
          0.72,
          2.0,
          rng(),
          1,
          0,
          sx,
          sy,
          szS
        );
      }
    }
  }

  // Helper for a thick curved open page block (x: 0..pageW)
  function addPageBlockPoints(buf, signSide = 1) {
    const pw = width - 0.11;
    const pd = depth - 0.18;

    // Top dense parchment written surface with gentle natural book arch
    const cols = 42;
    const rows = 50;
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      // Graceful curved arch rising cleanly off the spine
      const arch = Math.sin(u * Math.PI * 0.92) * 0.14 + Math.pow(u, 0.7) * 0.02;
      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        const x = 0.03 + u * pw;
        const z = (v - 0.5) * pd;
        const y = pageThick + arch;

        // Dense antique script lines on parchment
        const inMargin = u < 0.1 || u > 0.9 || v < 0.08 || v > 0.92;
        const lineWave = Math.sin(v * Math.PI * 30.0);
        const wordBreak = Math.sin(u * 23.0 + Math.floor(v * 30.0) * 1.7);
        const isText = !inMargin && lineWave > 0.18 && wordBreak > -0.35;

        const shade = (0.76 + 0.24 * Math.sin(u * Math.PI)) * (0.86 + 0.26 * rng());
        let r, g, b, sz = 1.48, glyph = 1;
        if (isText) {
          r = (pageColor[0] * 0.42 + inkColor[0] * 0.58) * shade;
          g = (pageColor[1] * 0.42 + inkColor[1] * 0.58) * shade;
          b = (pageColor[2] * 0.42 + inkColor[2] * 0.58) * shade;
          glyph = 2 + Math.floor(rng() * 5);
          sz = 1.55;
        } else {
          const edgeGold = inMargin && (u > 0.87 || v < 0.1 || v > 0.9) ? 0.18 : 0.0;
          r = (pageColor[0] + edgeGold * 0.2) * shade;
          g = (pageColor[1] + edgeGold * 0.1) * shade;
          b = pageColor[2] * shade;
          glyph = rng() > 0.55 ? 3 : 2;
        }

        // Tiny gold gilt sparkle along outer spine fold
        if (u < 0.06 && rng() > 0.65) {
          r = goldColor[0] * 0.82;
          g = goldColor[1] * 0.82;
          b = goldColor[2] * 0.82;
        }

        const [sx, sy, szS] = jitterScatter(2.1);
        buf.push(x * signSide, y, z, r, g, b, sz, rng(), 0, glyph, sx, sy, szS);
      }
    }

    // Thick stacked gilded page edges (front, back, outer edge)
    const layers = 7;
    // Outer edge
    for (let l = 0; l < layers; l++) {
      const ly = (l / (layers - 1)) * pageThick + 0.015;
      for (let j = 0; j < 44; j++) {
        const v = j / 43;
        const z = (v - 0.5) * pd;
        const sheen = 0.72 + 0.35 * (l % 2 === 0 ? 1 : 0.78) * rng();
        const [sx, sy, szS] = jitterScatter(2.0);
        buf.push(
          (0.03 + pw) * signSide,
          ly,
          z,
          Math.min(1, goldColor[0] * 0.86 * sheen),
          Math.min(1, goldColor[1] * 0.82 * sheen),
          Math.min(1, goldColor[2] * 0.72 * sheen),
          1.45,
          rng(),
          0,
          2,
          sx,
          sy,
          szS
        );
      }
    }
    // Front & back page edge strips
    [-1, 1].forEach((sideZ) => {
      for (let l = 0; l < layers; l++) {
        const ly = (l / (layers - 1)) * pageThick + 0.015;
        for (let i = 0; i < 36; i++) {
          const u = i / 35;
          const arch = Math.sin(u * Math.PI * 0.92) * 0.14 * (l / (layers - 1));
          const sheen = 0.68 + 0.36 * rng();
          const [sx, sy, szS] = jitterScatter(2.0);
          buf.push(
            (0.03 + u * pw) * signSide,
            ly + arch,
            sideZ * pd * 0.5,
            Math.min(1, goldColor[0] * 0.82 * sheen),
            Math.min(1, goldColor[1] * 0.78 * sheen),
            Math.min(1, goldColor[2] * 0.68 * sheen),
            1.42,
            rng(),
            0,
            2,
            sx,
            sy,
            szS
          );
        }
      }
    });
  }

  // Right resting half (back cover + right page block)
  const rightBuf = createParticleBuffer();
  addCoverPoints(rightBuf, false);
  addPageBlockPoints(rightBuf, 1);
  const rightLayer = buildParticleLayer(rightBuf, {
    additive: false,
    pointScale: 24.5,
    minSize: 2.2,
    maxSize: 12.5,
    alphaMul: 0.99,
    renderOrder: 6,
    scatterSwirl: 1.4,
  });
  group.add(rightLayer.points);

  // Hinged left half (front cover with medallion when closed, pivots smoothly to open flat!)
  const frontHinge = new THREE.Group();
  const closedCoverY = coverThick + pageThick * 1.4;
  frontHinge.position.set(0, closedCoverY, 0);

  const frontCoverBuf = createParticleBuffer();
  addCoverPoints(frontCoverBuf, true);
  const frontCoverLayer = buildParticleLayer(frontCoverBuf, {
    additive: false,
    pointScale: 25.0,
    minSize: 2.25,
    maxSize: 13.0,
    alphaMul: 0.99,
    renderOrder: 7,
    scatterSwirl: 1.6,
  });
  frontHinge.add(frontCoverLayer.points);
  group.add(frontHinge);

  // Left resting open pages (fades in smoothly as cover opens!)
  const leftPageBuf = createParticleBuffer();
  addPageBlockPoints(leftPageBuf, -1);
  const leftPageLayer = buildParticleLayer(leftPageBuf, {
    additive: false,
    pointScale: 24.5,
    minSize: 2.2,
    maxSize: 12.5,
    alphaMul: 0.99,
    renderOrder: 6,
    scatterSwirl: 1.2,
  });
  group.add(leftPageLayer.points);

  // Curved golden spine ribs connecting both sides
  const spineBuf = createParticleBuffer();
  for (let s = 0; s < 5; s++) {
    const z = -depth * 0.4 + s * (depth * 0.2);
    for (let k = 0; k <= 24; k++) {
      const a = Math.PI * (k / 24);
      const r = 0.16;
      const [sx, sy, szS] = jitterScatter(1.6);
      spineBuf.push(
        Math.cos(a) * r * 0.35,
        Math.sin(a) * r * 0.45 + 0.04,
        z,
        goldColor[0],
        goldColor[1],
        goldColor[2],
        1.75,
        rng(),
        1,
        4,
        sx,
        sy,
        szS
      );
    }
  }
  const spineLayer = buildParticleLayer(spineBuf, {
    additive: true,
    pointScale: 21.0,
    minSize: 1.8,
    maxSize: 10.5,
    alphaMul: 0.88,
    renderOrder: 8,
    scatterSwirl: 1.2,
  });
  group.add(spineLayer.points);

  // Slight forward presentation tilt so open written pages read clearly from hero camera!
  group.rotation.x = 0.08;

  // Subtle floating golden dust aura beneath book
  const baseGlowBuf = createParticleBuffer();
  for (let k = 0; k < 220; k++) {
    const a = rng() * Math.PI * 2;
    const rx = 0.6 + rng() * width * 1.1;
    const rz = 0.6 + rng() * depth * 0.65;
    baseGlowBuf.push(
      Math.cos(a) * rx,
      -0.08 + (rng() - 0.5) * 0.08,
      Math.sin(a) * rz,
      goldColor[0],
      goldColor[1] * 0.9,
      goldColor[2] * 0.65,
      1.8 + rng() * 1.6,
      rng(),
      3,
      0,
      Math.cos(a) * rx * 1.6,
      -0.3,
      Math.sin(a) * rz * 1.6
    );
  }
  const baseGlowLayer = buildParticleLayer(baseGlowBuf, {
    additive: true,
    pointScale: 12.0,
    minSize: 1.0,
    maxSize: 8.0,
    alphaMul: 0.32,
    renderOrder: 5,
    useGlyphs: false,
  });
  group.add(baseGlowLayer.points);

  // State updater:
  //   assemble: 0..1 particles fly into closed book
  //   open:     0..1 hinged cover opens flat revealing left & right pages
  //   opacity:  0..1 global fade
  function setState({ assemble = 1, open = 1, opacity = 1 } = {}) {
    const op = Math.max(0, Math.min(1, opacity));
    const asm = Math.max(0, Math.min(1, assemble));
    const opn = Math.max(0, Math.min(1, open));
    const easeOpen = opn < 0.5 ? 2 * opn * opn : 1 - Math.pow(-2 * opn + 2, 2) / 2;

    frontHinge.rotation.z = Math.PI * easeOpen;
    frontHinge.position.y = THREE.MathUtils.lerp(closedCoverY, coverThick * 0.5, easeOpen);
    group.position.x = THREE.MathUtils.lerp(-width * 0.5, 0, easeOpen);

    rightLayer.setAssemble(asm);
    rightLayer.setOpacity(op);

    frontCoverLayer.setAssemble(asm);
    frontCoverLayer.setOpacity(op * (1 - Math.max(0, easeOpen - 0.55) * 0.35));

    // Left open pages appear seamlessly once the cover passes ~18% open
    const leftPageFade = Math.max(0, Math.min(1, (easeOpen - 0.14) / 0.36));
    leftPageLayer.setAssemble(asm);
    leftPageLayer.setOpacity(op * leftPageFade);

    spineLayer.setAssemble(asm);
    spineLayer.setOpacity(op);

    baseGlowLayer.setAssemble(asm);
    baseGlowLayer.setOpacity(op);
  }

  function update(time) {
    rightLayer.update(time);
    frontCoverLayer.update(time);
    leftPageLayer.update(time);
    spineLayer.update(time);
    baseGlowLayer.update(time);
  }

  function dispose() {
    rightLayer.dispose();
    frontCoverLayer.dispose();
    leftPageLayer.dispose();
    spineLayer.dispose();
    baseGlowLayer.dispose();
  }

  setState({ assemble: 1, open: 1, opacity: 1 });

  return {
    group,
    setState,
    update,
    dispose,
    topY: pageThick + 0.12,
  };
}
