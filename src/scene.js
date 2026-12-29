import * as THREE from 'three';

/**
 * Creates the core Three.js scene with deep obsidian backdrop,
 * subtle atmospheric depth fog, and a sleek invisible dark stage plane
 * that softly catches warm golden candlelight shadows beneath the book.
 */
export function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#03020a');
  scene.fog = new THREE.FogExp2('#04030c', 0.016);

  // --- COSMIC DEEP-SPACE NEBULA SKY DOME (PRE-BAKED CANVAS TEXTURE — 20x FASTER THAN PER-PIXEL 3D NOISE!) ---
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 1024;
  skyCanvas.height = 512;
  const sctx = skyCanvas.getContext('2d');
  const sbg = sctx.createLinearGradient(0, 0, 0, 512);
  sbg.addColorStop(0.0, '#040310');
  sbg.addColorStop(0.45, '#0b0622');
  sbg.addColorStop(0.58, '#160a2e');
  sbg.addColorStop(0.75, '#09061b');
  sbg.addColorStop(1.0, '#020108');
  sctx.fillStyle = sbg;
  sctx.fillRect(0, 0, 1024, 512);

  // Swirling cosmic nebula clouds (indigo, violet, soft rose, dusty blue)
  const nebulae = [
    { x: 240, y: 210, r: 240, c0: 'rgba(116, 48, 168, 0.34)', c1: 'rgba(40, 18, 96, 0)' },
    { x: 520, y: 170, r: 290, c0: 'rgba(52, 86, 178, 0.28)', c1: 'rgba(16, 30, 88, 0)' },
    { x: 760, y: 245, r: 250, c0: 'rgba(156, 48, 114, 0.28)', c1: 'rgba(58, 16, 52, 0)' },
    { x: 390, y: 310, r: 220, c0: 'rgba(118, 62, 182, 0.22)', c1: 'rgba(34, 18, 72, 0)' },
    { x: 920, y: 180, r: 210, c0: 'rgba(72, 128, 212, 0.22)', c1: 'rgba(18, 32, 88, 0)' },
  ];
  nebulae.forEach(({ x, y, r, c0, c1 }) => {
    const ng = sctx.createRadialGradient(x, y, 8, x, y, r);
    ng.addColorStop(0, c0);
    ng.addColorStop(1, c1);
    sctx.fillStyle = ng;
    sctx.fillRect(0, 0, 1024, 512);
  });

  // Subtle baked distant dust stars so the background stays rich & velvety
  for (let i = 0; i < 650; i++) {
    const sx = Math.random() * 1024;
    const sy = Math.random() * 512;
    const sr = 0.4 + Math.random() * 1.1;
    sctx.fillStyle = `rgba(235, 240, 255, ${0.18 + Math.random() * 0.55})`;
    sctx.fillRect(sx, sy, sr, sr);
  }

  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const skyGeo = new THREE.SphereGeometry(42, 32, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'CosmicNebulaDome';
  scene.add(skyDome);

  // --- TWINKLING 3D STARFIELD SURROUNDING THE BOOK (optimized count!) ---
  const starCount = 850;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);

  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#cfe3ff'),
    new THREE.Color('#ffe5b0'),
    new THREE.Color('#e6c9ff'),
    new THREE.Color('#ffd0e2'),
  ];

  for (let i = 0; i < starCount; i++) {
    // Spherical shell around book (radius 8..38 so stars never clip inside book/globe!)
    const r = 8.5 + Math.random() * 28.0;
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 1.2;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const c = palette[Math.floor(Math.random() * palette.length)];
    const bright = 0.55 + Math.random() * 0.45;
    starColors[i * 3] = c.r * bright;
    starColors[i * 3 + 1] = c.g * bright;
    starColors[i * 3 + 2] = c.b * bright;

    starSizes[i] = Math.random() < 0.08 ? 2.8 + Math.random() * 2.2 : 1.0 + Math.random() * 1.5;
    starPhases[i] = Math.random() * Math.PI * 2;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));

  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.55 + 0.45 * sin(uTime * (1.2 + fract(aPhase) * 1.8) + aPhase * 6.2831);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(aSize * 2.4 * uPixelRatio * (18.0 / max(6.0, -mvPos.z)), 1.0, 9.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float core = pow(1.0 - d * 2.0, 2.2);
        gl_FragColor = vec4(vColor * (1.0 + core * 0.45), core * vTwinkle);
      }
    `,
  });

  const starField = new THREE.Points(starGeo, starMat);
  starField.name = 'CosmicStarfield';
  scene.add(starField);

  // Subtle floating cosmic floor shadow halo beneath the book (never a flat slab!)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fctx = floorCanvas.getContext('2d');
  const fgrad = fctx.createRadialGradient(256, 256, 18, 256, 256, 250);
  fgrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  fgrad.addColorStop(0.42, 'rgba(180, 180, 180, 0.32)');
  fgrad.addColorStop(0.75, 'rgba(60, 60, 60, 0.08)');
  fgrad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  fctx.fillStyle = fgrad;
  fctx.fillRect(0, 0, 512, 512);
  const floorAlphaTex = new THREE.CanvasTexture(floorCanvas);

  const stageGeo = new THREE.CircleGeometry(7.2, 64);
  const stageMat = new THREE.MeshStandardMaterial({
    color: '#05030b',
    alphaMap: floorAlphaTex,
    transparent: true,
    opacity: 0.7,
    roughness: 0.75,
    metalness: 0.14,
    envMapIntensity: 0.2,
  });
  const stage = new THREE.Mesh(stageGeo, stageMat);
  stage.rotation.x = -Math.PI / 2;
  stage.position.y = -0.005;
  stage.receiveShadow = true;
  stage.name = 'ObsidianStage';
  scene.add(stage);

  // Subtle radial golden aura disc projected onto the surface beneath the book
  const auraCanvas = document.createElement('canvas');
  auraCanvas.width = 512;
  auraCanvas.height = 512;
  const ctx = auraCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(256, 256, 12, 256, 256, 250);
  grad.addColorStop(0, 'rgba(255, 198, 92, 0.42)');
  grad.addColorStop(0.32, 'rgba(182, 118, 42, 0.16)');
  grad.addColorStop(0.66, 'rgba(72, 22, 34, 0.06)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const auraTexture = new THREE.CanvasTexture(auraCanvas);
  auraTexture.colorSpace = THREE.SRGBColorSpace;
  const auraMat = new THREE.MeshBasicMaterial({
    map: auraTexture,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraDisc = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 9.2), auraMat);
  auraDisc.rotation.x = -Math.PI / 2;
  auraDisc.position.y = 0.002;
  auraDisc.name = 'StageAuraGlow';
  scene.add(auraDisc);

  // Soft vertical volumetric light cone spilling upward when book opens
  const coneGeo = new THREE.CylinderGeometry(2.6, 0.65, 5.8, 48, 1, true);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uColorWarm: { value: new THREE.Color('#ffd37a') },
      uColorCool: { value: new THREE.Color('#9ecbff') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColorWarm;
      uniform vec3 uColorCool;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float vertical = pow(1.0 - vUv.y, 1.85) * smoothstep(0.0, 0.14, vUv.y);
        float edge = pow(1.0 - abs(dot(vNormalView, vViewDir)), 1.6);
        float rays = 0.78 + 0.22 * sin(vUv.x * 37.699 + uTime * 0.45) * cos(vUv.x * 18.849 - uTime * 0.3);
        vec3 col = mix(uColorWarm, uColorCool, smoothstep(0.18, 0.92, vUv.y) * 0.55);
        float alpha = vertical * (1.0 - edge * 0.65) * rays * uIntensity * 0.18;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const lightBeam = new THREE.Mesh(coneGeo, coneMat);
  lightBeam.position.set(0, 3.0, 0);
  lightBeam.renderOrder = 3;
  lightBeam.name = 'VolumetricLightBeam';
  scene.add(lightBeam);

  // Subtle background bokeh halo directly behind the globe for separation from black void
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 512;
  haloCanvas.height = 512;
  const hctx = haloCanvas.getContext('2d');
  const hgrad = hctx.createRadialGradient(256, 256, 16, 256, 256, 252);
  hgrad.addColorStop(0, 'rgba(130, 168, 225, 0.22)');
  hgrad.addColorStop(0.32, 'rgba(210, 155, 76, 0.14)');
  hgrad.addColorStop(0.65, 'rgba(65, 22, 34, 0.07)');
  hgrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  hctx.fillStyle = hgrad;
  hctx.fillRect(0, 0, 512, 512);

  const haloTex = new THREE.CanvasTexture(haloCanvas);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  const backHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  backHalo.position.set(0, 2.0, -2.4);
  backHalo.scale.set(7.6, 7.6, 1);
  backHalo.renderOrder = 0;
  backHalo.name = 'BackgroundHalo';
  scene.add(backHalo);

  return {
    scene,
    stage,
    auraDisc,
    lightBeam,
    backHalo,
    setDarkAsciiMode(active) {
      skyDome.visible = !active;
      starField.visible = !active;
      stage.visible = !active;
      scene.background.set(active ? '#000000' : '#03020a');
    },
    update(elapsed) {
      coneMat.uniforms.uTime.value = elapsed;
      skyDome.rotation.y = elapsed * 0.004;
      starMat.uniforms.uTime.value = elapsed;
      starField.rotation.y = elapsed * 0.008;
    },
    dispose() {
      skyTex.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      stageGeo.dispose();
      stageMat.dispose();
      floorAlphaTex.dispose();
      auraTexture.dispose();
      auraMat.dispose();
      coneGeo.dispose();
      coneMat.dispose();
      haloTex.dispose();
      backHalo.material.dispose();
    },
  };
}
