import * as THREE from 'three';

/**
 * Responsive perspective camera that automatically keeps the full
 * enchanted book, symmetrical candlesticks, and snow globe framed
 * elegantly on both desktop landscape and mobile portrait viewports.
 */
export function createCamera(width, height) {
  const aspect = Math.max(width / Math.max(height, 1), 0.3);
  const camera = new THREE.PerspectiveCamera(aspect < 0.8 ? 46 : 38, aspect, 0.1, 60);

  function getResponsivePreset(presetName, currentAspect = camera.aspect) {
    const isPortrait = currentAspect < 0.85;
    const isNarrow = currentAspect < 1.15;
    const portraitScale = isPortrait
      ? Math.min(2.12, Math.max(1.32, 1.05 / currentAspect))
      : isNarrow
        ? 1.22
        : 1.0;

    switch (presetName) {
      case 'intro':
        return {
          position: new THREE.Vector3(0, 2.25 * Math.min(1.45, portraitScale), 6.2 * portraitScale),
          target: new THREE.Vector3(0, 1.35, 0),
        };
      case 'bookApproach':
        return {
          position: new THREE.Vector3(
            0.35,
            isPortrait ? 3.95 * Math.min(1.4, portraitScale * 0.78) : 3.8,
            isPortrait ? 5.65 * portraitScale : 5.4
          ),
          target: new THREE.Vector3(0, 0.45, 0),
        };
      case 'opening':
        return {
          position: new THREE.Vector3(0, 3.95 * Math.min(1.45, portraitScale * 0.85), 6.45 * portraitScale),
          target: new THREE.Vector3(0, 0.95, 0),
        };
      case 'globeReveal':
        return {
          position: new THREE.Vector3(0.24, 2.85 * Math.min(1.4, portraitScale * 0.85), 5.85 * portraitScale),
          target: new THREE.Vector3(0, 1.5, 0),
        };
      case 'hero':
      default:
        return {
          position: new THREE.Vector3(
            0,
            isPortrait ? 3.75 * Math.min(1.38, portraitScale * 0.76) : 3.25,
            isPortrait ? 6.9 * portraitScale : 7.55
          ),
          target: new THREE.Vector3(0, isPortrait ? 1.18 : 1.25, 0),
        };
      case 'closeGlobe':
        return {
          position: new THREE.Vector3(0, 2.15, isPortrait ? 4.35 : 3.25),
          target: new THREE.Vector3(0, 1.82, 0),
        };
      case 'particleDiorama':
        return {
          position: new THREE.Vector3(
            0,
            isPortrait ? 4.4 : 4.15,
            isPortrait ? 13.2 * Math.min(1.28, portraitScale * 0.74) : 11.4
          ),
          target: new THREE.Vector3(0, isPortrait ? 1.88 : 1.95, 0),
        };
      case 'heroClean':
        return {
          position: new THREE.Vector3(
            0,
            isPortrait ? 2.85 : 2.35,
            isPortrait ? 9.8 * Math.min(1.25, portraitScale * 0.72) : 7.85
          ),
          target: new THREE.Vector3(0, isPortrait ? 1.15 : 1.28, 0),
        };
      case 'heroBookClean':
        return {
          position: new THREE.Vector3(
            0,
            isPortrait ? 4.25 : 3.65,
            isPortrait ? 10.6 * Math.min(1.28, portraitScale * 0.72) : 8.65
          ),
          target: new THREE.Vector3(0, isPortrait ? 1.05 : 1.12, 0),
        };
      case 'asciiFrame':
        return {
          position: new THREE.Vector3(
            0,
            2.45,
            isPortrait ? 11.5 * Math.min(1.25, portraitScale * 0.72) : 8.78
          ),
          target: new THREE.Vector3(0, isPortrait ? 2.02 : 2.12, 0),
        };
    }
  }

  const initial = getResponsivePreset('intro', aspect);
  camera.position.copy(initial.position);
  camera.lookAt(initial.target);

  return {
    camera,
    getResponsivePreset,
    resize(newWidth, newHeight) {
      const nextAspect = Math.max(newWidth / Math.max(newHeight, 1), 0.3);
      camera.aspect = nextAspect;
      camera.fov = nextAspect < 0.8 ? 46 : 38;
      camera.updateProjectionMatrix();
    },
  };
}
