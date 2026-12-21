import { useEffect, useMemo } from 'react'
import { Instances, Instance } from '@react-three/drei'
import * as THREE from 'three'
import { palette } from '../../theme'
import { toonMaterial, glowMaterial, gradientMap } from './toon.jsx'
import { geo, part } from './batch.jsx'

// ---------------------------------------------------------------------------
// Static scenery (fence, the two detailed houses, the big tree, telephone
// poles, the street): merged into the scene-wide static batch in Scenery.jsx.
// The instanced neighbourhood and the sagging wires stay separate (TownFx).
// ---------------------------------------------------------------------------

export const townStaticParts = (() => {
  const parts = []
  const concrete = toonMaterial(palette.concrete)
  const foliage = toonMaterial(palette.foliage)
  const woodDark = toonMaterial(palette.woodDark)

  // ---- back fence with tall grass in front of it (group z = -2.2) ----
  const FZ = -2.2
  for (const y of [0.45, 0.85]) {
    parts.push(part(geo.box(10.4, 0.06, 0.05), concrete, [-2.25, y, FZ]))
  }
  for (let i = 0; i < 8; i++) {
    parts.push(part(geo.box(0.07, 1.0, 0.07), concrete, [-7.2 + i * 1.45, 0.5, FZ], { ink: 0.008 }))
  }
  for (let i = 0; i < 34; i++) {
    const x = -7.3 + i * 0.31
    const h = 0.28 + ((i * 37) % 10) * 0.035
    const lean = ((i * 53) % 7) * 0.03 - 0.09
    parts.push(
      part(geo.cone(0.035, h, 4), foliage, [x, h / 2, FZ + 0.18 + ((i * 29) % 5) * 0.05], {
        rot: [lean, 0, lean * 0.6],
      }),
    )
  }

  // ---- small house with a pitched roof and lit windows ----
  const house = (px, pz, width, height, depth, roofHeight, glowAlt = false) => {
    const roofRadius = (Math.hypot(width, depth) / 2) * 1.05
    const faceZ = depth / 2
    parts.push(part(geo.box(width, height, depth), toonMaterial(palette.wall), [px, height / 2, pz], { ink: 0.02 }))
    parts.push(
      part(geo.cone(roofRadius, roofHeight, 4), toonMaterial(palette.roof), [px, height + roofHeight / 2, pz], {
        rot: [0, Math.PI / 4, 0],
        ink: 0.02,
      }),
    )
    parts.push(part(geo.box(0.42, 0.84, 0.05), toonMaterial(palette.door), [px, 0.42, pz + faceZ + 0.01]))
    for (const sx of [-1, 1]) {
      parts.push(
        part(geo.box(0.44, 0.54, 0.03), woodDark, [px + (sx * width) / 4, height * 0.62, pz + faceZ + 0.015]),
      )
    }
    parts.push(
      part(geo.plane(0.36, 0.46), glowMaterial(palette.windowGlow, 1.2), [px - width / 4, height * 0.62, pz + faceZ + 0.035]),
    )
    parts.push(
      part(
        geo.plane(0.36, 0.46),
        glowMaterial(glowAlt ? palette.windowGlow : palette.lampGlow, 1.0),
        [px + width / 4, height * 0.62, pz + faceZ + 0.035],
      ),
    )
    // side windows + AC unit (step C: finished on every visible side)
    for (const sx of [-1, 1]) {
      parts.push(
        part(
          geo.plane(0.3, 0.4),
          glowMaterial(palette.windowGlow, 1.2),
          [px + (sx * width) / 2 + sx * 0.02, height * 0.62, pz],
          { rot: [0, (sx * Math.PI) / 2, 0] },
        ),
      )
    }
    parts.push(
      part(geo.box(0.3, 0.22, 0.2), toonMaterial(palette.metal), [px + width / 2 + 0.13, 0.45, pz + depth * 0.2]),
    )
  }
  house(-5.8, -3.9, 2.2, 1.6, 1.8, 0.9)
  house(1.0, -4.4, 1.7, 1.5, 1.5, 0.8, true)

  // ---- round tree: trunk + overlapping low-poly spheres (scale 1.15) ----
  const TS = 1.15
  const TX = -0.3
  const TZ = -3.0
  parts.push(part(geo.cyl(0.07, 0.1, 0.9, 7), woodDark, [TX, 0.45 * TS, TZ], { scale: [TS, TS, TS], ink: 0.012 }))
  for (const [x, y, z, r] of [
    [0, 1.35, 0, 0.62],
    [-0.42, 1.1, 0.1, 0.42],
    [0.44, 1.12, -0.08, 0.4],
    [0.05, 1.7, 0.05, 0.36],
  ]) {
    parts.push(
      part(geo.ico(r, 1), toonMaterial(palette.foliage, { flatShading: true }), [TX + x * TS, y * TS, TZ + z * TS], {
        scale: [TS, TS, TS],
        ink: 0.012,
      }),
    )
  }

  // ---- telephone poles with crossarms, the line running off into the fog
  // both ways (wires stay in TownFx, one merged line draw) ----
  for (const [px, pz] of [
    [-13.0, -0.5],
    [-8.4, -0.8],
    [7.9, -1.5],
    [12.5, -1.8],
    [17.0, -2.2],
  ]) {
    const height = 3.6
    parts.push(part(geo.cyl(0.07, 0.11, height, 8), woodDark, [px, height / 2, pz], { ink: 0.012 }))
    for (const y of [height - 0.35, height - 0.75]) {
      parts.push(part(geo.box(1.1, 0.07, 0.07), woodDark, [px, y, pz]))
    }
    for (const dx of [-0.45, 0, 0.45]) {
      parts.push(part(geo.cyl(0.03, 0.03, 0.1, 6), concrete, [px + dx, height - 0.28, pz]))
    }
  }

  // ---- the narrow street between the fence and the front row ----
  parts.push(part(geo.box(12.4, 0.05, 0.44), concrete, [-2.8, 0.015, -2.45]))

  return parts
})()

// ---------------------------------------------------------------------------
// Instanced neighbourhood behind the fence: several rows of small
// Japanese-style houses with different roof shapes and heights, lit and dark
// windows, trees and bushes between them, and street lamps. Everything
// repeated is instanced (one draw call per part type). Back rows are tinted
// toward the fog blue to fade into the night.
// ---------------------------------------------------------------------------

// [x, z, width, depth, height, roof, roofHeight, ridge, fade]
// roof: 'pyramid' | 'gable' | 'flat'; ridge (gable only): 'x' | 'z'
// fade: 0..1 lerp toward the fog colour (aerial perspective for back rows)
const HOUSES = [
  // front row, just behind the fence/street
  [-8.35, -3.3, 1.3, 1.1, 1.15, 'gable', 0.55, 'z', 0.05],
  [-3.55, -3.25, 1.5, 1.1, 1.3, 'pyramid', 0.6, 'z', 0.05],
  [-1.75, -3.35, 1.2, 1.0, 1.05, 'flat', 0.12, 'z', 0.05],
  [2.55, -3.2, 1.1, 1.0, 1.2, 'gable', 0.5, 'x', 0.05],
  // middle row
  [-8.3, -4.6, 1.4, 1.2, 1.25, 'pyramid', 0.6, 'z', 0.3],
  [-3.75, -4.55, 1.5, 1.2, 1.35, 'gable', 0.6, 'z', 0.3],
  [-2.0, -4.7, 1.3, 1.1, 1.1, 'pyramid', 0.55, 'z', 0.3],
  [-0.5, -4.5, 1.1, 1.0, 1.0, 'flat', 0.12, 'z', 0.3],
  [2.6, -4.6, 1.2, 1.1, 1.15, 'gable', 0.55, 'x', 0.3],
  // back row, fading into the blue fog
  [-7.6, -5.65, 1.3, 1.0, 1.2, 'gable', 0.55, 'z', 0.55],
  [-4.9, -5.7, 1.4, 1.0, 1.3, 'pyramid', 0.6, 'z', 0.55],
  [-2.9, -5.7, 1.2, 0.95, 1.1, 'flat', 0.12, 'z', 0.55],
  [-0.2, -5.65, 1.3, 1.0, 1.25, 'gable', 0.55, 'x', 0.55],
  [2.4, -5.7, 1.2, 1.0, 1.15, 'pyramid', 0.55, 'z', 0.55],
  // right bank, behind the bridge
  [7.3, -8.6, 1.3, 1.1, 1.2, 'gable', 0.55, 'z', 0.2],
  [7.9, -6.8, 1.2, 1.1, 1.1, 'pyramid', 0.5, 'z', 0.2],
  [7.4, -7.4, 1.3, 1.0, 1.25, 'flat', 0.12, 'z', 0.2],
]

// [x, z, scale, fade]
const TREES = [
  [-7.25, -4.4, 0.8, 0.3],
  [7.0, -4.5, 0.85, 0.2],
  [8.7, -3.2, 0.9, 0.2],
  [-6.3, -5.75, 0.75, 0.55],
  [1.1, -5.9, 0.7, 0.55],
  // step C: more trees around the station, between houses, into the fog
  [-10.5, -1.2, 0.9, 0.15],
  [-11.8, -4.2, 1.0, 0.35],
  [5.2, -6.8, 0.85, 0.45],
  [11.8, -4.6, 0.95, 0.3],
  [13.5, -8.5, 1.1, 0.5],
  [-4.2, -7.8, 0.9, 0.5],
  [3.8, -8.8, 1.0, 0.55],
  [16.5, -6.5, 1.0, 0.55],
  [-14.5, -7.5, 1.1, 0.55],
]

// [x, z, scale, fade]
const BUSHES = [
  [-7.3, -2.6, 0.9, 0.05],
  [-5.6, -2.65, 1.0, 0.05],
  [-4.6, -2.55, 0.8, 0.05],
  [-2.6, -2.55, 0.9, 0.05],
  [0.9, -3.0, 1.0, 0.05],
  [1.6, -2.55, 0.8, 0.05],
  [-6.6, -5.5, 0.9, 0.55],
  [3.25, -5.0, 0.8, 0.55],
  [7.0, -2.45, 0.9, 0.2],
  [8.9, -5.9, 0.8, 0.2],
  // step C: more bushes along the fence, right bank and back rows
  [-9.2, -2.6, 0.9, 0.1],
  [4.6, -2.6, 0.85, 0.1],
  [12.8, -3.2, 0.9, 0.25],
  [12.2, -5.2, 0.85, 0.4],
  [-11.2, -2.8, 0.9, 0.3],
  [-3.4, -6.6, 0.8, 0.5],
  [6.2, -7.4, 0.9, 0.5],
]

// narrow street between the fence and the front row, with 4 street lamps
const STREET_Z = -2.45
const STREET_LAMP_XS = [-6.2, -3.2, 0.6, 2.6]

function Neighbourhood() {
  // geometries (unit-sized, pre-transformed; instances scale/position them)
  const bodyGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(1, 1, 1)
    g.translate(0, 0.5, 0) // base at y=0
    return g
  }, [])
  const pyramidGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4)
    g.rotateY(Math.PI / 4) // base square 1x1, axis-aligned
    g.translate(0, 0.5, 0) // base at y=0, apex at y=1
    return g
  }, [])
  const gableGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(1, 1, 1)
    g.rotateZ(Math.PI / 4) // diamond cross-section in XY, ridge along Z
    g.scale(Math.SQRT2, Math.SQRT2, 1) // vertices at +/-1 on x and y
    return g
  }, [])
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), [])
  const trunkGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.07, 0.1, 1, 7)
    g.translate(0, 0.5, 0)
    return g
  }, [])
  const leafGeo = useMemo(() => new THREE.IcosahedronGeometry(1, 1), [])
  const bushGeo = useMemo(() => new THREE.IcosahedronGeometry(1, 0), [])
  const lampPoleGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.03, 0.04, 1, 8)
    g.translate(0, 0.5, 0)
    return g
  }, [])
  const lampHeadGeo = useMemo(() => new THREE.SphereGeometry(1, 10, 10), [])

  // materials (white base colour; per-instance colours carry the tint)
  const bodyMat = useMemo(() => new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap }), [])
  const roofMat = useMemo(() => new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap }), [])
  const windowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [])
  const doorMat = useMemo(() => new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap }), [])
  const trunkMat = useMemo(() => new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap }), [])
  const leafMat = useMemo(() => new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap }), [])
  const lampPoleMat = useMemo(() => new THREE.MeshToonMaterial({ color: palette.ink, gradientMap }), [])
  const lampHeadMat = useMemo(() => new THREE.MeshBasicMaterial({ color: palette.lampGlow, toneMapped: false }), [])

  // palette colours + fog tint for aerial perspective
  const fogC = useMemo(() => new THREE.Color(palette.fog), [])
  const bodyColors = useMemo(
    () =>
      HOUSES.map((h, i) =>
        new THREE.Color('#4A5178') // lighter moonlit tone so the rows read at night
          .lerp(new THREE.Color(palette.wallShade), (i % 3) * 0.18)
          .lerp(fogC, h[8]),
      ),
    [fogC],
  )
  const roofColors = useMemo(() => HOUSES.map((h) => new THREE.Color(palette.roof).lerp(fogC, h[8] * 0.9)), [fogC])

  // windows on the front (+z) face of each house: warm lit or dark
  const windows = useMemo(() => {
    let seed = 41
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
    const list = []
    HOUSES.forEach((h, i) => {
      const [x, z, w, d, hh, roof, , , fade] = h
      const frontZ = z + d / 2 + 0.015
      const litColor = new THREE.Color(i % 2 === 0 ? palette.windowGlow : palette.lampGlow).lerp(fogC, fade * 0.75)
      const darkColor = new THREE.Color(palette.windowDark).lerp(fogC, fade * 0.5)
      if (roof === 'flat') {
        const lit = rnd() < 0.7
        list.push({ pos: [x, hh * 0.72, frontZ], sx: 0.46, sy: 0.26, color: lit ? litColor : darkColor })
      } else {
        ;[-1, 1].forEach((side) => {
          const lit = rnd() < (side === -1 ? 0.75 : 0.6)
          list.push({
            pos: [x + side * w * 0.24, hh * 0.55, frontZ],
            sx: 0.24,
            sy: 0.28,
            color: lit ? litColor : darkColor,
          })
        })
      }
      // step C: side windows on the near rows (the camera can orbit +/-45deg)
      if (fade <= 0.3) {
        for (const side of [-1, 1]) {
          const lit = rnd() < 0.5
          list.push({
            pos: [x + side * (w / 2 + 0.015), hh * 0.55, z],
            sx: 0.22,
            sy: 0.26,
            rotY: (side * Math.PI) / 2,
            color: lit ? litColor : darkColor,
          })
        }
      }
    })
    return list
  }, [fogC])

  // doors on the nearer rows only
  const doors = useMemo(() => {
    const list = []
    HOUSES.forEach((h) => {
      const [x, z, , d, , , , , fade] = h
      if (fade > 0.3) return
      list.push({
        pos: [x, 0.275, z + d / 2 + 0.012],
        color: new THREE.Color(palette.door).lerp(fogC, fade * 0.6),
      })
    })
    return list
  }, [fogC])

  // tree foliage blobs (4 per tree), flattened into one instance list
  const foliage = useMemo(() => {
    const offsets = [
      [0, 1.35, 0, 0.62],
      [-0.35, 1.05, 0.08, 0.42],
      [0.36, 1.08, -0.06, 0.4],
      [0.04, 1.62, 0.04, 0.34],
    ]
    const blobs = []
    TREES.forEach(([x, z, s, fade], i) => {
      const c = new THREE.Color(palette.foliage).lerp(fogC, fade)
      offsets.forEach(([ox, oy, oz, r], k) => {
        blobs.push({
          pos: [x + ox * s, oy * s, z + oz * s],
          scale: r * s,
          color: c.clone().multiplyScalar(0.92 + ((i + k) % 3) * 0.06),
        })
      })
    })
    return blobs
  }, [fogC])
  const trunkColors = useMemo(() => TREES.map((t) => new THREE.Color(palette.woodDark).lerp(fogC, t[3])), [fogC])
  const bushColors = useMemo(
    () =>
      BUSHES.map((b, i) =>
        new THREE.Color(palette.foliage)
          .lerp(fogC, b[3])
          .multiplyScalar(0.9 + (i % 3) * 0.07),
      ),
    [fogC],
  )

  const pyramidHouses = HOUSES.map((h, i) => [h, i]).filter(([h]) => h[5] === 'pyramid')
  const gableHouses = HOUSES.map((h, i) => [h, i]).filter(([h]) => h[5] === 'gable')
  const flatHouses = HOUSES.map((h, i) => [h, i]).filter(([h]) => h[5] === 'flat')

  return (
    <group>
      {/* house bodies */}
      <Instances geometry={bodyGeo} material={bodyMat} limit={HOUSES.length} frustumCulled={false}>
        {HOUSES.map((h, i) => (
          <Instance key={i} position={[h[0], 0, h[1]]} scale={[h[2], h[4], h[3]]} color={bodyColors[i]} />
        ))}
      </Instances>

      {/* pyramid roofs */}
      <Instances geometry={pyramidGeo} material={roofMat} limit={pyramidHouses.length} frustumCulled={false}>
        {pyramidHouses.map(([h, i]) => (
          <Instance
            key={i}
            position={[h[0], h[4] - 0.02, h[1]]}
            scale={[h[2] * 1.15, h[6], h[3] * 1.15]}
            color={roofColors[i]}
          />
        ))}
      </Instances>

      {/* gable roofs (diamond cross-section; lower half buried in the body) */}
      <Instances geometry={gableGeo} material={roofMat} limit={gableHouses.length} frustumCulled={false}>
        {gableHouses.map(([h, i]) => (
          <Instance
            key={i}
            position={[h[0], h[4], h[1]]}
            rotation={h[7] === 'x' ? [0, Math.PI / 2, 0] : [0, 0, 0]}
            scale={
              h[7] === 'x'
                ? [(h[3] * 1.15) / 2, h[6], h[2] * 1.1]
                : [(h[2] * 1.15) / 2, h[6], h[3] * 1.1]
            }
            color={roofColors[i]}
          />
        ))}
      </Instances>

      {/* flat roofs with a slight parapet overhang */}
      <Instances geometry={bodyGeo} material={roofMat} limit={flatHouses.length} frustumCulled={false}>
        {flatHouses.map(([h, i]) => (
          <Instance
            key={i}
            position={[h[0], h[4] - 0.02, h[1]]}
            scale={[h[2] * 1.1, 0.1, h[3] * 1.1]}
            color={roofColors[i]}
          />
        ))}
      </Instances>

      {/* windows: lit (warm) and dark, one instanced draw call */}
      <Instances geometry={planeGeo} material={windowMat} limit={windows.length} frustumCulled={false}>
        {windows.map((w, i) => (
          <Instance key={i} position={w.pos} rotation={[0, w.rotY ?? 0, 0]} scale={[w.sx, w.sy, 1]} color={w.color} />
        ))}
      </Instances>

      {/* doors */}
      <Instances geometry={planeGeo} material={doorMat} limit={doors.length} frustumCulled={false}>
        {doors.map((d, i) => (
          <Instance key={i} position={d.pos} scale={[0.28, 0.55, 1]} color={d.color} />
        ))}
      </Instances>

      {/* trees: trunks + foliage blobs */}
      <Instances geometry={trunkGeo} material={trunkMat} limit={TREES.length} frustumCulled={false}>
        {TREES.map(([x, z, s], i) => (
          <Instance key={i} position={[x, 0, z]} scale={[s, s * 0.9, s]} color={trunkColors[i]} />
        ))}
      </Instances>
      <Instances geometry={leafGeo} material={leafMat} limit={foliage.length} frustumCulled={false}>
        {foliage.map((b, i) => (
          <Instance key={i} position={b.pos} scale={[b.scale, b.scale, b.scale]} color={b.color} />
        ))}
      </Instances>

      {/* bushes */}
      <Instances geometry={bushGeo} material={leafMat} limit={BUSHES.length} frustumCulled={false}>
        {BUSHES.map(([x, z, s], i) => (
          <Instance
            key={i}
            position={[x, 0.16 * s, z]}
            scale={[0.34 * s, 0.24 * s, 0.34 * s]}
            color={bushColors[i]}
          />
        ))}
      </Instances>

      {/* street lamps: poles + warm heads (emissive, no real lights) */}
      <Instances geometry={lampPoleGeo} material={lampPoleMat} limit={STREET_LAMP_XS.length} frustumCulled={false}>
        {STREET_LAMP_XS.map((x, i) => (
          <Instance key={i} position={[x, 0.04, STREET_Z]} scale={[1, 1.5, 1]} />
        ))}
      </Instances>
      <Instances geometry={lampHeadGeo} material={lampHeadMat} limit={STREET_LAMP_XS.length} frustumCulled={false}>
        {STREET_LAMP_XS.map((x, i) => (
          <Instance key={i} position={[x, 1.6, STREET_Z]} scale={[0.09, 0.09, 0.09]} />
        ))}
      </Instances>
    </group>
  )
}

// All wires in ONE line draw (step C): the utility lines between the
// telephone poles (poles themselves are static parts) plus the catenary
// contact/messenger wires over the track. Pole positions must match
// townStaticParts (utility) and stationStaticParts (catenary).
function Wires() {
  const geometry = useMemo(() => {
    const pts = []
    const polyline = (points) => {
      for (let i = 0; i < points.length - 1; i++) pts.push(...points[i], ...points[i + 1])
    }
    // utility lines: 3 sagging wires between consecutive poles
    const poles = [
      [-13.0, -0.5],
      [-8.4, -0.8],
      [7.9, -1.5],
      [12.5, -1.8],
      [17.0, -2.2],
    ]
    const top = 3.6 - 0.28
    const wireDefs = [
      { dy: 0, dz: 0, sag: 0.75 },
      { dy: -0.4, dz: 0, sag: 0.95 },
      { dy: -0.4, dz: 0.12, sag: 1.15 },
    ]
    for (let i = 0; i < poles.length - 1; i++) {
      const [ax, az] = poles[i]
      const [bx, bz] = poles[i + 1]
      for (const w of wireDefs) {
        const points = []
        for (let k = 0; k <= 8; k++) {
          const t = k / 8
          points.push([ax + (bx - ax) * t, top + w.dy - w.sag * 4 * t * (1 - t), az + (bz - az) * t + w.dz])
        }
        polyline(points)
      }
    }
    // catenary over the track: straight contact wire + sagging messenger
    const catPoles = [-9, -7, -5.2, 9.5, 11.5, 13.5, 15.5]
    polyline([
      [-9, 2.5, 2.6],
      [16, 2.5, 2.6],
    ])
    for (let i = 0; i < catPoles.length - 1; i++) {
      const points = []
      for (let k = 0; k <= 6; k++) {
        const t = k / 6
        points.push([catPoles[i] + (catPoles[i + 1] - catPoles[i]) * t, 2.78 - 0.18 * 4 * t * (1 - t), 2.6])
      }
      polyline(points)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial color={palette.ink} fog />
    </lineSegments>
  )
}

// Non-merged town pieces: the instanced neighbourhood + the wires.
export function TownFx() {
  return (
    <group>
      <Neighbourhood />
      <Wires />
    </group>
  )
}
