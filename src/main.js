import './style.css';
import { createScene } from './scene.js';
import { createRenderer } from './renderer.js';
import { createCamera } from './camera.js';
import { createLighting } from './lighting.js';
import { createEnchantedBook } from './book.js';
import { createHdAsciiVideoStage } from './videoScenes/hdAsciiVideoStage.js';
import { createSnowAndMagicParticles } from './snowParticles.js';
import { createAnimationController } from './animationController.js';
import { setupInteractions } from './interaction.js';
import { PAGES_CONFIG, SHARED_STAGE_CONFIG } from './pagesConfig.js';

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

  // Yopiq boshlang'ich/yakuniy holat uchun 3D qadimiy kitob
  const book = createEnchantedBook(rendererObj.renderer);
  sceneObj.scene.add(book.group);

  // BARCHA 12 SAHIFA (1–4 va 5–12) YAGONA SHABLON ASOSIDA QURILADI!
  const maxAnisotropy = rendererObj.getMaxAnisotropy?.() || 1;
  const pageStages = PAGES_CONFIG.map((cfg) => {
    const stage = createHdAsciiVideoStage({
      ...SHARED_STAGE_CONFIG,
      ...cfg,
      maxAnisotropy,
    });
    stage.setReveal(0);
    sceneObj.scene.add(stage.group);
    return stage;
  });

  // Barcha 12 sahifada bir xil ishlaydigan qor va zarrachalar tizimi
  const particles = createSnowAndMagicParticles({
    globeCenterY: 2.18,
    globeRadius: 1.24,
    stageY: 1.0,
    isMobile,
  });
  sceneObj.scene.add(particles.ambientSnowPoints);
  sceneObj.scene.add(particles.goldPoints);

  const interactionRef = { current: null };

  const proxyControls = {
    get enabled() {
      return interactionRef.current ? interactionRef.current.controls.enabled : true;
    },
    set enabled(v) {
      if (interactionRef.current) interactionRef.current.controls.enabled = v;
    },
    get target() {
      return interactionRef.current
        ? interactionRef.current.controls.target
        : cameraObj.getResponsivePreset(SHARED_STAGE_CONFIG.cameraPreset).target;
    },
    update() {
      if (interactionRef.current) interactionRef.current.controls.update();
    },
  };

  const animationController = createAnimationController({
    sceneObj,
    lighting,
    cameraObj,
    controls: proxyControls,
    book,
    pageStages,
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
    pageStages,
    particles,
  });

  // Dastlabki holat: yopiq sehrli kitob markazda kutib turadi
  animationController.showClosedIntro();

  // Ekran o'lchami o'zgarganda adaptiv yangilash
  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    isMobile = detectMobile();
    cameraObj.resize(w, h);
    rendererObj.resize(w, h, isMobile);
  };
  window.addEventListener('resize', onResize, { passive: true });

  // Asosiy 60 FPS render sikli
  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  const animate = (now) => {
    rafId = window.requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    sceneObj.update(elapsed);
    for (let i = 0; i < pageStages.length; i++) {
      pageStages[i].update(dt, elapsed);
    }
    particles.update(dt, elapsed);
    interactionRef.current?.update();

    rendererObj.renderer.render(sceneObj.scene, cameraObj.camera);
  };

  rafId = window.requestAnimationFrame(animate);

  // Xotira va WebGL resurslarini tozalash
  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    animationController.dispose();
    interactionRef.current?.dispose();
    particles.dispose();
    for (let i = 0; i < pageStages.length; i++) {
      pageStages[i].dispose();
    }
    book.dispose();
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
