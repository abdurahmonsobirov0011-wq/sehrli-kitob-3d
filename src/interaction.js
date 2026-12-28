import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Pure Web Audio API magical music-box waltz & soft winter sparkle pad.
 * Zero external audio files required — plays nostalgia-evoking celesta chords!
 */
function createMagicalSoundscape() {
  let ctx = null;
  let masterGain = null;
  let scheduler = null;
  let enabled = false;
  let noteStep = 0;

  // User-supplied songs loaded from PHP/SQL backend or public/music/playlist.json (pre-populated defaults prevent click race!)
  let playlist = {
    page1: 'page1.m4a',
    page2: 'page2.m4a',
    page3: 'page3.mp3',
    tracks: ['page1.m4a', 'page2.m4a', 'page3.mp3'],
  };
  let activePageIdx = 0;
  let audioEl = null;
  let activeTrackUrl = '';

  // Try PHP + SQL backend API first, fall back cleanly to static playlist.json
  function applyPlaylistData(data) {
    if (data && typeof data === 'object') {
      playlist = {
        page1: typeof data.page1 === 'string' && data.page1.trim() ? data.page1.trim() : playlist.page1,
        page2: typeof data.page2 === 'string' && data.page2.trim() ? data.page2.trim() : playlist.page2,
        page3: typeof data.page3 === 'string' && data.page3.trim() ? data.page3.trim() : playlist.page3,
        tracks: Array.isArray(data.tracks) && data.tracks.length ? data.tracks.filter(Boolean) : playlist.tracks,
      };
    }
  }

  fetch('./backend/api/tracks.php')
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error('no-php'))))
    .then((data) => {
      if (data && data.ok) {
        applyPlaylistData(data);
      } else {
        throw new Error('api-error');
      }
    })
    .catch(() => {
      fetch('./music/playlist.json')
        .then((res) => (res.ok ? res.json() : null))
        .then(applyPlaylistData)
        .catch(() => {});
    });

  function getTrackForPage(pageIdx) {
    const pick = pageIdx === 2 ? playlist.page3 : pageIdx === 1 ? playlist.page2 : playlist.page1;
    const file = pick || playlist.tracks[pageIdx] || playlist.tracks[0] || '';
    if (!file) return '';
    return file.startsWith('http') || file.startsWith('./') || file.startsWith('/')
      ? file
      : `./music/${file}`;
  }

  function stopSynth() {
    if (scheduler) {
      window.clearInterval(scheduler);
      scheduler = null;
    }
  }

  function stopAudioEl() {
    if (audioEl) {
      audioEl.pause();
    }
  }

  // Romantic Bollywood/waltz-flavored pentatonic-minor music box motif (Hz)
  const melody = [
    523.25, 659.25, 783.99, 987.77, 880.0, 783.99,
    659.25, 587.33, 659.25, 783.99, 659.25, 523.25,
    493.88, 587.33, 739.99, 880.0, 783.99, 659.25,
    587.33, 493.88, 523.25, 659.25, 783.99, 1046.5,
  ];
  const bass = [130.81, 146.83, 164.81, 130.81];

  function playChime(freq, duration = 1.9, gainLevel = 0.085, wave = 'sine') {
    if (!ctx || !masterGain || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2.0, now);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.18, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gainLevel, now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    harm.connect(harmGain);
    harmGain.connect(env);
    env.connect(masterGain);

    osc.start(now);
    harm.start(now);
    osc.stop(now + duration + 0.05);
    harm.stop(now + duration + 0.05);
  }

  function startSynth() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.36;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!scheduler) {
      playChime(melody[0], 2.2, 0.09);
      scheduler = window.setInterval(() => {
        if (!enabled) return;
        const note = melody[noteStep % melody.length];
        playChime(note, 2.05, 0.085, 'sine');
        if (noteStep % 6 === 0) {
          const bNote = bass[Math.floor(noteStep / 6) % bass.length];
          playChime(bNote, 3.8, 0.05, 'triangle');
        }
        noteStep += 1;
      }, 640);
    }
    return true;
  }

  function startCurrentTrack() {
    const url = getTrackForPage(activePageIdx);
    if (!url) {
      stopAudioEl();
      return startSynth();
    }
    stopSynth();
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.loop = true;
      audioEl.preload = 'metadata'; // streams on demand — keeps memory tiny!
      audioEl.volume = 0.65;
    }
    if (activeTrackUrl !== url) {
      // Gracefully swap source without piling up Audio objects in RAM
      audioEl.pause();
      activeTrackUrl = url;
      audioEl.src = url;
      audioEl.currentTime = 0;
    }
    const playPromise = audioEl.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.catch(() => {
        // If browser blocks autoplay before user gesture, wait silently for next click
      });
    }
    return true;
  }

  function stop() {
    enabled = false;
    stopSynth();
    stopAudioEl();
  }

  return {
    setPage(pageIdx) {
      activePageIdx = pageIdx;
      if (enabled) {
        startCurrentTrack();
      }
    },
    /**
     * Automatically starts the song for the given page on user interaction
     * (unless the user explicitly muted sound).
     */
    playPageAuto(pageIdx) {
      activePageIdx = pageIdx;
      enabled = true;
      return startCurrentTrack();
    },
    pauseAuto() {
      enabled = false;
      stopSynth();
      stopAudioEl();
    },
    isEnabled: () => enabled,
    toggle() {
      if (enabled) {
        stop();
        return false;
      }
      enabled = true;
      return startCurrentTrack();
    },
    dispose() {
      stop();
      if (audioEl) {
        audioEl.src = '';
        audioEl = null;
      }
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}

/**
 * Connects OrbitControls (mouse & touch pinch/drag), every UI control button,
 * Snow Intensity slider, bidirectional Camera Zoom slider, Reset Camera,
 * Sound toggle, and responsive mobile Controls drawer toggle.
 */
export function setupInteractions({
  cameraObj,
  domElement,
  animationController,
  danceAnimator,
  carousel,
  videoStage,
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
  controls.maxPolarAngle = Math.PI * 0.485; // keep camera gracefully above stage floor
  controls.target.set(0, 1.45, 0);

  const soundscape = createMagicalSoundscape();

  // DOM references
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

  function syncSoundButtonUI(active) {
    if (iconSoundOn) iconSoundOn.style.display = active ? '' : 'none';
    if (iconSoundOff) iconSoundOff.style.display = active ? 'none' : '';
    if (labelSound) labelSound.textContent = active ? 'Ovoz yoniq' : 'Ovoz o‘chiq';
    btnSound?.setAttribute('aria-pressed', String(active));
    btnSound?.classList.toggle('is-active', active);
  }

  function tryAutoPlayPage(pageIdx) {
    if (pageIdx === 3) {
      // PAGE 4 — play uploaded video WITH its own original audio (pause background music so zero overlap!)
      soundscape.pauseAuto();
      if (videoStage) {
        videoStage.setMuted(userMuted);
        videoStage.play();
      }
      syncSoundButtonUI(!userMuted);
      return;
    }

    // Leave Page 4 -> pause video immediately
    videoStage?.pause();

    if (userMuted) return;
    if (pageIdx === 0 || pageIdx === 1 || pageIdx === 2) {
      soundscape.playPageAuto(pageIdx);
      syncSoundButtonUI(true);
    }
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
    if (currentIdx !== 3) {
      videoStage?.pause();
      soundscape.setPage(currentIdx);
    }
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

  // Button listeners
  const onReplay = () => {
    animationController.playFullSequence();
    tryAutoPlayPage(0);
  };
  const onOpen = () => {
    const info = animationController.getStepInfo();
    animationController.openBookAction();
    tryAutoPlayPage(info.current);
  };
  const onClose = () => {
    animationController.closeBookAction();
    soundscape.pauseAuto();
    videoStage?.pause();
    syncSoundButtonUI(false);
  };
  const onToggleDance = () => {
    const nextState = !danceAnimator.isPlaying();
    danceAnimator.setPlaying(nextState);
    carousel?.setPlaying(nextState);
    const info = animationController.getStepInfo();
    if (info.current === 3 && videoStage) {
      if (nextState) videoStage.play();
      else videoStage.pause();
    }
    if (iconDancePause) iconDancePause.style.display = nextState ? '' : 'none';
    if (iconDancePlay) iconDancePlay.style.display = nextState ? 'none' : '';
    if (labelDance) labelDance.textContent = nextState ? 'Pauza' : 'Davom';
    btnDance?.classList.toggle('is-active', !nextState);
  };
  const onResetCamera = () => {
    animationController.resetCameraSmooth();
  };
  const onPrevPage = () => {
    animationController.prevStep();
    const info = animationController.getStepInfo();
    tryAutoPlayPage(info.current);
  };
  const onNextPage = () => {
    animationController.nextStep();
    const info = animationController.getStepInfo();
    tryAutoPlayPage(info.current);
  };
  const onKeyDown = (e) => {
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.key === 'ArrowRight') {
      animationController.nextStep();
      tryAutoPlayPage(animationController.getStepInfo().current);
    } else if (e.key === 'ArrowLeft') {
      animationController.prevStep();
      tryAutoPlayPage(animationController.getStepInfo().current);
    }
  };
  const onToggleSound = () => {
    const info = animationController.getStepInfo();
    if (info.current === 3 && videoStage) {
      userMuted = !userMuted;
      videoStage.setMuted(userMuted);
      if (!userMuted) videoStage.play();
      syncSoundButtonUI(!userMuted);
      return;
    }
    const active = soundscape.toggle();
    userMuted = !active;
    syncSoundButtonUI(active);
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
  btnDance?.addEventListener('click', onToggleDance);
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

  // Keep mobile screens unobstructed by collapsing the glass control dock initially & on narrow resize
  const syncDockCollapse = () => {
    if (!controlDock) return;
    if (window.innerWidth <= 720) {
      controlDock.classList.add('is-collapsed');
      controlsToggle?.setAttribute('aria-expanded', 'false');
    } else {
      controlDock.classList.remove('is-collapsed');
      controlsToggle?.setAttribute('aria-expanded', 'true');
    }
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
      soundscape.dispose();
      btnReplay?.removeEventListener('click', onReplay);
      btnOpen?.removeEventListener('click', onOpen);
      btnClose?.removeEventListener('click', onClose);
      btnDance?.removeEventListener('click', onToggleDance);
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
