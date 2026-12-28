import gsap from 'gsap';

/**
 * Orchestrates the complete 9-phase cinematic GSAP sequence:
 *  Phase 1 — Magic Appearance
 *  Phase 2 — Book Appearance
 *  Phase 3 — Book Opening
 *  Phase 4 — Golden Platform
 *  Phase 5 — Candle Appearance
 *  Phase 6 — Snow Globe
 *  Phase 7 — Dancing Character
 *  Phase 8 — Snowfall
 *  Phase 9 — Cinematic Camera
 *
 * Also handles clean Open Book / Close Book / Replay actions at any moment.
 */
export function createAnimationController({
  sceneObj,
  lighting,
  cameraObj,
  controls,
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
  onPhaseChange,
  onStepChange,
}) {
  const state = {
    ornamentOpacity: 0,
    bookOpacity: 0,
    bookScale: 0.84,
    bookOpen: 0,
    pageFlip: 0,
    pedestalReveal: 0,
    candleReveal: 0,
    flamePower: 0,
    globeReveal: 0,
    dancerReveal: 0,
    danceBlend: 0,
    snowReveal: 0,
    carouselReveal: 0,
    photoReveal: 0,
    videoReveal: 0,
    gatherFactor: 1,
    goldDustOpacity: 0.85,
    bookGlow: 0,
    globeLight: 0,
    dancerLight: 0,
    beamIntensity: 0,
    auraOpacity: 0,
    backHaloOpacity: 0,
  };

  let masterTl = null;
  let quickBookTl = null;
  let pageTurnTl = null;
  let isCameraCinematic = true;
  let currentPage = 0; // 0: Snow Globe, 1: Carousel, 2: 2K Night Photo, 3: Video + Audio
  let flipDirection = 1;
  const totalPages = 4;

  function setPage(idx) {
    currentPage = Math.max(0, Math.min(totalPages - 1, idx));
    onStepChange?.(currentPage, totalPages);
  }

  function applyState() {
    magicOrnament.setOpacity(state.ornamentOpacity);
    book.setOpacity(state.bookOpacity);
    book.group.scale.setScalar(state.bookScale);
    book.setOpenProgress(state.bookOpen);
    book.setPageFlipWave(state.pageFlip, flipDirection);
    pedestal.setReveal(state.pedestalReveal);
    candles.setReveal(state.candleReveal);
    candles.setFlameIntensity(state.flamePower);
    snowGlobe.setReveal(state.globeReveal);
    character.setReveal(state.dancerReveal);
    carousel?.setReveal(state.carouselReveal);
    photoStage?.setReveal(state.photoReveal);
    videoStage?.setReveal(state.videoReveal);
    danceAnimator.setDanceBlend(state.danceBlend);
    particles.setSnowReveal(state.snowReveal);
    particles.setGatherFactor(state.gatherFactor);
    particles.setGoldOpacity(state.goldDustOpacity);

    lighting.bookGlowLight.intensity = state.bookGlow;
    lighting.globeInnerLight.intensity = state.globeLight;
    lighting.dancerKeyLight.intensity = state.dancerLight;
    sceneObj.lightBeam.material.uniforms.uIntensity.value = state.beamIntensity;
    sceneObj.auraDisc.material.opacity = state.auraOpacity;
    sceneObj.backHalo.material.opacity = state.backHaloOpacity;
  }

  function resetToStart() {
    if (masterTl) {
      masterTl.kill();
      masterTl = null;
    }
    if (quickBookTl) {
      quickBookTl.kill();
      quickBookTl = null;
    }
    if (pageTurnTl) {
      pageTurnTl.kill();
      pageTurnTl = null;
    }
    setPage(0);
    Object.assign(state, {
      ornamentOpacity: 0,
      bookOpacity: 0,
      bookScale: 0.86,
      bookOpen: 0,
      pageFlip: 0,
      pedestalReveal: 0,
      candleReveal: 0,
      flamePower: 0,
      globeReveal: 0,
      dancerReveal: 0,
      danceBlend: 0,
      snowReveal: 0,
      carouselReveal: 0,
      photoReveal: 0,
      videoReveal: 0,
      gatherFactor: 1,
      goldDustOpacity: 0.9,
      bookGlow: 0,
      globeLight: 0,
      dancerLight: 0,
      beamIntensity: 0,
      auraOpacity: 0,
      backHaloOpacity: 0,
    });
    danceAnimator.reset();
    applyState();

    const introCam = cameraObj.getResponsivePreset('intro');
    cameraObj.camera.position.copy(introCam.position);
    controls.target.copy(introCam.target);
    controls.update();
  }

  /**
   * Initial resting state: book stays gracefully CLOSED floating in deep cosmos,
   * waiting for the user to click the "Ochish" (Open) button!
   */
  function showClosedIntro() {
    resetToStart();
    isCameraCinematic = false;
    controls.enabled = true;
    setPage(0);

    Object.assign(state, {
      ornamentOpacity: 0,
      bookOpacity: 1,
      bookScale: 1,
      bookOpen: 0,
      pageFlip: 0,
      pedestalReveal: 0,
      candleReveal: 0,
      flamePower: 0,
      globeReveal: 0,
      dancerReveal: 0,
      danceBlend: 0,
      snowReveal: 0,
      carouselReveal: 0,
      photoReveal: 0,
      videoReveal: 0,
      gatherFactor: 0,
      goldDustOpacity: 0.85,
      bookGlow: 0,
      globeLight: 0,
      dancerLight: 0,
      beamIntensity: 0,
      auraOpacity: 0.55,
      backHaloOpacity: 0.42,
    });
    applyState();

    const bookCam = cameraObj.getResponsivePreset('bookApproach');
    cameraObj.camera.position.copy(bookCam.position);
    controls.target.copy(bookCam.target);
    controls.update();
    onPhaseChange?.('Sehrli kitob · Ochish tugmasini bosing', false);
  }

  function playFullSequence() {
    resetToStart();
    isCameraCinematic = true;
    controls.enabled = false;

    const bookApproach = cameraObj.getResponsivePreset('bookApproach');
    const openingCam = cameraObj.getResponsivePreset('opening');
    const globeRevealCam = cameraObj.getResponsivePreset('globeReveal');
    const heroCam = cameraObj.getResponsivePreset('hero');

    masterTl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      onUpdate: applyState,
      onComplete: () => {
        isCameraCinematic = false;
        controls.enabled = true;
        setPage(0);
        onPhaseChange?.('1-sahifa · Sehrli vals', true);
      },
    });

    // PHASE 1 — Magic Appearance (0.0s – 2.2s)
    masterTl.call(() => onPhaseChange?.('1-bosqich · Sehrli paydo bo‘lish', false), null, 0.0);
    masterTl.to(state, { ornamentOpacity: 1, duration: 1.35, ease: 'power2.out' }, 0.15);
    masterTl.to(state, { backHaloOpacity: 0.35, duration: 1.8, ease: 'power2.out' }, 0.25);

    // PHASE 2 — Book Appearance (2.2s – 4.3s)
    masterTl.call(() => onPhaseChange?.('2-bosqich · Sehrli kitob', false), null, 2.2);
    masterTl.to(state, { ornamentOpacity: 0, duration: 0.95, ease: 'power2.in' }, 2.2);
    masterTl.to(state, { gatherFactor: 0.25, duration: 1.7 }, 2.3);
    masterTl.to(state, { bookOpacity: 1, bookScale: 1, duration: 1.65, ease: 'power3.out' }, 2.4);
    masterTl.to(state, { auraOpacity: 0.55, duration: 1.6 }, 2.6);
    masterTl.to(
      cameraObj.camera.position,
      { x: bookApproach.position.x, y: bookApproach.position.y, z: bookApproach.position.z, duration: 2.0 },
      2.3
    );
    masterTl.to(
      controls.target,
      { x: bookApproach.target.x, y: bookApproach.target.y, z: bookApproach.target.z, duration: 2.0 },
      2.3
    );

    // PHASE 3 — Book Opening (4.3s – 6.9s)
    masterTl.call(() => onPhaseChange?.('3-bosqich · Varaqlar ochilmoqda', false), null, 4.3);
    masterTl.to(state, { bookOpen: 1, duration: 2.45, ease: 'power2.inOut' }, 4.35);
    masterTl.to(state, { bookGlow: 10.5, beamIntensity: 1.0, gatherFactor: 0, duration: 2.1 }, 4.55);
    masterTl.to(
      cameraObj.camera.position,
      { x: openingCam.position.x, y: openingCam.position.y, z: openingCam.position.z, duration: 2.3 },
      4.35
    );
    masterTl.to(
      controls.target,
      { x: openingCam.target.x, y: openingCam.target.y, z: openingCam.target.z, duration: 2.3 },
      4.35
    );

    // PHASE 4 — Golden Platform (6.7s – 8.4s)
    masterTl.call(() => onPhaseChange?.('4-bosqich · Oltin platforma', false), null, 6.7);
    masterTl.to(state, { pedestalReveal: 1, duration: 1.6, ease: 'power3.out' }, 6.75);
    masterTl.to(state, { auraOpacity: 0.85, duration: 1.4 }, 6.9);

    // PHASE 5 — Candle Appearance (8.1s – 9.8s)
    masterTl.call(() => onPhaseChange?.('5-bosqich · Shamlar yorug‘ligi', false), null, 8.1);
    masterTl.to(state, { candleReveal: 1, duration: 1.25, ease: 'back.out(1.25)' }, 8.15);
    masterTl.to(state, { flamePower: 1, duration: 0.85, ease: 'power2.out' }, 8.85);
    masterTl.to(state, { bookGlow: 5.5, beamIntensity: 0.55, duration: 1.3 }, 8.6);

    // PHASE 6 — Snow Globe (9.5s – 11.4s)
    masterTl.call(() => onPhaseChange?.('6-bosqich · Billur qor shari', false), null, 9.5);
    masterTl.to(state, { globeReveal: 1, duration: 1.65, ease: 'power3.out' }, 9.55);
    masterTl.to(state, { globeLight: 6.2, dancerLight: 4.8, backHaloOpacity: 0.88, duration: 1.6 }, 9.8);
    masterTl.to(
      cameraObj.camera.position,
      { x: globeRevealCam.position.x, y: globeRevealCam.position.y, z: globeRevealCam.position.z, duration: 1.9 },
      9.6
    );
    masterTl.to(
      controls.target,
      { x: globeRevealCam.target.x, y: globeRevealCam.target.y, z: globeRevealCam.target.z, duration: 1.9 },
      9.6
    );

    // PHASE 7 — Dancing Couple (11.1s – 12.6s)
    masterTl.call(() => onPhaseChange?.('7-bosqich · Juftlik raqsi', false), null, 11.1);
    masterTl.to(state, { dancerReveal: 1, duration: 1.15, ease: 'back.out(1.3)' }, 11.15);
    masterTl.to(state, { danceBlend: 1, duration: 1.35, ease: 'power2.inOut' }, 11.55);

    // PHASE 8 — Snowfall (12.2s – 13.7s)
    masterTl.call(() => onPhaseChange?.('8-bosqich · Qishki qor yog‘ishi', false), null, 12.2);
    masterTl.to(state, { snowReveal: 1, duration: 1.5, ease: 'power2.out' }, 12.25);
    masterTl.to(state, { goldDustOpacity: 0.72, duration: 1.2 }, 12.25);

    // PHASE 9 — Cinematic Camera Hero Framing (13.4s – 16.0s)
    masterTl.call(() => onPhaseChange?.('9-bosqich · Kinematografik yakun', false), null, 13.4);
    masterTl.to(
      cameraObj.camera.position,
      { x: heroCam.position.x, y: heroCam.position.y, z: heroCam.position.z, duration: 2.6, ease: 'power3.inOut' },
      13.4
    );
    masterTl.to(
      controls.target,
      { x: heroCam.target.x, y: heroCam.target.y, z: heroCam.target.z, duration: 2.6, ease: 'power3.inOut' },
      13.4
    );
  }

  /**
   * Opens a specific magical book page with a real 3D page-turn animation!
   *  - Page 0 (`1 / 2`): Crystal Snow Globe & Waltzing Couple
   *  - Page 1 (`2 / 2`): Royal Horse Carousel (inspired by user's photo!)
   */
  function goToPage(targetIdx) {
    const nextIdx = Math.max(0, Math.min(totalPages - 1, targetIdx));

    if (masterTl) {
      masterTl.kill();
      masterTl = null;
    }
    if (quickBookTl) {
      quickBookTl.kill();
      quickBookTl = null;
    }
    if (pageTurnTl) {
      pageTurnTl.kill();
      pageTurnTl = null;
    }

    isCameraCinematic = false;
    controls.enabled = true;
    flipDirection = nextIdx >= currentPage ? 1 : -1;
    setPage(nextIdx);

    const heroCam = cameraObj.getResponsivePreset('hero');

    pageTurnTl = gsap.timeline({
      onUpdate: applyState,
    });

    // Ensure book & glowing candles are cleanly open
    pageTurnTl.to(
      state,
      { ornamentOpacity: 0, bookOpacity: 1, bookScale: 1, bookOpen: 1, candleReveal: 1, flamePower: 1, auraOpacity: 0.85, duration: 0.5 },
      0
    );

    // Hide all previous stage centerpieces smoothly before revealing the target page
    pageTurnTl.to(
      state,
      {
        snowReveal: 0,
        danceBlend: 0,
        dancerReveal: 0,
        globeReveal: 0,
        globeLight: 0,
        dancerLight: 0,
        pedestalReveal: 0,
        carouselReveal: 0,
        photoReveal: 0,
        videoReveal: 0,
        duration: 0.55,
        ease: 'power2.in',
      },
      0
    );

    // Real 3D forward/backward book page flip wave
    pageTurnTl.fromTo(
      state,
      { pageFlip: 0 },
      { pageFlip: 1, duration: 1.0, ease: 'power2.inOut', onComplete: () => { state.pageFlip = 0; } },
      0.26
    );

    if (nextIdx === 0) {
      onPhaseChange?.('1-sahifa · Sehrli qor shari', false);
      pageTurnTl.to(
        state,
        { pedestalReveal: 1, globeReveal: 1, dancerReveal: 1, danceBlend: 1, snowReveal: 1, bookGlow: 5.5, globeLight: 6.2, dancerLight: 4.8, beamIntensity: 0.52, backHaloOpacity: 0.88, duration: 1.05, ease: 'power3.out' },
        0.7
      );
    } else if (nextIdx === 1) {
      onPhaseChange?.('2-sahifa · Qirollik ot karuseli', false);
      pageTurnTl.to(
        state,
        { carouselReveal: 1, bookGlow: 4.5, beamIntensity: 0.38, backHaloOpacity: 0.62, duration: 1.1, ease: 'back.out(1.18)' },
        0.7
      );
    } else if (nextIdx === 2) {
      onPhaseChange?.('3-sahifa · Tungi sohil (4K · 3D zarralar)', false);
      pageTurnTl.to(
        state,
        { photoReveal: 1, bookGlow: 4.2, beamIntensity: 0.28, backHaloOpacity: 0.48, duration: 1.05, ease: 'power3.out' },
        0.7
      );
    } else if (nextIdx === 3) {
      onPhaseChange?.('4-sahifa · Video', false);
      pageTurnTl.to(
        state,
        { videoReveal: 1, bookGlow: 4.0, beamIntensity: 0.24, backHaloOpacity: 0.44, duration: 1.05, ease: 'power3.out' },
        0.7
      );
    }

    pageTurnTl.to(
      cameraObj.camera.position,
      { x: heroCam.position.x, y: heroCam.position.y, z: heroCam.position.z, duration: 1.2, ease: 'power3.out' },
      0.1
    );
    pageTurnTl.to(
      controls.target,
      { x: heroCam.target.x, y: heroCam.target.y, z: heroCam.target.z, duration: 1.2, ease: 'power3.out' },
      0.1
    );
  }

  function nextStep() {
    goToPage(currentPage + 1);
  }

  function prevStep() {
    goToPage(currentPage - 1);
  }

  function openBookAction() {
    if (masterTl) {
      masterTl.kill();
      masterTl = null;
    }
    if (pageTurnTl) {
      pageTurnTl.kill();
      pageTurnTl = null;
    }
    if (quickBookTl) quickBookTl.kill();
    isCameraCinematic = false;
    controls.enabled = true;
    onPhaseChange?.('Kitob ochilmoqda', false);

    quickBookTl = gsap.timeline({
      onUpdate: applyState,
      onComplete: () => onPhaseChange?.(currentPage === 1 ? '2-sahifa · Qirollik ot karuseli' : '1-sahifa · Sehrli vals', true),
    });
    const heroCam = cameraObj.getResponsivePreset('hero');
    quickBookTl.to(state, { ornamentOpacity: 0, bookOpacity: 1, bookScale: 1, pageFlip: 0, duration: 0.45 }, 0);
    quickBookTl.to(state, { bookOpen: 1, duration: 1.45, ease: 'power2.inOut' }, 0.05);
    quickBookTl.to(state, { candleReveal: 1, flamePower: 1, auraOpacity: 0.85, duration: 0.9, ease: 'power3.out' }, 0.85);
    quickBookTl.to(
      cameraObj.camera.position,
      { x: heroCam.position.x, y: heroCam.position.y, z: heroCam.position.z, duration: 1.65, ease: 'power3.inOut' },
      0.2
    );
    quickBookTl.to(
      controls.target,
      { x: heroCam.target.x, y: heroCam.target.y, z: heroCam.target.z, duration: 1.65, ease: 'power3.inOut' },
      0.2
    );

    if (currentPage === 1) {
      quickBookTl.to(state, { carouselReveal: 1, bookGlow: 4.5, beamIntensity: 0.38, backHaloOpacity: 0.62, duration: 1.0, ease: 'back.out(1.18)' }, 1.15);
    } else if (currentPage === 2) {
      quickBookTl.to(state, { photoReveal: 1, bookGlow: 4.2, beamIntensity: 0.28, backHaloOpacity: 0.48, duration: 1.0, ease: 'power3.out' }, 1.15);
    } else if (currentPage === 3) {
      quickBookTl.to(state, { videoReveal: 1, bookGlow: 4.0, beamIntensity: 0.24, backHaloOpacity: 0.44, duration: 1.0, ease: 'power3.out' }, 1.15);
    } else {
      quickBookTl.to(state, { pedestalReveal: 1, bookGlow: 5.5, beamIntensity: 0.55, duration: 0.9, ease: 'power3.out' }, 0.85);
      quickBookTl.to(
        state,
        { globeReveal: 1, dancerReveal: 1, danceBlend: 1, snowReveal: 1, globeLight: 6.2, dancerLight: 4.8, backHaloOpacity: 0.88, duration: 1.0, ease: 'power2.out' },
        1.15
      );
    }
  }

  function closeBookAction() {
    if (masterTl) {
      masterTl.kill();
      masterTl = null;
    }
    if (pageTurnTl) {
      pageTurnTl.kill();
      pageTurnTl = null;
    }
    if (quickBookTl) quickBookTl.kill();
    isCameraCinematic = false;
    controls.enabled = true;
    onPhaseChange?.('Kitob yopilmoqda', false);

    quickBookTl = gsap.timeline({
      onUpdate: applyState,
      onComplete: () => onPhaseChange?.('Kitob yopildi', false),
    });
    quickBookTl.to(
      state,
      { snowReveal: 0, danceBlend: 0, dancerReveal: 0, globeReveal: 0, carouselReveal: 0, photoReveal: 0, videoReveal: 0, globeLight: 0, dancerLight: 0, backHaloOpacity: 0.25, duration: 0.72 },
      0
    );
    quickBookTl.to(state, { flamePower: 0, candleReveal: 0, pedestalReveal: 0, bookGlow: 0, beamIntensity: 0, auraOpacity: 0.35, pageFlip: 0, duration: 0.72 }, 0.24);
    quickBookTl.to(state, { bookOpen: 0, duration: 1.4, ease: 'power2.inOut' }, 0.6);
  }

  function resetCameraSmooth() {
    const hero = cameraObj.getResponsivePreset('hero');
    controls.enabled = true;
    gsap.to(cameraObj.camera.position, {
      x: hero.position.x,
      y: hero.position.y,
      z: hero.position.z,
      duration: 1.15,
      ease: 'power3.out',
    });
    gsap.to(controls.target, {
      x: hero.target.x,
      y: hero.target.y,
      z: hero.target.z,
      duration: 1.15,
      ease: 'power3.out',
    });
  }

  return {
    showClosedIntro,
    playFullSequence,
    openBookAction,
    closeBookAction,
    resetCameraSmooth,
    goToStep: goToPage,
    nextStep,
    prevStep,
    getStepInfo: () => ({ current: currentPage, total: totalPages }),
    isCameraCinematic: () => isCameraCinematic,
    dispose() {
      if (masterTl) masterTl.kill();
      if (quickBookTl) quickBookTl.kill();
      if (pageTurnTl) pageTurnTl.kill();
    },
  };
}
