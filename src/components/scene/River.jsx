import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { palette } from '../../theme'
import { toonMaterial, glowMaterial, basicMaterial, Toon } from './toon.jsx'
import { geo, part } from './batch.jsx'

// ---------------------------------------------------------------------------
// Static scenery (ground, embankments, path): merged into the scene-wide
// static batch in Scenery.jsx.
// ---------------------------------------------------------------------------

export const riverStaticParts = (() => {
  const parts = []
  const foliage = toonMaterial(palette.foliage)
  const ground = toonMaterial(palette.ground)

  // ---- ground: option A — no floating slab, the ground runs off into the
  // blue fog. Two thick boxes (top y=0, same level the station sits on)
  // leave the river open: the channel (x 3.5..6.5, all z) and the front
  // water (z >= 5.3, x <= 3.5) where the river turns along the front.
  // Box A: left of the channel, up to the front bank slope (z <= 4.6).
  parts.push(part(geo.box(93.5, 2.0, 94.6), ground, [-43.25, -1.0, -42.7]))
  // Box B: right of the channel, all z (the right bank continues into fog).
  parts.push(part(geo.box(83.5, 2.0, 180), ground, [48.25, -1.0, 0]))

  // ---- grassy embankment slopes down to the water on both channel sides
  // (extended the full length so the banks never end in view) ----
  const angle = Math.atan2(0.22, 0.5)
  // left bank slope: from (3.5, 0) down to (4.0, -0.22)
  parts.push(part(geo.box(0.56, 0.05, 180), foliage, [3.75, -0.11, 0], { rot: [0, 0, -angle] }))
  // right bank slope: from (6.5, 0) down to (6.0, -0.22)
  parts.push(part(geo.box(0.56, 0.05, 180), foliage, [6.25, -0.11, 0], { rot: [0, 0, angle] }))
  // front bank slope: from the riverside path (z 4.6, y 0) down to the
  // front water (z 5.3, y -0.22), spanning the whole front
  const frontAngle = Math.atan2(0.22, 0.7)
  parts.push(
    part(geo.box(93.5, 0.05, Math.hypot(0.7, 0.22)), foliage, [-43.25, -0.11, 4.95], { rot: [frontAngle, 0, 0] }),
  )

  // grass tufts along the channel top edges (near the station)
  const tufts = (xEdge, dir) => {
    for (let i = 0; i < 26; i++) {
      const z = -6.0 + i * 0.48
      const h = 0.22 + ((i * 41) % 9) * 0.03
      const lean = ((i * 17) % 5) * 0.04 - 0.08
      parts.push(
        part(geo.cone(0.03, h, 4), foliage, [xEdge + dir * (0.06 + ((i * 13) % 4) * 0.05), h / 2, z], {
          rot: [lean, 0, dir * lean],
        }),
      )
    }
  }
  tufts(3.5, -1)
  tufts(6.5, 1)
  // scattered tufts on the right bank strip
  for (let i = 0; i < 10; i++) {
    parts.push(part(geo.cone(0.035, 0.22, 4), foliage, [6.9 + ((i * 31) % 5) * 0.4, 0.11, -5.5 + i * 1.1]))
  }

  // ---- lamp-lit riverside path along the front bank (moved up from the
  // old lawn position so the bank slope starts at its edge) ----
  parts.push(part(geo.box(11.5, 0.05, 0.9), toonMaterial(palette.concrete), [-3.2, 0.025, 4.15]))
  // grass tufts along the path edges
  for (let i = 0; i < 18; i++) {
    const x = -8.6 + i * 0.62
    const h = 0.16 + ((i * 23) % 7) * 0.03
    parts.push(part(geo.cone(0.03, h, 4), foliage, [x, h / 2, 4.7 + ((i * 7) % 3) * 0.08], { rot: [0.1, 0, 0.05] }))
    parts.push(
      part(geo.cone(0.03, h, 4), foliage, [x + 0.3, h / 2, 3.6 - ((i * 11) % 3) * 0.08], { rot: [-0.1, 0, -0.05] }),
    )
  }
  // small path lamps
  for (const x of [-6.8, -3.8, -0.8, 2.2]) {
    parts.push(part(geo.cyl(0.025, 0.035, 0.54, 8), toonMaterial(palette.ink), [x, 0.32, 4.15]))
    parts.push(part(geo.sphere(0.06, 10, 10), glowMaterial(palette.lampGlow, 1.4), [x, 0.63, 4.15]))
    parts.push(part(geo.cone(0.08, 0.06, 8), toonMaterial(palette.roof), [x, 0.7, 4.15]))
  }

  // ---- reeds along the front water edge ----
  for (let i = 0; i < 26; i++) {
    const x = -9.0 + i * 0.48 + ((i * 13) % 5) * 0.06
    const z = 5.12 + ((i * 29) % 5) * 0.05
    const h = 0.24 + ((i * 37) % 8) * 0.035
    const lean = ((i * 17) % 5) * 0.05 - 0.1
    for (let k = 0; k < 3; k++) {
      parts.push(
        part(geo.cone(0.013, h * (1 - k * 0.15), 4), foliage, [x + k * 0.05 - 0.05, -0.16 + h / 2, z + k * 0.04], {
          rot: [lean, 0, lean * 0.7],
        }),
      )
    }
  }

  // ---- stone steps down the front bank to the water (placed left of the
  // VN text box so they stay visible in the default view) ----
  for (let i = 0; i < 5; i++) {
    parts.push(
      part(geo.box(1.0, 0.1, 0.3), toonMaterial(palette.concrete), [-5.5, 0.0 - i * 0.055, 4.68 + i * 0.15], {
        ink: 0.01,
      }),
    )
  }

  // ---- small moored boat on the front water (bottom-left of the default
  // view, clear of the VN text box) ----
  {
    const bx = -5.0
    const bz = 7.0
    const rot = [0, 0.25, 0]
    parts.push(part(geo.box(1.3, 0.16, 0.5), toonMaterial(palette.wood), [bx, -0.14, bz], { rot, ink: 0.01 }))
    parts.push(part(geo.box(1.42, 0.06, 0.6), toonMaterial(palette.woodDark), [bx, -0.045, bz], { rot }))
    parts.push(part(geo.box(1.1, 0.05, 0.36), toonMaterial(palette.ink), [bx, -0.09, bz], { rot }))
    parts.push(part(geo.box(0.9, 0.05, 0.14), toonMaterial(palette.wood), [bx, -0.03, bz - 0.12], { rot }))
  }

  return parts
})()

// ---------------------------------------------------------------------------
// Water (animated): dark water surface, soft additive reflection streaks
// (moon silver + lamp amber) lying just above it. Static streaks are merged
// into ONE vertex-coloured additive mesh; the 7 shimmering moon-reflection
// streaks are ONE InstancedMesh whose per-instance colour is animated each
// frame (additive blending makes colour*opacity equivalent to opacity).
// The seeded RNG sequence is identical to step A, so every streak keeps its
// exact position/size/colour.
// ---------------------------------------------------------------------------

function makeStreakTexture() {
  // soft horizontal gradient so streaks fade at their edges instead of
  // reading as hard cards on the water
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 8
  const ctx = canvas.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 64, 0)
  g.addColorStop(0, '#000000')
  g.addColorStop(0.5, '#ffffff')
  g.addColorStop(1, '#000000')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 8)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const streakTexture = makeStreakTexture()

// deterministic pseudo-random, same generator/seed/order as step A
function makeRnd(seed) {
  let s = seed
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280)
}

const rnd = makeRnd(11)

// Phase 2b fix 2: the moon is now a sky object at a fixed direction (MOON_DIR,
// azimuth ~210.6deg, screen x ~613 at the default view). Its reflection lies on
// the line from the default camera along MOON_DIR's horizontal projection; the
// visible water nearest that line (verified by projecting the water grid
// against the HUD rects on desktop + mobile) is the front-water patch at world
// x -0.6..1.8, z 5.36..6.3, which projects just above the VN box, directly
// below the moon. The old channel column (x 5.05) and front column (x -3.2)
// are replaced by streaks in that patch. RNG call counts per streak are
// unchanged, so every amber streak keeps its exact step-A position.
const MOON_REFL_PATCH = [
  [1.5, 5.45], [1.1, 5.6], [0.7, 5.45], [1.3, 5.8], [0.9, 5.95], [0.5, 5.7], [1.7, 5.65],
]

// shimmering moon reflection column in the patch below the moon
const shimmerDefs = MOON_REFL_PATCH.map(([bx, bz]) => {
  const j = (rnd() - 0.5) * 0.3
  const w = 0.07 + rnd() * 0.09
  const l = 0.3 + rnd() * 0.35
  const base = 0.26 + rnd() * 0.16
  const speed = 1.1 + rnd() * 1.7
  const phase = rnd() * Math.PI * 2
  return { x: bx + j, z: bz + j * 0.6, w, l, base, speed, phase }
})

// amber reflections under the bridge and near the path lamps
const amberStreakDefs = [
  ...Array.from({ length: 8 }, () => ({
    x: 4.0 + rnd() * 2.0,
    z: 1.8 + rnd() * 1.6,
    w: 0.04 + rnd() * 0.06,
    l: 0.16 + rnd() * 0.22,
    color: palette.lampGlow,
    opacity: 0.1,
  })),
  ...Array.from({ length: 10 }, (_, i) => ({
    x: 3.7 + rnd() * 1.1,
    z: 3.6 + i * 0.26,
    w: 0.04 + rnd() * 0.05,
    l: 0.14 + rnd() * 0.2,
    color: palette.windowGlow,
    opacity: 0.09,
  })),
  ...Array.from({ length: 6 }, (_, i) => ({
    x: 5.8 + rnd() * 0.6,
    z: -2.5 - i * 0.5,
    w: 0.05 + rnd() * 0.06,
    l: 0.18 + rnd() * 0.22,
    color: palette.lampGlow,
    opacity: 0.07,
  })),
]

// --- front water (step C): the river turns along the front. These consume
// RNG only after every original streak above, so the amber streaks below keep
// their exact step-A/B positions. Phase 2b fix 2: repurposed as the near half
// of the moon reflection patch below the moon. ---
const FRONT_REFL_PATCH = [
  [0.3, 5.5], [-0.1, 5.65], [0.7, 6.15], [0.1, 6.05], [-0.3, 5.85],
]
const frontShimmerDefs = FRONT_REFL_PATCH.map(([bx, bz]) => {
  const j = (rnd() - 0.5) * 0.3
  const w = 0.08 + rnd() * 0.1
  const l = 0.3 + rnd() * 0.4
  const base = 0.22 + rnd() * 0.14
  const speed = 1.0 + rnd() * 1.6
  const phase = rnd() * Math.PI * 2
  return { x: bx + j, z: bz + j * 0.6, w, l, base, speed, phase }
})

const frontAmberStreakDefs = [-6.8, -3.8, -0.8, 2.2].flatMap((lx) =>
  Array.from({ length: 3 }, (_, i) => ({
    x: lx + (rnd() - 0.5) * 0.3,
    z: 5.5 + i * 0.45 + rnd() * 0.2,
    w: 0.05 + rnd() * 0.05,
    l: 0.2 + rnd() * 0.25,
    color: palette.lampGlow,
    opacity: 0.08,
  })),
)

// all shimmer instances (channel column + front water column)
const allShimmerDefs = [...shimmerDefs, ...frontShimmerDefs]

// all static streaks (2 wide moon under-glows + 24 amber) merged into one
// geometry; per-streak colour*opacity baked into vertex colours
const staticStreaksGeometry = (() => {
  const defs = [
    // soft moon under-glows in the reflection patch below the moon
    { x: 1.2, z: 5.7, w: 0.6, l: 1.4, color: palette.moon, opacity: 0.06 },
    { x: 0.6, z: 5.5, w: 0.5, l: 1.0, color: palette.moon, opacity: 0.05 },
    { x: 0.9, z: 6.0, w: 0.45, l: 0.9, color: palette.moon, opacity: 0.04 },
    ...amberStreakDefs,
    ...frontAmberStreakDefs,
  ]
  const geometries = defs.map((d) => {
    const g = new THREE.PlaneGeometry(d.w, d.l)
    g.rotateX(-Math.PI / 2)
    g.translate(d.x, -0.213, d.z)
    const c = new THREE.Color(d.color).multiplyScalar(d.opacity)
    const n = g.attributes.position.count
    const colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return g
  })
  return mergeGeometries(geometries, false)
})()

const staticStreaksMaterial = basicMaterial('river-static-streaks', {
  map: streakTexture,
  vertexColors: true,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  fog: false,
  toneMapped: false,
})

const shimmerGeometry = (() => {
  const g = new THREE.PlaneGeometry(1, 1)
  g.rotateX(-Math.PI / 2)
  return g
})()

const shimmerMaterial = basicMaterial('river-shimmer', {
  map: streakTexture,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  fog: false,
  toneMapped: false,
})

const _color = new THREE.Color()
const _matrix = new THREE.Matrix4()

function Shimmer() {
  const ref = useRef()
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    allShimmerDefs.forEach((d, i) => {
      _matrix.makeScale(d.w, 1, d.l)
      _matrix.setPosition(d.x, -0.213, d.z)
      mesh.setMatrixAt(i, _matrix)
      mesh.setColorAt(i, _color.set(palette.moon).multiplyScalar(d.base))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])
  useFrame(({ clock }) => {
    const mesh = ref.current
    if (!mesh || !mesh.instanceColor) return
    const t = clock.elapsedTime
    allShimmerDefs.forEach((d, i) => {
      const k = d.base * (0.55 + 0.45 * Math.sin(t * d.speed + d.phase))
      mesh.setColorAt(i, _color.set(palette.moon).multiplyScalar(k))
    })
    mesh.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[shimmerGeometry, shimmerMaterial, allShimmerDefs.length]} frustumCulled={false} />
}

// Low mist over the river: a few soft transparent planes just above the
// water, drifting slowly. Thin enough (opacity <= 0.22) that the water and
// its reflections stay clearly visible through it.
function RiverMist() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    const g = ctx.createRadialGradient(64, 128, 4, 64, 128, 62)
    g.addColorStop(0, 'rgba(255,255,255,0.85)')
    g.addColorStop(0.6, 'rgba(255,255,255,0.3)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 256)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])
  useEffect(() => () => texture.dispose(), [texture])

  // [x, y, z, width, length, opacity, driftSpeed, phase]
  const defs = [
    [5.0, 0.06, 1.5, 3.4, 6.5, 0.19, 0.05, 0.0],
    [5.0, 0.14, -2.5, 3.2, 5.0, 0.16, 0.04, 2.5],
    [5.0, 0.0, 4.5, 3.4, 4.0, 0.22, 0.06, 4.0],
  ]
  // one merged geometry for all mist planes (step C draw-call cut); the
  // drift animates the vertex z positions directly, opacity stays at the
  // average of the three planes
  const geometry = useMemo(() => {
    const geos = defs.map((d) => {
      const g = new THREE.PlaneGeometry(d[3], d[4])
      g.rotateX(-Math.PI / 2)
      g.translate(d[0], d[1], d[2])
      return g
    })
    return mergeGeometries(geos, false)
  }, [])
  const basePositions = useMemo(() => geometry.attributes.position.array.slice(), [geometry])
  useEffect(() => () => geometry.dispose(), [geometry])
  const meshRef = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const pos = geometry.attributes.position
    const arr = pos.array
    let v = 0
    defs.forEach((d) => {
      const dz = Math.sin(t * d[6] + d[7]) * 1.5
      for (let k = 0; k < 4; k++) {
        arr[v * 3 + 2] = basePositions[v * 3 + 2] + dz
        v++
      }
    })
    pos.needsUpdate = true
  })

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshBasicMaterial
        map={texture}
        color={palette.mist}
        transparent
        opacity={0.19}
        depthWrite={false}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  )
}

// Channel + front water as one merged geometry (planes in the XZ plane,
// pre-rotated so the mesh itself needs no rotation... kept rotated like the
// original single plane for identical shading).
const waterGeometry = (() => {
  const channel = new THREE.PlaneGeometry(3.0, 180)
  channel.rotateX(-Math.PI / 2)
  channel.translate(5, 0, 0)
  const front = new THREE.PlaneGeometry(93.5, 84.7)
  front.rotateX(-Math.PI / 2)
  front.translate(-43.25, 0, 47.65) // z 5.3..90
  return mergeGeometries([channel, front], false)
})()

// Animated water pieces (the static ground/embankments/path live in
// riverStaticParts and are merged in Scenery.jsx).
export function RiverFx() {
  return (
    <group>
      {/* water surface: moonlit blue with a soft sheen so it reads as
          water at night. One merged geometry: the channel (x 3.5..6.5, all
          z) plus the front water (z >= 5.3, x <= 3.5) where the river turns
          along the front — both run off into the fog. */}
      <mesh geometry={waterGeometry} position={[0, -0.22, 0]}>
        <Toon color={palette.water} emissive={palette.waterLight} emissiveIntensity={0.35} />
      </mesh>
      {/* faint sky sheen on the far half of the river */}
      <mesh position={[5, -0.215, -3.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.6, 5.4]} />
        <primitive
          object={basicMaterial('river-sheen', {
            color: palette.waterLight,
            transparent: true,
            opacity: 0.1,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
            toneMapped: false,
          })}
          attach="material"
        />
      </mesh>
      {/* all static reflection streaks in one draw call */}
      <mesh geometry={staticStreaksGeometry} material={staticStreaksMaterial} frustumCulled={false} />
      {/* shimmering moon reflection column: one instanced draw call */}
      <Shimmer />
      <RiverMist />
      {/* fireflies over the banks (one Sparkles draw call, step C) */}
      <Sparkles
        count={66}
        scale={[11, 1.7, 8]}
        position={[-1, 1.0, 1.8]}
        size={2.4}
        speed={0.25}
        color={palette.lampGlow}
      />
    </group>
  )
}
