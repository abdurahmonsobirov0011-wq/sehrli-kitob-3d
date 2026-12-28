import * as THREE from 'three';

/**
 * Graceful, romantic 1-2-3 waltz choreography for the embracing couple
 * inspired by the iconic snow globe dance in Om Shanti Om.
 *
 * Features:
 * - Unified continuous slow waltz rotation so you admire them from every angle
 * - Soft rhythmic 1-2-3 rise & dip sway
 * - Tender waltz hold (her hand lovingly on his shoulder, his arm cradling her waist,
 *   their outer hands gracefully clasped)
 * - Subtle head inclinations, gentle affectionate breathing, and real-time rippling
 *   blush-pink gown movement!
 */
export function createDanceAnimator(parts) {
  let danceTime = 0;
  let isPlaying = true;
  let danceBlend = 0;

  return {
    setPlaying(playing) {
      isPlaying = Boolean(playing);
    },
    isPlaying: () => isPlaying,
    setDanceBlend(blend) {
      danceBlend = Math.max(0, Math.min(1, blend));
    },
    reset() {
      danceTime = 0;
    },
    update(dt) {
      // Skip vertex skirt ripples & joint updates when the couple is hidden (closed book / Page 2 carousel)
      if (!parts.root.visible) return;
      if (isPlaying) {
        danceTime += Math.min(dt, 0.05);
      }

      const t = danceTime;
      const b = danceBlend;

      // Graceful 3/4 waltz tempo pulse
      const waltzBeat = t * 2.35;
      const sway = Math.sin(waltzBeat * 0.5);
      const riseAndFall = Math.sin(waltzBeat) * 0.025 * b;

      // Graceful figure-8 waltz floor glide
      const gentleDriftX = Math.sin(t * 0.58) * 0.075 * b;
      const gentleDriftZ = Math.sin(t * 1.16) * 0.032 * b;

      // BACK-AND-FORTH RIGHT & LEFT WALTZ TURN (never spins away continuously in one direction!)
      const turnAngle = (Math.sin(t * 0.62) * 0.68 + Math.sin(t * 0.31) * 0.14) * b;
      const turnVelocity = (Math.cos(t * 0.62) * 0.42 + Math.cos(t * 0.31) * 0.04) * b;
      parts.root.rotation.y = turnAngle - 0.08;
      parts.root.position.x = gentleDriftX;
      parts.root.position.z = gentleDriftZ;

      // Subtle shared romantic waltz tilt echoing the right/left sweep
      const tiltX = Math.cos(waltzBeat * 0.5) * 0.032 * b;
      const tiltZ = sway * 0.044 * b;

      // ================================================================
      // 1. GENTLEMAN WALTZ EMBRACE POSE & SUBTLE MOTION
      // ================================================================
      parts.manHips.position.y = 0.59 + riseAndFall;
      parts.manHips.rotation.x = tiltX;
      parts.manHips.rotation.z = tiltZ * 0.72;

      parts.manChest.rotation.x = 0.055 + Math.sin(t * 1.45) * 0.02 * b;
      parts.manChest.rotation.y = 0.08 + Math.sin(waltzBeat * 0.5) * 0.065 * b;
      parts.manChest.rotation.z = -tiltZ * 0.48;

      // Looks lovingly down slightly toward the lady as they turn left and right
      parts.manNeck.rotation.x = 0.08 + Math.sin(t * 1.25) * 0.028 * b;
      parts.manNeck.rotation.y = 0.14 + Math.sin(t * 0.62) * 0.12 * b;
      parts.manNeck.rotation.z = -0.05 + sway * 0.05 * b;

      // Right arm wraps tenderly around her waist
      parts.manRightArm.shoulder.rotation.set(-0.98 + tiltX * 0.4, 0.25, 0.34);
      parts.manRightArm.elbow.rotation.set(-1.14, 0, -0.18);
      parts.manRightArm.wrist.rotation.set(0.1, 0, 0.12);

      // Left arm extended gracefully out holding her raised right hand
      parts.manLeftArm.shoulder.rotation.set(-1.18 + sway * 0.07, -0.22, -0.58 - sway * 0.055);
      parts.manLeftArm.elbow.rotation.set(-0.88, 0.1, 0.15);
      parts.manLeftArm.wrist.rotation.set(0.18, 0.2, 0.08);

      // Smooth subtle weight shift between legs (keeps shoes grounded cleanly)
      const stepL = Math.max(0, Math.sin(waltzBeat * 0.5)) * 0.16 * b;
      const stepR = Math.max(0, -Math.sin(waltzBeat * 0.5)) * 0.16 * b;
      parts.manLeftLeg.hip.rotation.x = -stepL - 0.04;
      parts.manLeftLeg.knee.rotation.x = stepL * 1.45 + 0.06;
      parts.manLeftLeg.ankle.rotation.x = -stepL * 0.45;

      parts.manRightLeg.hip.rotation.x = -stepR + 0.03;
      parts.manRightLeg.knee.rotation.x = stepR * 1.45 + 0.04;
      parts.manRightLeg.ankle.rotation.x = -stepR * 0.45;

      // ================================================================
      // 2. LADY WALTZ EMBRACE POSE & SUBTLE GRACEFUL SWAY
      // ================================================================
      parts.ladyHips.position.y = 0.72 + riseAndFall * 0.92;
      parts.ladyHips.rotation.x = -tiltX * 0.85;
      parts.ladyHips.rotation.z = tiltZ * 0.88;

      parts.ladyChest.rotation.x = -0.09 + Math.cos(t * 1.45) * 0.022 * b;
      parts.ladyChest.rotation.y = -0.06 + Math.sin(waltzBeat * 0.5) * 0.055 * b;
      parts.ladyChest.rotation.z = -tiltZ * 0.58;

      // Gentle dreamy tilt looking softly toward camera & gentleman
      parts.ladyNeck.rotation.x = -0.04 + Math.cos(t * 1.15) * 0.026 * b;
      parts.ladyNeck.rotation.y = -0.18 - Math.sin(t * 0.62) * 0.12 * b;
      parts.ladyNeck.rotation.z = 0.11 + sway * 0.065 * b;

      // Left arm curves lovingly up onto the gentleman's shoulder
      parts.ladyLeftArm.shoulder.rotation.set(-1.38, 0.22, -0.34);
      parts.ladyLeftArm.elbow.rotation.set(-1.12, -0.12, 0.22);
      parts.ladyLeftArm.wrist.rotation.set(0.28, -0.15, -0.08);

      // Right arm glides smoothly up to meet his clasped hand
      parts.ladyRightArm.shoulder.rotation.set(-1.18 + sway * 0.07, 0.18, 0.54 + sway * 0.055);
      parts.ladyRightArm.elbow.rotation.set(-0.96, -0.08, -0.18);
      parts.ladyRightArm.wrist.rotation.set(-0.18, -0.12, 0.1);

      // Flowing live ripple on her pleated blush-pink princess ballgown skirt reacting to left/right turn velocity!
      if (parts.skirt) {
        parts.skirt.updateFlow(t, sway * b, turnVelocity);
      }
    },
  };
}
