import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm'
import { loadAnimation } from '../../lib/loadAnimation.js'
import { mergeSkinnedMeshes } from '../../lib/mergeSkinnedMeshes.js'
import { PointerTracker } from './pointer.js'

// ---------------------------------------------------------------------------
// The girl: loads public/models/character.vrm (VRM 0.x) with VRMLoaderPlugin,
// plays a Mixamo clip converted by scripts/convert-animation.mjs (src/lib/),
// and makes her look at the cursor: eyes via vrm.lookAt, plus a clamped,
// smoothed extra yaw/pitch on the head (60%) and neck (40%) raw bones applied
// after vrm.update() each frame. Random blinks; calm face, with an occasional smirk.
//
// Phase 2b fix 3: she sits on the top edge of the station name board (the
// "about" group in Station.jsx) as one entry of a spawn-spot list.
// She sits toward the LEFT end so her hanging legs project clear of
// the 月見台 text (world x 0.96..2.04) from the default view. On top of the
// sitting clip, additive raw-bone corrections (same group-space delta pattern
// as the gaze) keep the pose modest and natural:
// - knees close but visibly apart;
// - whole-body motion (BODY): breathing, slow weight shifts, and hips/chest
//   answering the leg swing, applied before vrm.update so the hair follows;
// - hands planted on the sign's cap rail with two-bone IK (HANDS);
// - skirt draped over the lap; dark shorts on the body mesh handle modesty;
// - a softer leg swing: eased smoothstep pendulum mostly from the knees
//   (~±20-22 deg, 1.75-1.9 s), thigh leading the shin slightly, toes
//   relaxed down-forward with a small flick at the end of the forward
//   swing, legs half a cycle apart, occasional pause / happier swing.
// The camera limits in App.jsx (maxPolarAngle 1.38, minDistance floor 7.8)
// keep every allowed view at or above her lap height.
// ---------------------------------------------------------------------------

// Choose mobile vs full model once at module load. Phones (coarse pointer or
// narrow screen) get the simplified character-mobile.vrm; everything else gets
// the full character.vrm. Only one file is ever downloaded. Dev override:
// ?girl=mobile or ?girl=full.
function pickVrmUrl() {
  if (import.meta.env.DEV) {
    const q = new URLSearchParams(location.search).get('girl')
    if (q === 'mobile') return '/models/character-mobile.vrm'
    if (q === 'full') return '/models/character.vrm'
  }
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
  const narrow = typeof innerWidth === 'number' && innerWidth < 768
  return coarse || narrow ? '/models/character-mobile.vrm' : '/models/character.vrm'
}
const VRM_URL = pickVrmUrl()

// Spawn spots (phase 2b fix 3): position = group origin, rotation = yaw in
// radians (null = face the initial camera, computed at mount), clip =
// converted .anim url. Per spot: hands = plant palms on the rail with IK, swing =
// dangling-leg swing, legs = fixed leg correction in degrees (x per joint, or
// null), skirt = seated drape (off = cloth physics), body = BODY overrides.
const SPOTS = [
  {
    name: 'nameboard',
    // In the sitting-idle pose the firm seat contact is ~0.30-0.35 above
    // the group origin and the knees are ~0.33 forward of it, so this
    // origin rests her seat on the frame top (y=2.07) with the shins
    // hanging in front of the board face, clear of the posts.
    position: [-7.1, 1.75, -0.24],
    rotation: 0, // square to the board, so both hands can rest on its top edge
    clip: '/animations/sitting-idle.anim',
    hands: true,
    swing: true,
    skirt: true,
    body: {},
  },
  {
    name: 'bench',
    // shelter bench (seat top y=0.865, z -0.95..-0.55), right of the sleeping cat
    position: [-1.2, 0.545, -0.77],
    rotation: 0.2,
    clip: '/animations/sitting-idle.anim',
    hands: false,
    swing: false,
    legs: { upper: 0, lower: 0, foot: 0 },
    skirt: true,
    body: { lean: 0, shoulderDrop: 0, legTwist: 0, sway: 1.2 },
    dim: 0.8,
  },
  {
    name: 'board',
    // on the departure board's cap rail (top y=2.695, same shape as the sign's)
    position: [0.3, 2.32, -0.62],
    rotation: 0.2,
    clip: '/animations/sitting-idle.anim',
    hands: true,
    swing: true,
    skirt: true,
    body: {},
  },
  {
    name: 'lamppost',
    // leaning back against the lamp post (pole at x=-4.05, z=0.75)
    position: [-3.87, 0.5, 0.82],
    rotation: 0.9,
    clip: '/animations/leaning-wall.anim',
    hands: false,
    swing: false,
    legs: null,
    skirt: false,
    body: { lean: 0, shoulderDrop: 0, legTwist: 0, sway: 0.6 },
    dim: 0.36,
  },
]
// Dev override: ?spot=bench, ?spot=board or ?spot=lamppost
const SPOT =
  (import.meta.env.DEV && SPOTS.find((s) => s.name === new URLSearchParams(location.search).get('spot'))) || SPOTS[0]
const POS = SPOT.position
const CLIP_URL = SPOT.clip
const TARGET_H = 1.45 // metres; the scene is ~1 unit = 1 m (bench seat 0.45, vending machine 1.7)
const YAW_MAX = (40 * Math.PI) / 180
const PITCH_MAX = (20 * Math.PI) / 180
const HEAD_SHARE = 0.6
const NECK_SHARE = 0.4

// Additive pose corrections on top of the clip (phase 2b fix 3). Angles in
// degrees about the GROUP axes (she faces +z in group space), per side
// [left, right]. Applied to the raw bones after vrm.update() every frame,
// so they never accumulate and the clip's idle motion continues underneath.
const POSE = {
  // Knees close but clearly apart: from the front the dark stockings merge into
  // one leg if they touch. Thigh yaw inward, shin yaw back so feet point ahead.
  adductUpperY: [-12, 11],
  adductLowerY: [12, -11],
  // Skirt drape, degrees per chain bone [0, 1, 2]: front panels lie over the
  // thighs and bend down at the knee side, side panels fall beside her, back
  // panels lie on the rail behind her. Shape it for LOOKS: the dark shorts
  // (see setup) take care of modesty, so never stretch panels to hide skin.
  skirtFrontX: [12, 10, 26],
  skirtFrontY: { L: [0, 0, 0], R: [0, 0, 0] },
  skirtFrontZ: { L: [25, 0, 0], R: [-25, 0, 0] },
  skirtSideX: [-35, 0, 0],
  skirtSideY: { L: [-40, 0, 0], R: [40, 0, 0] },
  skirtSideZ: { L: [0, 0, 0], R: [0, 0, 0] },
  skirtBackX: [-45, 0, 0],
  skirtBackY: { L: [0, 0, 0], R: [0, 0, 0] },
  // Length multiplier on the captured rest scale
  skirtScale: {
    L: { F: [1.3, 1.15, 1.1], S: [1, 1, 1], B: [1, 1, 1] },
    R: { F: [1.3, 1.15, 1.1], S: [1, 1, 1], B: [1, 1, 1] },
  },
  // Root lift in metres: keeps the front panels on top of the thighs
  skirtLift: { L: { F: 0.05, S: 0, B: 0 }, R: { F: 0.05, S: 0, B: 0 } },
  // Root shift in metres, group-space [x, y, z]
  skirtShift: {
    L: { F: [0, 0, 0], S: [0, 0, 0], B: [0, 0, 0] },
    R: { F: [0, 0, 0], S: [0, 0, 0], B: [0, 0, 0] },
  },
}

// Procedural leg swing (phase 2b fix 3 section 4): additive alternating
// knee swing on top of the sitting clip. Angles in degrees, periods in
// seconds. A NEGATIVE rotation about the group X axis swings a leg FORWARD
// (she faces +z in group space); the two legs swing half a cycle apart.
const SWING = {
  kneeAmp: [22, 20], // deg per leg (left, right) — spec ~20-25
  // s per leg. Must be EQUAL: with different periods the legs drift from
  // alternating to swinging together and back every ~20 s.
  kneePeriod: [1.8, 1.8],
  thighAmp: 3.5, // deg, tiny; the thigh LEADS the shin
  thighLead: 0.6, // rad of phase lead of the thigh over the knee
  footBase: -14, // deg, toes relaxed pointing down-forward
  footFlickAmp: 8, // deg, small flick at the end of the forward swing
  footFlickLag: 0.5, // rad after the forward extreme the flick peaks
  legGap: Math.PI + 0.15, // half a cycle apart + a little variation
}

// Palms rest on the sign's cap rail. The arms are solved every frame (two-bone
// IK), so the hands stay planted while the body moves. Group space, metres,
// for her left hand; the right hand mirrors x.
const HANDS = {
  wrist: [0.16, 0.397, 0.0],
  fingers: [0.25, -0.12, 1], // direction the fingers point
  elbow: [0.45, 0, -1], // direction the elbow bends towards
  curl: 22, // deg per finger joint, over the front edge
}

// Whole-body motion on top of the clip (degrees). Without it only the legs
// move and she looks animatronic.
const BODY = {
  lean: 7, // constant forward lean, weight on the hands
  shoulderDrop: 8, // shoulders sink a little so the arms reach the rail
  breath: 1.1,
  sway: 2.6, // slow side-to-side weight shift
  rock: 1.8, // slow forward/back
  legTwist: 2.6, // pelvis and chest answer the leg swing
  headTilt: 3.5,
  smirkTilt: 7, // playful head tilt with the smirk
}

Object.assign(BODY, SPOT.body)

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

// Eased pendulum wave in [-1, 1]: a triangle wave shaped by smoothstep, so
// the swing eases in/out at each end (zero velocity at the extremes) instead
// of moving at constant speed like a metronome.
function easeWave(ph) {
  const p = (((ph / (2 * Math.PI)) % 1) + 1) % 1
  const tri = p < 0.5 ? p * 2 : 2 - p * 2
  return 2 * (tri * tri * (3 - 2 * tri)) - 1
}

const makeIkScratch = () => ({
  v: Array.from({ length: 9 }, () => new THREE.Vector3()),
  q: Array.from({ length: 4 }, () => new THREE.Quaternion()),
  m1: new THREE.Matrix4(),
  m2: new THREE.Matrix4(),
})
const IDENTITY = new THREE.Quaternion()

// Places one palm on the rail. side = 1 left, -1 right; blend 0..1.
function solveArm(ik, group, upper, lower, hand, fingers, side, blend) {
  const [S, E, W, T, dir, pole, a, b, c] = ik.v
  const [qg, dq, qp, qh] = ik.q
  group.getWorldQuaternion(qg)
  // apply a world-space rotation to a bone, scaled by blend
  const turn = (bone, k = blend) => {
    dq.slerp(IDENTITY, 1 - k)
    bone.parent.updateWorldMatrix(true, false)
    bone.parent.getWorldQuaternion(qp)
    bone.quaternion.premultiply(dq.premultiply(qp.clone().invert()).multiply(qp))
  }
  const pos = (bone, out) => {
    bone.updateWorldMatrix(true, false)
    return out.setFromMatrixPosition(bone.matrixWorld)
  }
  pos(upper, S)
  pos(lower, E)
  pos(hand, W)
  const l1 = S.distanceTo(E)
  const l2 = E.distanceTo(W)
  group.localToWorld(T.set(HANDS.wrist[0] * side, HANDS.wrist[1], HANDS.wrist[2]))
  const d = Math.min(S.distanceTo(T), (l1 + l2) * 0.998)
  dir.copy(T).sub(S).normalize()
  pole.set(HANDS.elbow[0] * side, HANDS.elbow[1], HANDS.elbow[2]).applyQuaternion(qg)
  pole.addScaledVector(dir, -pole.dot(dir)).normalize()
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)
  // where the elbow has to be, then turn the upper arm to it
  a.copy(dir).multiplyScalar(l1 * cosA).addScaledVector(pole, l1 * Math.sqrt(1 - cosA * cosA)).normalize()
  dq.setFromUnitVectors(b.copy(E).sub(S).normalize(), a)
  turn(upper)
  // turn the forearm so the wrist reaches the target
  pos(lower, E)
  pos(hand, W)
  dq.setFromUnitVectors(a.copy(W).sub(E).normalize(), b.copy(T).sub(E).normalize())
  turn(lower)
  // hand: fingers forward, palm down
  if (fingers.length < 4 || !fingers.every((f) => f.length)) return
  const basis = (m, f, n) => m.makeBasis(f, n, c.crossVectors(f, n).normalize())
  a.copy(fingers[1][0].position).normalize() // wrist -> middle finger, hand space
  b.copy(fingers[0][0].position).sub(fingers[3][0].position) // little -> index
  b.crossVectors(a, b).multiplyScalar(side).normalize() // out of the palm
  basis(ik.m1, a, b)
  a.set(HANDS.fingers[0] * side, HANDS.fingers[1], HANDS.fingers[2]).normalize().applyQuaternion(qg)
  b.set(0, -1, 0)
  b.addScaledVector(a, -b.dot(a)).normalize()
  basis(ik.m2, a, b)
  qh.setFromRotationMatrix(ik.m2.multiply(ik.m1.transpose())) // wanted world rotation
  hand.updateWorldMatrix(true, false)
  hand.getWorldQuaternion(qp)
  dq.copy(qh).multiply(qp.invert())
  turn(hand)
  // curl the fingers over the front edge
  const axis = c.crossVectors(a, b).normalize()
  for (const joints of fingers) {
    for (const j of joints) {
      dq.setFromAxisAngle(axis, (HANDS.curl * Math.PI) / 180)
      turn(j)
    }
  }
}

// Suspense resource for the retargeted clip (loadAnimation is async).
const clipCache = new Map()
function useClip(url, vrm) {
  const key = `${url}|${vrm.uuid}`
  if (!clipCache.has(key)) {
    const rec = { status: 'pending', value: null, error: null, promise: null }
    rec.promise = loadAnimation(url).then(
      (clip) => {
        rec.status = 'success'
        rec.value = clip
      },
      (err) => {
        rec.status = 'error'
        rec.error = err
      },
    )
    clipCache.set(key, rec)
  }
  const rec = clipCache.get(key)
  if (rec.status === 'pending') throw rec.promise
  if (rec.status === 'error') throw rec.error
  return rec.value
}

export default function Character() {
  const gltf = useLoader(GLTFLoader, VRM_URL, (loader) => {
    loader.register((parser) => new VRMLoaderPlugin(parser))
  })
  const vrm = gltf.userData.vrm
  const clip = useClip(CLIP_URL, vrm)

  const group = useRef()
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  // ---- one-time model setup ----
  // Guarded with a userData flag: React StrictMode double-invokes useMemo
  // factories in dev, and the colour darkening below is cumulative.
  const setup = useMemo(() => {
    const headBone = vrm.humanoid?.getRawBoneNode('head') ?? null
    const neckBone = vrm.humanoid?.getRawBoneNode('neck') ?? null
    const legBones = {
      lUpper: vrm.humanoid?.getRawBoneNode('leftUpperLeg') ?? null,
      rUpper: vrm.humanoid?.getRawBoneNode('rightUpperLeg') ?? null,
      lLower: vrm.humanoid?.getRawBoneNode('leftLowerLeg') ?? null,
      rLower: vrm.humanoid?.getRawBoneNode('rightLowerLeg') ?? null,
      lFoot: vrm.humanoid?.getRawBoneNode('leftFoot') ?? null,
      rFoot: vrm.humanoid?.getRawBoneNode('rightFoot') ?? null,
    }
    const armBones = {
      lUpper: vrm.humanoid?.getRawBoneNode('leftUpperArm') ?? null,
      rUpper: vrm.humanoid?.getRawBoneNode('rightUpperArm') ?? null,
      lLower: vrm.humanoid?.getRawBoneNode('leftLowerArm') ?? null,
      rLower: vrm.humanoid?.getRawBoneNode('rightLowerArm') ?? null,
      lHand: vrm.humanoid?.getRawBoneNode('leftHand') ?? null,
      rHand: vrm.humanoid?.getRawBoneNode('rightHand') ?? null,
    }
    const rawBone = (n) => vrm.humanoid?.getRawBoneNode(n) ?? null
    const normBone = (n) => vrm.humanoid?.getNormalizedBoneNode(n) ?? null
    const body = {}
    for (const n of ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftShoulder', 'rightShoulder']) {
      const bone = normBone(n)
      if (bone) body[n] = { bone, clip: bone.quaternion.clone() }
    }
    const fingerBones = ['left', 'right'].map((s) =>
      ['Index', 'Middle', 'Ring', 'Little'].map((f) =>
        ['Proximal', 'Intermediate', 'Distal'].map((j) => rawBone(s + f + j)).filter(Boolean),
      ),
    )
    // Dress skirt bones. NOTE: bones 1/2/_end of each chain are VRM spring-bone
    // joints — the spring sim writes their TRS every frame during vrm.update
    // and they arrive with matrixAutoUpdate=false (TRS decoupled from the
    // local matrix). For deterministic modesty control the per-frame drape
    // code below resets EVERY skirt bone (incl. _end) from its captured rest
    // TRS after vrm.update, neutralizing the spring for these bones, then
    // applies the corrections procedurally. Collected here; finalized (TRS
    // decompose + matrixAutoUpdate) after combineSkeletons — see below.
    const skirtBones = { L: { Front: [], Side: [], Back: [] }, R: { Front: [], Side: [], Back: [] } }
    vrm.scene.traverse((o) => {
      if (!o.isBone) return
      const m = o.name.match(/J_Sec_([LR])_Skirt(Front|Side|Back)(\d)(_end)?$/)
      if (!m) return
      skirtBones[m[1]][m[2]][m[4] ? 3 : +m[3]] = o
    })
    if (vrm.scene.userData.__phase2bSetup) return { headBone, neckBone, legBones, armBones, skirtBones, body, fingerBones }
    vrm.scene.userData.__phase2bSetup = true

    VRMUtils.removeUnnecessaryVertices(gltf.scene)
    VRMUtils.combineSkeletons(gltf.scene)
    if (vrm.meta?.metaVersion === '0') VRMUtils.rotateVRM0(vrm)

    vrm.scene.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(vrm.scene)
    const height = box.max.y - box.min.y
    const s = TARGET_H / height
    vrm.scene.scale.setScalar(s)
    vrm.scene.position.y = -box.min.y * s // feet on the group origin

    // Skirt bone finalization (after combineSkeletons/rotateVRM0): the spring
    // joints arrive with matrixAutoUpdate=false and TRS decoupled from the
    // local matrix (combineSkeletons reparents by writing matrices
    // directly). Decompose once at rest so TRS drives the matrix, and
    // capture the rest TRS the per-frame reset uses.
    for (const side of ['L', 'R']) {
      for (const chain of ['Front', 'Side', 'Back']) {
        for (const bone of skirtBones[side][chain]) {
          if (!bone || bone.userData.__skirtRest) continue
          bone.matrix.decompose(bone.position, bone.quaternion, bone.scale)
          bone.matrixAutoUpdate = true
          bone.userData.__baseQuat = bone.quaternion.clone()
          bone.userData.__basePos = bone.position.clone()
          bone.userData.__baseScale = bone.scale.clone()
          bone.userData.__skirtRest = true
        }
      }
    }

    // Phase 2a step C part 6: merge her skinned meshes by material (62 hair
    // strands -> 1, body parts -> 1 per material, outline passes on
    // single-use clothing dropped). Face meshes keep their morph targets.
    const mergeStats = mergeSkinnedMeshes(vrm.scene)

    // Modesty: dark shorts, drawn on the body itself (waist, hips, upper thighs), so
    // the skirt doesn't have to be stretched to hide skin. One flat colour, so
    // nothing painted on the body shows through.
    vrm.scene.traverse((o) => {
      if (!o.isSkinnedMesh || !/Body_00_SKIN/.test(o.material?.name ?? '') || /Outline/.test(o.material.name)) return
      const covered = o.skeleton.bones.map((b) => /Hips|Spine|UpperLeg/i.test(b.name))
      const { skinIndex, skinWeight, position } = o.geometry.attributes
      const shorts = new Float32Array(position.count)
      for (let v = 0; v < position.count; v++) {
        for (let k = 0; k < 4; k++) if (covered[skinIndex.getComponent(v, k)]) shorts[v] += skinWeight.getComponent(v, k)
      }
      o.geometry.setAttribute('aShorts', new THREE.BufferAttribute(shorts, 1))
      const m = o.material
      m.vertexShader = m.vertexShader
        .replace('void main() {', 'attribute float aShorts;\nvarying float vShorts;\nvoid main() {\n  vShorts = aShorts;')
      m.fragmentShader = m.fragmentShader
        .replace('void main() {', 'varying float vShorts;\nvoid main() {')
        .replace(/}\s*$/, '  if (vShorts > 0.5) gl_FragColor.rgb = vec3(0.012, 0.008, 0.012);\n}')
      m.needsUpdate = true
    })

    let meshes = 0
    let triangles = 0
    const materials = new Set()
    vrm.scene.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false // skinned bounds lie about the animated pose
        meshes++
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m.uuid)
        const g = o.geometry
        triangles += (g.index ? g.index.count : g.attributes.position.count) / 3
      }
    })

    // Her white skin/hair blow out under the scene's warm point lights and
    // the bloom threshold turns her face into a glowing blob. Cap each
    // material's albedo (bright materials only — the dark coat is untouched)
    // so she sits in the midnight palette without going grey. Step C softened
    // the glow and dimmed the lamps (14->7, 10->5), which let the cap rise
    // from 0.25 to 0.5 — A/B screenshots .eval/stepC-cap-*.png. Idempotent.
    const ALBEDO_CAP = 0.5
    const HAIR_LEVEL = 1.08 // lower looked grey and aged her
    const HAIR_TINT = new THREE.Color(0.82, 0.97, 1.17) // cool white under warm lamps
    const FACE_LEVEL = 1.7
    const BODY_SKIN_LEVEL = 1.25 // hands sit in the sign's light and glow if higher
    // Moon + lamps add up on the shine band painted into her hair until it is
    // pure white. Above the knee the brightness flattens out towards the max.
    const hairLimit = { value: new THREE.Vector2(0.55, 0.78) } // knee, max
    const seenMats = new Set()
    vrm.scene.traverse((o) => {
      if (!o.isMesh) return
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (seenMats.has(m.uuid)) continue
        seenMats.add(m.uuid)
        if (m.color) {
          const max = Math.max(m.color.r, m.color.g, m.color.b)
          if (max > ALBEDO_CAP) m.color.multiplyScalar(ALBEDO_CAP / max)
          // Balance skin against her white hair: at the same cap the hair
          // glows and her face looks grey next to it.
          if (/_SKIN|FaceMouth|EyeWhite|FaceBrow|FaceEyeline/.test(m.name ?? '') && !/Outline/.test(m.name)) {
            const level = /Body/.test(m.name) ? BODY_SKIN_LEVEL : FACE_LEVEL
            m.color.multiplyScalar(level)
            m.uniforms?.shadeColorFactor?.value.multiplyScalar(level) // her shaded side too
          }
          if (/HAIR/.test(m.name ?? '')) {
            m.color.multiplyScalar(HAIR_LEVEL).multiply(HAIR_TINT)
            m.uniforms?.shadeColorFactor?.value.multiplyScalar(HAIR_LEVEL)
            if (m.uniforms && !m.uniforms.hairLimit) {
              m.uniforms.hairLimit = hairLimit
              m.fragmentShader = m.fragmentShader
                .replace('void main() {', 'uniform vec2 hairLimit;\nvoid main() {')
                .replace(
                  /}\s*$/,
                  `  float hairL = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
  if (hairL > hairLimit.x) {
    float room = hairLimit.y - hairLimit.x;
    gl_FragColor.rgb *= (hairLimit.x + room * (1.0 - exp((hairLimit.x - hairL) / room))) / hairL;
  }
}`,
                )
              m.needsUpdate = true
            }
          }
        }
        // The VRoid export gives the hair a strong warm emissive (#dc8b38)
        // that self-illuminates regardless of scene lights — the "yellow
        // glow" from the 2b test. Scale it down so she is lit by the scene
        // (moon + lamps) only. A/B: .eval/stepC-emis-*.png
        if (m.emissive) m.emissive.multiplyScalar(0.12)
        // spots close to a lamp: she reflects less, instead of dimming the lamp
        if (SPOT.dim) {
          m.color?.multiplyScalar(SPOT.dim)
          m.uniforms?.shadeColorFactor?.value.multiplyScalar(SPOT.dim)
        }
        // Cloth wins depth ties against the skin it lies on (the drape
        // presses panels close to the body; without this, isolated pixels
        // of skin speckle through at extreme close zoom — phase 2b fix 3).
        if (/Tops|CLOTH/i.test(m.name ?? '')) {
          m.polygonOffset = true
          m.polygonOffsetFactor = -1
          m.polygonOffsetUnits = -1
          // The dress lining is light grey; the lengthened back panels show
          // it as ragged pale patches. Darken inside faces to match the cloth.
          m.fragmentShader = m.fragmentShader.replace(
            /}\s*$/,
            'if (!gl_FrontFacing) gl_FragColor.rgb = dot(gl_FragColor.rgb, vec3(0.333)) * vec3(0.06, 0.045, 0.075);\n}',
          )
          m.needsUpdate = true
        }
      }
    })

    if (import.meta.env.DEV) {
      window.__girlDebug = {
        metaVersion: vrm.meta?.metaVersion,
        hasLookAt: !!vrm.lookAt,
        lookAtApplier: vrm.lookAt?.applier?.constructor?.name ?? null,
        expressions: vrm.expressionManager?.expressions.map((e) => e.expressionName) ?? [],
        meshes,
        materials: materials.size,
        triangles: Math.round(triangles),
        mergeStats,
        rawHeight: +height.toFixed(3),
        scale: +s.toFixed(3),
        headBone: !!headBone,
        neckBone: !!neckBone,
        spot: SPOT.name,
      }
      window.__girlScene = vrm.scene // dev-only: lets measurement scripts inspect her cost
      window.__vrm = vrm // dev-only: bone-level probes (sit/pose measurement)
      // dev-only live tuning handle for the pose/swing constants
      window.__poseTune = { POSE, SWING, HANDS, BODY }
    }
    return { headBone, neckBone, legBones, armBones, skirtBones, body, fingerBones }
  }, [gltf, vrm])

  // ---- facing: the spot's yaw, or turn toward the initial camera position ----
  const faceYaw = useMemo(() => {
    if (SPOT.rotation != null) return SPOT.rotation
    return Math.atan2(camera.position.x - POS[0], camera.position.z - POS[2])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---- mixer ----
  const mixer = useMemo(() => {
    const m = new THREE.AnimationMixer(vrm.scene)
    m.clipAction(clip).play()
    return m
  }, [vrm, clip])

  // ---- look-at target object (in the scene graph so its world matrix is valid) ----
  const lookTarget = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    if (vrm.lookAt) vrm.lookAt.target = lookTarget
  }, [vrm, lookTarget])

  // created in an effect, not useMemo: StrictMode remounts would otherwise
  // dispose the memoised tracker while the reference survives (dead listeners)
  const trackerRef = useRef(null)
  useEffect(() => {
    const t = new PointerTracker(gl.domElement)
    trackerRef.current = t
    return () => {
      t.dispose()
      trackerRef.current = null
    }
  }, [gl])

  // mutable per-frame state
  const st = useMemo(
    () => ({
      smoothLook: new THREE.Vector3(...POS),
      smYaw: 0,
      smPitch: 0,
      nextBlink: 1 + Math.random() * 3,
      blinkT0: -10,
      ready: false,
      // pose correction blend (hands settle in over ~1 s)
      poseBlend: 0,
      // leg swing state
      phL: 0,
      phR: SWING.legGap, // legs half a cycle apart + a little variation
      moodAmp: 1,
      moodSpeed: 1,
      moodUntil: 0,
      moodNext: 6 + Math.random() * 6,
      moodHappy: false,
      smirk: 0, // 0 = calm face, 1 = mischievous smirk
    }),
    [],
  )
  if (import.meta.env.DEV) window.__girlState = st

  // scratch objects (avoid per-frame allocation)
  const tmp = useMemo(
    () => ({
      v1: new THREE.Vector3(),
      v2: new THREE.Vector3(),
      v3: new THREE.Vector3(),
      q1: new THREE.Quaternion(),
      q2: new THREE.Quaternion(),
      q3: new THREE.Quaternion(),
      q4: new THREE.Quaternion(),
      e1: new THREE.Euler(),
    }),
    [],
  )

  const ik = useMemo(makeIkScratch, [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const t = state.clock.elapsedTime
    const { headBone, neckBone, legBones, armBones, skirtBones, body, fingerBones } = setup
    const g = group.current
    if (!g) return

    // undo last frame's body motion first: the mixer skips unchanged tracks,
    // so the added rotation would otherwise pile up
    for (const b of Object.values(body)) b.bone.quaternion.copy(b.clip)
    mixer.update(dt)
    for (const b of Object.values(body)) b.clip.copy(b.bone.quaternion)

    // ---- where should she look? pointer on a plane in front of her face,
    //      or the camera when the pointer is gone ----
    g.updateWorldMatrix(true, false)
    g.getWorldQuaternion(tmp.q1) // group world quat
    const facing = tmp.v1.set(0, 0, 1).applyQuaternion(tmp.q1)
    let headWorld = tmp.v2.set(0, 1.2, 0)
    if (headBone) {
      headBone.updateWorldMatrix(true, false)
      headBone.getWorldPosition(headWorld)
    }
    const planePoint = tmp.v3.copy(headWorld).addScaledVector(facing, 0.35)
    const tracker = trackerRef.current
    const hit = tracker ? tracker.sample(camera, planePoint, facing, tmp.v1) : null
    if (hit) st.smoothLook.lerp(hit, 1 - Math.exp(-12 * dt))
    else st.smoothLook.lerp(camera.position, 1 - Math.exp(-6 * dt))
    lookTarget.position.copy(st.smoothLook)
    lookTarget.updateMatrixWorld()

    // ---- expressions: random blinks, calm face, occasional smirk ----
    if (t >= st.nextBlink) {
      st.blinkT0 = t
      st.nextBlink = t + 2 + Math.random() * 4
    }
    const bp = (t - st.blinkT0) / 0.16
    const blink = bp >= 0 && bp <= 1 ? (bp < 0.5 ? bp * 2 : (1 - bp) * 2) : 0
    // The model's own mouth curves up slightly; a little "angry" flattens it
    // into a calm face. The smirk (sly smile + lowered lids) fades in only
    // during the happy leg-swing moments. "relaxed" is the VRM 0.x "fun"
    // preset, this model's light smile.
    const smirkOn = st.moodHappy && t < st.moodUntil
    st.smirk += ((smirkOn ? 1 : 0) - st.smirk) * (1 - Math.exp(-5 * dt))
    const lids = 0.22 * st.smirk
    vrm.expressionManager?.setValue('blink', Math.max(blink, lids))
    vrm.expressionManager?.setValue('relaxed', 0.6 * st.smirk)
    vrm.expressionManager?.setValue('angry', 0.3 - 0.1 * st.smirk)

    const D2R = Math.PI / 180
    const spinGroup = (bone, ex, ey, ez) => {
      if (!bone || (!ex && !ey && !ez)) return
      tmp.e1.set(ex, ey, ez)
      tmp.q2.setFromEuler(tmp.e1) // group-space delta
      g.getWorldQuaternion(tmp.q1)
      tmp.q3.copy(tmp.q1).multiply(tmp.q2).multiply(tmp.q4.copy(tmp.q1).invert()) // world delta
      bone.parent.updateWorldMatrix(true, false)
      bone.parent.getWorldQuaternion(tmp.q4)
      tmp.q2.copy(tmp.q4).invert().multiply(tmp.q3).multiply(tmp.q4) // parent-space delta
      bone.quaternion.premultiply(tmp.q2)
    }

    // ---- whole-body motion (before vrm.update, so the hair physics feels it) ----
    {
      const wave = (period, phase = 0) => Math.sin((t * 2 * Math.PI) / period + phase)
      const k = D2R * st.poseBlend // eased in, so nothing jumps on load
      const breath = wave(4.1) * BODY.breath
      const sway = (wave(7.3) * 0.65 + wave(11.9, 1) * 0.35) * BODY.sway
      const rock = (wave(6.1, 2) * 0.6 + wave(9.7) * 0.4) * BODY.rock
      const twist = Math.sin(st.phL - 0.5) * BODY.legTwist * st.moodAmp
      const tilt = wave(8.9, 0.7) * BODY.headTilt + st.smirk * BODY.smirkTilt
      const spin = (n, x, y, z) => spinGroup(body[n]?.bone, x * k, y * k, z * k)
      spin('hips', rock * 0.25, twist * 0.5, sway * 0.3)
      spin('spine', BODY.lean * 0.5 + rock * 0.5, -twist * 0.4, sway * 0.5)
      spin('chest', BODY.lean * 0.5 + rock * 0.5 - breath * 0.6, -twist * 0.6, sway * 0.4)
      spin('upperChest', -breath * 0.6, 0, -sway * 0.2)
      spin('leftShoulder', 0, 0, breath * 0.9 - BODY.shoulderDrop)
      spin('rightShoulder', 0, 0, BODY.shoulderDrop - breath * 0.9)
      spin('neck', -BODY.lean * 0.5 - rock * 0.4, twist * 0.2, -sway * 0.4 + tilt * 0.4)
      spin('head', -BODY.lean * 0.4 - rock * 0.3, twist * 0.2, -sway * 0.4 + tilt * 0.6)
    }

    // ---- vrm update: humanoid pose transfer, eye lookAt, expressions, springs ----
    vrm.update(dt)
    // While she eases into the pose, keep the hair at rest: with slow frames it
    // got dragged through her shoulder on load and stayed flipped in front.
    if (st.poseBlend < 0.97) vrm.springBoneManager?.reset()

    // ---- additive pose corrections + leg swing (phase 2b fix 3): raw-bone
    // group-space euler deltas premultiplied in parent space, same pattern
    // as the gaze below; applied after vrm.update() so they never accumulate.
    // Defined here (before the gaze) so the spine lean applies first and every
    // later correction converts against the leaned parent orientations. ----
    // translate a chain root along group +Y (metres); the per-frame reset
    // loop already restored the rest position, so just add the offset
    const liftBase = (bone, meters) => {
      if (!bone || !meters || !bone.userData.__basePos) return
      g.getWorldQuaternion(tmp.q1)
      tmp.v1.set(0, meters, 0).applyQuaternion(tmp.q1) // world-space delta
      bone.parent.updateWorldMatrix(true, false)
      bone.parent.getWorldQuaternion(tmp.q4)
      tmp.v1.applyQuaternion(tmp.q4.invert()) // -> parent space
      bone.position.add(tmp.v1)
    }
    // translate a chain root by a group-space [x, y, z] offset (metres)
    const shiftBase = (bone, off) => {
      if (!bone || !off || (!off[0] && !off[1] && !off[2]) || !bone.userData.__basePos) return
      g.getWorldQuaternion(tmp.q1)
      tmp.v1.set(off[0], off[1], off[2]).applyQuaternion(tmp.q1)
      bone.parent.updateWorldMatrix(true, false)
      bone.parent.getWorldQuaternion(tmp.q4)
      tmp.v1.applyQuaternion(tmp.q4.invert())
      bone.position.add(tmp.v1)
    }

    // ---- extra head/neck turn toward the target (after the mixer + vrm
    //      update, on the RAW bones; both overwrite the bones every frame,
    //      so this never accumulates) ----
    if (headBone && neckBone) {
      // target direction in group space (she faces +z in group space)
      const localTarget = g.worldToLocal(tmp.v1.copy(st.smoothLook))
      headBone.getWorldPosition(tmp.v2)
      const headLocal = g.worldToLocal(tmp.v2)
      const dir = localTarget.sub(headLocal)
      const wantYaw = clamp(Math.atan2(dir.x, dir.z), -YAW_MAX, YAW_MAX)
      const wantPitch = clamp(Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), -PITCH_MAX, PITCH_MAX)
      const k = 1 - Math.exp(-8 * dt)
      st.smYaw += (wantYaw - st.smYaw) * k
      st.smPitch += (wantPitch - st.smPitch) * k

      g.getWorldQuaternion(tmp.q1)
      for (const [bone, share] of [
        [headBone, HEAD_SHARE],
        [neckBone, NECK_SHARE],
      ]) {
        // delta in group space -> world -> bone-parent space, then premultiply
        tmp.e1.set(-st.smPitch * share, st.smYaw * share, 0, 'YXZ')
        tmp.q2.setFromEuler(tmp.e1) // group-space delta
        tmp.q3.copy(tmp.q1).multiply(tmp.q2).multiply(tmp.q4.copy(tmp.q1).invert()) // world delta
        bone.parent.updateWorldMatrix(true, false)
        bone.parent.getWorldQuaternion(tmp.q4)
        tmp.q2.copy(tmp.q4).invert().multiply(tmp.q3).multiply(tmp.q4) // parent-space delta
        bone.quaternion.premultiply(tmp.q2)
      }
    }

    // ---- hands planted on the cap rail (two-bone IK, eased in over ~1 s) ----
    st.poseBlend += (1 - st.poseBlend) * (1 - Math.exp(-3 * dt))
    if (SPOT.hands && armBones.lHand && armBones.rHand) {
      solveArm(ik, g, armBones.lUpper, armBones.lLower, armBones.lHand, fingerBones[0], 1, st.poseBlend)
      solveArm(ik, g, armBones.rUpper, armBones.rLower, armBones.rHand, fingerBones[1], -1, st.poseBlend)
    }

    if (legBones.lUpper && legBones.rUpper && legBones.lLower && legBones.rLower) {
      // every 8-15 s: a short pause or a happier, faster swing for a few cycles
      if (t >= st.moodNext) {
        st.moodHappy = Math.random() < 0.5
        st.moodUntil = t + 2.5 + Math.random() * 1.5
        st.moodNext = st.moodUntil + 8 + Math.random() * 7
      }
      const moodOn = t < st.moodUntil
      const targetAmp = moodOn ? (st.moodHappy ? 1.15 : 0.12) : 1
      const targetSpeed = moodOn && st.moodHappy ? 1.5 : 1
      const mk = 1 - Math.exp(-4 * dt)
      st.moodAmp += (targetAmp - st.moodAmp) * mk
      st.moodSpeed += (targetSpeed - st.moodSpeed) * mk
      st.phL += dt * ((2 * Math.PI) / SWING.kneePeriod[0]) * st.moodSpeed
      st.phR += dt * ((2 * Math.PI) / SWING.kneePeriod[1]) * st.moodSpeed

      if (!SPOT.swing && SPOT.legs) {
        for (const [upper, lower, foot, i] of [
          [legBones.lUpper, legBones.lLower, legBones.lFoot, 0],
          [legBones.rUpper, legBones.rLower, legBones.rFoot, 1],
        ]) {
          spinGroup(upper, SPOT.legs.upper * D2R, POSE.adductUpperY[i] * D2R, 0)
          spinGroup(lower, SPOT.legs.lower * D2R, POSE.adductLowerY[i] * D2R, 0)
          spinGroup(foot, SPOT.legs.foot * D2R, 0, 0)
        }
      }

      if (SPOT.swing) for (const [upper, lower, foot, ph, kneeAmp, i] of [
        [legBones.lUpper, legBones.lLower, legBones.lFoot, st.phL, SWING.kneeAmp[0], 0],
        [legBones.rUpper, legBones.rLower, legBones.rFoot, st.phR, SWING.kneeAmp[1], 1],
      ]) {
        const w = easeWave(ph) * st.moodAmp
        // knee: eased swing mostly from the knee, negative X = forward
        const kneeX = -kneeAmp * D2R * w
        // thigh: tiny motion, leading the shin by thighLead
        const thighX = -SWING.thighAmp * D2R * easeWave(ph + SWING.thighLead) * st.moodAmp
        // foot: relaxed toes-down base + a small flick peaking just after
        // the forward extreme of the swing
        const flick = SWING.footFlickAmp * Math.pow(Math.max(0, easeWave(ph - SWING.footFlickLag)), 2) * st.moodAmp
        const footX = (SWING.footBase + flick) * D2R
        // knees together: constant inward yaw on the thigh, counter-yaw on
        // the shin so the foot keeps pointing forward; the swing composes
        // outside these (group X axis), so the knees stay together
        spinGroup(upper, thighX, POSE.adductUpperY[i] * D2R, 0)
        spinGroup(lower, kneeX, POSE.adductLowerY[i] * D2R, 0)
        spinGroup(foot, footX, 0, 0)
      }
    }

    // ---- dress skirt drape (modesty, after the leg corrections so the
    // thigh-parented chains convert against the corrected pose) ----
    // The skirt bones 1/2/_end are VRM spring joints: the spring sim writes
    // their TRS during vrm.update (earlier in this frame). Reset every skirt
    // bone from its captured rest TRS first — this neutralizes the spring
    // for these bones and makes the drape fully deterministic — then apply
    // the corrections procedurally.
    if (SPOT.skirt && skirtBones.L.Front[0]) {
      for (const side of ['L', 'R']) {
        for (const chain of ['Front', 'Side', 'Back']) {
          for (const bone of skirtBones[side][chain]) {
            if (!bone) continue
            bone.quaternion.copy(bone.userData.__baseQuat)
            bone.position.copy(bone.userData.__basePos)
            bone.scale.copy(bone.userData.__baseScale)
          }
        }
        for (let i = 0; i < 3; i++) {
          const F = skirtBones[side].Front[i]
          const S = skirtBones[side].Side[i]
          const B = skirtBones[side].Back[i]
          spinGroup(F, POSE.skirtFrontX[i] * D2R, POSE.skirtFrontY[side][i] * D2R, POSE.skirtFrontZ[side][i] * D2R)
          spinGroup(S, POSE.skirtSideX[i] * D2R, POSE.skirtSideY[side][i] * D2R, POSE.skirtSideZ[side][i] * D2R)
          spinGroup(B, POSE.skirtBackX[i] * D2R, POSE.skirtBackY[side][i] * D2R, 0)
          const sc = POSE.skirtScale[side]
          F.scale.copy(F.userData.__baseScale).multiplyScalar(sc.F[i])
          S.scale.copy(S.userData.__baseScale).multiplyScalar(sc.S[i])
          B.scale.copy(B.userData.__baseScale).multiplyScalar(sc.B[i])
        }
        const lf = POSE.skirtLift[side]
        liftBase(skirtBones[side].Front[0], lf.F)
        liftBase(skirtBones[side].Side[0], lf.S)
        liftBase(skirtBones[side].Back[0], lf.B)
        const sh = POSE.skirtShift[side]
        shiftBase(skirtBones[side].Front[0], sh.F)
        shiftBase(skirtBones[side].Side[0], sh.S)
        shiftBase(skirtBones[side].Back[0], sh.B)
      }
    }

    if (import.meta.env.DEV && !st.ready) {
      st.ready = true
      window.__girlDebug.readyAt = performance.now()
    }
    if (import.meta.env.DEV) {
      window.__gazeDebug = {
        smYaw: +st.smYaw.toFixed(3),
        smPitch: +st.smPitch.toFixed(3),
        target: st.smoothLook.toArray().map((v) => +v.toFixed(2)),
        pointerActive: trackerRef.current?.active ?? false,
        animTime: +mixer.time.toFixed(2),
        blink: +(vrm.expressionManager?.getValue('blink') ?? -1).toFixed(2),
        smile: +(vrm.expressionManager?.getValue('relaxed') ?? -1).toFixed(2),
        poseBlend: +st.poseBlend.toFixed(2),
        phL: +st.phL.toFixed(2),
        phR: +st.phR.toFixed(2),
      }
    }
  })

  return (
    <>
      <group ref={group} name="girl" position={POS} rotation={[0, faceYaw, 0]}>
        <primitive object={vrm.scene} />
      </group>
      <primitive object={lookTarget} />
    </>
  )
}

// Dev only: her materials are set up once per page load, so a live code update
// would keep showing the old colours. Reload the page instead.
if (import.meta.hot) {
  import.meta.hot.on('vite:beforeUpdate', ({ updates }) => {
    if (updates.some((u) => u.path.endsWith('/Character.jsx'))) location.reload()
  })
}
