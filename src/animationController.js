import gsap from 'gsap';
import { SHARED_STAGE_CONFIG } from './pagesConfig.js';

/**
 * Yagona animatsiya boshqaruvchisi (1–12-sahifalar uchun 100% bir xil).
 *
 * - Barcha 12 sahifa `pageStages` massivi va `pageReveals` holati orqali
 *   bitta umumiy shablon asosida ochiladi, yopiladi, qayta ishga tushiriladi
 *   va almashtiriladi.
 * - O'tish vaqtlari (`duration`), easing, kamera pozitsiyasi, qor intensivligi
 *   va kitob holati barcha 12 sahifada 100% bir xil ishlaydi.
 */
export function createAnimationController({
  sceneObj,
  lighting,
  cameraObj,
  controls,
  book,
  pageStages,
  particles,
  onPhaseChange,
  onStepChange,
}) {
  const totalPages = pageStages.length;

  const state = {
    bookOpacity: 0,
    bookScale: 1,
    bookOpen: 0,
    pageFlip: 0,
    ambientSnow: 0,
    goldDustOpacity: 0,
    bookGlow: 0,
    globeLight: 0,
    dancerLight: 0,
    beamIntensity: 0,
    auraOpacity: 0,
    backHaloOpacity: 0,
    // Barcha sahifalar uchun yagona reveal qiymatlari (0..1)
    pageReveals: new Array(totalPages).fill(0),
  };

  let activeTl = null;
  let currentPage = 0;
  let flipDirection = 1;
  let isBookOpen = false;

  function killActiveTimeline() {
    if (activeTl) {
      activeTl.kill();
      activeTl = null;
    }
  }

  function setPage(idx) {
    currentPage = Math.max(0, Math.min(totalPages - 1, idx));
    onStepChange?.(currentPage, totalPages);
  }

  function applyState() {
    book.setOpacity(state.bookOpacity);
    book.group.scale.setScalar(state.bookScale);
    book.setOpenProgress(state.bookOpen);
    book.setPageFlipWave(state.pageFlip, flipDirection);

    for (let i = 0; i < totalPages; i++) {
      pageStages[i]?.setReveal(state.pageReveals[i]);
    }

    particles.setSnowReveal(0);
    particles.setAmbientSnowReveal?.(state.ambientSnow);
    particles.setGatherFactor(0);
    particles.setGoldOpacity(state.goldDustOpacity);

    lighting.bookGlowLight.intensity = state.bookGlow;
    lighting.globeInnerLight.intensity = state.globeLight;
    lighting.dancerKeyLight.intensity = state.dancerLight;
    sceneObj.lightBeam.material.uniforms.uIntensity.value = state.beamIntensity;
    sceneObj.auraDisc.material.opacity = state.auraOpacity;
    sceneObj.backHalo.material.opacity = state.backHaloOpacity;
  }

  /**
   * Dastlabki yopiq kitob holati: sahna toza qora kosmosda,
   * "Ochish" tugmasi bosilishini kutib turadi.
   */
  function showClosedIntro() {
    killActiveTimeline();
    isBookOpen = false;
    setPage(0);
    sceneObj.setDarkAsciiMode?.(true);

    state.bookOpacity = 1;
    state.bookScale = 1;
    state.bookOpen = 0;
    state.pageFlip = 0;
    state.ambientSnow = 0;
    state.goldDustOpacity = 0;
    state.bookGlow = 0;
    state.globeLight = 0;
    state.dancerLight = 0;
    state.beamIntensity = 0;
    state.auraOpacity = 0;
    state.backHaloOpacity = 0;
    state.pageReveals.fill(0);
    applyState();

    const bookCam = cameraObj.getResponsivePreset(SHARED_STAGE_CONFIG.bookCameraPreset);
    cameraObj.camera.position.copy(bookCam.position);
    controls.target.copy(bookCam.target);
    controls.enabled = true;
    controls.update();

    onPhaseChange?.('Sehrli kitob · Ochish tugmasini bosing', false);
  }

  /**
   * Har qanday sahifaga (1–12) bir xil animatsiya, duration, easing va kamera bilan o'tish.
   */
  function goToPage(targetIdx) {
    const nextIdx = Math.max(0, Math.min(totalPages - 1, targetIdx));
    killActiveTimeline();

    isBookOpen = true;
    controls.enabled = true;
    flipDirection = nextIdx >= currentPage ? 1 : -1;
    setPage(nextIdx);
    sceneObj.setDarkAsciiMode?.(true);

    const targetCam = cameraObj.getResponsivePreset(SHARED_STAGE_CONFIG.cameraPreset);
    const fadeOutDur = SHARED_STAGE_CONFIG.transitionFadeOut;
    const fadeInDur = SHARED_STAGE_CONFIG.transitionFadeIn;
    const camDur = SHARED_STAGE_CONFIG.cameraMoveDuration;

    activeTl = gsap.timeline({
      onUpdate: applyState,
    });

    // 1. Oldingi faol sahifalar va yopiq kitobni silliq yashirish
    for (let i = 0; i < totalPages; i++) {
      if (i !== nextIdx && state.pageReveals[i] > 0) {
        activeTl.to(
          state.pageReveals,
          { [i]: 0, duration: fadeOutDur, ease: 'power2.in' },
          0
        );
      }
    }

    activeTl.to(
      state,
      {
        bookOpacity: 0,
        bookOpen: 1,
        bookGlow: 0,
        globeLight: 0,
        dancerLight: 0,
        beamIntensity: 0,
        auraOpacity: 0,
        backHaloOpacity: 0,
        goldDustOpacity: 0,
        duration: fadeOutDur,
        ease: 'power2.inOut',
      },
      0
    );

    // 2. Tanlangan sahifani 0-kadrdan silliq ishga tushirish (1–12 hammasi bir xil!)
    const activeStage = pageStages[nextIdx];
    activeStage?.restart?.();
    activeTl.to(
      state.pageReveals,
      { [nextIdx]: 1, duration: fadeInDur, ease: 'power2.out' },
      0.12
    );
    activeTl.to(
      state,
      { ambientSnow: 1, duration: fadeInDur, ease: 'power2.out' },
      0.12
    );

    // 3. Yagona kamera pozitsiyasiga silliq o'tish
    activeTl.to(
      cameraObj.camera.position,
      {
        x: targetCam.position.x,
        y: targetCam.position.y,
        z: targetCam.position.z,
        duration: camDur,
        ease: 'power3.out',
      },
      0.08
    );
    activeTl.to(
      controls.target,
      {
        x: targetCam.target.x,
        y: targetCam.target.y,
        z: targetCam.target.z,
        duration: camDur,
        ease: 'power3.out',
      },
      0.08
    );

    onPhaseChange?.(activeStage?.title || `${nextIdx + 1}-sahifa`, false);
  }

  function nextStep() {
    goToPage(currentPage + 1);
  }

  function prevStep() {
    goToPage(currentPage - 1);
  }

  function openBookAction() {
    goToPage(currentPage);
  }

  /**
   * "Yopish" tugmasi: BARCHA 12 sahifani (1–4 ham, 5–12 ham) bir xil silliq yopadi
   * va qadimiy yopiq kitobni markazda ko'rsatadi.
   */
  function closeBookAction() {
    killActiveTimeline();
    isBookOpen = false;
    controls.enabled = true;
    sceneObj.setDarkAsciiMode?.(true);
    onPhaseChange?.('Kitob yopilmoqda', false);

    const bookCam = cameraObj.getResponsivePreset(SHARED_STAGE_CONFIG.bookCameraPreset);
    const closeDur = SHARED_STAGE_CONFIG.closeFadeDuration;

    activeTl = gsap.timeline({
      onUpdate: applyState,
      onComplete: () => {
        for (let i = 0; i < totalPages; i++) {
          pageStages[i]?.pause?.();
        }
        onPhaseChange?.('Kitob yopildi', false);
      },
    });

    // Barcha 12 sahifani bir xil silliq yashirish (eski p1/p2 qolib ketish xatosi tuzatildi!)
    for (let i = 0; i < totalPages; i++) {
      if (state.pageReveals[i] > 0) {
        activeTl.to(
          state.pageReveals,
          { [i]: 0, duration: closeDur, ease: 'power2.in' },
          0
        );
      }
    }

    activeTl.to(
      state,
      {
        ambientSnow: 0,
        goldDustOpacity: 0,
        bookGlow: 0,
        globeLight: 0,
        dancerLight: 0,
        beamIntensity: 0,
        auraOpacity: 0,
        backHaloOpacity: 0,
        pageFlip: 0,
        duration: closeDur,
        ease: 'power2.inOut',
      },
      0
    );

    // Yopiq kitobni silliq qaytarib ko'rsatish
    activeTl.to(
      state,
      {
        bookOpacity: 1,
        bookScale: 1,
        bookOpen: 0,
        duration: SHARED_STAGE_CONFIG.openBookDuration,
        ease: 'power2.inOut',
      },
      0.22
    );

    activeTl.to(
      cameraObj.camera.position,
      {
        x: bookCam.position.x,
        y: bookCam.position.y,
        z: bookCam.position.z,
        duration: SHARED_STAGE_CONFIG.openBookDuration,
        ease: 'power3.out',
      },
      0.18
    );
    activeTl.to(
      controls.target,
      {
        x: bookCam.target.x,
        y: bookCam.target.y,
        z: bookCam.target.z,
        duration: SHARED_STAGE_CONFIG.openBookDuration,
        ease: 'power3.out',
      },
      0.18
    );
  }

  function resetCameraSmooth() {
    const presetName = isBookOpen
      ? SHARED_STAGE_CONFIG.cameraPreset
      : SHARED_STAGE_CONFIG.bookCameraPreset;
    const preset = cameraObj.getResponsivePreset(presetName);
    controls.enabled = true;
    gsap.to(cameraObj.camera.position, {
      x: preset.position.x,
      y: preset.position.y,
      z: preset.position.z,
      duration: 1.15,
      ease: 'power3.out',
    });
    gsap.to(controls.target, {
      x: preset.target.x,
      y: preset.target.y,
      z: preset.target.z,
      duration: 1.15,
      ease: 'power3.out',
    });
  }

  return {
    showClosedIntro,
    playFullSequence: () => goToPage(0),
    openBookAction,
    closeBookAction,
    resetCameraSmooth,
    goToStep: goToPage,
    nextStep,
    prevStep,
    isBookOpen: () => isBookOpen,
    getStepInfo: () => ({ current: currentPage, total: totalPages }),
    isCameraCinematic: () => false,
    dispose() {
      killActiveTimeline();
    },
  };
}
