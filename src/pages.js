import * as THREE from 'three';

/**
 * Creates thick gilded static page blocks for left & right sides plus
 * 16 individually curved, flipping pages whose vertices smoothly arch
 * as each sheet sweeps sequentially across the spine.
 */
export function createBookPages(textures, dims) {
  const { pageWidth, pageDepth, blockThickness } = dims;
  const group = new THREE.Group();
  group.name = 'BookPages';

  const edgeMat = new THREE.MeshStandardMaterial({
    map: textures.edgeMap,
    color: '#e6c576',
    metalness: 0.52,
    roughness: 0.34,
    transparent: true,
    opacity: 1,
  });

  const parchmentMat = new THREE.MeshStandardMaterial({
    map: textures.pageMap,
    color: '#f5ead4',
    roughness: 0.82,
    metalness: 0.03,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
  });

  // Right thick resting page block (always sits on back cover)
  const rightBlockGeo = new THREE.BoxGeometry(pageWidth, blockThickness, pageDepth);
  const blockMats = [edgeMat, edgeMat, parchmentMat, edgeMat, edgeMat, edgeMat];
  const rightBlock = new THREE.Mesh(rightBlockGeo, blockMats);
  rightBlock.position.set(pageWidth / 2 + 0.04, blockThickness / 2 + 0.08, 0);
  rightBlock.castShadow = true;
  rightBlock.receiveShadow = true;
  group.add(rightBlock);

  // Left thick resting page block (pivots together with front cover as book opens)
  const leftPivot = new THREE.Group();
  leftPivot.position.set(0, 0.09, 0);
  const leftBlock = new THREE.Mesh(rightBlockGeo, blockMats);
  leftBlock.position.set(pageWidth / 2 + 0.04, blockThickness / 2, 0);
  leftBlock.castShadow = true;
  leftBlock.receiveShadow = true;
  leftPivot.add(leftBlock);
  group.add(leftPivot);

  // Individual animated curved sheets
  const numTurningPages = 14;
  const segX = 16;
  const segZ = 1;
  const turningPages = [];

  for (let i = 0; i < numTurningPages; i++) {
    const geo = new THREE.PlaneGeometry(pageWidth - 0.02, pageDepth - 0.06, segX, segZ);
    // Rotate plane flat on XZ and shift hinge edge to x = 0
    geo.rotateX(-Math.PI / 2);
    geo.translate((pageWidth - 0.02) / 2 + 0.04, 0, 0);

    const posAttr = geo.attributes.position;
    const baseCoords = new Float32Array(posAttr.array.length);
    baseCoords.set(posAttr.array);

    const mesh = new THREE.Mesh(geo, parchmentMat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;

    const pivot = new THREE.Group();
    pivot.position.set(0, 0.09 + blockThickness + 0.008 + i * 0.003, 0);
    pivot.add(mesh);
    group.add(pivot);

    turningPages.push({
      pivot,
      mesh,
      geo,
      baseCoords,
      index: i,
    });
  }

  let flipWave = 0; // 0..1 transient page turn animation when switching Book Page 1 <-> Page 2
  let flipDirection = 1;
  let lastProgress = -1;
  let lastFlipWave = -1;
  let lastFlipDir = 1;

  function setFlipWave(amount, dir = 1) {
    const nextWave = Math.max(0, Math.min(1, amount));
    const nextDir = dir >= 0 ? 1 : -1;
    if (Math.abs(nextWave - lastFlipWave) < 0.0005 && nextDir === lastFlipDir) return;
    flipWave = nextWave;
    flipDirection = nextDir;
    lastFlipWave = nextWave;
    lastFlipDir = nextDir;
    updateOpenProgress(lastProgress < 0 ? 0 : lastProgress, true);
  }

  /**
   * Updates page positions and natural paper arch curl from global open progress [0..1].
   * Skips heavy vertex updates completely when neither open progress nor flip wave changed!
   */
  function updateOpenProgress(progress, force = false) {
    const p = Math.max(0, Math.min(1, progress));
    if (!force && Math.abs(p - lastProgress) < 0.0005) return;
    lastProgress = p;
    const blockEase = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    leftPivot.rotation.z = Math.PI * blockEase;
    leftPivot.position.y = 0.08 + blockThickness * (1 - blockEase) + 0.006 * (1 - blockEase);
    leftBlock.position.y = -blockThickness / 2 + blockThickness * (1 - blockEase);

    // Individual pages fan & cascade with graceful convex curl
    const spreadStart = 0.14;
    const spreadWindow = 0.78;
    const pageSpan = 0.24;

    for (let i = 0; i < numTurningPages; i++) {
      const page = turningPages[i];
      const start = spreadStart + (i / numTurningPages) * (spreadWindow - pageSpan);
      const localT = Math.max(0, Math.min(1, (p - start) / pageSpan));
      const smoothT = localT * localT * (3 - 2 * localT);

      const targetAngle = i < numTurningPages * 0.55 ? Math.PI - i * 0.0022 : i * 0.0022;
      const finalRest = i < numTurningPages * 0.55 ? Math.PI - i * 0.002 : i * 0.002;

      if (i < numTurningPages * 0.55) {
        page.pivot.rotation.z = smoothT * targetAngle;
      } else {
        const flutter = Math.sin(smoothT * Math.PI) * 0.72;
        page.pivot.rotation.z = Math.max(0, flutter + smoothT * finalRest * 0.35);
      }

      // Extra dramatic magical single-sheet flip when turning between Page 1 (Snow Globe) & Page 2 (Carousel)!
      // Forward (Next Page, dir > 0): sweeps naturally RIGHT (0) -> LEFT (PI)
      // Backward (Prev Page, dir < 0): sweeps naturally LEFT (PI) -> RIGHT (0)
      let extraCurl = 0;
      if (flipWave > 0.001 && i >= 6 && i <= 10 && p > 0.9) {
        const stagger = (i - 6) * 0.14;
        const w = Math.max(0, Math.min(1, (flipWave - stagger) / 0.52));
        const arcAngle = flipDirection > 0 ? Math.PI * w : Math.PI * (1 - w);
        page.pivot.rotation.z = arcAngle;
        extraCurl = Math.sin(w * Math.PI) * 0.42;
      }

      // Dynamic curl deformation along page width (subtle flat settle so pedestal & candles sit cleanly)
      const posAttr = page.geo.attributes.position;
      const base = page.baseCoords;
      const curlPeak = Math.sin(smoothT * Math.PI) * 0.38 + extraCurl;
      const restArch = p > 0.05 ? Math.sin(p * Math.PI * 0.5) * 0.025 : 0;

      for (let v = 0; v < posAttr.count; v++) {
        const bx = base[v * 3];
        const bz = base[v * 3 + 2];
        const normX = Math.max(0, Math.min(1, bx / pageWidth));
        const arch = Math.sin(normX * Math.PI) * (curlPeak + restArch);
        const cornerWave = Math.sin(normX * Math.PI * 1.1) * (bz / pageDepth) * curlPeak * 0.14;
        posAttr.setY(v, arch + cornerWave);
      }
      posAttr.needsUpdate = true;
      if (curlPeak > 0.04) {
        page.geo.computeVertexNormals();
      }

      page.pivot.position.y =
        0.08 +
        blockThickness +
        0.004 +
        (smoothT > 0.5 ? (numTurningPages - i) * 0.0022 : i * 0.0022) +
        Math.sin(smoothT * Math.PI) * 0.035;
    }
  }

  function setOpacity(alpha) {
    const a = Math.max(0, Math.min(1, alpha));
    edgeMat.opacity = a;
    parchmentMat.opacity = a;
    rightBlock.visible = a > 0.01;
    leftBlock.visible = a > 0.01;
    turningPages.forEach((tp) => {
      tp.mesh.visible = a > 0.01;
    });
  }

  updateOpenProgress(0);

  return {
    group,
    updateOpenProgress,
    setFlipWave,
    setOpacity,
    dispose() {
      rightBlockGeo.dispose();
      edgeMat.dispose();
      parchmentMat.dispose();
      turningPages.forEach((tp) => tp.geo.dispose());
    },
  };
}
