import * as THREE from 'three';

/**
 * Creates the luxury crystal glass snow globe dome, sculpted golden collar rim,
 * inner velvet-and-gold miniature dance floor with subtle snow accumulation ring,
 * twinkling base accents, and a multi-layer physically accurate + Fresnel glass shader
 * that keeps the dancer and falling snowflakes razor-sharp while showcasing
 * warm candlelight reflections and winter cyan highlights.
 */
export function createSnowGlobe() {
  const group = new THREE.Group();
  group.name = 'SnowGlobe';

  const radius = 1.18;
  const centerY = 1.94; // glass bottom sits seamlessly at r=0.808, y=1.08 inside collar rim
  const stageY = 1.08;

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#dfb354',
    metalness: 0.94,
    roughness: 0.19,
    envMapIntensity: 1.85,
  });

  // Sculpted golden globe cradle collar sitting flush on top of pedestal
  const collarPts = [
    new THREE.Vector2(0.01, 0.88),
    new THREE.Vector2(0.96, 0.88),
    new THREE.Vector2(0.99, 0.93),
    new THREE.Vector2(0.91, 0.99),
    new THREE.Vector2(0.84, 1.05),
    new THREE.Vector2(0.815, 1.09),
    new THREE.Vector2(0.01, 1.07),
  ];
  const collarGeo = new THREE.LatheGeometry(collarPts, 64);
  const collar = new THREE.Mesh(collarGeo, goldMat);
  collar.castShadow = true;
  collar.receiveShadow = true;
  group.add(collar);

  // Subtle decorative golden rim ring right where glass meets base
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.812, 0.024, 14, 64), goldMat);
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 1.078;
  group.add(rimRing);

  // Inner miniature dance stage (royal velvet + inlaid golden concentric star rings)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fctx = floorCanvas.getContext('2d');
  const fg = fctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  fg.addColorStop(0, '#72182b');
  fg.addColorStop(0.55, '#430d19');
  fg.addColorStop(1, '#2a0810');
  fctx.fillStyle = fg;
  fctx.fillRect(0, 0, 512, 512);

  fctx.translate(256, 256);
  fctx.strokeStyle = 'rgba(235, 192, 96, 0.88)';
  [215, 190, 140, 88].forEach((r, idx) => {
    fctx.lineWidth = idx === 0 ? 6 : 3;
    fctx.beginPath();
    fctx.arc(0, 0, r, 0, Math.PI * 2);
    fctx.stroke();
  });
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    fctx.lineWidth = 2;
    fctx.beginPath();
    fctx.moveTo(Math.cos(a) * 88, Math.sin(a) * 88);
    fctx.lineTo(Math.cos(a) * 190, Math.sin(a) * 190);
    fctx.stroke();
  }

  const floorTex = new THREE.CanvasTexture(floorCanvas);
  floorTex.colorSpace = THREE.SRGBColorSpace;
  const danceFloor = new THREE.Mesh(
    new THREE.CircleGeometry(0.81, 64),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.42,
      metalness: 0.35,
      envMapIntensity: 1.15,
    })
  );
  danceFloor.rotation.x = -Math.PI / 2;
  danceFloor.position.y = stageY;
  danceFloor.receiveShadow = true;
  group.add(danceFloor);

  // Subtle sculpted snow drift ring gently accumulated around outer base rim (keeps dancer's feet clear!)
  const snowMat = new THREE.MeshStandardMaterial({
    color: '#eef5ff',
    emissive: '#3d506e',
    emissiveIntensity: 0.22,
    roughness: 0.85,
    metalness: 0.02,
  });
  const driftGeo = new THREE.TorusGeometry(0.72, 0.088, 16, 48);
  const snowDrift = new THREE.Mesh(driftGeo, snowMat);
  snowDrift.rotation.x = Math.PI / 2;
  snowDrift.scale.set(1, 1, 0.48);
  snowDrift.position.y = stageY + 0.015;
  snowDrift.receiveShadow = true;
  group.add(snowDrift);

  // Additional delicate snow patches softly tucked inside the perimeter bezel
  const patchGeo = new THREE.SphereGeometry(0.085, 14, 10);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12 + (i % 2) * 0.18;
    const rad = 0.57 + (i % 3) * 0.045;
    const patch = new THREE.Mesh(patchGeo, snowMat);
    patch.scale.set(1.25, 0.24, 0.95);
    patch.position.set(Math.cos(a) * rad, stageY + 0.012, Math.sin(a) * rad);
    group.add(patch);
  }

  // Tiny warm golden fairy-light cabochons nestled inside rim collar (adds nostalgic Om Shanti Om sparkle!)
  const gemGeo = new THREE.SphereGeometry(0.018, 8, 8);
  const gemMat = new THREE.MeshBasicMaterial({ color: '#ffe5a3' });
  const rimLights = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    const gem = new THREE.Mesh(gemGeo, gemMat.clone());
    gem.position.set(Math.cos(a) * 0.79, stageY + 0.022, Math.sin(a) * 0.79);
    gem.userData.phase = i * 0.7;
    group.add(gem);
    rimLights.push(gem);
  }

  // --- TWO-LAYER MUSEUM CRYSTAL GLASS DOME ---
  const domeGeo = new THREE.SphereGeometry(radius, 64, 48, 0, Math.PI * 2, 0, Math.PI * 0.76);

  // Layer 1: Physically-based clearcoat crystal shell (crystal clear view inside!)
  const glassPhysicalMat = new THREE.MeshPhysicalMaterial({
    color: '#eaf4ff',
    transparent: true,
    opacity: 0.08,
    roughness: 0.04,
    metalness: 0.04,
    reflectivity: 0.85,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    ior: 1.48,
    envMapIntensity: 0.92,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const glassBase = new THREE.Mesh(domeGeo, glassPhysicalMat);
  glassBase.position.y = centerY;
  glassBase.renderOrder = 20;
  glassBase.name = 'GlassDomePhysical';
  group.add(glassBase);

  // Layer 2: Custom GLSL Fresnel + Dual Candle Reflection + Soft Romantic Lavender-Rose Glass Glow
  const glassShaderMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uRimCool: { value: new THREE.Color('#c8a8ff') },
      uRimWarm: { value: new THREE.Color('#ffc478') },
      uRimRose: { value: new THREE.Color('#f4a6c8') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vec4 mvPos = viewMatrix * worldPos;
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uRimCool;
      uniform vec3 uRimWarm;
      uniform vec3 uRimRose;
      varying vec3 vNormalWorld;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vNormalWorld);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // Crisp refractive Fresnel rim halo echoing romantic purple-rose-gold snow globe glow
        float fresnel = pow(1.0 - ndotv, 2.85);
        float fineEdge = pow(1.0 - ndotv, 6.8);

        float topMask = smoothstep(-0.25, 0.85, N.y);
        float sideWarm = pow(abs(N.x), 1.6) * (1.0 - topMask * 0.4);
        vec3 rimColor = mix(uRimRose * 0.85, uRimCool * 0.96, topMask * 0.72);
        rimColor += uRimWarm * sideWarm * 0.36;

        // Dual warm candle specular glints reflected along curved outer edges
        vec3 L1 = normalize(vec3(-2.6, 0.18, 0.75));
        vec3 L2 = normalize(vec3( 2.6, 0.18, 0.75));
        vec3 H1 = normalize(L1 + V);
        vec3 H2 = normalize(L2 + V);
        float flicker = 0.92 + 0.08 * sin(uTime * 8.1);
        float specCandle = (pow(max(dot(N, H1), 0.0), 56.0) + pow(max(dot(N, H2), 0.0), 56.0)) * 0.56 * flicker;

        // Graceful curved window reflection arcs swept along outer glass curvature (keeps couple crystal clear!)
        float leftArcMask = smoothstep(0.32, 0.78, -N.x) * smoothstep(0.08, 0.78, N.y) * smoothstep(-0.3, 0.65, N.z);
        float leftArcHighlight = pow(max(1.0 - abs(ndotv - 0.34) * 4.8, 0.0), 4.0) * leftArcMask * 0.48;

        float rightArcMask = smoothstep(0.38, 0.85, N.x) * smoothstep(-0.08, 0.68, N.y) * smoothstep(-0.2, 0.65, N.z);
        float rightArcHighlight = pow(max(1.0 - abs(ndotv - 0.28) * 5.0, 0.0), 3.6) * rightArcMask * 0.32;

        // Dreamy lavender-pink soft lower mist glow inside rim
        float bottomGlow = smoothstep(0.15, -0.68, N.y) * (1.0 - ndotv * 0.45) * 0.24;

        vec3 finalColor =
          rimColor * (fresnel * 0.62 + fineEdge * 0.82) +
          uRimRose * bottomGlow +
          uRimWarm * specCandle +
          vec3(0.96, 0.95, 1.0) * (leftArcHighlight + rightArcHighlight);

        float alpha = clamp((fresnel * 0.44 + fineEdge * 0.52 + bottomGlow * 0.55 + specCandle * 0.44 + leftArcHighlight * 0.52 + rightArcHighlight * 0.38), 0.0, 0.84) * uOpacity;
        gl_FragColor = vec4(finalColor, alpha);
      }
    `,
  });

  const glassFresnel = new THREE.Mesh(domeGeo, glassShaderMat);
  glassFresnel.position.y = centerY;
  glassFresnel.renderOrder = 22;
  glassFresnel.name = 'GlassDomeReflections';
  group.add(glassFresnel);

  // Subtle top glass cap glint inside rim
  const backRimMat = new THREE.MeshBasicMaterial({
    color: '#c9e0ff',
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
    side: THREE.BackSide,
  });
  const glassBack = new THREE.Mesh(domeGeo, backRimMat);
  glassBack.position.y = centerY;
  glassBack.renderOrder = 5;
  group.add(glassBack);

  // Subtle dreamy winter mist clouds cradling the couple's feet inside the dome
  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 256;
  mistCanvas.height = 256;
  const mctx = mistCanvas.getContext('2d');
  const mg = mctx.createRadialGradient(128, 128, 10, 128, 128, 122);
  mg.addColorStop(0, 'rgba(255, 240, 250, 0.52)');
  mg.addColorStop(0.45, 'rgba(222, 204, 242, 0.24)');
  mg.addColorStop(1, 'rgba(190, 175, 225, 0)');
  mctx.fillStyle = mg;
  mctx.fillRect(0, 0, 256, 256);
  const mistTex = new THREE.CanvasTexture(mistCanvas);

  const mistSprites = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const ms = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        blending: THREE.NormalBlending,
      })
    );
    ms.position.set(Math.cos(a) * 0.42, stageY + 0.14 + (i % 2) * 0.04, Math.sin(a) * 0.42);
    ms.scale.set(0.86, 0.34, 1);
    ms.renderOrder = 14;
    ms.userData.phase = i * 1.1;
    group.add(ms);
    mistSprites.push(ms);
  }

  // Soft dreamy lavender-pink aura glow behind the waltzing couple inside the dome
  const coupleGlowCanvas = document.createElement('canvas');
  coupleGlowCanvas.width = 256;
  coupleGlowCanvas.height = 256;
  const cgCtx = coupleGlowCanvas.getContext('2d');
  const cg = cgCtx.createRadialGradient(128, 128, 8, 128, 128, 122);
  cg.addColorStop(0, 'rgba(255, 208, 228, 0.34)');
  cg.addColorStop(0.42, 'rgba(176, 122, 222, 0.18)');
  cg.addColorStop(1, 'rgba(100, 60, 150, 0)');
  cgCtx.fillStyle = cg;
  cgCtx.fillRect(0, 0, 256, 256);
  const coupleGlowTex = new THREE.CanvasTexture(coupleGlowCanvas);
  const coupleBackGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: coupleGlowTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coupleBackGlow.position.set(0, centerY - 0.08, -0.35);
  coupleBackGlow.scale.set(2.15, 2.15, 1);
  coupleBackGlow.renderOrder = 8;
  group.add(coupleBackGlow);

  return {
    group,
    radius,
    centerY,
    stageY,
    setReveal(progress) {
      const p = Math.max(0, Math.min(1, progress));
      const ease = 1 - Math.pow(1 - p, 3);
      group.visible = p > 0.005;
      glassPhysicalMat.opacity = 0.08 * ease;
      glassShaderMat.uniforms.uOpacity.value = ease;
      backRimMat.opacity = 0.06 * ease;
      coupleBackGlow.material.opacity = 0.72 * ease;
      mistSprites.forEach((ms) => {
        ms.material.opacity = 0.48 * ease;
      });
      collar.scale.setScalar(THREE.MathUtils.lerp(0.65, 1.0, ease));
      collar.position.y = THREE.MathUtils.lerp(-0.18, 0.0, ease);
      rimRing.scale.setScalar(THREE.MathUtils.lerp(0.65, 1.0, ease));
      rimRing.position.y = THREE.MathUtils.lerp(0.87, 1.078, ease);
      danceFloor.scale.setScalar(THREE.MathUtils.lerp(0.65, 1.0, ease));
      snowDrift.scale.set(
        THREE.MathUtils.lerp(0.55, 1.0, ease),
        THREE.MathUtils.lerp(0.55, 1.0, ease),
        0.48
      );
      glassBase.scale.setScalar(THREE.MathUtils.lerp(0.45, 1.0, ease));
      glassFresnel.scale.setScalar(THREE.MathUtils.lerp(0.45, 1.0, ease));
      glassBack.scale.setScalar(THREE.MathUtils.lerp(0.45, 1.0, ease));
    },
    update(elapsed) {
      glassShaderMat.uniforms.uTime.value = elapsed;
      rimLights.forEach((gem) => {
        const twinkle = 0.58 + 0.42 * Math.sin(elapsed * 2.8 + gem.userData.phase);
        gem.material.color.setRGB(1.0 * twinkle, 0.88 * twinkle, 0.62 * twinkle);
      });
      mistSprites.forEach((ms) => {
        const a = ms.userData.phase + elapsed * 0.16;
        ms.position.x = Math.cos(a) * 0.42;
        ms.position.z = Math.sin(a) * 0.42;
      });
    },
    dispose() {
      collarGeo.dispose();
      driftGeo.dispose();
      patchGeo.dispose();
      gemGeo.dispose();
      domeGeo.dispose();
      floorTex.dispose();
      mistTex.dispose();
      coupleGlowTex.dispose();
      goldMat.dispose();
      snowMat.dispose();
      gemMat.dispose();
      glassPhysicalMat.dispose();
      glassShaderMat.dispose();
      backRimMat.dispose();
      coupleBackGlow.material.dispose();
      mistSprites.forEach((ms) => ms.material.dispose());
      rimLights.forEach((g) => g.material.dispose());
    },
  };
}
