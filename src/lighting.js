import * as THREE from 'three';

/**
 * Generates a procedural studio HDR-style environment map using PMREMGenerator
 * so antique gold ornaments and the crystal snow globe catch rich dual-candle
 * warm reflections and subtle cool blue-white winter highlights with zero external assets.
 */
function buildProceduralEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#09060c');

  // Overhead soft blue-white winter studio arc
  const topLight = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#b8d4ff').multiplyScalar(2.6), side: THREE.DoubleSide })
  );
  topLight.position.set(0, 8, 2);
  topLight.rotation.x = Math.PI / 2.2;
  envScene.add(topLight);

  // Warm golden candle-style softbox strips left & right
  const warmMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffc46b').multiplyScalar(3.4),
    side: THREE.DoubleSide,
  });

  const leftStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8), warmMat);
  leftStrip.position.set(-7.5, 2.2, 4.5);
  leftStrip.lookAt(0, 1.5, 0);
  envScene.add(leftStrip);

  const rightStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8), warmMat);
  rightStrip.position.set(7.5, 2.2, 4.5);
  rightStrip.lookAt(0, 1.5, 0);
  envScene.add(rightStrip);

  // Crisp ivory rim accent behind top
  const backRim = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 3.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe7be').multiplyScalar(2.2), side: THREE.DoubleSide })
  );
  backRim.position.set(0, 4.8, -7.5);
  backRim.lookAt(0, 1.5, 0);
  envScene.add(backRim);

  // Subtle lower warm gold bounce floor
  const bounceFloor = new THREE.Mesh(
    new THREE.CircleGeometry(10, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#472814').multiplyScalar(1.3), side: THREE.DoubleSide })
  );
  bounceFloor.rotation.x = -Math.PI / 2;
  bounceFloor.position.y = -4;
  envScene.add(bounceFloor);

  // Subtle sparkling specular accent dots tucked wider so they never form a white orb over the dancer
  const sparkGeo = new THREE.SphereGeometry(0.24, 10, 10);
  const sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffeed2').multiplyScalar(1.85) });
  const sparks = [
    [-5.8, 6.4, 3.6],
    [5.8, 6.2, 3.6],
  ];
  sparks.forEach(([x, y, z]) => {
    const s = new THREE.Mesh(sparkGeo, sparkMat);
    s.position.set(x, y, z);
    envScene.add(s);
  });

  const envRT = pmrem.fromScene(envScene, 0.032);
  pmrem.dispose();

  return envRT;
}

/**
 * Sets up warm-golden + cool-winter cinematic lighting rig.
 */
export function createLighting(scene, renderer, isMobile) {
  const envRT = buildProceduralEnvironment(renderer);
  scene.environment = envRT.texture;

  // Gentle ambient base keeping dark void dramatic yet preserving burgundy leather detail
  const hemiLight = new THREE.HemisphereLight('#c7dbff', '#4b2217', 0.48);
  scene.add(hemiLight);

  // Key warm cinema spotlight from front-above
  const keyLight = new THREE.SpotLight('#ffdfb0', 22, 24, Math.PI / 3.4, 0.65, 1.5);
  keyLight.position.set(2.4, 7.6, 5.2);
  keyLight.target.position.set(0, 1.2, 0);
  keyLight.castShadow = true;
  const shadowSize = isMobile ? 512 : 1024;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 1.5;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);
  scene.add(keyLight.target);

  // Cool winter backlight separating the crystal globe & dancer silhouette from darkness
  const rimLight = new THREE.DirectionalLight('#9bc4ff', 1.35);
  rimLight.position.set(-3.2, 5.5, -5.8);
  scene.add(rimLight);

  // Warm fill from the front-left so gold embossing and dancer's face shine
  const fillLight = new THREE.DirectionalLight('#ffd39b', 0.62);
  fillLight.position.set(-4.5, 3.2, 5.0);
  scene.add(fillLight);

  // Magical inner book glow rising from center when the book opens
  const bookGlowLight = new THREE.PointLight('#ffbd59', 0.0, 9.5, 1.8);
  bookGlowLight.position.set(0, 0.95, 0.1);
  scene.add(bookGlowLight);

  // Dedicated soft lavender-white top light inside the snow globe so both faces & blush gown glow romantically
  const globeInnerLight = new THREE.PointLight('#f0dcff', 0.0, 4.6, 1.6);
  globeInnerLight.position.set(0.18, 2.75, 0.78);
  scene.add(globeInnerLight);

  // Warm rose-gold key light inside globe catching the lady's pleated gown and gentleman's velvet lapels
  const dancerKeyLight = new THREE.PointLight('#ffd6de', 0.0, 4.4, 1.5);
  dancerKeyLight.position.set(-0.28, 1.85, 1.15);
  scene.add(dancerKeyLight);

  return {
    envRT,
    hemiLight,
    keyLight,
    rimLight,
    fillLight,
    bookGlowLight,
    globeInnerLight,
    dancerKeyLight,
    dispose() {
      envRT.dispose();
    },
  };
}
