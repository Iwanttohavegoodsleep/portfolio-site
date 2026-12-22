import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { palette } from '../../theme'
import { toonMaterial } from './toon.jsx'
import { geo } from './batch.jsx'
import { PointerTracker } from './pointer.js'

// ---------------------------------------------------------------------------
// Phase 2b, part 1: the sleeping cat on the shelter bench is alive.
// Pulled out of the static props batch (Props.jsx) into 3 meshes = 3 draw
// calls (budget: <= 3 extra):
//   1. body  — breathing (scale, 3 s cycle)
//   2. head + both ears — lifts and turns toward the cursor every 20-40 s;
//      one ear twitches via a morph target (no extra draw call)
//   3. tail  — tip flicks now and then (rotation around its base)
// Same shared ink toon material as the static cat had; no outlines (the cat
// is ink-coloured, an outline would be invisible anyway).
// ---------------------------------------------------------------------------

const CX = -1.78
const CY = 0.985 // bench seat top
const CZ = -0.75

const BODY_C = [CX, CY + 0.055, CZ] // body centre
const HEAD_C = [CX + 0.15, CY + 0.075, CZ] // head centre
const HEAD_PIVOT = [CX + 0.13, CY + 0.03, CZ] // where the head meets the body
const EAR = { r: 0.016, h: 0.032 }
const EAR_A = { pos: [CX + 0.16, CY + 0.115, CZ - 0.028], rot: [-0.25, 0, 0] } // -z ear (twitches)
const EAR_B = { pos: [CX + 0.16, CY + 0.115, CZ + 0.028], rot: [0.25, 0, 0] }
const TAIL = { pos: [CX - 0.13, CY + 0.02, CZ + 0.05], rot: [Math.PI / 2, 0, 0.4], len: 0.15 }

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _v = new THREE.Vector3()
const _one = new THREE.Vector3(1, 1, 1)

function baked(geometry, pos, rot = [0, 0, 0], scale = [1, 1, 1]) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
  _e.set(rot[0], rot[1], rot[2])
  _q.setFromEuler(_e)
  _m.compose(_v.set(pos[0], pos[1], pos[2]), _q, _one.set(scale[0], scale[1], scale[2]))
  g.applyMatrix4(_m)
  return g
}

const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p))
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

function buildCat() {
  const material = toonMaterial(palette.ink)

  // --- body: origin at the bench contact point so breathing grows upward ---
  const bodyGeo = baked(geo.sphere(1, 10, 8), [0, 0.055, 0], [0, 0, 0], [0.14, 0.055, 0.085])
  const bodyPos = [CX, CY, CZ]

  // --- head + ears merged; ear A gets a morph target for the twitch ---
  const headGeo = baked(geo.sphere(0.05, 10, 8), HEAD_C)
  const earAGeo = baked(geo.cone(EAR.r, EAR.h, 5), EAR_A.pos, EAR_A.rot)
  const earBGeo = baked(geo.cone(EAR.r, EAR.h, 5), EAR_B.pos, EAR_B.rot)
  const headCount = headGeo.attributes.position.count
  const earACount = earAGeo.attributes.position.count
  const merged = mergeGeometries([headGeo, earAGeo, earBGeo], false)

  // morph target: rotate ear A's vertices around its base by ~30 degrees
  const earABase = new THREE.Vector3(0, -EAR.h / 2, 0)
    .applyEuler(new THREE.Euler(...EAR_A.rot))
    .add(new THREE.Vector3(...EAR_A.pos))
  const morphPos = merged.attributes.position.array.slice()
  const rotM = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(1, 0, 0.35).normalize(), 0.55)
  const p = new THREE.Vector3()
  for (let i = headCount; i < headCount + earACount; i++) {
    p.fromArray(morphPos, i * 3).sub(earABase).applyMatrix4(rotM).add(earABase)
    p.toArray(morphPos, i * 3)
  }
  // head geometry origin at the pivot. BufferGeometry.translate() does NOT move
  // morph attributes, so shift the ear-twitch morph by the same offset first;
  // otherwise every twitch blends the whole head toward a copy ~2 m away.
  for (let i = 0; i < morphPos.length; i += 3) {
    morphPos[i] -= HEAD_PIVOT[0]
    morphPos[i + 1] -= HEAD_PIVOT[1]
    morphPos[i + 2] -= HEAD_PIVOT[2]
  }
  merged.morphAttributes.position = [new THREE.BufferAttribute(morphPos, 3)]
  merged.translate(-HEAD_PIVOT[0], -HEAD_PIVOT[1], -HEAD_PIVOT[2])

  // --- tail: origin at the end nearest the body (the base) ---
  const tailGeo = baked(geo.cyl(0.011, 0.011, TAIL.len, 6), TAIL.pos, TAIL.rot)
  const half = new THREE.Vector3(0, TAIL.len / 2, 0).applyEuler(new THREE.Euler(...TAIL.rot))
  const endA = new THREE.Vector3(...TAIL.pos).add(half)
  const endB = new THREE.Vector3(...TAIL.pos).sub(half)
  const bodyC = new THREE.Vector3(...BODY_C)
  const base = endA.distanceTo(bodyC) < endB.distanceTo(bodyC) ? endA : endB
  tailGeo.translate(-base.x, -base.y, -base.z)

  return { material, bodyGeo, bodyPos, headGeo: merged, headPos: HEAD_PIVOT, tailGeo, tailPos: base.toArray() }
}

export default function Cat() {
  const { material, bodyGeo, bodyPos, headGeo, headPos, tailGeo, tailPos } = useMemo(buildCat, [])
  const bodyRef = useRef()
  const headRef = useRef()
  const tailRef = useRef()
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)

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

  // R3F attaches the geometry after the Mesh is constructed, so the
  // constructor's updateMorphTargets() saw no morph attributes — run it now
  // that the geometry (with the ear-twitch morph target) is in place.
  useEffect(() => {
    headRef.current.updateMorphTargets()
  }, [])

  // animation state (mutable refs, advanced in useFrame)
  const anim = useMemo(
    () => ({
      nextHead: 8 + Math.random() * 10, // first head lift comes early so it is easy to spot
      phase: 'sleep', // sleep -> lift -> look -> lower
      phaseT0: 0,
      lookDur: 3,
      lift: 0,
      yaw: 0,
      pitch: 0,
      fromYaw: 0,
      fromPitch: 0,
      nextFlick: 2 + Math.random() * 3,
      flickT0: -10,
      flickAmp: 0.5,
      nextTwitch: 1.5 + Math.random() * 3,
      twitchT0: -10,
      twitch2T0: -10,
      yawCont: 0, // unwrapped target yaw, tracked shortest-path (see below)
      yawTracked: false,
    }),
    [],
  )

  const target = useMemo(() => new THREE.Vector3(), [])
  const smoothTarget = useMemo(() => new THREE.Vector3(...HEAD_C), [])
  const camDir = useMemo(() => new THREE.Vector3(), [])
  const headWorld = useMemo(() => new THREE.Vector3(), [])
  const toCam = useMemo(() => new THREE.Vector3(), [])
  const planePoint = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const a = anim
    const dt = Math.min(delta, 0.1)

    // ---- breathing (always) ----
    const breath = Math.sin((t / 3) * Math.PI * 2)
    bodyRef.current.scale.set(1 - 0.012 * breath, 1 + 0.05 * breath, 1 - 0.012 * breath)

    // ---- cursor target: plane in FRONT of the cat, toward the camera ----.
    // Sampling on a plane through the head itself let the hit land on top of
    // the head (dx, dz ~ 0, direction noise) or behind it (atan2 branch cut
    // at -x), so the clamped yaw flip-flopped between -0.9 and +0.9. With the
    // plane offset 1.5 units toward the camera every hit stays >= ~1.5 units
    // away on the camera side: the look direction is always well defined.
    camera.getWorldDirection(camDir)
    headWorld.set(headPos[0], headPos[1] + a.lift * 0.05, headPos[2])
    toCam.set(camera.position.x - headWorld.x, 0, camera.position.z - headWorld.z)
    if (toCam.lengthSq() < 1e-6) toCam.set(0, 0, 1)
    else toCam.normalize()
    planePoint.copy(headWorld).addScaledVector(toCam, 1.5)
    const tracker = trackerRef.current
    const hit = tracker ? tracker.sample(camera, planePoint, camDir, target) : null
    if (hit) smoothTarget.lerp(hit, 1 - Math.exp(-10 * dt))
    else smoothTarget.lerp(camera.position, 1 - Math.exp(-6 * dt))

    // ---- head lift state machine (every 20-40 s) ----
    if (a.phase === 'sleep' && t >= a.nextHead) {
      a.phase = 'lift'
      a.phaseT0 = t
      a.yawTracked = false
    } else if (a.phase === 'lift') {
      const p = (t - a.phaseT0) / 0.9
      if (p >= 1) {
        a.phase = 'look'
        a.phaseT0 = t
        a.lookDur = 3 + Math.random() * 1.5
        a.lift = 1
      } else a.lift = easeInOut(p)
    } else if (a.phase === 'look') {
      a.lift = 1
      if (t - a.phaseT0 >= a.lookDur) {
        a.phase = 'lower'
        a.phaseT0 = t
        a.fromYaw = a.yaw
        a.fromPitch = a.pitch
      }
    } else if (a.phase === 'lower') {
      const p = (t - a.phaseT0) / 0.9
      if (p >= 1) {
        a.phase = 'sleep'
        a.lift = 0
        a.yaw = 0
        a.pitch = 0
        a.nextHead = t + 20 + Math.random() * 20
      } else {
        a.lift = 1 - easeInOut(p)
        a.yaw = a.fromYaw * (1 - easeInOut(p))
        a.pitch = a.fromPitch * (1 - easeInOut(p))
      }
    }

    // ---- head turn toward the cursor while lifted ----
    if (a.phase === 'look' || a.phase === 'lift') {
      // rest facing is +x; extra yaw/pitch toward the smoothed cursor point
      const dx = smoothTarget.x - headWorld.x
      const dy = smoothTarget.y - headWorld.y
      const dz = smoothTarget.z - headWorld.z
      // Yaw that would face the target exactly is atan2(-dz, dx); its branch
      // cut sits at the -x direction. Track the angle UNWRAPPED (shortest
      // step from the previous frame) so a target near that cut moves
      // wantYaw continuously instead of jumping between +PI and -PI.
      const horiz = Math.hypot(dx, dz)
      const rawYaw = horiz > 1e-4 ? Math.atan2(-dz, dx) : Math.atan2(-toCam.z, toCam.x)
      if (a.yawTracked) a.yawCont += wrapPi(rawYaw - a.yawCont)
      else {
        a.yawCont = rawYaw
        a.yawTracked = true
      }
      const wantYaw = clamp(a.yawCont, -0.9, 0.9)
      const wantPitch = clamp(Math.atan2(dy, Math.max(horiz, 1e-4)), -0.35, 0.35)
      const k = 1 - Math.exp(-7 * dt)
      a.yaw += (wantYaw - a.yaw) * k
      a.pitch += (wantPitch - a.pitch) * k
    }

    // nose-up while lifted + tracked yaw/pitch (scaled by lift so it settles)
    const noseUp = a.lift * 0.4 + a.pitch * a.lift
    _e.set(0, a.yaw * a.lift, noseUp, 'YZX')
    headRef.current.quaternion.setFromEuler(_e)
    headRef.current.position.y = headPos[1] + a.lift * 0.05

    // ---- tail flick (random every 3-7 s) ----
    if (t >= a.nextFlick) {
      a.flickT0 = t
      a.flickAmp = 0.35 + Math.random() * 0.3
      a.nextFlick = t + 3 + Math.random() * 4
    }
    const fp = (t - a.flickT0) / 0.3
    const flick = fp >= 0 && fp <= 1 ? Math.sin(fp * Math.PI) * a.flickAmp : 0
    tailRef.current.rotation.y = flick + Math.sin(t * 0.6) * 0.02

    // ---- ear twitch (random every 2-6 s, sometimes a double twitch) ----
    if (t >= a.nextTwitch) {
      a.twitchT0 = t
      if (Math.random() < 0.3) a.twitch2T0 = t + 0.22
      a.nextTwitch = t + 2 + Math.random() * 4
    }
    const tw = (t0) => {
      const p = (t - t0) / 0.18
      return p >= 0 && p <= 1 ? Math.sin(p * Math.PI) : 0
    }
    const inf = headRef.current.morphTargetInfluences
    if (inf) inf[0] = Math.max(tw(a.twitchT0), tw(a.twitch2T0))

    if (import.meta.env.DEV) {
      window.__catAnim = a // dev-only: lets check scripts force lift cycles
      window.__catDebug = {
        phase: a.phase,
        lift: +a.lift.toFixed(3),
        yaw: +a.yaw.toFixed(3),
        pitch: +a.pitch.toFixed(3),
        ear: inf ? +inf[0].toFixed(3) : null,
        tail: +tailRef.current.rotation.y.toFixed(3),
        breath: +bodyRef.current.scale.y.toFixed(3),
      }
    }
  })

  return (
    <group name="cat">
      <mesh ref={bodyRef} geometry={bodyGeo} material={material} position={bodyPos} />
      <mesh ref={headRef} geometry={headGeo} material={material} position={headPos} />
      <mesh ref={tailRef} geometry={tailGeo} material={material} position={tailPos} />
    </group>
  )
}
