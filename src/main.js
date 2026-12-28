import './style.css';
import { createScene } from './scene.js';
import { createRenderer } from './renderer.js';
import { createCamera } from './camera.js';
import { createLighting } from './lighting.js';
import { createMagicIntroOrnament } from './bookDecorations.js';
import { createEnchantedBook } from './book.js';
import { createGoldenPedestal } from './pedestal.js';
import { createCandles } from './candles.js';
import { createSnowGlobe } from './snowGlobe.js';
import { createHumanCharacter } from './humanCharacter.js';
import { createRoyalCarousel } from './carousel.js';
import { createPhotoPageStage, createVideoPageStage } from './mediaFrames.js';
import { createDanceAnimator } from './danceAnimation.js';
import { createSnowAndMagicParticles } from './snowParticles.js';
import { createAnimationController } from './animationController.js';
import { setupInteractions } from './interaction.js';

function detectMobile() {
  return window.innerWidth <= 768 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

function initApp() {
  const container = document.getElementById('canvas-container');
  const errorEl = document.getElementById('webgl-error');
  if (!container) return;

  let isMobile = detectMobile();
  let rendererObj;

  try {
    rendererObj = createRenderer(container, isMobile);
  } catch (err) {
    console.error('WebGL initialization failed:', err);
    if (errorEl) errorEl.hidden = false;
    return;
  }

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const sceneObj = createScene();
  const cameraObj = createCamera(width, height);
  const lighting = createLighting(sceneObj.scene, rendererObj.renderer, isMobile);

  // Build all 3D objects procedurally from scratch in Three.js
  const magicOrnament = createMagicIntroOrnament();
  sceneObj.scene.add(magicOrnament.group);

  const book = createEnchantedBook(rendererObj.renderer);
  sceneObj.scene.add(book.group);

  const pedestal = createGoldenPedestal();
  sceneObj.scene.add(pedestal.group);

  const candles = createCandles(isMobile);
  sceneObj.scene.add(candles.group);

  const snowGlobe = createSnowGlobe();
  sceneObj.scene.add(snowGlobe.group);

  const character = createHumanCharacter(snowGlobe.stageY);
  snowGlobe.group.add(character.root);

  const carousel = createRoyalCarousel();
  carousel.setReveal(0);
  sceneObj.scene.add(carousel.group);

  const photoStage = createPhotoPageStage();
  photoStage.setReveal(0);
  sceneObj.scene.add(photoStage.group);

  const videoStage = createVideoPageStage();
  videoStage.setReveal(0);
  sceneObj.scene.add(videoStage.group);

  const danceAnimator = createDanceAnimator(character.parts);

  const particles = createSnowAndMagicParticles({
    globeCenterY: snowGlobe.centerY,
    globeRadius: snowGlobe.radius,
    stageY: snowGlobe.stageY,
    isMobile,
  });
  snowGlobe.group.add(particles.snowPoints);
  sceneObj.scene.add(particles.goldPoints);

  // Setup OrbitControls, audio & UI interaction
  let animationController = null;
  const interactionRef = { current: null };

  // We create a light proxy for animationController that forwards controls & phase callbacks
  const proxyControls = {
    get enabled() {
      return interactionRef.current ? interactionRef.current.controls.enabled : true;
    },
    set enabled(v) {
      if (interactionRef.current) interactionRef.current.controls.enabled = v;
    },
    get target() {
      return interactionRef.current ? interactionRef.current.controls.target : cameraObj.getResponsivePreset('hero').target;
    },
    update() {
      if (interactionRef.current) interactionRef.current.controls.update();
    },
  };

  animationController = createAnimationController({
    sceneObj,
    lighting,
    cameraObj,
    controls: proxyControls,
    magicOrnament,
    book,
    pedestal,
    candles,
    snowGlobe,
    character,
    carousel,
    photoStage,
    videoStage,
    danceAnimator,
    particles,
    onPhaseChange: (text, fadeOut) => {
      interactionRef.current?.updatePhaseUI(text, fadeOut);
    },
    onStepChange: (currentIdx, total) => {
      interactionRef.current?.updateStepUI(currentIdx, total);
    },
  });

  interactionRef.current = setupInteractions({
    cameraObj,
    domElement: rendererObj.renderer.domElement,
    animationController,
    danceAnimator,
    carousel,
    videoStage,
    particles,
  });

  // Keep the antique book gracefully CLOSED in outer space until the user clicks "Ochish"
  animationController.showClosedIntro();

  // Responsive resize handler
  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    isMobile = detectMobile();
    cameraObj.resize(w, h);
    rendererObj.resize(w, h, isMobile);
  };
  window.addEventListener('resize', onResize, { passive: true });

  // Main real-time render loop
  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  const animate = (now) => {
    rafId = window.requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    sceneObj.update(elapsed);
    magicOrnament.update(elapsed);
    candles.update(elapsed);
    snowGlobe.update(elapsed);
    carousel.update(dt, elapsed);
    photoStage.update(elapsed);
    videoStage.update(elapsed);
    danceAnimator.update(dt);
    particles.update(dt, elapsed);
    interactionRef.current?.update();

    rendererObj.renderer.render(sceneObj.scene, cameraObj.camera);
  };

  rafId = window.requestAnimationFrame(animate);

  // Clean up WebGL & listeners on unload
  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    animationController.dispose();
    interactionRef.current?.dispose();
    particles.dispose();
    character.dispose();
    carousel.dispose();
    photoStage.dispose();
    videoStage.dispose();
    snowGlobe.dispose();
    candles.dispose();
    pedestal.dispose();
    book.dispose();
    magicOrnament.dispose();
    lighting.dispose();
    sceneObj.dispose();
    rendererObj.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp, { once: true });
} else {
  initApp();
}
