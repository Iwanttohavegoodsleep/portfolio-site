// What she does in each part of the page. `beats` is the scripted opening, `idle` is what she picks from afterwards.
// When she looks at you: chin down, eyes up, lids half shut (blink about 0.2). Lower than that and she looks awake.
// Angles are in radians: head [x up, y to her left, z tilt]. She never smiles.
export function makeActs(P, copy) {
  const eyes = (up, side = 0) => ({ leftEye: [up, side, 0], rightEye: [up, side, 0] })
  const mix = (pose, extra) => ({ ...P[pose], ...extra })
  const say = copy.lines
  // hands come from the sides and the fingers bend round the edge, tips on the front, thumb flat behind
  // (angles solved against the photo itself, see GRIP in motion.js)
  const holding = {}
  for (const [sd, s] of [['left', 1], ['right', -1]]) {
    ;['Index', 'Middle', 'Ring', 'Little'].forEach((f, i) => {
      holding[`${sd}${f}Proximal`] = [0, -s * 0.18, s * [-0.14, -0.17, -0.08, -0.12][i]]
      holding[`${sd}${f}Intermediate`] = [0, 0, s * [1.02, 1.3, 1.42, 1.4][i]]
      holding[`${sd}${f}Distal`] = [0, 0, s * 0.72]
    })
    holding[`${sd}ThumbMetacarpal`] = [0.16, s * 0.58, -s * 0.14]
    holding[`${sd}ThumbProximal`] = [-0.5, s * 0.1, s * 0.42]
    holding[`${sd}ThumbDistal`] = [-0.1, -s * 0.6, s * 0.4]
  }
  // relaxed hands: fingers together and softly bent, thumb along the hand
  const soft = {}
  for (const [sd, s] of [['left', 1], ['right', -1]]) {
    ;['Index', 'Middle', 'Ring', 'Little'].forEach((f, i) => {
      soft[`${sd}${f}Proximal`] = [0, -s * [0, 0.05, 0.12, 0.18][i], s * (0.42 + i * 0.05)]
      soft[`${sd}${f}Intermediate`] = [0, 0, s * (0.5 + i * 0.04)]
      soft[`${sd}${f}Distal`] = [0, 0, s * 0.3]
    })
    soft[`${sd}ThumbMetacarpal`] = [-0.1, s * 0.4, 0]
  }
  const pointing = {
    rightIndexProximal: [0, 0, -0.06], rightIndexIntermediate: [0, 0, -0.1], rightIndexDistal: [0, 0, -0.06],
    rightThumbMetacarpal: [-0.1, -0.5, 0], rightThumbProximal: [0, -0.5, 0],
  }
  for (const f of ['Middle', 'Ring', 'Little']) Object.assign(pointing, {
    [`right${f}Proximal`]: [0, 0, -1.25], [`right${f}Intermediate`]: [0, 0, -1.5], [`right${f}Distal`]: [0, 0, -0.8],
  })
  const crouch = { ...P.crouch, ...soft }
  const bed = { ...P.bed, ...soft }
  P = { ...P, crouch, bed }
  // photo held low and tipped up, so she can look at it / held up against her chest, facing you
  const gaze = (extra) => ({ ...P.hold, ...holding, card: [0, 0.055, 0.235], cardTurn: [-0.6, 0, 0.03], ...extra })
  const clutch = (extra) => ({ ...P.hide, ...holding, card: [0, 0.11, 0.175], cardTurn: [-0.06, 0, -0.04], ...extra })

  return {
    opening: {
      at: [0.55, -0.15], yaw: -0.12, mocap: 'sitting-idle', mocapAmount: 0.9,
      hands: [['left', 'rightLowerLeg'], ['right', 'leftLowerArm']],
      beats: [
        { at: 0, pose: mix('crouch', { head: [-0.26, 0.12, 0.1], neck: [-0.16, 0.02, 0.03], ...eyes(-0.08, 0.03) }), face: { blink: 0.4, sad: 0.3 } },
        { at: 0.9, pose: mix('crouch', { head: [-0.24, 0.1, 0.1], neck: [-0.15, 0, 0.03], ...eyes(0.17, -0.06) }), face: { blink: 0.08, sad: 0.25 } },
        { at: 1.25, pose: mix('crouch', { head: [0.13, 0.03, 0.19], neck: [0.05, 0, 0.05], ...eyes(0.13) }), face: { blink: 0.2, sad: 0.28 }, look: 1, say: say.opening },
      ],
      idle: [
        { pose: mix('crouch', { head: [0.1, 0.24, -0.02], neck: [0.03, 0.1, 0], ...eyes(0.02, -0.2) }), face: { blink: 0.24, sad: 0.32 }, hold: 2 },
        { pose: mix('crouch', { head: [0.12, 0.02, 0.17], neck: [0.05, 0, 0.05], ...eyes(0.13) }), face: { blink: 0.22, sad: 0.28 }, look: 1, hold: 3.4 },
        { pose: mix('crouch', { spine: [-0.31, 0.03, 0.02], chest: [-0.29, 0.03, 0.03], head: [-0.2, 0.05, 0.08], neck: [-0.12, 0, 0.03], ...eyes(-0.05) }), face: { blink: 0.55, sad: 0.4 }, sigh: true, hold: 3 },
        { pose: mix('crouch', { head: [0.06, -0.28, 0.12], neck: [0.03, -0.12, 0.03], ...eyes(0.04, 0.1) }), face: { blink: 0.2, sad: 0.3 }, hold: 2.2 },
      ],
    },

    // caught staring at the photo: looks at it, notices you, clutches it to her chest, denies everything
    about: {
      at: [0.36, 0.62], yaw: -0.1, mocap: 'bashful', mocapAmount: 0.42, mocapSpeed: 0.8, photo: true,
      beats: [
        { at: 0, pose: gaze({ neck: [-0.2, 0.02, 0.04], head: [-0.26, 0.03, 0.14], ...eyes(-0.14) }), face: { blink: 0.3, sad: 0.25, blush: 0.45 }, photo: 0 },
        { at: 0.75, pose: gaze({ neck: [-0.2, 0, 0.04], head: [-0.24, 0, 0.14], ...eyes(0.17) }), face: { blink: 0, sad: 0.1, blush: 0.7 } },
        { at: 1.1, pose: clutch({ neck: [0.03, 0.02, 0.02], head: [0.04, 0.02, 0.04], ...eyes(0.08) }), face: { blink: 0, sad: 0.1, blush: 1 }, look: 0.4, slow: 0.72, say: say.about },
        { at: 2, pose: clutch({ neck: [-0.02, 0.15, 0.02], head: [0, 0.32, -0.05], ...eyes(0.03, 0.24) }), face: { blink: 0.2, sad: 0.4, blush: 1 } },
        { at: 3.9, pose: clutch({ neck: [-0.02, 0.14, 0.02], head: [-0.02, 0.27, -0.03], ...eyes(0.07, -0.26) }), face: { blink: 0.18, sad: 0.4, blush: 1 }, photo: 1 },
        { at: 5.2, pose: clutch({ neck: [-0.06, 0.04, 0.02], head: [-0.06, 0.05, 0.1], ...eyes(0.14) }), face: { blink: 0.18, sad: 0.45, blush: 1 }, look: 0.8 },
      ],
      idle: [
        { pose: gaze({ neck: [-0.2, 0.02, 0.04], head: [-0.26, 0.03, 0.18], ...eyes(-0.14) }), face: { blink: 0.34, sad: 0.3, blush: 0.6 }, photo: 0, hold: 4, slow: 1.4, sigh: true },
        { pose: clutch({ neck: [-0.05, 0.04, 0.02], head: [-0.05, 0.04, 0.09], ...eyes(0.14) }), face: { blink: 0.18, sad: 0.4, blush: 1 }, look: 1, hold: 3 },
        { pose: clutch({ neck: [-0.1, 0.14, 0.02], head: [-0.1, 0.3, -0.03], ...eyes(0, 0.18) }), face: { blink: 0.25, sad: 0.4, blush: 0.9 }, photo: 1, hold: 2.6 },
        { pose: clutch({ neck: [-0.12, 0.02, 0.03], head: [-0.14, 0.02, 0.13], ...eyes(-0.08) }), face: { blink: 0.5, sad: 0.4, blush: 1 }, photo: 2, hold: 3 },
      ],
    },

    skills: {
      at: [-0.4, -0.66], seat: 0.5, yaw: Math.PI - 0.1, mocap: 'sitting-idle', mocapAmount: 0.55,
      hands: [['left', 'room'], ['right', 'room']],
      beats: [
        { at: 0, pose: P.type, face: { blink: 0.3, sad: 0.2 }, typing: true },
        { at: 0.6, pose: mix('type', { ...eyes(0, -0.3) }), face: { blink: 0.2, sad: 0.2 } },
        { at: 0.8, pose: mix('typeTurn', eyes(0.02, -0.36)), slow: 1.1, face: { blink: 0.18, sad: 0.25 }, say: say.skills },
        { at: 3.8, pose: P.type, face: { blink: 0.3, sad: 0.2 }, typing: true },
      ],
      idle: [
        { pose: mix('type', { head: [0.12, 0.16, 0.03], neck: [-0.08, 0.06, 0] }), face: { blink: 0.25, sad: 0.2 }, typing: true, hold: 3 },
        { pose: mix('type', { head: [0.16, -0.2, 0.04], neck: [-0.06, -0.08, 0] }), face: { blink: 0.25, sad: 0.2 }, typing: true, hold: 2.6 },
        { pose: mix('type', { spine: [-0.24, 0, 0.02], chest: [-0.24, 0, 0.02], head: [0.1, 0.02, 0.05] }), face: { blink: 0.3, sad: 0.2 }, typing: true, hold: 4, slow: 1.5 },
        { pose: mix('typeTurn', eyes(0.02, -0.36)), slow: 1.35, face: { blink: 0.2, sad: 0.25 }, hold: 2 },
        { pose: mix('type', { spine: [-0.12, 0, 0.02], chest: [-0.12, 0, 0.02], head: [0.14, 0, 0.1] }), face: { blink: 0.5, sad: 0.3 }, sigh: true, hold: 2.6 },
      ],
    },

    // on the floor by the TV, watching the games play
    projects: {
      channel: [
        { at: 0, pose: mix('crouch', { head: [0.06, -0.5, 0.04], neck: [0.02, -0.24, 0], ...eyes(0.06, -0.14) }), face: { blink: 0.16, sad: 0.28 } },
        { at: 0.85, pose: mix('crouch', { head: [0.1, 0.36, 0.1], neck: [0.04, 0.18, 0.03], ...eyes(0.13, 0.06) }), face: { blink: 0.2, sad: 0.28 }, look: 0.8, slow: 1.05 },
        { at: 4.2, pose: mix('crouch', { head: [0.02, -0.5, 0.06], neck: [0, -0.24, 0.02], ...eyes(0.04, -0.12) }), face: { blink: 0.24, sad: 0.3 }, slow: 1.3 },
      ],
      at: [-1.28, 0.5], yaw: 0.42, mocap: 'sitting-idle', mocapAmount: 0.9,
      hands: [['left', 'rightLowerLeg'], ['right', 'leftLowerArm']],
      beats: [
        { at: 0, pose: mix('crouch', { head: [0.06, -0.52, 0.04], neck: [0.02, -0.24, 0], ...eyes(0.06, -0.14) }), face: { blink: 0.2, sad: 0.28 } },
        { at: 0.55, pose: mix('crouch', { head: [0.06, -0.5, 0.04], neck: [0.02, -0.22, 0], ...eyes(0.03, 0.32) }), face: { blink: 0.22, sad: 0.28 } },
        { at: 0.8, pose: mix('crouch', { head: [0.1, 0.42, 0.1], neck: [0.04, 0.2, 0.03], ...eyes(0.13, 0.06) }), face: { blink: 0.2, sad: 0.28 }, look: 0.8, slow: 1.05 },
        { at: 4.4, pose: mix('crouch', { head: [0.02, -0.5, 0.06], neck: [0, -0.24, 0.02], ...eyes(0.04, -0.12) }), face: { blink: 0.24, sad: 0.3 }, slow: 1.3 },
      ],
      idle: [
        { pose: mix('crouch', { head: [0.08, -0.5, 0.02], neck: [0.02, -0.24, 0], ...eyes(0.08, -0.12) }), face: { blink: 0.2, sad: 0.28 }, hold: 3.8 },
        { pose: mix('crouch', { head: [0.1, 0.4, 0.12], neck: [0.04, 0.2, 0.03], ...eyes(0.13, 0.06) }), face: { blink: 0.22, sad: 0.28 }, look: 1, hold: 3, slow: 1.3 },
        { pose: mix('crouch', { spine: [-0.31, 0.03, 0.02], chest: [-0.29, 0.03, 0.03], head: [-0.2, -0.2, 0.08], neck: [-0.12, -0.1, 0.03], ...eyes(-0.05) }), face: { blink: 0.55, sad: 0.4 }, sigh: true, hold: 3 },
      ],
    },

    certificates: {
      at: [-1.72, -1.1], yaw: Math.PI / 2 - 0.2, mocap: 'standing-idle', mocapAmount: 1.1,
      beats: [
        { at: 0, pose: mix('slouch', { head: [0, 0.66, -0.06], neck: [-0.06, 0.26, 0], ...eyes(0.06, 0.14) }), face: { blink: 0.22, sad: 0.3 } },
        { at: 0.5, pose: mix('slouch', { head: [0, 0.62, -0.06], neck: [-0.06, 0.24, 0], ...eyes(0, -0.32) }), face: { blink: 0.26, sad: 0.32 } },
        { at: 0.75, pose: mix('slouch', { head: [-0.09, 0.1, -0.12], ...eyes(0.05, -0.12) }), face: { blink: 0.26, sad: 0.34 }, look: 0.8, slow: 1, say: say.certificates },
        { at: 3.8, pose: mix('slouch', { head: [-0.02, 0.5, -0.02], neck: [-0.08, 0.2, 0], ...eyes(0.03, 0.16) }), face: { blink: 0.3, sad: 0.3 } },
      ],
      idle: [
        { pose: mix('slouch', { head: [0.08, 0.6, -0.04], neck: [-0.04, 0.24, 0], ...eyes(0.1, 0.12) }), face: { blink: 0.18, sad: 0.3 }, hold: 3 },
        { pose: mix('slouch', { head: [-0.12, 0.6, -0.08], neck: [-0.1, 0.22, 0], ...eyes(-0.05, 0.12) }), face: { blink: 0.34, sad: 0.32 }, hold: 2.6 },
        { pose: mix('slouch', { head: [-0.08, 0.08, -0.12], ...eyes(0.07, -0.1) }), face: { blink: 0.24, sad: 0.34 }, look: 1, hold: 2.8 },
        { pose: mix('slouch', { spine: [-0.17, 0.03, 0.05], chest: [-0.2, 0.05, 0.04], head: [-0.24, 0.1, -0.06], neck: [-0.16, 0.05, -0.03], ...eyes(-0.08) }), face: { blink: 0.55, sad: 0.4 }, sigh: true, hold: 3 },
      ],
    },

    github: {
      at: [1.78, -0.46], seat: 0.62, soles: [0.575, 0.16], yaw: -0.72, mocap: 'sitting-idle', mocapAmount: 0.8,
      hands: [['left', 'rightLowerLeg'], ['right', 'leftLowerArm']],
      beats: [
        { at: 0, pose: mix('bed', { neck: [0.04, 0.3, 0.02], head: [0.2, 0.62, 0.04], ...eyes(0.1, 0.2) }), face: { blink: 0.14, sad: 0.28 } },
        { at: 0.7, pose: mix('bed', { neck: [0.04, 0.3, 0.02], head: [0.16, 0.55, 0.04], ...eyes(0.02, -0.34) }), face: { blink: 0.12, sad: 0.28 } },
        { at: 0.95, pose: mix('bed', { neck: [-0.02, -0.14, 0.03], head: [-0.02, -0.36, 0.1], ...eyes(0.17, -0.05) }), face: { blink: 0.2, sad: 0.25 }, look: 1, slow: 1.1, say: say.github },
        { at: 4.4, pose: mix('bed', { neck: [-0.14, 0, 0.02], head: [-0.26, 0.02, 0.06], ...eyes(-0.08) }), face: { blink: 0.45, sad: 0.4 }, sigh: true, slow: 1.3 },
      ],
      idle: [
        { pose: mix('bed', { neck: [0.04, 0.28, 0.02], head: [0.2, 0.58, 0.04], ...eyes(0.12, 0.16) }), face: { blink: 0.14, sad: 0.28 }, hold: 3.6 },
        { pose: mix('bed', { neck: [-0.03, -0.14, 0.03], head: [-0.04, -0.36, 0.12], ...eyes(0.17, -0.05) }), face: { blink: 0.24, sad: 0.27 }, look: 1, hold: 3.2 },
        { pose: mix('bed', { neck: [-0.14, 0.02, 0.02], head: [-0.28, 0.05, 0.05], ...eyes(-0.08) }), face: { blink: 0.6, sad: 0.42 }, sigh: true, hold: 3.4, slow: 1.4 },
      ],
    },

    contact: {
      at: [0.02, 0.3], yaw: 0, mocap: 'standing-idle', mocapAmount: 0.85,
      hands: [['right', 'leftLowerArm']],
      beats: [
        { at: 0, pose: mix('stand', { head: [-0.2, 0, 0.02], ...eyes(0.14) }), face: { blink: 0.12, sad: 0.22 }, look: 0.6 },
        { at: 0.5, pose: mix('stand', { spine: [-0.2, 0, 0], chest: [-0.19, 0, 0], neck: [-0.02, 0, 0.05], head: [0.04, 0, 0.24], ...eyes(0.13) }), face: { blink: 0.18, sad: 0.2 }, look: 1, slow: 1.1, say: say.contact },
        { at: 4.8, pose: mix('stand', { spine: [-0.18, 0, 0], chest: [-0.18, 0, 0], neck: [-0.1, 0.06, 0.02], head: [-0.14, 0.24, 0.04], ...eyes(-0.02, 0.2) }), face: { blink: 0.4, sad: 0.42 } },
      ],
      idle: [
        { pose: mix('stand', { head: [-0.18, 0, 0.06], ...eyes(0.16) }), face: { blink: 0.2, sad: 0.25 }, look: 1, hold: 3.4 },
        { pose: mix('stand', { neck: [-0.08, 0, -0.03], head: [0, 0.02, -0.16], ...eyes(0.13) }), face: { blink: 0.2, sad: 0.25 }, look: 1, hold: 3 },
        { pose: mix('stand', { neck: [-0.1, -0.1, 0.02], head: [-0.12, -0.28, 0.02], ...eyes(0, -0.16) }), face: { blink: 0.32, sad: 0.4 }, hold: 2.4 },
        { pose: mix('stand', { spine: [-0.16, 0, 0], neck: [-0.18, 0, 0.02], head: [-0.24, 0.02, 0.05], ...eyes(-0.1) }), face: { blink: 0.6, sad: 0.42 }, sigh: true, hold: 3 },
      ],
    },

    // carries on from contact: looks down, looks at you, and presses the button on your side of the glass
    leave: {
      beats: [
        { at: 0, pose: mix('stand', { spine: [-0.18, 0, 0], chest: [-0.18, 0, 0], neck: [-0.12, 0.05, 0.02], head: [-0.18, 0.2, 0.04], ...eyes(-0.04, 0.16) }), face: { blink: 0.4, sad: 0.45 }, say: say.leave },
        { at: 1, pose: mix('stand', { spine: [-0.22, 0, 0], chest: [-0.2, 0, 0], neck: [-0.04, 0, 0.03], head: [0, 0, 0.08], ...eyes(0.13) }), face: { blink: 0.16, sad: 0.3 }, look: 0.4 },
        { at: 1.35, reach: 1, pose: mix('stand', { spine: [-0.3, 0.1, 0], chest: [-0.24, 0.08, 0], neck: [-0.02, -0.06, 0.03], head: [0.06, -0.08, 0.1], ...eyes(0.1), ...pointing }), face: { blink: 0.22, sad: 0.3 } },
      ],
    },
  }
}
