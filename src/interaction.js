import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Yagona UI va kamera boshqaruv moduli (1–12-sahifalar uchun 100% bir xil).
 *
 * Barcha tugmalar (Qayta, Ochish, Yopish, Pauza/Davom, Tiklash,
 * Ovoz yoniq/o'chiq, Qaytish, Keyingi sahifa) hamda Qor va Masshtab
 * slayderlari barcha 12 sahifada bir xil ishlaydi.
 */
export function setupInteractions({
  cameraObj,
  domElement,
  animationController,
  pageStages,
  particles,
}) {
  const minDistance = 2.65;
  const maxDistance = 18.0;

  const controls = new OrbitControls(cameraObj.camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = minDistance;
  controls.maxDistance = maxDistance;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.target.set(0, 1.45, 0);

  // DOM elementlar
  const btnReplay = document.getElementById('btn-replay');
  const btnOpen = document.getElementById('btn-open-book');
  const btnClose = document.getElementById('btn-close-book');
  const btnDance = document.getElementById('btn-toggle-dance');
  const iconDancePause = document.getElementById('icon-dance-pause');
  const iconDancePlay = document.getElementById('icon-dance-play');
  const labelDance = document.getElementById('label-dance');
  const btnReset = document.getElementById('btn-reset-camera');
  const btnPrevPage = document.getElementById('btn-prev-page');
  const btnNextPage = document.getElementById('btn-next-page');
  const pageCounter = document.getElementById('page-counter');
  const btnSound = document.getElementById('btn-sound');
  const iconSoundOff = document.getElementById('icon-sound-off');
  const iconSoundOn = document.getElementById('icon-sound-on');
  const labelSound = document.getElementById('label-sound');
  const sliderSnow = document.getElementById('slider-snow');
  const snowValEl = document.getElementById('snow-value');
  const sliderZoom = document.getElementById('slider-zoom');
  const zoomValEl = document.getElementById('zoom-value');
  const phaseIndicator = document.getElementById('phase-indicator');
  const phaseLabel = document.getElementById('phase-label');
  const controlsToggle = document.getElementById('controls-toggle');
  const controlDock = document.getElementById('control-dock');

  let isZoomDragging = false;
  let userMuted = false;
  let isPlaying = true;

  function pauseAllStages(exceptIdx = -1) {
    for (let i = 0; i < pageStages.length; i++) {
      if (i !== exceptIdx) {
        pageStages[i]?.pause?.();
      }
    }
  }

  function syncSoundButtonUI(active) {
    if (iconSoundOn) iconSoundOn.style.display = active ? '' : 'none';
    if (iconSoundOff) iconSoundOff.style.display = active ? 'none' : '';
    if (labelSound) labelSound.textContent = active ? 'Ovoz yoniq' : 'Ovoz o‘chiq';
    btnSound?.setAttribute('aria-pressed', String(active));
    btnSound?.classList.toggle('is-active', active);
  }

  function syncPlayButtonUI(playing) {
    if (iconDancePause) iconDancePause.style.display = playing ? '' : 'none';
    if (iconDancePlay) iconDancePlay.style.display = playing ? 'none' : '';
    if (labelDance) labelDance.textContent = playing ? 'Pauza' : 'Davom';
    btnDance?.classList.toggle('is-active', !playing);
  }

  function playActivePage(pageIdx, { fromStart = false } = {}) {
    pauseAllStages(pageIdx);
    const activeStage = pageStages[pageIdx];
    if (!activeStage) return;

    isPlaying = true;
    syncPlayButtonUI(true);
    activeStage.setMuted?.(userMuted);
    if (fromStart) {
      activeStage.restart?.();
    } else {
      activeStage.play?.({ fromStart: false });
    }
    syncSoundButtonUI(!userMuted);
  }

  function updatePhaseUI(text, fadeOut = false) {
    if (phaseLabel) phaseLabel.textContent = text;
    if (phaseIndicator) {
      phaseIndicator.classList.toggle('is-hidden', Boolean(fadeOut));
    }
  }

  function updateStepUI(currentIdx, total) {
    if (pageCounter) pageCounter.textContent = `${currentIdx + 1} / ${total}`;
    if (btnPrevPage) btnPrevPage.disabled = currentIdx <= 0;
    if (btnNextPage) btnNextPage.disabled = currentIdx >= total - 1;
    pauseAllStages(currentIdx);
  }

  function syncZoomSliderFromCamera() {
    if (isZoomDragging || !sliderZoom || !zoomValEl) return;
    const dist = cameraObj.camera.position.distanceTo(controls.target);
    const norm = 1 - Math.max(0, Math.min(1, (dist - minDistance) / (maxDistance - minDistance)));
    const pct = Math.round(norm * 100);
    sliderZoom.value = String(pct);
    zoomValEl.textContent = `${pct}%`;
  }

  function applyZoomFromSlider(pct) {
    const norm = Math.max(0, Math.min(1, pct / 100));
    const targetDist = maxDistance - norm * (maxDistance - minDistance);
    const dir = cameraObj.camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 0.0001) dir.set(0, 0.3, 1);
    dir.normalize().multiplyScalar(targetDist);
    cameraObj.camera.position.copy(controls.target).add(dir);
    controls.update();
  }

  // Barcha tugma hodisalari (1–12-sahifalarda 100% bir xil!)
  const onReplay = () => {
    const { current } = animationController.getStepInfo();
    animationController.goToStep(current);
    playActivePage(current, { fromStart: true });
  };

  const onOpen = () => {
    const { current } = animationController.getStepInfo();
    const wasOpen = animationController.isBookOpen();
    animationController.openBookAction();
    playActivePage(current, { fromStart: !wasOpen });
  };

  const onClose = () => {
    animationController.closeBookAction();
    pauseAllStages(-1);
    isPlaying = false;
    syncPlayButtonUI(true);
    syncSoundButtonUI(false);
  };

  const onTogglePlay = () => {
    const { current } = animationController.getStepInfo();
    const activeStage = pageStages[current];
    if (!activeStage || !animationController.isBookOpen()) return;
    isPlaying = !isPlaying;
    activeStage.setPlaying(isPlaying);
    syncPlayButtonUI(isPlaying);
  };

  const onResetCamera = () => {
    animationController.resetCameraSmooth();
  };

  const onPrevPage = () => {
    animationController.prevStep();
    const { current } = animationController.getStepInfo();
    playActivePage(current, { fromStart: true });
  };

  const onNextPage = () => {
    animationController.nextStep();
    const { current } = animationController.getStepInfo();
    playActivePage(current, { fromStart: true });
  };

  const onKeyDown = (e) => {
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.key === 'ArrowRight') {
      onNextPage();
    } else if (e.key === 'ArrowLeft') {
      onPrevPage();
    } else if (e.key === ' ') {
      e.preventDefault();
      onTogglePlay();
    }
  };

  const onToggleSound = () => {
    const { current } = animationController.getStepInfo();
    const activeStage = pageStages[current];
    userMuted = !userMuted;
    if (activeStage) {
      activeStage.setMuted?.(userMuted);
      if (!userMuted && isPlaying && animationController.isBookOpen()) {
        activeStage.play?.({ fromStart: false });
      }
    }
    syncSoundButtonUI(!userMuted);
  };

  const onSnowInput = (e) => {
    const pct = Number(e.target.value);
    particles.setSnowIntensity(pct / 100);
    if (snowValEl) snowValEl.textContent = `${pct}%`;
  };

  const onZoomInput = (e) => {
    isZoomDragging = true;
    const pct = Number(e.target.value);
    if (zoomValEl) zoomValEl.textContent = `${pct}%`;
    applyZoomFromSlider(pct);
  };

  const onZoomEnd = () => {
    isZoomDragging = false;
  };

  const onToggleDock = () => {
    const collapsed = controlDock?.classList.toggle('is-collapsed');
    controlsToggle?.setAttribute('aria-expanded', String(!collapsed));
  };

  btnReplay?.addEventListener('click', onReplay);
  btnOpen?.addEventListener('click', onOpen);
  btnClose?.addEventListener('click', onClose);
  btnDance?.addEventListener('click', onTogglePlay);
  btnReset?.addEventListener('click', onResetCamera);
  btnPrevPage?.addEventListener('click', onPrevPage);
  btnNextPage?.addEventListener('click', onNextPage);
  btnSound?.addEventListener('click', onToggleSound);
  window.addEventListener('keydown', onKeyDown);
  sliderSnow?.addEventListener('input', onSnowInput);
  sliderZoom?.addEventListener('input', onZoomInput);
  sliderZoom?.addEventListener('change', onZoomEnd);
  sliderZoom?.addEventListener('pointerup', onZoomEnd);
  controlsToggle?.addEventListener('click', onToggleDock);

  // Mobil ekranlarda panelni ixcham yig'ish
  const syncDockCollapse = () => {
    if (!controlDock) return;
    const isNarrow = window.innerWidth <= 720;
    controlDock.classList.toggle('is-collapsed', isNarrow);
    controlsToggle?.setAttribute('aria-expanded', String(!isNarrow));
  };
  syncDockCollapse();
  window.addEventListener('resize', syncDockCollapse, { passive: true });

  return {
    controls,
    updatePhaseUI,
    updateStepUI,
    update() {
      controls.update();
      syncZoomSliderFromCamera();
    },
    dispose() {
      controls.dispose();
      btnReplay?.removeEventListener('click', onReplay);
      btnOpen?.removeEventListener('click', onOpen);
      btnClose?.removeEventListener('click', onClose);
      btnDance?.removeEventListener('click', onTogglePlay);
      btnReset?.removeEventListener('click', onResetCamera);
      btnPrevPage?.removeEventListener('click', onPrevPage);
      btnNextPage?.removeEventListener('click', onNextPage);
      btnSound?.removeEventListener('click', onToggleSound);
      window.removeEventListener('keydown', onKeyDown);
      sliderSnow?.removeEventListener('input', onSnowInput);
      sliderZoom?.removeEventListener('input', onZoomInput);
      sliderZoom?.removeEventListener('change', onZoomEnd);
      sliderZoom?.removeEventListener('pointerup', onZoomEnd);
      controlsToggle?.removeEventListener('click', onToggleDock);
      window.removeEventListener('resize', syncDockCollapse);
    },
  };
}
