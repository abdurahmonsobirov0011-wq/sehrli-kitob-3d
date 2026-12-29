import * as THREE from 'three';

/**
 * PAGE 3 (`3 / 12`): Crystal-Clear Native 4K Portrait Photo Stage (`page3_4k.jpg`)
 * Stands cleanly above the open Enchanted Book spine on a pure velvet-black backdrop.
 * Zero ASCII noise, zero blur, true 1-to-1 colors (`toneMapped: false`).
 */
export function createPhotoPageStage() {
  const root = new THREE.Group();
  root.name = 'PhotoPageStage';

  const planeHeight = 3.05;
  const defaultAspect = 2160 / 3840;
  const baseW = planeHeight * defaultAspect;

  const geo = new THREE.PlaneGeometry(baseW, planeHeight);
  const loader = new THREE.TextureLoader();

  const mat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: false,
    side: THREE.FrontSide,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, planeHeight / 2 + 0.42, 0);
  root.add(mesh);

  let activeTex = null;

  function applyTexture(tex) {
    if (activeTex) activeTex.dispose();
    activeTex = tex;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    mat.map = tex;
    mat.needsUpdate = true;

    if (tex.image && tex.image.width > 0 && tex.image.height > 0) {
      const realAspect = tex.image.width / tex.image.height;
      mesh.scale.set((planeHeight * realAspect) / baseW, 1, 1);
    }
  }

  loader.load(
    './media/page3_4k.jpg',
    applyTexture,
    undefined,
    () => {
      loader.load('./media/page3_2k.jpg', applyTexture, undefined, () => {
        loader.load('./media/page3_original.jpg', applyTexture);
      });
    }
  );

  let revealProgress = 0;

  return {
    group: root,
    setReveal(progress) {
      revealProgress = Math.max(0, Math.min(1, progress));
      root.visible = revealProgress > 0.005;
    },
    update() {},
    dispose() {
      if (activeTex) activeTex.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * PAGE 4 (`4 / 12`): Crystal-Clear Native HD Portrait Video Stage (`page4.mp4`)
 * Stands cleanly above the open Enchanted Book spine on a pure velvet-black backdrop.
 * Zero ASCII noise, zero blur, instant playback, original audio!
 */
export function createVideoPageStage() {
  const root = new THREE.Group();
  root.name = 'VideoPageStage';

  const planeHeight = 3.05;
  const defaultAspect = 720 / 1280;
  const baseW = planeHeight * defaultAspect;

  const videoEl = document.createElement('video');
  videoEl.src = './media/page4.mp4';
  videoEl.loop = false;
  videoEl.playsInline = true;
  videoEl.preload = 'metadata';
  videoEl.crossOrigin = 'anonymous';
  videoEl.muted = false;
  videoEl.volume = 0.85;

  const videoTex = new THREE.VideoTexture(videoEl);
  videoTex.colorSpace = THREE.SRGBColorSpace;
  videoTex.minFilter = THREE.LinearFilter;
  videoTex.magFilter = THREE.LinearFilter;
  videoTex.generateMipmaps = false;

  const geo = new THREE.PlaneGeometry(baseW, planeHeight);
  const mat = new THREE.MeshBasicMaterial({
    map: videoTex,
    transparent: false,
    side: THREE.FrontSide,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, planeHeight / 2 + 0.42, 0);
  root.add(mesh);

  videoEl.addEventListener('loadedmetadata', () => {
    if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      const realAspect = videoEl.videoWidth / videoEl.videoHeight;
      mesh.scale.set((planeHeight * realAspect) / baseW, 1, 1);
    }
  });

  let isMuted = false;
  let isActive = false;

  function play({ fromStart = false } = {}) {
    if (fromStart) {
      try {
        videoEl.currentTime = 0;
      } catch {
        // Ignore seek before metadata loads
      }
    }
    videoEl.muted = isMuted;
    const p = videoEl.play();
    if (p && typeof p.then === 'function') {
      p.catch(() => {
        videoEl.muted = true;
        videoEl.play().catch(() => {});
      });
    }
  }

  function pause() {
    videoEl.pause();
  }

  function setMuted(muted) {
    isMuted = Boolean(muted);
    videoEl.muted = isMuted;
  }

  function restart() {
    play({ fromStart: true });
  }

  return {
    group: root,
    videoEl,
    play,
    pause,
    restart,
    setMuted,
    setPlaying(shouldPlay) {
      if (shouldPlay && isActive) play({ fromStart: false });
      else pause();
    },
    isPlaying: () => !videoEl.paused && !videoEl.ended,
    setReveal(progress) {
      const p = Math.max(0, Math.min(1, progress));
      const wasActive = isActive;
      isActive = p > 0.005;
      root.visible = isActive;
      if (!isActive && wasActive) pause();
    },
    update() {},
    dispose() {
      videoEl.pause();
      videoEl.src = '';
      videoTex.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
