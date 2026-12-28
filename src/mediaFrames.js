import * as THREE from 'three';

/**
 * Shared ornate antique gold picture/cinema frame builder rising gracefully
 * out of the open Enchanted Book between the two glowing vintage candlesticks.
 */
function buildOrnateFrame(width, height, goldMat, velvetMat) {
  const frameGroup = new THREE.Group();
  const depth = 0.085;
  const thick = 0.095;

  // Inner dark burgundy velvet backing board
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(width + thick * 1.4, height + thick * 1.4, depth * 0.65),
    velvetMat
  );
  back.position.z = -depth * 0.45;
  back.castShadow = true;
  back.receiveShadow = true;
  frameGroup.add(back);

  // Outer carved golden frame rails
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + thick * 2, thick, depth), goldMat);
  topBar.position.set(0, height / 2 + thick / 2, 0);
  const botBar = topBar.clone();
  botBar.position.y = -(height / 2 + thick / 2);

  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(thick, height + thick * 2, depth), goldMat);
  leftBar.position.set(-(width / 2 + thick / 2), 0, 0);
  const rightBar = leftBar.clone();
  rightBar.position.x = width / 2 + thick / 2;

  frameGroup.add(topBar, botBar, leftBar, rightBar);

  // Stepped inner gold molding fillet
  const innerT = 0.024;
  const iTop = new THREE.Mesh(new THREE.BoxGeometry(width + innerT * 2, innerT, depth * 1.16), goldMat);
  iTop.position.set(0, height / 2 + innerT * 0.4, 0.012);
  const iBot = iTop.clone();
  iBot.position.y = -(height / 2 + innerT * 0.4);
  const iLeft = new THREE.Mesh(new THREE.BoxGeometry(innerT, height + innerT * 2, depth * 1.16), goldMat);
  iLeft.position.set(-(width / 2 + innerT * 0.4), 0, 0.012);
  const iRight = iLeft.clone();
  iRight.position.x = width / 2 + innerT * 0.4;
  frameGroup.add(iTop, iBot, iLeft, iRight);

  // Corner antique brass diamond rosettes
  const rosetteGeo = new THREE.OctahedronGeometry(0.068, 0);
  [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].forEach(([sx, sy]) => {
    const ros = new THREE.Mesh(rosetteGeo, goldMat);
    ros.scale.set(0.9, 0.9, 0.45);
    ros.position.set(sx * (width / 2 + thick / 2), sy * (height / 2 + thick / 2), depth * 0.48);
    frameGroup.add(ros);
  });

  // Ornate small top crown finial crest
  const crestArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.018, 8, 24, Math.PI),
    goldMat
  );
  crestArch.position.set(0, height / 2 + thick + 0.01, 0);
  const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), goldMat);
  crestGem.scale.set(0.85, 1.15, 0.45);
  crestGem.position.set(0, height / 2 + thick + 0.19, 0.01);
  frameGroup.add(crestArch, crestGem);

  // Elegant miniature sculpted easel base plinth sitting flush on the open book pages
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.72, 0.09, 0.46),
    goldMat
  );
  plinth.position.set(0, -(height / 2 + thick + 0.04), -0.02);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  frameGroup.add(plinth);

  const plinthTopTrim = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.78, 0.026, 0.5),
    velvetMat
  );
  plinthTopTrim.position.set(0, -(height / 2 + thick + 0.08), -0.02);
  frameGroup.add(plinthTopTrim);

  return frameGroup;
}

/**
 * PAGE 3 (`3 / 4`): FRAMELESS 3D PARTICLE (STARDUST) SCULPTURE
 * NO frame, NO velvet backing, NO blocky pixel cubes — the EXACT uploaded night
 * scene (man in black suit on wooden bench, Maiden's Tower, shimmering water
 * reflections, distant city lights) assembled 1-to-1 out of ultra-fine glowing
 * 3D particles floating freely in the starry night above the open Enchanted Book!
 */
export function createPhotoPageStage() {
  const root = new THREE.Group();
  root.name = 'PhotoPageStage';

  // Bigger heroic 4-SIDED 3D PARTICLE (STARDUST) HOLOGRAM SCULPTURE
  // Looks crisp, luminous & 1-to-1 from ALL 4 SIDES (Front, Right, Back, Left)!
  const sceneH = 2.68;
  const sceneW = 1.5;
  const halfDepth = sceneW * 0.5; // square 4-sided volumetric particle column!
  const baseOffsetY = 1.54;

  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(0, baseOffsetY, 0);
  root.add(cloudGroup);

  let pointsMesh = null;
  let pointsGeo = null;
  let pointsMat = null;

  function buildParticleSculpture(img) {
    // High crisp sampling per face in ONE single draw call (smooth 60 FPS!)
    const cols = 114;
    const rows = 202;

    const canvas = document.createElement('canvas');
    canvas.width = cols;
    canvas.height = rows;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, cols, rows);
    const data = ctx.getImageData(0, 0, cols, rows).data;

    const targets = [];
    const scattered = [];
    const colors = [];
    const sizes = [];
    const flags = []; // x = shimmerType, y = phase
    const normals = []; // outward face normal so back-facing side softly fades & NEVER muddies the front!

    const tmpColor = new THREE.Color();

    // 4 cardinal faces: Front (+Z), Right (+X), Back (-Z), Left (-X)
    const faces = [
      { yaw: 0, nx: 0, nz: 1 },
      { yaw: Math.PI / 2, nx: 1, nz: 0 },
      { yaw: Math.PI, nx: 0, nz: -1 },
      { yaw: -Math.PI / 2, nx: -1, nz: 0 },
    ];

    // Pre-sample visible pixels once to keep startup instant
    const samples = [];
    for (let r = 0; r < rows; r++) {
      const vNorm = r / (rows - 1);
      for (let c = 0; c < cols; c++) {
        const uNorm = c / (cols - 1);
        const idx = (r * cols + c) * 4;
        const rr = data[idx];
        const gg = data[idx + 1];
        const bb = data[idx + 2];
        const lum = (0.299 * rr + 0.587 * gg + 0.114 * bb) / 255;

        // Skip empty pure-black sky so all 4 sides float cleanly in deep starry cosmos
        if (vNorm < 0.37 && lum < 0.032) continue;
        if (lum < 0.016 && (r + c) % 2 !== 0) continue;

        // Subtle continuous 3D depth relief per face
        let relief = 0;
        let shimmerType = 0;
        if (vNorm < 0.38) {
          relief = 0.04;
          shimmerType = lum > 0.4 ? 2 : 0;
        } else if (vNorm < 0.56) {
          const inMan = uNorm > 0.62 && uNorm < 0.91 && vNorm > 0.4;
          const inTower = uNorm > 0.18 && uNorm < 0.43;
          if (inMan && lum > 0.028) relief = 0.1 + lum * 0.04;
          else if (inTower && lum > 0.036) {
            relief = 0.04 + lum * 0.03;
            shimmerType = lum > 0.5 ? 2 : 0;
          } else {
            relief = lum * 0.02;
            shimmerType = lum > 0.44 ? 2 : 0;
          }
        } else if (vNorm < 0.72) {
          const inMan = uNorm > 0.45 && uNorm < 0.93 && lum > 0.022;
          if (inMan && vNorm > 0.54) relief = 0.11 + lum * 0.035;
          else {
            const wt = (vNorm - 0.56) / 0.16;
            relief = THREE.MathUtils.lerp(0.01, 0.06, wt);
            shimmerType = lum > 0.14 ? 1 : 0;
          }
        } else {
          const bt = Math.min(1, (vNorm - 0.72) / 0.28);
          relief = THREE.MathUtils.lerp(0.11, 0.16, bt) + lum * 0.025;
          if (uNorm < 0.24 && lum > 0.12) shimmerType = 1;
        }

        tmpColor.setRGB(rr / 255, gg / 255, bb / 255, THREE.SRGBColorSpace);
        const lift = lum < 0.1 ? 1.24 : lum < 0.45 ? 1.12 : 1.06;

        samples.push({
          lx: (uNorm - 0.5) * sceneW,
          ly: (0.5 - vNorm) * sceneH,
          relief,
          shimmerType,
          r: Math.min(1, tmpColor.r * lift),
          g: Math.min(1, tmpColor.g * lift),
          b: Math.min(1, tmpColor.b * lift),
          baseSz: lum > 0.55 ? 2.85 : lum > 0.2 ? 2.4 : 2.0,
        });
      }
    }

    // Populate all 4 faces seamlessly around the vertical axis!
    for (let f = 0; f < faces.length; f++) {
      const face = faces[f];
      const cosY = Math.cos(face.yaw);
      const sinY = Math.sin(face.yaw);

      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        // Tiny organic jitter prevents rigid aliasing
        const jx = (Math.random() - 0.5) * 0.004;
        const jy = (Math.random() - 0.5) * 0.004;

        const lx = s.lx + jx;
        const ly = s.ly + jy;
        const lz = halfDepth + s.relief - 0.08;

        // Rotate local face point into 3D world-space face
        const wx = lx * cosY + lz * sinY;
        const wz = -lx * sinY + lz * cosY;

        targets.push(wx, ly, wz);
        normals.push(face.nx, 0, face.nz);

        // Swirling cosmic dust start position for magical assembly animation
        const ang = Math.random() * Math.PI * 2;
        const rad = 0.6 + Math.random() * 1.55;
        scattered.push(
          Math.cos(ang) * rad,
          (Math.random() - 0.5) * 2.5,
          Math.sin(ang) * rad
        );

        colors.push(s.r, s.g, s.b);
        sizes.push(s.baseSz + Math.random() * 0.35);
        flags.push(s.shimmerType, Math.random() * Math.PI * 2);
      }
    }

    pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute('position', new THREE.Float32BufferAttribute(targets, 3));
    pointsGeo.setAttribute('aScatter', new THREE.Float32BufferAttribute(scattered, 3));
    pointsGeo.setAttribute('aNormal', new THREE.Float32BufferAttribute(normals, 3));
    pointsGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    pointsGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    pointsGeo.setAttribute('aFlag', new THREE.Float32BufferAttribute(flags, 2));

    pointsMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uAssemble: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aScatter;
        attribute vec3 aNormal;
        attribute vec3 aColor;
        attribute float aSize;
        attribute vec2 aFlag;
        uniform float uTime;
        uniform float uAssemble;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float sType = aFlag.x;
          float phase = aFlag.y;

          float e = uAssemble * uAssemble * (3.0 - 2.0 * uAssemble);
          vec3 pos = mix(aScatter, position, e);

          // Gentle stardust shimmer
          float twinkle = 1.0;
          if (sType > 0.5 && sType < 1.5) {
            pos.y += sin(uTime * 2.5 + phase) * 0.004 * e;
            twinkle = 0.88 + 0.24 * sin(uTime * 3.2 + phase);
          } else if (sType >= 1.5) {
            twinkle = 0.9 + 0.22 * sin(uTime * 2.1 + phase);
          }

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vec3 viewDir = normalize(-mvPos.xyz);
          vec3 nView = normalize(normalMatrix * aNormal);

          // Directional hologram visibility: whichever side faces the camera shines 100% razor-sharp!
          // Rear/opposite sides smoothly fade out so back particles never clutter the front face!
          float facing = smoothstep(-0.18, 0.36, dot(nView, viewDir));
          float sideVisibility = mix(1.0, facing, e);

          vColor = aColor * twinkle;
          vAlpha = mix(0.45, 0.99, e) * sideVisibility;

          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = clamp(aSize * uPixelRatio * (14.4 / max(2.0, -mvPos.z)), 1.6, 8.8);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.03) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.16, d);
          gl_FragColor = vec4(vColor, core * vAlpha);
        }
      `,
    });

    pointsMesh = new THREE.Points(pointsGeo, pointsMat);
    pointsMesh.renderOrder = 16;
    cloudGroup.add(pointsMesh);
  }

  // Load 4K enhanced photo (fallback gracefully to 2K / original)
  const imgLoader = new Image();
  imgLoader.crossOrigin = 'anonymous';
  imgLoader.onload = () => buildParticleSculpture(imgLoader);
  imgLoader.onerror = () => {
    const fallback = new Image();
    fallback.crossOrigin = 'anonymous';
    fallback.onload = () => buildParticleSculpture(fallback);
    fallback.src = './media/page3_2k.jpg';
  };
  imgLoader.src = './media/page3_4k.jpg';

  let revealProgress = 0;

  return {
    group: root,
    setReveal(progress) {
      revealProgress = Math.max(0, Math.min(1, progress));
      root.visible = revealProgress > 0.005;
      if (pointsMat) {
        pointsMat.uniforms.uAssemble.value = revealProgress;
        pointsMat.uniforms.uOpacity.value = revealProgress;
      }
      root.position.y = THREE.MathUtils.lerp(-0.18, 0.12, revealProgress);
    },
    update(elapsed) {
      if (!root.visible) return;
      if (pointsMat) {
        pointsMat.uniforms.uTime.value = elapsed;
      }
      // Keep still facing the viewer; user can freely orbit around all 4 identical sharp particle faces!
      root.rotation.y = 0;
    },
    dispose() {
      if (pointsGeo) pointsGeo.dispose();
      if (pointsMat) pointsMat.dispose();
    },
  };
}

/**
 * PAGE 4 (`4 / 4`): Luxury golden-framed 3D cinema screen playing the user's
 * uploaded video (`./media/page4.mp4`) AS-IS with its original audio track!
 * Dynamically sizes the frame to match the video's exact aspect ratio (never stretches!).
 */
export function createVideoPageStage() {
  const root = new THREE.Group();
  root.name = 'VideoPageStage';

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#dfb354',
    metalness: 0.94,
    roughness: 0.2,
    envMapIntensity: 1.75,
  });

  const velvetMat = new THREE.MeshStandardMaterial({
    color: '#3f0a17',
    roughness: 0.76,
    metalness: 0.1,
  });

  const videoEl = document.createElement('video');
  videoEl.src = './media/page4.mp4';
  videoEl.loop = true;
  videoEl.playsInline = true;
  videoEl.preload = 'metadata';
  videoEl.crossOrigin = 'anonymous';
  videoEl.muted = false;
  videoEl.volume = 0.85;

  const videoTex = new THREE.VideoTexture(videoEl);
  videoTex.colorSpace = THREE.SRGBColorSpace;
  videoTex.minFilter = THREE.LinearFilter;
  videoTex.magFilter = THREE.LinearFilter;

  let frameGroup = null;
  let screenMesh = null;
  let baseOffsetY = 1.25;
  const videoLight = new THREE.PointLight('#ffe0a8', 0, 5.5, 1.6);
  root.add(videoLight);

  function buildScreenForAspect(aspect) {
    if (frameGroup) {
      root.remove(frameGroup);
      frameGroup.traverse((o) => {
        if (o.isMesh && o.geometry) o.geometry.dispose();
      });
    }
    if (screenMesh) {
      root.remove(screenMesh);
      screenMesh.geometry.dispose();
    }

    const safeAspect = Math.max(0.45, Math.min(2.1, aspect || 0.5625));
    const maxW = 2.45;
    const maxH = 2.24;
    let h = maxH;
    let w = h * safeAspect;
    if (w > maxW) {
      w = maxW;
      h = w / safeAspect;
    }

    baseOffsetY = h / 2 + 0.18;
    frameGroup = buildOrnateFrame(w, h, goldMat, velvetMat);
    frameGroup.position.y = baseOffsetY;
    root.add(frameGroup);

    const screenGeo = new THREE.PlaneGeometry(w, h);
    const screenMat = new THREE.MeshBasicMaterial({ map: videoTex });
    screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, baseOffsetY, 0.015);
    root.add(screenMesh);

    videoLight.position.set(0, baseOffsetY + 0.15, 1.0);
  }

  // Initial default vertical 9:16 screen; automatically adapts once video metadata loads!
  buildScreenForAspect(9 / 16);
  videoEl.addEventListener('loadedmetadata', () => {
    if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      buildScreenForAspect(videoEl.videoWidth / videoEl.videoHeight);
    }
  });

  let revealProgress = 0;
  let isPlaying = true;
  let isMuted = false;

  function play() {
    isPlaying = true;
    videoEl.muted = isMuted;
    const p = videoEl.play();
    if (p && typeof p.then === 'function') {
      p.catch(() => {
        // Fallback: if browser blocks unmuted autoplay, play silently until next click
        videoEl.muted = true;
        videoEl.play().catch(() => {});
      });
    }
  }

  function pause() {
    isPlaying = false;
    videoEl.pause();
  }

  function setMuted(muted) {
    isMuted = Boolean(muted);
    videoEl.muted = isMuted;
  }

  return {
    group: root,
    videoEl,
    play,
    pause,
    setMuted,
    isPlaying: () => isPlaying && !videoEl.paused,
    setReveal(progress) {
      revealProgress = Math.max(0, Math.min(1, progress));
      const ease = 1 - Math.pow(1 - revealProgress, 3);
      root.visible = revealProgress > 0.005;
      root.position.y = THREE.MathUtils.lerp(-0.6, 0.34, ease);
      root.scale.setScalar(THREE.MathUtils.lerp(0.62, 1.0, ease));
      videoLight.intensity = ease * 3.6;
    },
    update(elapsed) {
      if (!root.visible) return;
      root.rotation.y = Math.sin(elapsed * 0.35) * 0.025;
    },
    dispose() {
      videoEl.pause();
      videoEl.src = '';
      videoTex.dispose();
      goldMat.dispose();
      velvetMat.dispose();
      root.traverse((obj) => {
        if (obj.isMesh && obj.geometry) obj.geometry.dispose();
      });
    },
  };
}
