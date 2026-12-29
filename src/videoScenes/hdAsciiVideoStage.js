import * as THREE from 'three';

/**
 * Yagona HD ASCII Video Stage komponenti (1–12-sahifalar uchun 100% bir xil).
 *
 * - Barcha 12 sahifa bir xil o'lcham (`planeHeight`), markaz (`targetY`),
 *   pastki UV qirqish (`cropBottomUv`), rang o'tkazish (`toneMapped: false`)
 *   va silliq opacity fade-in / fade-out animatsiyasidan foydalanadi.
 * - Ovoz va video ijrosi barcha sahifalar uchun bir xil API orqali boshqariladi.
 */
export function createHdAsciiVideoStage({
  id = 'page',
  name = 'HdAsciiVideoStage',
  title = '',
  url,
  loop = false,
  planeHeight = 5.05,
  aspect = 720 / 928,
  targetY = 2.75,
  cropBottomUv = 0.055,
  defaultVolume = 0.85,
  maxAnisotropy = 1,
} = {}) {
  const root = new THREE.Group();
  root.name = name;
  root.visible = false;

  const videoEl = document.createElement('video');
  videoEl.src = url;
  videoEl.loop = Boolean(loop);
  videoEl.playsInline = true;
  videoEl.preload = 'metadata';
  videoEl.crossOrigin = 'anonymous';
  videoEl.muted = false;
  videoEl.volume = defaultVolume;

  const videoTex = new THREE.VideoTexture(videoEl);
  videoTex.colorSpace = THREE.SRGBColorSpace;
  videoTex.minFilter = THREE.LinearFilter;
  videoTex.magFilter = THREE.LinearFilter;
  videoTex.anisotropy = Math.max(1, maxAnisotropy);
  videoTex.generateMipmaps = false;

  const planeW = planeHeight * aspect;
  const geo = new THREE.PlaneGeometry(planeW, planeHeight);

  // Barcha sahifalarda pastki footer chizig'ini olib tashlash uchun yagona UV qirqish
  if (cropBottomUv > 0) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      if (uv.getY(i) < 0.5) uv.setY(i, cropBottomUv);
    }
    uv.needsUpdate = true;
  }

  const mat = new THREE.MeshBasicMaterial({
    map: videoTex,
    transparent: true,
    opacity: 0,
    side: THREE.FrontSide,
    toneMapped: false, // Videoning asl yorqinligi va kontrastini 1:1 saqlaydi
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, targetY, 0);
  root.add(mesh);

  // Video o'lchami yuklanganda proporsiyani avtomatik tekislash
  const onMetadata = () => {
    if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      const realAspect = videoEl.videoWidth / videoEl.videoHeight;
      mesh.scale.set((planeHeight * realAspect) / planeW, 1, 1);
    }
  };
  videoEl.addEventListener('loadedmetadata', onMetadata);

  let isMuted = false;
  let isActive = false;
  let revealProgress = 0;

  function play({ fromStart = false } = {}) {
    if (fromStart) {
      try {
        videoEl.currentTime = 0;
      } catch {
        // Metadata yuklanishidan oldingi seek xatosini e'tiborsiz qoldiramiz
      }
    }
    videoEl.muted = isMuted;
    const p = videoEl.play();
    if (p && typeof p.then === 'function') {
      p.catch(() => {
        // Autoplay cheklovi bo'lsa, ovozsiz rejimda xavfsiz davom etadi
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
    id,
    name,
    title,
    group: root,
    videoEl,
    play,
    pause,
    restart,
    setMuted,
    setPlaying(shouldPlay) {
      if (shouldPlay && isActive) {
        play({ fromStart: false });
      } else {
        pause();
      }
    },
    isPlaying: () => !videoEl.paused && !videoEl.ended,
    getReveal: () => revealProgress,
    setReveal(progress) {
      const p = Math.max(0, Math.min(1, progress));
      revealProgress = p;
      const wasActive = isActive;
      isActive = p > 0.005;
      root.visible = isActive;
      mat.opacity = p;
      mat.depthWrite = p > 0.98;
      // Sahifa o'tganda yumshoq masshtab effekti (barcha 12 sahifa uchun bir xil)
      const s = 0.965 + 0.035 * p;
      root.scale.setScalar(s);
      if (!isActive && wasActive) {
        pause();
      }
    },
    update() {
      // VideoTexture native 30 FPS da GPU orqali avtomatik yangilanadi
    },
    dispose() {
      videoEl.removeEventListener('loadedmetadata', onMetadata);
      videoEl.pause();
      videoEl.src = '';
      videoTex.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
