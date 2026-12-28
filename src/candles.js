import * as THREE from 'three';

/**
 * Creates two symmetrical vintage golden candlesticks resting on the left
 * and right sides of the open enchanted book, complete with beeswax candles,
 * melted drips, custom GLSL flickering flames, glow halos, and warm PointLights.
 */
export function createCandles(isMobile) {
  const group = new THREE.Group();
  group.name = 'CandleHolders';

  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d8aa49',
    metalness: 0.94,
    roughness: 0.22,
    envMapIntensity: 1.7,
  });

  const waxMat = new THREE.MeshStandardMaterial({
    color: '#f4e7cb',
    emissive: '#6e3a10',
    emissiveIntensity: 0.14,
    roughness: 0.62,
    metalness: 0.02,
  });

  const wickMat = new THREE.MeshBasicMaterial({ color: '#1b1410' });

  // Soft amber flame halo texture
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hctx = haloCanvas.getContext('2d');
  const hgrad = hctx.createRadialGradient(64, 64, 3, 64, 64, 62);
  hgrad.addColorStop(0, 'rgba(255, 232, 165, 0.95)');
  hgrad.addColorStop(0.28, 'rgba(255, 164, 52, 0.48)');
  hgrad.addColorStop(0.62, 'rgba(180, 72, 14, 0.12)');
  hgrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  hctx.fillStyle = hgrad;
  hctx.fillRect(0, 0, 128, 128);
  const haloTex = new THREE.CanvasTexture(haloCanvas);

  // Turned vintage candlestick silhouette profile
  const holderPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.32, 0.03),
    new THREE.Vector2(0.27, 0.08),
    new THREE.Vector2(0.18, 0.12),
    new THREE.Vector2(0.11, 0.17),
    new THREE.Vector2(0.075, 0.25),
    new THREE.Vector2(0.125, 0.34),
    new THREE.Vector2(0.068, 0.44),
    new THREE.Vector2(0.082, 0.56),
    new THREE.Vector2(0.12, 0.65),
    new THREE.Vector2(0.22, 0.7),
    new THREE.Vector2(0.225, 0.74),
    new THREE.Vector2(0.15, 0.74),
    new THREE.Vector2(0.135, 0.84),
    new THREE.Vector2(0.16, 0.86),
    new THREE.Vector2(0.11, 0.86),
    new THREE.Vector2(0.01, 0.82),
  ];
  const holderGeo = new THREE.LatheGeometry(holderPts, 40);
  const beadGeo = new THREE.SphereGeometry(0.018, 8, 8);
  const waxGeo = new THREE.CylinderGeometry(0.095, 0.105, 0.78, 24);
  const dripGeo = new THREE.SphereGeometry(0.022, 10, 10);

  // Flame teardrop geometry
  const flamePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.045, 0.04),
    new THREE.Vector2(0.056, 0.1),
    new THREE.Vector2(0.038, 0.18),
    new THREE.Vector2(0.012, 0.26),
    new THREE.Vector2(0.0, 0.3),
  ];
  const flameGeo = new THREE.LatheGeometry(flamePts, 20);

  const flameMatBase = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uSeed: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      varying float vHeight;
      void main() {
        vHeight = clamp(position.y / 0.30, 0.0, 1.0);
        vec3 pos = position;
        float sway = sin(uTime * 6.5 + uSeed) * 0.012 + cos(uTime * 11.3 + uSeed * 2.0) * 0.006;
        float stretch = 1.0 + sin(uTime * 9.2 + uSeed) * 0.08 + cos(uTime * 14.5) * 0.04;
        pos.x += sway * vHeight * vHeight;
        pos.z += cos(uTime * 5.8 + uSeed) * 0.008 * vHeight * vHeight;
        pos.y *= stretch;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying float vHeight;
      void main() {
        vec3 baseCol = vec3(0.42, 0.62, 1.0);
        vec3 coreCol = vec3(1.0, 0.96, 0.78);
        vec3 midCol  = vec3(1.0, 0.64, 0.14);
        vec3 tipCol  = vec3(0.95, 0.26, 0.04);

        vec3 col = mix(baseCol, coreCol, smoothstep(0.0, 0.2, vHeight));
        col = mix(col, midCol, smoothstep(0.22, 0.62, vHeight));
        col = mix(col, tipCol, smoothstep(0.62, 0.98, vHeight));

        float alpha = smoothstep(0.0, 0.08, vHeight) * (1.0 - smoothstep(0.84, 1.0, vHeight) * 0.75);
        gl_FragColor = vec4(col * (1.2 + (1.0 - vHeight) * 0.45), alpha * uIntensity);
      }
    `,
  });

  const candles = [];
  const positions = [
    { x: -1.92, z: -0.18, seed: 1.3 },
    { x: 1.92, z: -0.18, seed: 4.7 },
  ];

  positions.forEach(({ x, z, seed }, idx) => {
    const unit = new THREE.Group();
    unit.name = idx === 0 ? 'LeftCandle' : 'RightCandle';
    unit.position.set(x, 0.34, z);

    const holder = new THREE.Mesh(holderGeo, brassMat);
    holder.castShadow = true;
    holder.receiveShadow = true;
    unit.add(holder);

    // Beaded gold collar rings on drip saucer & base
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      const b1 = new THREE.Mesh(beadGeo, brassMat);
      b1.position.set(Math.cos(a) * 0.305, 0.04, Math.sin(a) * 0.305);
      unit.add(b1);

      const b2 = new THREE.Mesh(beadGeo, brassMat);
      b2.scale.setScalar(0.8);
      b2.position.set(Math.cos(a) * 0.215, 0.725, Math.sin(a) * 0.215);
      unit.add(b2);
    }

    // Beeswax pillar
    const wax = new THREE.Mesh(waxGeo, waxMat);
    wax.position.y = 1.21;
    wax.castShadow = true;
    wax.receiveShadow = true;
    unit.add(wax);

    // Sculpted melted wax drips along upper rim
    const dripAngles = [0.4, 1.3, 2.5, 3.8, 5.1];
    dripAngles.forEach((a, di) => {
      const len = 0.08 + (di % 3) * 0.075;
      const drip = new THREE.Mesh(dripGeo, waxMat);
      drip.scale.set(0.7, len * 14, 0.55);
      drip.position.set(Math.cos(a) * 0.095, 1.56 - len * 0.5, Math.sin(a) * 0.095);
      unit.add(drip);
    });

    // Braided wick
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.08, 8), wickMat);
    wick.position.y = 1.62;
    unit.add(wick);

    // Animated flame shader
    const flameMat = flameMatBase.clone();
    flameMat.uniforms.uSeed.value = seed;
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 1.63;
    flame.renderOrder = 25;
    unit.add(flame);

    // Soft additive amber halo around flame
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.y = 1.75;
    halo.scale.set(0.88, 0.88, 1);
    halo.renderOrder = 24;
    unit.add(halo);

    // Warm flickering PointLight casting authentic candle warmth onto book & glass globe
    // (Disabled cubemap shadow pass on PointLights for massive 6x+ FPS gain — key SpotLight handles crisp shadows!)
    const light = new THREE.PointLight('#ffaa44', 0, 7.8, 1.65);
    light.position.y = 1.84;
    light.castShadow = false;
    unit.add(light);

    group.add(unit);
    candles.push({ unit, flame, flameMat, halo, light, seed });
  });

  let revealProgress = 0;
  let flamePower = 0;

  return {
    group,
    setReveal(progress) {
      revealProgress = Math.max(0, Math.min(1, progress));
      const ease = 1 - Math.pow(1 - revealProgress, 3);
      group.visible = revealProgress > 0.005;
      candles.forEach((c) => {
        c.unit.position.y = THREE.MathUtils.lerp(-0.55, 0.33, ease);
        c.unit.scale.setScalar(THREE.MathUtils.lerp(0.55, 1.0, ease));
      });
    },
    setFlameIntensity(power) {
      flamePower = Math.max(0, Math.min(1, power));
    },
    update(elapsed) {
      candles.forEach((c) => {
        const flicker =
          1.0 +
          Math.sin(elapsed * 8.4 + c.seed) * 0.09 +
          Math.cos(elapsed * 15.1 + c.seed * 1.9) * 0.055 +
          Math.sin(elapsed * 3.2 + c.seed) * 0.04;

        c.flameMat.uniforms.uTime.value = elapsed;
        c.flameMat.uniforms.uIntensity.value = flamePower;
        c.flame.visible = flamePower > 0.01;

        c.halo.material.opacity = flamePower * 0.72 * flicker;
        const hs = 0.84 * (0.94 + flicker * 0.08);
        c.halo.scale.set(hs, hs, 1);

        c.light.intensity = flamePower * 6.8 * flicker;
      });
    },
    dispose() {
      holderGeo.dispose();
      beadGeo.dispose();
      waxGeo.dispose();
      dripGeo.dispose();
      flameGeo.dispose();
      haloTex.dispose();
      brassMat.dispose();
      waxMat.dispose();
      wickMat.dispose();
      flameMatBase.dispose();
      candles.forEach((c) => {
        c.flameMat.dispose();
        c.halo.material.dispose();
      });
    },
  };
}
