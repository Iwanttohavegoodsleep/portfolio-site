import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { palette, MOON_DIR, MOON_DIST, MOON_SCALE } from '../../theme'
import { toonMaterial, basicMaterial } from './toon.jsx'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { geo, part, Batched } from './batch.jsx'

// Stepped cel-band sky, painted into a small canvas texture and set as the
// scene background (screen-space). The palette's anchor colours are
// interpolated into many hard steps — a painted gradient with cel edges.
function SkyBands() {
  const scene = useThree((state) => state.scene)

  useEffect(() => {
    const anchors = palette.skyBands
    const hexToRgb = (hex) => [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
    ]
    const colorAt = (t) => {
      for (let i = 0; i < anchors.length - 1; i++) {
        const [a0, c0] = anchors[i]
        const [a1, c1] = anchors[i + 1]
        if (t >= a0 && t <= a1) {
          const u = (t - a0) / (a1 - a0)
          const rgb0 = hexToRgb(c0)
          const rgb1 = hexToRgb(c1)
          const mix = rgb0.map((v, k) => Math.round(v + (rgb1[k] - v) * u))
          return `rgb(${mix[0]},${mix[1]},${mix[2]})`
        }
      }
      return anchors[anchors.length - 1][1]
    }

    const canvas = document.createElement('canvas')
    canvas.width = 8
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    const STEPS = 28
    for (let i = 0; i < STEPS; i++) {
      ctx.fillStyle = colorAt((i + 0.5) / STEPS)
      ctx.fillRect(0, Math.floor((i * canvas.height) / STEPS), canvas.width, Math.ceil(canvas.height / STEPS) + 1)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    scene.background = texture
    return () => {
      texture.dispose()
      if (scene.background === texture) scene.background = null
    }
  }, [scene])

  return null
}

// ---------------------------------------------------------------------------
// Static sky scenery (far city, radio tower mast/braces, hills): merged into
// the scene-wide static batch in Scenery.jsx. The moon, clouds, stars and
// the blinking beacon stay separate below (SkyFx).
// ---------------------------------------------------------------------------

export const skyStaticParts = (() => {
  const parts = []
  // Fog ENABLED (step C): the far city is pushed back into the blue fog.
  // Lit windows keep fog:false so the lights punch through the haze.
  const silhouette = toonMaterial(palette.silhouette)

  // deterministic pseudo-random for lit windows
  let seed = 7
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
  const litMat = basicMaterial('far-city-window-lit', {
    color: palette.windowGlow,
    transparent: true,
    opacity: 0.6,
    toneMapped: false,
    fog: false,
  })
  const dimMat = basicMaterial('far-city-window-dim', {
    color: palette.windowGlow,
    transparent: true,
    opacity: 0.12,
    toneMapped: false,
    fog: false,
  })

  // ---- far city: ~17 buildings in two rows, varied width/height, pushed
  // back into the fog (z -19..-28). The river channel (x 3.5..6.5) runs
  // between the left and right groups — the city straddles the river.
  // [x, z, w, h, d]
  const buildings = [
    // near row
    [-24.0, -20.5, 2.6, 3.6, 2.0],
    [-20.8, -19.5, 2.0, 2.8, 1.8],
    [-17.9, -20.8, 3.0, 4.6, 2.2],
    [-14.2, -19.8, 2.2, 3.2, 1.9],
    [-11.0, -20.6, 2.6, 5.2, 2.1],
    [-7.8, -19.6, 2.0, 3.0, 1.8],
    [-4.9, -20.4, 2.8, 4.0, 2.0],
    [-1.8, -19.7, 2.2, 3.4, 1.9],
    [1.0, -20.5, 2.4, 4.4, 2.0],
    // right of the channel
    [7.6, -20.2, 2.4, 3.8, 2.0],
    [10.6, -19.6, 2.0, 3.0, 1.8],
    [13.4, -20.6, 2.8, 4.8, 2.2],
    // far row (taller, deeper in the fog)
    [-22.5, -26.0, 3.2, 6.0, 2.4],
    [-17.5, -25.2, 2.6, 4.8, 2.2],
    [-12.0, -26.4, 3.0, 7.0, 2.4],
    [-6.5, -25.5, 2.8, 5.4, 2.2],
    [-1.0, -26.2, 3.2, 6.4, 2.4],
    [4.9, -25.8, 2.6, 5.0, 2.2],
    [9.5, -26.5, 3.0, 6.6, 2.4],
    [14.0, -25.4, 2.4, 4.6, 2.0],
  ]

  const windowGrid = (bx, bz, w, h, d) => {
    // windows on the front (+z) face and both side (±x) faces — the camera
    // can now orbit +/-45°, so side faces are visible too
    const faces = [
      { nx: 0, nz: d / 2 + 0.02, len: w, rotY: 0 },
      { nx: w / 2 + 0.02, nz: 0, len: d, rotY: Math.PI / 2 },
      { nx: -w / 2 - 0.02, nz: 0, len: d, rotY: -Math.PI / 2 },
    ]
    for (const f of faces) {
      const cols = Math.max(1, Math.floor(f.len / 0.55))
      const rows = Math.max(1, Math.floor((h - 0.6) / 0.7))
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (rnd() < 0.45) continue // some windows dark/absent
          const lit = rnd() < 0.5
          const off = (c - (cols - 1) / 2) * (f.len / cols)
          const y = 0.55 + r * 0.7
          const px = bx + f.nx + (f.rotY === 0 ? off : 0)
          const pz = bz + f.nz + (f.rotY === 0 ? 0 : off)
          parts.push(
            part(geo.plane(0.16, 0.22), lit ? litMat : dimMat, [px, y, pz], { rot: [0, f.rotY, 0] }),
          )
        }
      }
    }
  }

  buildings.forEach(([x, z, w, h, d], i) => {
    // sunk 0.05 into the ground so no gap shows at the base
    parts.push(part(geo.box(w, h + 0.05, d), silhouette, [x, (h - 0.05) / 2, z]))
    windowGrid(x, z, w, h, d)
    // rooftop details
    if (i % 3 === 0) {
      // parapet ledge
      parts.push(part(geo.box(w + 0.12, 0.12, d + 0.12), silhouette, [x, h + 0.06, z]))
    }
    if (i % 4 === 1) {
      // rooftop water tank on legs
      const tx = x + w * 0.2
      const tz = z - d * 0.15
      parts.push(part(geo.cyl(0.28, 0.28, 0.5, 10), silhouette, [tx, h + 0.55, tz]))
      for (const [ox, oz] of [
        [-0.18, -0.18],
        [0.18, -0.18],
        [-0.18, 0.18],
        [0.18, 0.18],
      ]) {
        parts.push(part(geo.box(0.05, 0.3, 0.05), silhouette, [tx + ox, h + 0.15, tz + oz]))
      }
    }
    if (i % 3 === 2) {
      // AC units
      parts.push(part(geo.box(0.4, 0.25, 0.3), silhouette, [x - w * 0.25, h + 0.13, z + d * 0.2]))
      parts.push(part(geo.box(0.3, 0.2, 0.25), silhouette, [x + w * 0.15, h + 0.1, z - d * 0.25]))
    }
  })

  // ---- lattice radio tower (straight legs, rings, X braces) with the
  // blinking amber beacon on top (the beacon itself stays in SkyFx) ----
  const TX = -13.5
  const TZ = -21
  const TH = 7.0 // tower height
  const half = 0.55 // half-width at the base
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    parts.push(part(geo.box(0.07, TH, 0.07), silhouette, [TX + sx * half, TH / 2, TZ + sz * half]))
  }
  const ringY = [2.2, 4.4, 6.6]
  for (const y of ringY) {
    // horizontal rings on all four faces
    parts.push(part(geo.box(half * 2 + 0.07, 0.05, 0.05), silhouette, [TX, y, TZ - half]))
    parts.push(part(geo.box(half * 2 + 0.07, 0.05, 0.05), silhouette, [TX, y, TZ + half]))
    parts.push(part(geo.box(0.05, 0.05, half * 2 + 0.07), silhouette, [TX - half, y, TZ]))
    parts.push(part(geo.box(0.05, 0.05, half * 2 + 0.07), silhouette, [TX + half, y, TZ]))
  }
  // X braces between rings on all four faces
  const brace = (y0, y1) => {
    const dy = y1 - y0
    const len = Math.hypot(half * 2, dy)
    const ang = Math.atan2(dy, half * 2)
    const my = (y0 + y1) / 2
    for (const sz of [-1, 1]) {
      parts.push(part(geo.box(len, 0.04, 0.04), silhouette, [TX, my, TZ + sz * half], { rot: [0, 0, ang] }))
      parts.push(part(geo.box(len, 0.04, 0.04), silhouette, [TX, my, TZ + sz * half], { rot: [0, 0, -ang] }))
    }
    for (const sx of [-1, 1]) {
      parts.push(part(geo.box(0.04, 0.04, len), silhouette, [TX + sx * half, my, TZ], { rot: [ang, 0, 0] }))
      parts.push(part(geo.box(0.04, 0.04, len), silhouette, [TX + sx * half, my, TZ], { rot: [-ang, 0, 0] }))
    }
  }
  brace(0, ringY[0])
  brace(ringY[0], ringY[1])
  brace(ringY[1], ringY[2])
  brace(ringY[2], TH)
  // small platform + antenna mast at the top
  parts.push(part(geo.box(half * 2 + 0.2, 0.06, half * 2 + 0.2), silhouette, [TX, TH, TZ]))
  parts.push(part(geo.cyl(0.03, 0.05, 1.0, 6), silhouette, [TX, TH + 0.5, TZ]))

  // ---- low hills on the right, between the town and the far city ----
  for (const [x, z, r, top] of [
    [10.0, -13.0, 4.0, 1.8],
    [14.0, -11.0, 3.4, 1.5],
    [7.5, -15.5, 2.8, 1.2],
    [-19.0, -14.0, 3.6, 1.4],
  ]) {
    parts.push(part(geo.ico(r, 1), silhouette, [x, top - r * 0.35, z], { scale: [1, 0.35, 1] }))
  }

  // ---- distant hill ring: low domes all around at radius 34..42, soft in
  // the fog, breaking the geometric horizon line at every camera angle ----
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.13
    const rad = 34 + ((i * 37) % 7) * 1.3
    const r = 5 + ((i * 53) % 5) * 0.9
    const top = 1.2 + ((i * 29) % 4) * 0.45
    parts.push(
      part(geo.ico(r, 1), silhouette, [Math.cos(a) * rad, top - r * 0.3, Math.sin(a) * rad], {
        scale: [1, 0.3, 1],
        rot: [0, a, 0],
      }),
    )
  }

  return parts
})()

// Faint craters on the camera-facing side of the moon (merged into one mesh;
// kept at the craters' average local z so the transparent draw order against
// the halo planes is unchanged).
const craterParts = [
  [-0.79, 0.56, 2.57, 0.38],
  [0.56, -0.39, 2.59, 0.27],
  [1.01, 0.84, 2.5, 0.18],
  [-0.28, -0.9, 2.54, 0.23],
].map(([x, y, z, r]) =>
  part(
    geo.circle(r, 20),
    basicMaterial('moon-crater', {
      color: palette.moonHalo,
      transparent: true,
      opacity: 0.35,
      fog: false,
      toneMapped: false,
      depthWrite: false,
    }),
    [x, y, z - 2.55],
  ),
)

function Moon() {
  const R = 2.7
  const group = useRef()
  const haloRef = useRef()
  const cratersRef = useRef()
  const dirVec = useMemo(() => new THREE.Vector3(...MOON_DIR), [])
  // The camera is always at -MOON_DIR from the moon, so the craters (modelled
  // on the local +z face) are turned once onto the camera-facing side and the
  // whole group is re-placed at camera.position + MOON_DIR * MOON_DIST every
  // frame: a sky object with zero parallax that can never sit on the ground.
  const cratersPos = useMemo(() => dirVec.clone().negate().multiplyScalar(2.55), [dirVec])
  const cratersQuat = useMemo(
    () => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dirVec.clone().negate()),
    [dirVec],
  )
  useEffect(() => {
    if (cratersRef.current) cratersRef.current.quaternion.copy(cratersQuat)
  }, [cratersQuat])
  // soft radial falloff for the halo (a hard-edged shell reads as a disc
  // against the dark midnight sky)
  const haloTex = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, 'rgba(255,255,255,0.95)')
    g.addColorStop(0.3, 'rgba(255,255,255,0.55)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.28)')
    g.addColorStop(0.75, 'rgba(255,255,255,0.08)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])
  useEffect(() => () => haloTex.dispose(), [haloTex])
  // both halo planes merged into ONE geometry (step C draw-call cut): the
  // per-plane opacity is baked into vertex colours (additive blending makes
  // colour x opacity equivalent), billboarded together
  const haloGeometry = useMemo(() => {
    const outer = new THREE.PlaneGeometry(11, 11)
    const inner = new THREE.PlaneGeometry(6.4, 6.4)
    const paint = (g, opacity) => {
      const c = new THREE.Color(palette.moonHalo).multiplyScalar(opacity)
      const n = g.attributes.position.count
      const colors = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) {
        colors[i * 3] = c.r
        colors[i * 3 + 1] = c.g
        colors[i * 3 + 2] = c.b
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      return g
    }
    return mergeGeometries([paint(outer, 0.55), paint(inner, 0.4)], false)
  }, [])
  useEffect(() => () => haloGeometry.dispose(), [haloGeometry])
  useFrame(({ camera }) => {
    const g = group.current
    if (g) g.position.copy(camera.position).addScaledVector(dirVec, MOON_DIST)
    // billboard the halo so the glow always faces the camera
    if (haloRef.current) haloRef.current.quaternion.copy(camera.quaternion)
  })
  return (
    <group ref={group} scale={MOON_SCALE}>
      {/* halo: camera-facing additive gradient plane, cool silver-blue;
          the sky lightens smoothly around the moon side of the horizon */}
      <mesh ref={haloRef} geometry={haloGeometry}>
        <meshBasicMaterial
          map={haloTex}
          vertexColors
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
          toneMapped={false}
        />
      </mesh>
      {/* the moon itself: unlit and bright so Bloom makes it glow. Transparent
          + renderOrder -1 so it joins the sorted transparent pass AFTER the
          haze card (-2, which would otherwise veil it — the card is closer
          than D=150) and the stars (-3), but before the clouds; depthWrite
          keeps buildings occluding its lower edge correctly. */}
      <mesh renderOrder={-1}>
        <sphereGeometry args={[R, 32, 32]} />
        <meshBasicMaterial color={palette.moon} fog={false} toneMapped={false} transparent depthWrite />
      </mesh>
      {/* faint craters on the camera-facing side (one merged mesh) */}
      <group ref={cratersRef} position={cratersPos}>
        <Batched parts={craterParts} />
      </group>
    </group>
  )
}

// Blinking amber beacon on the radio tower (no red). Tower top is at
// (-13.5, ~8.1, -21) after the step C lattice rebuild.
function Beacon() {
  const lightRef = useRef()
  useFrame(({ clock }) => {
    // slow amber blink, ~1.6 s period
    const t = clock.elapsedTime % 1.6
    if (lightRef.current) lightRef.current.opacity = t < 0.5 ? 1 : 0.15
  })
  return (
    <mesh position={[-13.5, 8.15, -21]}>
      <sphereGeometry args={[0.09, 10, 10]} />
      <meshBasicMaterial ref={lightRef} color={palette.windowGlow} transparent toneMapped={false} fog={false} />
    </mesh>
  )
}

// Distant haze card: an open cylinder at radius 55 with a vertical gradient
// (fog colour, opaque at the bottom, transparent at the top). The ground is
// fully fogged by that distance, so the card's bottom edge is invisible
// against it and the geometric horizon line dissolves into haze at every
// camera angle. One draw call; tone-mapped like the fogged ground so the
// colours match exactly.
function HazeCard() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 4
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    const g = ctx.createLinearGradient(0, 256, 0, 0) // bottom -> top
    g.addColorStop(0, 'rgba(42,58,102,1)') // palette.fog #2A3A66
    g.addColorStop(0.22, 'rgba(42,58,102,1)')
    g.addColorStop(0.55, 'rgba(42,58,102,0.55)')
    g.addColorStop(1, 'rgba(42,58,102,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 4, 256)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    // renderOrder -2: drawn before the sky moon disc (-1) so the disc covers
    // it (an opaque disc would be drawn before this transparent card and get
    // veiled), but after the far stars (-3) so they still fade into the haze
    <mesh position={[0, 6, 0]} renderOrder={-2}>
      <cylinderGeometry args={[55, 55, 16, 48, 1, true]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} side={THREE.BackSide} fog={false} />
    </mesh>
  )
}

// Stars restricted to the upper hemisphere (y > 0): a seeded point shell, so
// no star ever renders below the horizon — none under the floating slab or
// behind the VN box. Brightness fades toward the horizon like drei Stars' fade.
function UpperStars({ count = 1100, radius = 60 }) {
  const geometry = useMemo(() => {
    let seed = 23
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const base = new THREE.Color(palette.star)
    for (let i = 0; i < count; i++) {
      // uniform-ish direction, kept strictly in the upper hemisphere
      const y = 0.03 + rnd() * 0.97
      const theta = rnd() * Math.PI * 2
      const ring = Math.sqrt(1 - y * y)
      const rad = radius * (0.8 + rnd() * 0.2)
      positions[i * 3] = ring * Math.cos(theta) * rad
      positions[i * 3 + 1] = y * rad
      positions[i * 3 + 2] = ring * Math.sin(theta) * rad
      // dimmer near the horizon, brighter overhead, with per-star variance
      const b = (0.3 + 0.7 * y) * (0.55 + rnd() * 0.45)
      colors[i * 3] = base.r * b
      colors[i * 3 + 1] = base.g * b
      colors[i * 3 + 2] = base.b * b
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return g
  }, [count, radius])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    // renderOrder -3: before the haze card (-2) so the card still veils the
    // horizon stars, and before the sky moon disc (-1) so no star dots on it
    <points geometry={geometry} renderOrder={-3}>
      <pointsMaterial
        size={0.2}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.95}
        depthWrite={false}
        fog={false}
        toneMapped={false}
      />
    </points>
  )
}

// A few soft, flat cel-style clouds drifting slowly near the moon; some
// partly in front of the halo. Painted into a canvas texture (overlapping
// ellipses with a flat clipped bottom), one plane per cloud, yaw-billboarded
// toward the camera so they stay flat-on while orbiting.
function Clouds() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.ellipse(70, 74, 46, 26, 0, 0, Math.PI * 2)
    ctx.ellipse(120, 60, 54, 32, 0, 0, Math.PI * 2)
    ctx.ellipse(175, 72, 48, 26, 0, 0, Math.PI * 2)
    ctx.ellipse(215, 82, 30, 18, 0, 0, Math.PI * 2)
    ctx.ellipse(45, 86, 28, 16, 0, 0, Math.PI * 2)
    ctx.fill()
    // flat cel-style bottom
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillRect(0, 102, 256, 26)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])
  useEffect(() => () => texture.dispose(), [texture])

  // [x, y, z, width, height, opacity, driftSpeed, driftPhase, driftAmp, flip]
  const defs = [
    [-11.0, 5.8, -13.5, 4.5, 1.8, 0.55, 0.045, 0.0, 1.3, false],
    [-2.0, 3.4, -12.0, 4.2, 1.7, 0.5, 0.06, 2.1, 0.8, true],
    [1.8, 6.6, -13.5, 3.4, 1.4, 0.45, 0.035, 4.2, 1.0, false],
  ]
  // one instanced draw call for all clouds (step C); per-instance colour
  // carries the opacity differences (0.55/0.5/0.45 -> brightness multipliers)
  const ref = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    defs.forEach((d, i) => {
      mesh.setColorAt(i, new THREE.Color(palette.cloud).multiplyScalar(d[5] / 0.5))
    })
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])
  useFrame(({ camera, clock }) => {
    const mesh = ref.current
    if (!mesh) return
    const t = clock.elapsedTime
    defs.forEach((d, i) => {
      const x = d[0] + Math.sin(t * d[6] + d[7]) * d[8]
      dummy.position.set(x, d[1], d[2])
      dummy.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - d[2]), 0)
      dummy.scale.set(d[9] ? -d[3] : d[3], d[4], 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, defs.length]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={texture}
        color="#ffffff"
        transparent
        opacity={0.5}
        depthWrite={false}
        fog={false}
        toneMapped={false}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  )
}

// Animated sky pieces (static far city/hills/tower live in skyStaticParts
// and are merged in Scenery.jsx).
export default function Sky() {
  return (
    <>
      <SkyBands />
      <Moon />
      <Beacon />
      <Clouds />
      <UpperStars />
      <HazeCard />
    </>
  )
}
