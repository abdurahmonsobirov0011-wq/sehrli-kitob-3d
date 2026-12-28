import * as THREE from 'three';
import { createBookTextures, createGoldMaterial, buildCoverHardware } from './bookDecorations.js';
import { createBookPages } from './pages.js';

/**
 * Builds the antique dark-burgundy leather book completely from scratch:
 * back cover, hinged front cover, curved ribbed leather spine, gilded page blocks,
 * sequentially flipping curved pages, and sculpted 3D golden ornaments.
 */
export function createEnchantedBook(renderer) {
  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  const textures = createBookTextures(maxAnisotropy);
  const goldMat = createGoldMaterial();
  goldMat.transparent = true;
  goldMat.opacity = 1;

  const dims = {
    coverW: 3.15,
    coverD: 4.18,
    coverThickness: 0.095,
    pageWidth: 2.94,
    pageDepth: 3.88,
    blockThickness: 0.24,
  };

  const bookGroup = new THREE.Group();
  bookGroup.name = 'EnchantedBook';

  // Burgundy leather materials
  const leatherCoverMat = new THREE.MeshStandardMaterial({
    map: textures.coverMap,
    bumpMap: textures.coverBump,
    bumpScale: 0.022,
    roughness: 0.56,
    metalness: 0.14,
    envMapIntensity: 0.95,
    transparent: true,
    opacity: 1,
  });

  const leatherPlainMat = new THREE.MeshStandardMaterial({
    color: '#3c0b16',
    bumpMap: textures.coverBump,
    bumpScale: 0.015,
    roughness: 0.62,
    metalness: 0.1,
    transparent: true,
    opacity: 1,
  });

  const endpaperMat = new THREE.MeshStandardMaterial({
    color: '#4e1120',
    bumpMap: textures.coverBump,
    bumpScale: 0.012,
    roughness: 0.72,
    metalness: 0.08,
    transparent: true,
    opacity: 1,
  });

  const spineMat = new THREE.MeshStandardMaterial({
    map: textures.spineMap,
    bumpMap: textures.coverBump,
    bumpScale: 0.024,
    roughness: 0.52,
    metalness: 0.18,
    transparent: true,
    opacity: 1,
  });

  // Back cover resting flat on stage right side (x > 0)
  const coverGeo = new THREE.BoxGeometry(dims.coverW, dims.coverThickness, dims.coverD);
  const backCoverMats = [
    leatherPlainMat,
    leatherPlainMat,
    endpaperMat,
    leatherCoverMat,
    leatherPlainMat,
    leatherPlainMat,
  ];
  const backCover = new THREE.Mesh(coverGeo, backCoverMats);
  backCover.position.set(dims.coverW / 2, dims.coverThickness / 2, 0);
  backCover.castShadow = true;
  backCover.receiveShadow = true;
  bookGroup.add(backCover);

  // Back cover brass corner protectors
  const backHardware = buildCoverHardware(dims.coverW, dims.coverD, dims.coverThickness, goldMat, false);
  backHardware.position.y = dims.coverThickness / 2;
  bookGroup.add(backHardware);

  // Front cover hinge group anchored at spine top edge
  const frontHinge = new THREE.Group();
  frontHinge.name = 'FrontCoverHinge';
  const closedCoverY = dims.coverThickness + dims.blockThickness * 2 + 0.04;
  frontHinge.position.set(0, closedCoverY, 0);

  const frontCoverMats = [
    leatherPlainMat,
    leatherPlainMat,
    leatherCoverMat,
    endpaperMat,
    leatherPlainMat,
    leatherPlainMat,
  ];
  const frontCover = new THREE.Mesh(coverGeo, frontCoverMats);
  frontCover.position.set(dims.coverW / 2, dims.coverThickness / 2, 0);
  frontCover.castShadow = true;
  frontCover.receiveShadow = true;
  frontHinge.add(frontCover);

  const frontHardware = buildCoverHardware(dims.coverW, dims.coverD, dims.coverThickness, goldMat, true);
  frontHardware.position.y = dims.coverThickness / 2;
  frontHinge.add(frontHardware);
  bookGroup.add(frontHinge);

  // Curved antique leather spine connecting back & front covers
  const spineGroup = new THREE.Group();
  spineGroup.name = 'BookSpine';
  const spineGeo = new THREE.CylinderGeometry(
    dims.blockThickness + dims.coverThickness * 0.72,
    dims.blockThickness + dims.coverThickness * 0.72,
    dims.coverD + 0.02,
    24,
    1,
    false,
    Math.PI,
    Math.PI
  );
  spineGeo.rotateX(Math.PI / 2);
  const spineMesh = new THREE.Mesh(spineGeo, spineMat);
  spineMesh.position.set(0.06, closedCoverY / 2, 0);
  spineMesh.castShadow = true;
  spineMesh.receiveShadow = true;
  spineGroup.add(spineMesh);

  // Raised golden spine ribs
  const ribGeo = new THREE.TorusGeometry(dims.blockThickness + dims.coverThickness * 0.73, 0.022, 8, 24, Math.PI);
  ribGeo.rotateY(Math.PI / 2);
  ribGeo.rotateX(Math.PI / 2);
  [-1.62, -0.92, 0, 0.92, 1.62].forEach((rz) => {
    const rib = new THREE.Mesh(ribGeo, goldMat);
    rib.position.set(0.06, closedCoverY / 2, rz);
    spineGroup.add(rib);
  });
  bookGroup.add(spineGroup);

  // Pages (blocks + 14 curved flipping sheets)
  const pages = createBookPages(textures, dims);
  bookGroup.add(pages.group);

  let currentOpenProgress = 0;

  function setOpenProgress(progress) {
    const p = Math.max(0, Math.min(1, progress));
    currentOpenProgress = p;
    const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

    // Front cover smoothly swings open 180 degrees onto the left side flush with stage
    frontHinge.rotation.z = Math.PI * ease;
    frontHinge.position.y = THREE.MathUtils.lerp(closedCoverY, dims.coverThickness, ease);

    // Flatten spine gently when lying open
    spineGroup.scale.set(THREE.MathUtils.lerp(1, 0.45, ease), THREE.MathUtils.lerp(1, 0.3, ease), 1);
    spineGroup.position.y = THREE.MathUtils.lerp(0, 0.04, ease);

    // Keep the book centered horizontally whether closed (shifted left) or open (spine at x = 0)
    bookGroup.position.x = THREE.MathUtils.lerp(-dims.coverW / 2, 0, ease);

    pages.updateOpenProgress(p);
  }

  function setOpacity(alpha) {
    const a = Math.max(0, Math.min(1, alpha));
    leatherCoverMat.opacity = a;
    leatherPlainMat.opacity = a;
    endpaperMat.opacity = a;
    spineMat.opacity = a;
    goldMat.opacity = a;
    pages.setOpacity(a);
    bookGroup.visible = a > 0.01;
  }

  // Initial resting closed state
  setOpenProgress(0);

  return {
    group: bookGroup,
    dims,
    getOpenProgress: () => currentOpenProgress,
    setOpenProgress,
    setPageFlipWave: (amount, dir) => pages.setFlipWave(amount, dir),
    setOpacity,
    dispose() {
      textures.dispose();
      pages.dispose();
      coverGeo.dispose();
      spineGeo.dispose();
      ribGeo.dispose();
      leatherCoverMat.dispose();
      leatherPlainMat.dispose();
      endpaperMat.dispose();
      spineMat.dispose();
      goldMat.dispose();
    },
  };
}
