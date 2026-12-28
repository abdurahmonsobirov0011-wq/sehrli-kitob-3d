import * as THREE from 'three';

/**
 * Smooth, organic sculpted head & face builder for both the gentleman
 * and the lady in the romantic Om Shanti Om-inspired waltzing couple.
 * Uses subtle cheek/jaw contours, almond eyes with sclera/iris/catchlights,
 * arched expressive brows, delicate nose, warm smiling lips, ears, and
 * sculpted hairstyle (swept retro wavy hair for him; romantic updo for her).
 */
export function createHumanFace(skinMat, options = {}) {
  const { isFemale = false, hairColor = '#1a1314' } = options;

  const faceGroup = new THREE.Group();
  faceGroup.name = isFemale ? 'LadyHead' : 'GentlemanHead';

  // Sculpted cranium using LatheGeometry for smooth jawline-to-forehead oval silhouette
  const headProfile = isFemale
    ? [
        new THREE.Vector2(0.001, -0.098),
        new THREE.Vector2(0.036, -0.092),
        new THREE.Vector2(0.064, -0.064),
        new THREE.Vector2(0.079, -0.022),
        new THREE.Vector2(0.083, 0.024),
        new THREE.Vector2(0.076, 0.068),
        new THREE.Vector2(0.048, 0.098),
        new THREE.Vector2(0.001, 0.106),
      ]
    : [
        new THREE.Vector2(0.001, -0.104),
        new THREE.Vector2(0.045, -0.098),
        new THREE.Vector2(0.072, -0.066),
        new THREE.Vector2(0.085, -0.02),
        new THREE.Vector2(0.088, 0.028),
        new THREE.Vector2(0.081, 0.074),
        new THREE.Vector2(0.052, 0.104),
        new THREE.Vector2(0.001, 0.112),
      ];

  const headGeo = new THREE.LatheGeometry(headProfile, 32);
  headGeo.scale(0.95, 1.0, 1.06);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  faceGroup.add(headMesh);

  // Subtle cheekbone fullness for softer, lifelike facial curvature
  const cheekGeo = new THREE.SphereGeometry(0.032, 16, 12);
  cheekGeo.scale(1.05, 0.72, 0.78);
  [-1, 1].forEach((side) => {
    const ck = new THREE.Mesh(cheekGeo, skinMat);
    ck.position.set(side * (isFemale ? 0.04 : 0.044), -0.022, isFemale ? 0.056 : 0.06);
    faceGroup.add(ck);
  });

  // Delicate sculpted ears
  const earGeo = new THREE.SphereGeometry(isFemale ? 0.017 : 0.02, 12, 10);
  earGeo.scale(0.4, 0.96, 0.7);
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * (isFemale ? 0.076 : 0.081), -0.008, -0.004);
    ear.rotation.z = side * -0.14;
    faceGroup.add(ear);
  });

  // Expressive Eyes (sclera, dark iris, pupil, crisp white catchlight, lashes)
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#fbf7f2', roughness: 0.22 });
  const irisMat = new THREE.MeshStandardMaterial({
    color: isFemale ? '#2d160e' : '#24120a',
    roughness: 0.12,
    metalness: 0.08,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#090505' });
  const catchMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: isFemale ? 0.36 : 0.42,
    metalness: 0.16,
    envMapIntensity: 0.85,
  });

  const eyes = [];
  [-1, 1].forEach((side) => {
    const eye = new THREE.Group();
    const eyeX = side * (isFemale ? 0.029 : 0.032);
    const eyeY = isFemale ? 0.012 : 0.014;
    const eyeZ = isFemale ? 0.074 : 0.079;
    eye.position.set(eyeX, eyeY, eyeZ);
    eye.rotation.y = side * 0.22;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.0145 : 0.014, 14, 12), scleraMat);
    sclera.scale.set(1.25, isFemale ? 0.8 : 0.72, 0.56);
    eye.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.0092 : 0.0086, 12, 10), irisMat);
    iris.scale.set(0.95, 0.95, 0.42);
    iris.position.set(0, -0.0005, 0.0066);
    eye.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 8, 8), pupilMat);
    pupil.scale.set(1, 1, 0.4);
    pupil.position.set(0, -0.0005, 0.0092);
    eye.add(pupil);

    const catchDot = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 6, 6), catchMat);
    catchDot.position.set(0.003, 0.003, 0.0106);
    eye.add(catchDot);

    // Subtle upper lash line
    const lash = new THREE.Mesh(
      new THREE.TorusGeometry(isFemale ? 0.0148 : 0.014, isFemale ? 0.0028 : 0.0024, 6, 14, Math.PI * 0.92),
      hairMat
    );
    lash.position.set(0, 0.0018, 0.0032);
    lash.rotation.z = Math.PI * 0.04;
    lash.scale.set(1.18, 0.76, 0.68);
    eye.add(lash);

    faceGroup.add(eye);
    eyes.push(eye);

    // Gracefully arched eyebrows
    const brow = new THREE.Mesh(
      new THREE.TorusGeometry(isFemale ? 0.022 : 0.023, isFemale ? 0.0026 : 0.0036, 6, 16, Math.PI * 0.76),
      hairMat
    );
    brow.position.set(eyeX, eyeY + (isFemale ? 0.016 : 0.015), eyeZ + 0.003);
    brow.rotation.z = side * -0.16 + Math.PI * 0.12;
    brow.rotation.y = side * 0.22;
    brow.scale.set(1.12, isFemale ? 0.56 : 0.48, 0.65);
    faceGroup.add(brow);
  });

  // Delicate sculpted nose bridge + refined rounded tip
  const noseLen = isFemale ? 0.036 : 0.042;
  const noseBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.0055 : 0.0068, isFemale ? 0.0095 : 0.0115, noseLen, 12),
    skinMat
  );
  noseBridge.position.set(0, -0.007, isFemale ? 0.086 : 0.092);
  noseBridge.rotation.x = -0.34;
  faceGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.0092 : 0.0112, 12, 10), skinMat);
  noseTip.scale.set(1.0, 0.76, 0.96);
  noseTip.position.set(0, -0.024, isFemale ? 0.093 : 0.1);
  faceGroup.add(noseTip);

  // Soft natural warm blush tint on cheeks
  const blushMat = new THREE.MeshStandardMaterial({
    color: isFemale ? '#d87b7d' : '#be7460',
    transparent: true,
    opacity: isFemale ? 0.28 : 0.18,
    roughness: 0.88,
  });
  [-1, 1].forEach((side) => {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), blushMat);
    blush.scale.set(1.15, 0.62, 0.34);
    blush.position.set(side * (isFemale ? 0.043 : 0.046), -0.02, isFemale ? 0.068 : 0.072);
    blush.rotation.y = side * 0.48;
    faceGroup.add(blush);
  });

  // Gentle romantic smiling sculpted lips
  const lipMat = new THREE.MeshStandardMaterial({
    color: isFemale ? '#b94f5c' : '#964c4a',
    roughness: isFemale ? 0.36 : 0.5,
    metalness: 0.04,
  });
  const smileArc = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.019 : 0.022, isFemale ? 0.0046 : 0.0044, 8, 18, Math.PI * 0.8),
    lipMat
  );
  smileArc.position.set(0, -0.048, isFemale ? 0.076 : 0.082);
  smileArc.rotation.z = Math.PI + Math.PI * 0.1;
  smileArc.rotation.x = 0.24;
  smileArc.scale.set(1.14, 0.64, 0.68);
  faceGroup.add(smileArc);

  const upperLip = new THREE.Mesh(
    new THREE.SphereGeometry(isFemale ? 0.012 : 0.013, 12, 8),
    lipMat
  );
  upperLip.scale.set(1.35, 0.42, 0.58);
  upperLip.position.set(0, -0.046, isFemale ? 0.078 : 0.084);
  faceGroup.add(upperLip);

  // Subtle pearl earrings for the lady
  let earringMat = null;
  if (isFemale) {
    earringMat = new THREE.MeshStandardMaterial({
      color: '#fff6ea',
      emissive: '#4d3a2f',
      emissiveIntensity: 0.2,
      roughness: 0.18,
      metalness: 0.55,
    });
    const studGeo = new THREE.SphereGeometry(0.009, 10, 10);
    [-1, 1].forEach((side) => {
      const stud = new THREE.Mesh(studGeo, earringMat);
      stud.position.set(side * 0.076, -0.028, 0.004);
      faceGroup.add(stud);
    });
  }

  // --- SCULPTED HAIRSTYLES ---
  const hairGroup = new THREE.Group();
  hairGroup.name = isFemale ? 'LadyUpdo' : 'GentlemanHair';

  if (isFemale) {
    // Elegant romantic vintage low chignon updo with soft side-parted framing waves
    const crownGeo = new THREE.SphereGeometry(0.088, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48);
    crownGeo.scale(0.96, 1.0, 1.07);
    const crown = new THREE.Mesh(crownGeo, hairMat);
    crown.position.set(0, 0.028, -0.014);
    crown.rotation.x = -0.26;
    hairGroup.add(crown);

    // Softly parted romantic waves framing temples above forehead (keeps face 100% open!)
    const leftWave = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 12), hairMat);
    leftWave.scale.set(1.25, 0.56, 0.92);
    leftWave.position.set(-0.042, 0.072, 0.026);
    leftWave.rotation.set(-0.2, 0.25, 0.36);
    hairGroup.add(leftWave);

    const rightWave = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), hairMat);
    rightWave.scale.set(1.22, 0.58, 0.92);
    rightWave.position.set(0.038, 0.074, 0.024);
    rightWave.rotation.set(-0.22, -0.28, -0.34);
    hairGroup.add(rightWave);

    // Graceful sweeping side hair tucked smoothly behind ears
    [-1, 1].forEach((side) => {
      const sweep = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), hairMat);
      sweep.scale.set(0.55, 1.15, 1.05);
      sweep.position.set(side * 0.072, 0.015, -0.02);
      sweep.rotation.x = 0.22;
      hairGroup.add(sweep);
    });

    // Classic sculpted back hair volume + romantic low braided chignon bun
    const backMass = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 14), hairMat);
    backMass.scale.set(0.95, 0.92, 0.85);
    backMass.position.set(0, 0.008, -0.048);
    hairGroup.add(backMass);

    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.048, 18, 14), hairMat);
    bun.scale.set(1.12, 0.9, 0.92);
    bun.position.set(0, -0.034, -0.098);
    hairGroup.add(bun);

    // Subtle delicate pearl hair pin band encircling the chignon
    const hairPinMat = new THREE.MeshStandardMaterial({
      color: '#f2e0ba',
      metalness: 0.78,
      roughness: 0.22,
    });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.0045, 8, 24), hairPinMat);
    band.position.set(0, -0.034, -0.088);
    band.rotation.x = 0.2;
    hairGroup.add(band);
  } else {
    // Classic romantic 1970s/Om Shanti Om-inspired gentleman's voluminous swept dark hair
    const crownGeo = new THREE.SphereGeometry(0.094, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.43);
    crownGeo.scale(0.95, 1.02, 1.06);
    const crown = new THREE.Mesh(crownGeo, hairMat);
    crown.position.set(0, 0.028, -0.018);
    crown.rotation.x = -0.34;
    hairGroup.add(crown);

    // Swept side-parted romantic locks crowning upper forehead cleanly above eyebrows
    const lockA = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 14), hairMat);
    lockA.scale.set(1.36, 0.56, 0.94);
    lockA.position.set(-0.022, 0.084, 0.026);
    lockA.rotation.set(-0.26, 0.22, 0.22);
    hairGroup.add(lockA);

    const lockB = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), hairMat);
    lockB.scale.set(1.18, 0.52, 0.9);
    lockB.position.set(0.036, 0.082, 0.018);
    lockB.rotation.set(-0.22, -0.24, -0.24);
    hairGroup.add(lockB);

    // Flowing vintage back sweep & soft nape fullness
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.082, 18, 14), hairMat);
    back.scale.set(0.95, 1.02, 0.86);
    back.position.set(0, 0.0, -0.052);
    hairGroup.add(back);

    const nape = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.064, 16), hairMat);
    nape.position.set(0, -0.056, -0.054);
    nape.rotation.x = 0.14;
    hairGroup.add(nape);

    // Refined retro sideburns
    [-1, 1].forEach((side) => {
      const sb = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.056, 0.03), hairMat);
      sb.position.set(side * 0.076, 0.002, 0.01);
      sb.rotation.z = side * -0.08;
      hairGroup.add(sb);
    });
  }

  faceGroup.add(hairGroup);

  return {
    headGroup: faceGroup,
    eyes,
    dispose() {
      headGeo.dispose();
      cheekGeo.dispose();
      earGeo.dispose();
      scleraMat.dispose();
      irisMat.dispose();
      pupilMat.dispose();
      catchMat.dispose();
      hairMat.dispose();
      blushMat.dispose();
      lipMat.dispose();
      if (earringMat) earringMat.dispose();
    },
  };
}
