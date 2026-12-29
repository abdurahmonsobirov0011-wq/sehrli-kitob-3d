import * as THREE from 'three';

function createSoftParticleTexture(isSnowflake = true) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);

  if (isSnowflake) {
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.32, 'rgba(236, 246, 255, 0.92)');
    g.addColorStop(0.66, 'rgba(195, 222, 255, 0.34)');
    g.addColorStop(1, 'rgba(195, 222, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Subtle delicate 6-point crystalline cross
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.translate(32, 32);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(16, 0);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
  } else {
    // Warm golden magical ember/sparkle
    g.addColorStop(0, 'rgba(255, 248, 214, 1)');
    g.addColorStop(0.28, 'rgba(255, 206, 92, 0.85)');
    g.addColorStop(0.65, 'rgba(218, 146, 36, 0.22)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 1) Inside-the-globe snow particle system (300–500 gentle swirling flakes
 *    strictly contained inside the glass dome sphere!).
 * 2) Outside ambient golden magic dust particles that gather toward center
 *    in Phase 1 and then shimmer gracefully around the antique book & candles.
 */
export function createSnowAndMagicParticles({
  globeCenterY,
  globeRadius,
  stageY,
  isMobile,
}) {
  const snowTex = createSoftParticleTexture(true);
  const goldTex = createSoftParticleTexture(false);

  // --- SNOW PARTICLES (STRICTLY INSIDE GLOBE, optimized count) ---
  const snowCount = isMobile ? 180 : 300;
  const maxInnerR = globeRadius - 0.09; // safely inside glass shell
  const snowPositions = new Float32Array(snowCount * 3);
  const snowAngles = new Float32Array(snowCount);
  const snowRadii = new Float32Array(snowCount);
  const snowSpeeds = new Float32Array(snowCount);
  const snowSwirl = new Float32Array(snowCount);
  const snowPhases = new Float32Array(snowCount);
  const snowSizes = new Float32Array(snowCount);

  function respawnFlake(i, randomHeight = false) {
    const u = Math.random();
    // Bias slightly toward outer shell so snowflakes frame the dancer without blocking his face
    const shellBias = 0.22 + Math.pow(u, 0.58) * 0.78;
    const minY = stageY + 0.08;
    const maxY = globeCenterY + maxInnerR - 0.06;

    const y = randomHeight
      ? THREE.MathUtils.lerp(minY, maxY, Math.random())
      : THREE.MathUtils.lerp(globeCenterY + 0.35, maxY, Math.random());

    const dy = y - globeCenterY;
    const sliceMaxR = Math.sqrt(Math.max(0.02, maxInnerR * maxInnerR - dy * dy)) * 0.94;
    const r = Math.min(sliceMaxR, sliceMaxR * shellBias);
    const angle = Math.random() * Math.PI * 2;

    snowRadii[i] = r;
    snowAngles[i] = angle;
    snowSpeeds[i] = 0.14 + Math.random() * 0.26;
    snowSwirl[i] = (Math.random() * 0.55 + 0.25) * (Math.random() > 0.5 ? 1 : -1);
    snowPhases[i] = Math.random() * Math.PI * 2;
    snowSizes[i] = 0.032 + Math.random() * 0.056;

    snowPositions[i * 3] = Math.cos(angle) * r;
    snowPositions[i * 3 + 1] = y;
    snowPositions[i * 3 + 2] = Math.sin(angle) * r;
  }

  for (let i = 0; i < snowCount; i++) {
    respawnFlake(i, true);
  }

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  snowGeo.setAttribute('aSize', new THREE.BufferAttribute(snowSizes, 1));

  const snowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTexture: { value: snowTex },
      uOpacity: { value: 0.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(aSize * 460.0 * uPixelRatio / max(0.5, -mvPos.z), 1.5, 16.0);
        vAlpha = smoothstep(-0.3, 0.2, position.z + 1.15);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTexture;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uTexture, gl_PointCoord);
        if (tex.a < 0.02) discard;
        gl_FragColor = vec4(tex.rgb * 1.12, tex.a * uOpacity * (0.62 + 0.38 * vAlpha));
      }
    `,
  });

  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.renderOrder = 15;
  snowPoints.frustumCulled = false;
  snowPoints.name = 'SnowParticles';

  // --- MAGICAL GOLDEN DUST PARTICLES (OUTSIDE & PHASE 1 INTRO VORTEX) ---
  const goldCount = isMobile ? 100 : 165;
  const goldPositions = new Float32Array(goldCount * 3);
  const goldBaseAngles = new Float32Array(goldCount);
  const goldBaseRadii = new Float32Array(goldCount);
  const goldBaseY = new Float32Array(goldCount);
  const goldPhases = new Float32Array(goldCount);
  const goldSizes = new Float32Array(goldCount);

  for (let i = 0; i < goldCount; i++) {
    goldBaseAngles[i] = Math.random() * Math.PI * 2;
    goldBaseRadii[i] = 1.55 + Math.random() * 2.95;
    goldBaseY[i] = 0.25 + Math.random() * 3.6;
    goldPhases[i] = Math.random() * Math.PI * 2;
    goldSizes[i] = 0.05 + Math.random() * 0.085;
  }

  const goldGeo = new THREE.BufferGeometry();
  goldGeo.setAttribute('position', new THREE.BufferAttribute(goldPositions, 3));
  goldGeo.setAttribute('aSize', new THREE.BufferAttribute(goldSizes, 1));

  const goldMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTexture: { value: goldTex },
      uOpacity: { value: 0.85 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uPixelRatio;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(aSize * 430.0 * uPixelRatio / max(0.5, -mvPos.z), 2.0, 22.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTexture;
      uniform float uOpacity;
      void main() {
        vec4 tex = texture2D(uTexture, gl_PointCoord);
        if (tex.a < 0.02) discard;
        gl_FragColor = vec4(tex.rgb * 1.15, tex.a * uOpacity);
      }
    `,
  });

  const goldPoints = new THREE.Points(goldGeo, goldMat);
  goldPoints.renderOrder = 26;
  goldPoints.frustumCulled = false;
  goldPoints.name = 'GoldenMagicDust';

  // --- UNIFIED AMBIENT SNOWFALL OVERLAY (works identically on ALL 12 pages!) ---
  const ambCount = isMobile ? 95 : 150;
  const ambPositions = new Float32Array(ambCount * 3);
  const ambSpeeds = new Float32Array(ambCount);
  const ambPhases = new Float32Array(ambCount);
  const ambDrift = new Float32Array(ambCount);
  const ambSizes = new Float32Array(ambCount);

  for (let i = 0; i < ambCount; i++) {
    ambPositions[i * 3] = (Math.random() - 0.5) * 4.4;
    ambPositions[i * 3 + 1] = 0.4 + Math.random() * 4.9;
    ambPositions[i * 3 + 2] = 0.25 + Math.random() * 0.65;
    ambSpeeds[i] = 0.22 + Math.random() * 0.34;
    ambPhases[i] = Math.random() * Math.PI * 2;
    ambDrift[i] = 0.14 + Math.random() * 0.22;
    ambSizes[i] = 0.028 + Math.random() * 0.044;
  }

  const ambGeo = new THREE.BufferGeometry();
  ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPositions, 3));
  ambGeo.setAttribute('aSize', new THREE.BufferAttribute(ambSizes, 1));

  const ambMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTexture: { value: snowTex },
      uOpacity: { value: 0.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uPixelRatio;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(aSize * 410.0 * uPixelRatio / max(0.5, -mvPos.z), 1.5, 14.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTexture;
      uniform float uOpacity;
      void main() {
        vec4 tex = texture2D(uTexture, gl_PointCoord);
        if (tex.a < 0.02) discard;
        gl_FragColor = vec4(tex.rgb * 1.05, tex.a * uOpacity);
      }
    `,
  });

  const ambientSnowPoints = new THREE.Points(ambGeo, ambMat);
  ambientSnowPoints.renderOrder = 30;
  ambientSnowPoints.frustumCulled = false;
  ambientSnowPoints.visible = false;
  ambientSnowPoints.name = 'UnifiedPageSnowOverlay';

  let snowIntensity = 0.8; // controlled by user slider [0..1]
  let snowReveal = 0.0; // controlled by animation timeline [0..1]
  let ambientSnowReveal = 0.0; // active identically across ALL 12 video pages!
  let gatherFactor = 1.0; // 1 = vortex gathered toward center in Phase 1, 0 = ambient book shimmer

  return {
    snowPoints,
    ambientSnowPoints,
    goldPoints,
    setSnowIntensity(val) {
      snowIntensity = Math.max(0, Math.min(1, val));
    },
    getSnowIntensity: () => snowIntensity,
    setSnowReveal(val) {
      snowReveal = Math.max(0, Math.min(1, val));
    },
    setAmbientSnowReveal(val) {
      ambientSnowReveal = Math.max(0, Math.min(1, val));
    },
    setGatherFactor(val) {
      gatherFactor = Math.max(0, Math.min(1, val));
    },
    setGoldOpacity(val) {
      goldMat.uniforms.uOpacity.value = Math.max(0, Math.min(1, val));
    },
    update(dt, elapsed) {
      const safeDt = Math.min(dt, 0.05);
      // Scale visible count & opacity gracefully with intensity slider
      const activeCount = Math.floor(snowCount * Math.max(0.0, snowIntensity));
      snowGeo.setDrawRange(0, activeCount);
      snowMat.uniforms.uOpacity.value = snowReveal * (0.28 + snowIntensity * 0.72);
      snowPoints.visible = snowReveal > 0.005 && activeCount > 0;

      // Update unified ambient snowfall overlay (Pages 1–12)
      const activeAmb = Math.floor(ambCount * Math.max(0.0, snowIntensity));
      ambGeo.setDrawRange(0, activeAmb);
      ambMat.uniforms.uOpacity.value = ambientSnowReveal * (0.14 + snowIntensity * 0.34);
      ambientSnowPoints.visible = ambientSnowReveal > 0.005 && activeAmb > 0;

      if (ambientSnowPoints.visible) {
        const ambSpeedMul = 0.45 + snowIntensity * 0.85;
        const aArr = ambGeo.attributes.position.array;
        for (let i = 0; i < activeAmb; i++) {
          const idx = i * 3;
          let y = aArr[idx + 1] - ambSpeeds[i] * ambSpeedMul * safeDt;
          let x = aArr[idx] + Math.sin(elapsed * 0.9 + ambPhases[i]) * ambDrift[i] * safeDt;
          if (y < 0.35) {
            y = 5.3;
            x = (Math.random() - 0.5) * 4.4;
          }
          if (x > 2.3) x = -2.3;
          if (x < -2.3) x = 2.3;
          aArr[idx] = x;
          aArr[idx + 1] = y;
        }
        ambGeo.attributes.position.needsUpdate = true;
      }

      // Skip snow physics loop entirely when hidden (closed book / Page 2 carousel)
      if (snowPoints.visible) {
        const speedMul = 0.45 + snowIntensity * 0.75;
        const posArr = snowGeo.attributes.position.array;

        for (let i = 0; i < activeCount; i++) {
          const idx = i * 3;
          let y = posArr[idx + 1] - snowSpeeds[i] * speedMul * safeDt;
          snowAngles[i] += snowSwirl[i] * safeDt * 0.7;

          const minY = stageY + 0.06;
          if (y < minY) {
            respawnFlake(i, false);
            continue;
          }

          const dy = y - globeCenterY;
          const maxSlice = Math.sqrt(Math.max(0.02, maxInnerR * maxInnerR - dy * dy)) * 0.93;
          const wobble = Math.sin(elapsed * 1.4 + snowPhases[i]) * 0.06;
          const r = Math.min(maxSlice, Math.max(0.08, snowRadii[i] + wobble));

          // Gently push snowflakes outward around the waltzing couple corridor so both faces remain crisp
          let clampedR = r;
          if (y > stageY + 0.18 && y < stageY + 1.48 && clampedR < 0.42) {
            clampedR = 0.42;
          }
          clampedR = Math.min(clampedR, maxSlice);

          posArr[idx] = Math.cos(snowAngles[i]) * clampedR;
          posArr[idx + 1] = y;
          posArr[idx + 2] = Math.sin(snowAngles[i]) * clampedR;
        }
        snowGeo.attributes.position.needsUpdate = true;
      }

      // Update shimmering golden ambient dust & Phase 1 vortex
      const gArr = goldGeo.attributes.position.array;
      for (let i = 0; i < goldCount; i++) {
        const idx = i * 3;
        const angle = goldBaseAngles[i] + elapsed * (0.16 + gatherFactor * 0.55) + (i % 5) * 0.02;
        const ambientR = goldBaseRadii[i] + Math.sin(elapsed * 0.9 + goldPhases[i]) * 0.22;
        const vortexR = 0.18 + (i % 12) * 0.095 + Math.sin(elapsed * 3.1 + goldPhases[i]) * 0.08;
        const r = THREE.MathUtils.lerp(ambientR, vortexR, gatherFactor);

        const ambientY = goldBaseY[i] + Math.sin(elapsed * 0.8 + goldPhases[i]) * 0.24;
        const vortexY = 1.45 + Math.sin(angle * 2.0 + goldPhases[i]) * 0.85;
        const y = THREE.MathUtils.lerp(ambientY, vortexY, gatherFactor);

        gArr[idx] = Math.cos(angle) * r;
        gArr[idx + 1] = y;
        gArr[idx + 2] = Math.sin(angle) * r;
      }
      goldGeo.attributes.position.needsUpdate = true;
    },
    dispose() {
      snowTex.dispose();
      goldTex.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      ambGeo.dispose();
      ambMat.dispose();
      goldGeo.dispose();
      goldMat.dispose();
    },
  };
}
