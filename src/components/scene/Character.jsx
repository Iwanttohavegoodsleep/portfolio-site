import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm'
import { loadMixamoAnimation } from '../../lib/loadMixamoAnimation.js'
import { mergeSkinnedMeshes } from '../../lib/mergeSkinnedMeshes.js'
import { PointerTracker } from './pointer.js'

// ---------------------------------------------------------------------------
// Phase 2b, part 2: TEST of the girl — one spot, one clip (happy-idle).
// Loads public/models/character.vrm (VRM 0.x) with VRMLoaderPlugin, retargets
// the Mixamo clip with three-vrm's official example loader (src/lib/), and
// makes her look at the cursor: eyes via vrm.lookAt, plus a clamped, smoothed
// extra yaw/pitch on the head (60%) and neck (40%) raw bones applied after
// vrm.update() each frame. Random blinks + a light permanent smile.
// The full girl (5 spots, teleport, reactions) comes in a later phase.
// ---------------------------------------------------------------------------

const VRM_URL = '/models/character.vrm'
const CLIP_URL = '/animations/happy-idle.fbx'
const POS = [-3.55, 0.5, 0.35] // platform top y=0.5, between lamp post (-4.8) and shelter (-2.3)
const TARGET_H = 1.45 // metres; the scene is ~1 unit = 1 m (bench seat 0.45, vending machine 1.7)
const YAW_MAX = (40 * Math.PI) / 180
const PITCH_MAX = (20 * Math.PI) / 180
const HEAD_SHARE = 0.6
const NECK_SHARE = 0.4

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

// Suspense resource for the retargeted clip (loadMixamoAnimation is async).
const clipCache = new Map()
function useMixamoClip(url, vrm) {
  const key = `${url}|${vrm.uuid}`
  if (!clipCache.has(key)) {
    const rec = { status: 'pending', value: null, error: null, promise: null }
    rec.promise = loadMixamoAnimation(url, vrm).then(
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
  const clip = useMixamoClip(CLIP_URL, vrm)

  const group = useRef()
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  // ---- one-time model setup ----
  // Guarded with a userData flag: React StrictMode double-invokes useMemo
  // factories in dev, and the colour darkening below is cumulative.
  const setup = useMemo(() => {
    const headBone = vrm.humanoid?.getRawBoneNode('head') ?? null
    const neckBone = vrm.humanoid?.getRawBoneNode('neck') ?? null
    if (vrm.scene.userData.__phase2bSetup) return { headBone, neckBone }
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

    // Phase 2a step C part 6: merge her skinned meshes by material (62 hair
    // strands -> 1, body parts -> 1 per material, outline passes on
    // single-use clothing dropped). Face meshes keep their morph targets.
    const mergeStats = mergeSkinnedMeshes(vrm.scene)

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
    const seenMats = new Set()
    vrm.scene.traverse((o) => {
      if (!o.isMesh) return
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (seenMats.has(m.uuid)) continue
        seenMats.add(m.uuid)
        if (m.color) {
          const max = Math.max(m.color.r, m.color.g, m.color.b)
          if (max > ALBEDO_CAP) m.color.multiplyScalar(ALBEDO_CAP / max)
        }
        // The VRoid export gives the hair a strong warm emissive (#dc8b38)
        // that self-illuminates regardless of scene lights — the "yellow
        // glow" from the 2b test. Scale it down so she is lit by the scene
        // (moon + lamps) only. A/B: .eval/stepC-emis-*.png
        if (m.emissive) m.emissive.multiplyScalar(0.12)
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
      }
      window.__girlScene = vrm.scene // dev-only: lets measurement scripts inspect her cost
    }
    return { headBone, neckBone }
  }, [gltf, vrm])

  // ---- facing: turn toward the initial camera position (once, at mount) ----
  const faceYaw = useMemo(
    () => Math.atan2(camera.position.x - POS[0], camera.position.z - POS[2]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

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
    }),
    [],
  )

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

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const t = state.clock.elapsedTime
    const { headBone, neckBone } = setup
    const g = group.current
    if (!g) return

    mixer.update(dt)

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

    // ---- expressions: random blinks + a light permanent smile ----
    if (t >= st.nextBlink) {
      st.blinkT0 = t
      st.nextBlink = t + 2 + Math.random() * 4
    }
    const bp = (t - st.blinkT0) / 0.16
    const blink = bp >= 0 && bp <= 1 ? (bp < 0.5 ? bp * 2 : (1 - bp) * 2) : 0
    vrm.expressionManager?.setValue('blink', blink)
    // spec says "fun" — three-vrm 3.x renames the VRM 0.x "fun" preset to
    // "relaxed" (v0v1PresetNameMap), which is this model's light smile
    vrm.expressionManager?.setValue('relaxed', 0.3)

    // ---- vrm update: humanoid pose transfer, eye lookAt, expressions, springs ----
    vrm.update(dt)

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
