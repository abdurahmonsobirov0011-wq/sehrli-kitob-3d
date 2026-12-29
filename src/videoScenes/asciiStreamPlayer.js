import * as THREE from 'three';

/**
 * High-Resolution Real-Time Python ASCII Stream Player (Pages 5–10)
 * Loads compact sparse-gzip `.ascii.gz` streams compiled by
 * `scripts/compile_ascii_pages.py` and renders genuine razor-sharp
 * colorful monospace ASCII characters onto a high-DPI 3D CanvasTexture
 * floating cleanly inside the Enchanted Book WebGL world.
 */
export function createAsciiStreamStage({
  name,
  url,
  loop = false,
  holdFinalSeconds = 0.0,
  planeHeight = 4.95,
  subtleCurve = 0.0,
  targetY = 2.75,
} = {}) {
  const root = new THREE.Group();
  root.name = name || 'AsciiStreamStage';

  // Crisp high-DPI single-layer canvas matching 720x928 artwork aspect ratio (0.776)
  // Exact font-to-cell ratio prevents ANY overlap, smear, or double-layer ghosting!
  const cellW = 10;
  const cellH = 14;
  const canvas = document.createElement('canvas');
  canvas.width = 128 * cellW;
  canvas.height = 118 * cellH;
  const ctx = canvas.getContext('2d', { alpha: false });

  ctx.fillStyle = '#010205';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;

  const aspect = canvas.width / canvas.height;
  const planeW = planeHeight * aspect;
  const geo = new THREE.PlaneGeometry(planeW, planeHeight, subtleCurve > 0 ? 18 : 1, 1);
  if (subtleCurve > 0) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, x * x * subtleCurve);
    }
    geo.computeVertexNormals();
  }

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: false,
    side: THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, targetY, 0);
  root.add(mesh);

  // Parsed ASCII stream state
  let ready = false;
  let loading = false;
  let loadFailed = false;
  let cols = 128;
  let rows = 118;
  let fps = 10;
  let frameCount = 0;
  let ramp = '';
  let dataView = null;
  let rawBytes = null;
  let frameOffsets = [];
  let frameCounts = [];

  // Playback state
  let isPlaying = true;
  let active = false;
  let playTime = 0;
  let lastDrawnFrame = -1;
  let colorCache = new Map();

  function getCachedFill(r, g, b, alpha = 1) {
    const key = (r << 16) | (g << 8) | b | (alpha < 1 ? 0x1000000 : 0);
    let s = colorCache.get(key);
    if (!s) {
      if (colorCache.size > 4096) colorCache.clear();
      s = alpha < 1 ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`;
      colorCache.set(key, s);
    }
    return s;
  }

  function showLoadingMessage() {
    ctx.fillStyle = '#010205';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#89b4ff';
    ctx.font = 'bold 26px "Consolas", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ASCII yuklanmoqda...', canvas.width / 2, canvas.height / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    tex.needsUpdate = true;
  }

  async function ensureLoaded() {
    if (ready || loading || loadFailed) return;
    loading = true;
    showLoadingMessage();
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      // Read raw bytes and auto-detect gzip magic (0x1f 0x8b) so it works identically
      // whether a server sends Content-Encoding: gzip (GitHub Pages/Nginx) or raw bytes (Vite)!
      const fetchedBuf = await res.arrayBuffer();
      const head = new Uint8Array(fetchedBuf, 0, Math.min(4, fetchedBuf.byteLength));
      let arrayBuf;
      if (head[0] === 0x1f && head[1] === 0x8b && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('gzip');
        const stream = new Blob([fetchedBuf]).stream().pipeThrough(ds);
        arrayBuf = await new Response(stream).arrayBuffer();
      } else {
        arrayBuf = fetchedBuf;
      }

      rawBytes = new Uint8Array(arrayBuf);
      dataView = new DataView(arrayBuf);

      // Verify magic 'ASCI'
      const magic = String.fromCharCode(rawBytes[0], rawBytes[1], rawBytes[2], rawBytes[3]);
      if (magic !== 'ASCI') throw new Error(`Invalid ASCII magic: ${magic}`);

      cols = dataView.getUint16(6, true);
      rows = dataView.getUint16(8, true);
      fps = dataView.getUint16(10, true) / 10;
      frameCount = dataView.getUint16(12, true);
      const rampLen = dataView.getUint16(14, true);

      let ptr = 16;
      ramp = new TextDecoder('ascii').decode(rawBytes.subarray(ptr, ptr + rampLen));
      ptr += rampLen;

      // Resize canvas exactly if stream grid differs
      const targetW = cols * cellW;
      const targetH = rows * cellH;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      // Build O(1) random-access frame offset index
      frameOffsets = new Array(frameCount);
      frameCounts = new Array(frameCount);
      for (let f = 0; f < frameCount; f++) {
        const cnt = dataView.getUint16(ptr, true);
        frameCounts[f] = cnt;
        frameOffsets[f] = ptr + 2;
        ptr += 2 + cnt * 6;
      }

      ready = true;
      lastDrawnFrame = -1;
      drawFrame(0);
    } catch (err) {
      loadFailed = true;
      console.error(`[${name}] Failed to load ${url}:`, err);
      ctx.fillStyle = '#010205';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ff8b8b';
      ctx.font = 'bold 22px "Consolas", "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Yuklashda xatolik', canvas.width / 2, canvas.height / 2);
      tex.needsUpdate = true;
    } finally {
      loading = false;
    }
  }

  function drawFrame(frameIdx) {
    if (!ready || frameIdx < 0 || frameIdx >= frameCount) return;
    if (frameIdx === lastDrawnFrame) return;
    lastDrawnFrame = frameIdx;

    ctx.fillStyle = '#010205';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // ONE SINGLE RAZOR-SHARP ASCII LAYER (zero fillRect ghosting, zero letter overlap!)
    ctx.font = 'bold 12px "Consolas", "Courier New", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    const cnt = frameCounts[frameIdx];
    let ptr = frameOffsets[frameIdx];
    const halfW = cellW * 0.5;
    const halfH = cellH * 0.5;

    for (let i = 0; i < cnt; i++) {
      const idx = rawBytes[ptr] | (rawBytes[ptr + 1] << 8);
      // Clean vibrancy lift so single-layer crisp letters blaze brightly without muddy fillRects!
      const r = Math.min(255, Math.round(rawBytes[ptr + 2] * 1.24));
      const g = Math.min(255, Math.round(rawBytes[ptr + 3] * 1.24));
      const b = Math.min(255, Math.round(rawBytes[ptr + 4] * 1.24));
      const ci = rawBytes[ptr + 5];
      ptr += 6;

      const cy = Math.floor(idx / cols);
      const cx = idx - cy * cols;
      const ch = ramp[ci] || '#';

      ctx.fillStyle = getCachedFill(r, g, b, 1);
      ctx.fillText(ch, cx * cellW + halfW, cy * cellH + halfH);
    }

    tex.needsUpdate = true;
  }

  return {
    group: root,
    setPlaying(v) {
      isPlaying = Boolean(v);
    },
    restart() {
      playTime = 0;
      lastDrawnFrame = -1;
      if (ready) drawFrame(0);
    },
    setReveal(progress) {
      const p = Math.max(0, Math.min(1, progress));
      const wasActive = active;
      active = p > 0.005;
      root.visible = active;
      if (active && !wasActive) {
        // Fresh 1-to-1 assembly from frame 0 ONLY when first entering this page!
        playTime = 0;
        lastDrawnFrame = -1;
        ensureLoaded();
      }
    },
    update(dt, elapsed) {
      if (!root.visible || !ready || frameCount === 0) return;
      if (isPlaying) playTime += dt;

      const animDuration = frameCount / fps;
      let targetFrame;
      if (loop) {
        const totalLoop = animDuration + holdFinalSeconds;
        const cycleT = totalLoop > 0 ? playTime % totalLoop : 0;
        targetFrame = Math.min(frameCount - 1, Math.floor(cycleT * fps));
      } else {
        // Play ONCE smoothly and STAY open on the final completed artwork!
        targetFrame = Math.min(frameCount - 1, Math.floor(playTime * fps));
      }

      drawFrame(targetFrame);

      // Keep crisp front plane steady with only whisper-gentle alive sway
      root.rotation.y = Math.sin(elapsed * 0.14) * 0.015;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
      rawBytes = null;
      dataView = null;
      colorCache.clear();
    },
  };
}
