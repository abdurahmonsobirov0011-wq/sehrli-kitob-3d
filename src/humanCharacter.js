import * as THREE from 'three';
import { createHumanFace } from './humanFace.js';
import { createCoupleMaterials, createRippledBallgownSkirt } from './characterClothes.js';

/**
 * Helper to create a smooth sculpted organic arm with elbow, wrist,
 * tapered forearm/upper arm, sculpted palm, thumb, and graceful fingers.
 */
function buildSculptedArm(side, upperMat, forearmMat, skinMat, isFemale = false) {
  const shoulder = new THREE.Group();

  const deltoidR = isFemale ? 0.036 : 0.052;
  const upperLen = isFemale ? 0.195 : 0.22;
  const foreLen = isFemale ? 0.185 : 0.205;

  const deltoid = new THREE.Mesh(new THREE.SphereGeometry(deltoidR, 16, 14), upperMat);
  shoulder.add(deltoid);

  const upperGeo = new THREE.CylinderGeometry(
    isFemale ? 0.031 : 0.044,
    isFemale ? 0.025 : 0.037,
    upperLen,
    16
  );
  const upperArm = new THREE.Mesh(upperGeo, upperMat);
  upperArm.position.y = -upperLen / 2;
  upperArm.castShadow = true;
  shoulder.add(upperArm);

  const elbow = new THREE.Group();
  elbow.position.y = -upperLen;
  shoulder.add(elbow);

  const elbowBall = new THREE.Mesh(
    new THREE.SphereGeometry(isFemale ? 0.025 : 0.036, 14, 12),
    forearmMat
  );
  elbow.add(elbowBall);

  const foreGeo = new THREE.CylinderGeometry(
    isFemale ? 0.024 : 0.036,
    isFemale ? 0.017 : 0.026,
    foreLen,
    16
  );
  const forearm = new THREE.Mesh(foreGeo, forearmMat);
  forearm.position.y = -foreLen / 2;
  forearm.castShadow = true;
  elbow.add(forearm);

  const wrist = new THREE.Group();
  wrist.position.y = -foreLen;
  elbow.add(wrist);

  // Delicate sculpted hand (palm + thumb + curved graceful fingers)
  const hs = isFemale ? 0.78 : 0.96;
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.024 * hs, 12, 10), skinMat);
  palm.scale.set(0.92, 1.16, 0.42);
  palm.position.y = -0.024 * hs;
  wrist.add(palm);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055 * hs, 0.02 * hs, 6, 8), skinMat);
  thumb.position.set(side * -0.018 * hs, -0.018 * hs, 0.005 * hs);
  thumb.rotation.z = side * 0.55;
  wrist.add(thumb);

  for (let f = 0; f < 4; f++) {
    const fx = (-0.012 + f * 0.008) * hs;
    const flen = (f === 1 || f === 2 ? 0.028 : 0.022) * hs;
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.004 * hs, flen, 6, 8), skinMat);
    finger.position.set(fx, -0.052 * hs - flen * 0.25, 0.002);
    finger.rotation.z = (f - 1.5) * -0.08;
    wrist.add(finger);
  }

  return { shoulder, elbow, wrist };
}

/**
 * Builds the iconic romantic Om Shanti Om-inspired WALTZING COUPLE
 * entirely from sculpted procedural Three.js geometries (zero external models!):
 * - Dapper gentleman in tailored black tuxedo & crisp white shirt
 * - Graceful lady in ethereal blush-pink pleated flowing princess gown
 * Positioned in a tender, lifelike close waltz embrace!
 */
export function createHumanCharacter(stageY = 1.08) {
  const coupleRoot = new THREE.Group();
  coupleRoot.name = 'WaltzingCouple';
  coupleRoot.position.set(0, stageY, 0);

  const mats = createCoupleMaterials();

  const maleSkinMat = new THREE.MeshStandardMaterial({
    color: '#d49a74',
    roughness: 0.54,
    metalness: 0.04,
    envMapIntensity: 0.72,
  });

  const femaleSkinMat = new THREE.MeshStandardMaterial({
    color: '#e5b190',
    roughness: 0.48,
    metalness: 0.03,
    envMapIntensity: 0.76,
  });

  // =========================================================================
  // 1. GENTLEMAN (slightly left side, facing gently toward the lady on right)
  // =========================================================================
  const man = new THREE.Group();
  man.name = 'Gentleman';
  man.position.set(-0.185, 0.0, -0.02);
  man.rotation.y = Math.PI * 0.44; // turned lovingly toward her & slightly toward camera!
  coupleRoot.add(man);

  const manHips = new THREE.Group();
  manHips.position.set(0, 0.59, 0);
  man.add(manHips);

  // Smooth sculpted tailored torso via LatheGeometry (broad shoulders -> trim waist -> coat hem)
  const manTorsoPts = [
    new THREE.Vector2(0.001, -0.15),
    new THREE.Vector2(0.118, -0.14),
    new THREE.Vector2(0.112, -0.02),
    new THREE.Vector2(0.104, 0.08),
    new THREE.Vector2(0.132, 0.24),
    new THREE.Vector2(0.148, 0.34),
    new THREE.Vector2(0.125, 0.42),
    new THREE.Vector2(0.062, 0.45),
    new THREE.Vector2(0.001, 0.45),
  ];
  const manTorsoGeo = new THREE.LatheGeometry(manTorsoPts, 28);
  manTorsoGeo.scale(1.06, 1.0, 0.72);
  const manTorso = new THREE.Mesh(manTorsoGeo, mats.suitMat);
  manTorso.position.y = 0.06;
  manTorso.castShadow = true;
  manHips.add(manTorso);

  // Tailored chest container anchored to upper spine
  const manChest = new THREE.Group();
  manChest.position.set(0, 0.14, 0);
  manHips.add(manChest);

  // Crisp ivory shirt V-front & satin tuxedo lapels
  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.21, 0.024), mats.shirtMat);
  shirtFront.position.set(0, 0.22, 0.095);
  manChest.add(shirtFront);

  const shirtCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.044, 18), mats.shirtMat);
  shirtCollar.position.set(0, 0.355, 0.006);
  manChest.add(shirtCollar);

  // Sleek dark satin lapels framing the shirt V
  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.22, 0.018), mats.lapelMat);
    lapel.position.set(side * 0.042, 0.23, 0.1);
    lapel.rotation.z = side * -0.18;
    lapel.rotation.y = side * -0.2;
    manChest.add(lapel);
  });

  // Subtle classic bow tie / cravat accent + tiny shirt studs + crisp ivory pocket square
  const bowTie = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.022, 0.018), mats.lapelMat);
  bowTie.position.set(0, 0.335, 0.068);
  manChest.add(bowTie);

  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), mats.lapelMat);
  bowKnot.position.set(0, 0.335, 0.078);
  manChest.add(bowKnot);

  [0.255, 0.215, 0.175].forEach((sy) => {
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), mats.goldAccentMat);
    stud.position.set(0, sy, 0.109);
    manChest.add(stud);
  });

  const pocketSquare = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.008), mats.shirtMat);
  pocketSquare.position.set(0.074, 0.232, 0.095);
  pocketSquare.rotation.z = -0.22;
  manChest.add(pocketSquare);

  // Neck & sculpted charming face
  const manNeck = new THREE.Group();
  manNeck.position.set(0, 0.37, 0.005);
  manChest.add(manNeck);
  const manNeckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.075, 16), maleSkinMat);
  manNeckMesh.position.y = 0.032;
  manNeck.add(manNeckMesh);

  const manFace = createHumanFace(maleSkinMat, { isFemale: false, hairColor: '#191315' });
  manFace.headGroup.position.set(0, 0.132, 0.008);
  manNeck.add(manFace.headGroup);

  // Gentleman's tailored arms (left reaches tenderly to clasp her hand; right wraps gently around her waist!)
  const manLeftArm = buildSculptedArm(-1, mats.suitMat, mats.suitMat, maleSkinMat, false);
  manLeftArm.shoulder.position.set(-0.145, 0.31, 0.005);
  manChest.add(manLeftArm.shoulder);

  const manRightArm = buildSculptedArm(1, mats.suitMat, mats.suitMat, maleSkinMat, false);
  manRightArm.shoulder.position.set(0.145, 0.31, 0.005);
  manChest.add(manRightArm.shoulder);

  // Crisp ivory shirt cuffs peeking gracefully beneath tuxedo sleeves
  [manLeftArm, manRightArm].forEach((arm) => {
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.027, 0.018, 12), mats.shirtMat);
    cuff.position.y = -0.198;
    const link = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), mats.goldAccentMat);
    link.position.set(0.024, -0.198, 0.01);
    arm.elbow.add(cuff, link);
  });

  // Gentleman's sleek tailored legs & polished dress shoes
  function buildManLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.065, -0.02, 0);
    manHips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.28, 16), mats.suitMat);
    thigh.position.y = -0.14;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.28;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.034, 0.26, 16), mats.suitMat);
    shin.position.y = -0.13;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.y = -0.265;
    knee.add(ankle);

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 10), mats.shoeMat);
    shoe.scale.set(0.76, 0.44, 1.55);
    shoe.position.set(0, -0.014, 0.032);
    shoe.castShadow = true;
    ankle.add(shoe);

    return { hip, knee, ankle };
  }

  const manLeftLeg = buildManLeg(-1);
  const manRightLeg = buildManLeg(1);

  // =========================================================================
  // 2. LADY (slightly right/front, wearing ethereal blush-pink pleated gown!)
  // =========================================================================
  const lady = new THREE.Group();
  lady.name = 'Lady';
  lady.position.set(0.155, 0.0, 0.035);
  lady.rotation.y = -Math.PI * 0.42; // turned gracefully toward him, face catching soft camera light!
  coupleRoot.add(lady);

  const ladyHips = new THREE.Group();
  ladyHips.position.set(0, 0.72, 0);
  lady.add(ladyHips);

  // Gorgeous rippled floor-length blush-pink pleated ballgown skirt!
  const skirt = createRippledBallgownSkirt(mats);
  skirt.group.position.set(0, -0.71, 0);
  ladyHips.add(skirt.group);

  // Delicate satin waist sash & romantic back bow
  const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.014, 10, 28), mats.ribbonMat);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.scale.set(1.04, 0.82, 1.0);
  waistBand.position.y = 0.012;
  ladyHips.add(waistBand);

  const backBow = new THREE.Group();
  backBow.position.set(0, 0.008, -0.095);
  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), mats.ribbonMat);
    loop.scale.set(1.35, 0.75, 0.48);
    loop.position.set(side * 0.028, 0.0, 0);
    loop.rotation.z = side * -0.25;
    backBow.add(loop);

    const ribbonTail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.12, 0.008), mats.ribbonMat);
    ribbonTail.position.set(side * 0.02, -0.065, -0.016);
    ribbonTail.rotation.set(0.24, 0, side * 0.18);
    backBow.add(ribbonTail);
  });
  ladyHips.add(backBow);

  // Sculpted graceful female bodice & slender bare shoulders/upper back
  const ladyChest = new THREE.Group();
  ladyChest.position.set(0, 0.01, 0);
  ladyHips.add(ladyChest);

  const bodicePts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.092, 0.0),
    new THREE.Vector2(0.088, 0.08),
    new THREE.Vector2(0.112, 0.185),
    new THREE.Vector2(0.104, 0.24),
    new THREE.Vector2(0.001, 0.235),
  ];
  const bodiceGeo = new THREE.LatheGeometry(bodicePts, 28);
  bodiceGeo.scale(1.06, 1.0, 0.74);
  const bodice = new THREE.Mesh(bodiceGeo, mats.bodiceMat);
  bodice.castShadow = true;
  ladyChest.add(bodice);

  // Delicate romantic sweetheart bodice top trim & champagne pearl necklace
  const necklineTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.098, 0.009, 8, 28, Math.PI * 1.15),
    mats.ribbonMat
  );
  necklineTrim.position.set(0, 0.232, 0.012);
  necklineTrim.rotation.set(Math.PI / 2.25, 0, -Math.PI * 0.08);
  necklineTrim.scale.set(1.06, 0.72, 1.0);
  ladyChest.add(necklineTrim);

  // Soft draped blush-pink diagonal hip sash swag for haute-couture fullness
  const hipSwag = new THREE.Mesh(
    new THREE.TorusGeometry(0.135, 0.02, 10, 32, Math.PI * 1.3),
    mats.gownTulleMat
  );
  hipSwag.position.set(0, -0.04, 0.012);
  hipSwag.rotation.set(Math.PI / 2 + 0.32, 0.25, -0.2);
  hipSwag.scale.set(1.08, 0.88, 1.0);
  ladyHips.add(hipSwag);

  // Bare graceful upper chest & collarbones smoothly joining neck
  const upperTorsoPts = [
    new THREE.Vector2(0.001, 0.21),
    new THREE.Vector2(0.104, 0.22),
    new THREE.Vector2(0.094, 0.285),
    new THREE.Vector2(0.044, 0.315),
    new THREE.Vector2(0.001, 0.318),
  ];
  const upperTorsoGeo = new THREE.LatheGeometry(upperTorsoPts, 24);
  upperTorsoGeo.scale(1.12, 1.0, 0.7);
  const upperTorso = new THREE.Mesh(upperTorsoGeo, femaleSkinMat);
  ladyChest.add(upperTorso);

  // Delicate glistening pearl & gold pendant necklace at collarbone
  const necklace = new THREE.Mesh(
    new THREE.TorusGeometry(0.056, 0.0038, 8, 24, Math.PI * 1.25),
    mats.goldAccentMat
  );
  necklace.position.set(0, 0.296, 0.014);
  necklace.rotation.set(Math.PI / 2.6, 0, -Math.PI * 0.125);
  const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.009, 0), mats.goldAccentMat);
  pendant.scale.set(0.75, 1.15, 0.55);
  pendant.position.set(0, 0.268, 0.068);
  ladyChest.add(necklace, pendant);

  // Slender sculpted neck & graceful romantic face
  const ladyNeck = new THREE.Group();
  ladyNeck.position.set(0, 0.312, 0.002);
  ladyChest.add(ladyNeck);
  const ladyNeckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.038, 0.078, 16), femaleSkinMat);
  ladyNeckMesh.position.y = 0.035;
  ladyNeck.add(ladyNeckMesh);

  const ladyFace = createHumanFace(femaleSkinMat, { isFemale: true, hairColor: '#261a1b' });
  ladyFace.headGroup.position.set(0, 0.125, 0.006);
  ladyNeck.add(ladyFace.headGroup);

  // Lady's slender bare graceful arms (left rests gently on his shoulder, right joins his hand!)
  const ladyLeftArm = buildSculptedArm(-1, femaleSkinMat, femaleSkinMat, femaleSkinMat, true);
  ladyLeftArm.shoulder.position.set(-0.118, 0.275, 0.002);
  ladyChest.add(ladyLeftArm.shoulder);

  const ladyRightArm = buildSculptedArm(1, femaleSkinMat, femaleSkinMat, femaleSkinMat, true);
  ladyRightArm.shoulder.position.set(0.118, 0.275, 0.002);
  ladyChest.add(ladyRightArm.shoulder);

  // Delicate bracelet sparkle on her wrist
  const bracelet = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 8, 16), mats.goldAccentMat);
  bracelet.rotation.x = Math.PI / 2;
  bracelet.position.y = -0.17;
  ladyLeftArm.elbow.add(bracelet);

  // Subtle soft unified scale so the romantic couple fills the crystal globe majestically!
  coupleRoot.scale.setScalar(1.06);

  const parts = {
    root: coupleRoot,
    man,
    manHips,
    manChest,
    manNeck,
    manLeftArm,
    manRightArm,
    manLeftLeg,
    manRightLeg,
    lady,
    ladyHips,
    ladyChest,
    ladyNeck,
    ladyLeftArm,
    ladyRightArm,
    skirt,
  };

  return {
    root: coupleRoot,
    parts,
    setReveal(progress) {
      const p = Math.max(0, Math.min(1, progress));
      coupleRoot.visible = p > 0.01;
      const ease = 1 - Math.pow(1 - p, 3);
      coupleRoot.scale.setScalar(THREE.MathUtils.lerp(0.01, 1.06, ease));
      coupleRoot.position.y = stageY;
    },
    dispose() {
      manFace.dispose();
      ladyFace.dispose();
      skirt.dispose();
      mats.dispose();
      maleSkinMat.dispose();
      femaleSkinMat.dispose();
      manTorsoGeo.dispose();
      bodiceGeo.dispose();
      upperTorsoGeo.dispose();
      coupleRoot.traverse((obj) => {
        if (obj.isMesh && obj.geometry) {
          obj.geometry.dispose();
        }
      });
    },
  };
}
