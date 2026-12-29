import * as THREE from 'three';

/**
 * Configures the WebGLRenderer with cinematic ACES Filmic tone mapping,
 * adaptive pixel ratio for desktop/mobile, and optimized shadow support.
 */
export function createRenderer(container, isMobile) {
  const canvas = document.createElement('canvas');
  const gl =
    canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' }) ||
    canvas.getContext('webgl', { antialias: true });

  if (!gl) {
    throw new Error('WebGL is not supported on this device.');
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });

  const maxRatio = isMobile ? 2.0 : 2.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxRatio));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;

  container.appendChild(renderer.domElement);

  return {
    renderer,
    getMaxAnisotropy: () => renderer.capabilities.getMaxAnisotropy(),
    resize(width, height, mobileFlag) {
      const cap = mobileFlag ? 2.0 : 2.0;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
      renderer.setSize(width, height);
    },
    dispose() {
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
