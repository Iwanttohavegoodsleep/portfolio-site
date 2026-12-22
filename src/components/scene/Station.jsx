import { Text } from '@react-three/drei'
import { palette } from '../../theme'
import { toonMaterial, glowMaterial } from './toon.jsx'
import { geo, part, Batched } from './batch.jsx'

const NAME_FONT = '/fonts/shippori-mincho-600-subset.ttf'

// ---------------------------------------------------------------------------
// Static scenery (platform + canopy): merged into the scene-wide static
// batch in Scenery.jsx. Everything here never moves and is never clicked.
// ---------------------------------------------------------------------------
export const stationStaticParts = [
  // platform slab: x -7.5..3.0, z -1.5..1.5, top at y=0.5
  part(geo.roundedBox(10.5, 0.5, 3, 0.05, 3), toonMaterial(palette.wall), [-2.25, 0.25, 0], { ink: 0.02 }),
  // darker front face trim
  part(geo.box(10.5, 0.42, 0.04), toonMaterial(palette.wallShade), [-2.25, 0.25, 1.51]),
  // gold safety line along the platform edge
  part(
    geo.box(10.4, 0.03, 0.14),
    toonMaterial(palette.accent, { emissive: palette.accent, emissiveIntensity: 0.15 }),
    [-2.25, 0.515, 1.3],
  ),
  // track ballast: x -9.2..3.0 (meets the bridge deck), z 1.65..3.55
  part(geo.box(12.2, 0.12, 1.9), toonMaterial(palette.ballast), [-3.1, 0.06, 2.6]),
  // sleepers
  ...Array.from({ length: 20 }, (_, i) =>
    part(geo.box(0.26, 0.07, 1.6), toonMaterial(palette.woodDark), [-9.0 + i * 0.6, 0.155, 2.6]),
  ),
  // rails
  ...[2.15, 3.05].map((z) => part(geo.box(12.2, 0.09, 0.07), toonMaterial(palette.metal), [-3.1, 0.22, z])),
  // canopy roof slab
  part(geo.roundedBox(4.2, 0.14, 1.9, 0.04, 3), toonMaterial(palette.roof), [-1.4, 2.55, -0.5], { ink: 0.02 }),
  // fascia trim along the front edge
  part(geo.box(4.2, 0.1, 0.05), toonMaterial(palette.wallShade), [-1.4, 2.46, 0.42]),
  // posts
  ...[-3.2, 0.4].map((x) =>
    part(geo.cyl(0.07, 0.08, 2.05, 10), toonMaterial(palette.metal), [x, 1.52, -1.15], { ink: 0.012 }),
  ),
  // warm light strips underneath
  ...[-2.4, -0.4].map((x) => part(geo.box(0.9, 0.05, 0.18), glowMaterial(palette.lampGlow, 1.2), [x, 2.46, -0.5])),

  // ---- catenary poles along the far side of the track (z=3.45), skipping
  // the bridge span (x 3..7); the overhead wire itself lives in Town.jsx
  // (one merged line draw for all wires) ----
  ...[-9, -7, -5.2, 9.5, 11.5, 13.5, 15.5].flatMap((x) => [
    part(geo.cyl(0.04, 0.06, 2.6, 8), toonMaterial(palette.woodDark), [x, 1.42, 3.45], { ink: 0.01 }),
    part(geo.box(0.05, 0.05, 0.9), toonMaterial(palette.woodDark), [x, 2.55, 3.0]),
  ]),

  // ---- level crossing on the right (x=8.2, on the extended track): road
  // across the rails, cream barrier arms, amber lights (no red) ----
  part(geo.box(2.2, 0.06, 26), toonMaterial(palette.concrete), [8.2, 0.03, 7]),
  part(geo.box(2.2, 0.04, 2.0), toonMaterial(palette.woodDark), [8.2, 0.14, 2.6]),
  ...[1.2, 4.0].flatMap((z) => [
    // post + amber light + barrier arm reaching across the road
    part(geo.cyl(0.05, 0.06, 1.0, 8), toonMaterial(palette.metal), [9.1, 0.5, z], { ink: 0.01 }),
    part(geo.sphere(0.07, 10, 10), glowMaterial(palette.windowGlow, 0.8), [9.1, 1.05, z]),
    part(geo.box(1.8, 0.06, 0.06), toonMaterial(palette.boardCream), [8.2, 0.85, z], { ink: 0.01 }),
    // opposite post with light only
    part(geo.cyl(0.05, 0.06, 1.0, 8), toonMaterial(palette.metal), [7.3, 0.5, z], { ink: 0.01 }),
    part(geo.sphere(0.07, 10, 10), glowMaterial(palette.windowGlow, 0.8), [7.3, 1.05, z]),
  ]),
]

// ---------------------------------------------------------------------------
// The six clickable section objects. Each stays a separate NAMED group
// (name = section id, wired up in phase 2c) and is merged internally per
// material. Positions/rotations are the group transforms from step A.
// ---------------------------------------------------------------------------

// Station name board: two posts, cream board, 月見台 big + Tsukimidai small.
const nameBoardParts = [
  ...[-0.8, 0.8].map((x) => part(geo.cyl(0.045, 0.05, 1.5, 8), toonMaterial(palette.door), [x, 0.75, 0])),
  // dark frame behind the cream board
  part(geo.box(1.85, 0.9, 0.05), toonMaterial(palette.woodDark), [0, 1.12, -0.03]),
  // cap rail: deep enough for the girl's palms (top y = 2.125 in world space)
  part(geo.box(1.95, 0.065, 0.16), toonMaterial(palette.woodDark), [0, 1.5925, -0.01]),
  // cream board
  part(geo.roundedBox(1.75, 0.8, 0.07, 0.03, 3), toonMaterial(palette.boardCream), [0, 1.12, 0], { ink: 0.012 }),
]

// Wooden shelter with a bench inside.
const shelterParts = [
  // back wall
  part(geo.box(2.1, 1.45, 0.08), toonMaterial(palette.wood), [0, 0.725, -0.53], { ink: 0.015 }),
  // side walls
  ...[-1.01, 1.01].map((x) => part(geo.box(0.08, 1.45, 1.15), toonMaterial(palette.wood), [x, 0.725, 0], { ink: 0.015 })),
  // roof
  part(geo.roundedBox(2.3, 0.1, 1.35, 0.03, 3), toonMaterial(palette.roof), [0, 1.5, 0], { ink: 0.015 }),
  // posters on the back wall
  part(
    geo.plane(0.5, 0.35),
    toonMaterial(palette.boardCream, { emissive: palette.boardCream, emissiveIntensity: 0.1 }),
    [-0.45, 1.0, -0.48],
  ),
  part(
    geo.plane(0.45, 0.55),
    toonMaterial(palette.windowGlow, { emissive: palette.windowGlow, emissiveIntensity: 0.25 }),
    [0.35, 0.95, -0.48],
  ),
  // bench
  part(geo.box(1.5, 0.07, 0.4), toonMaterial(palette.wood), [0, 0.45, -0.2], { ink: 0.01 }),
  part(geo.box(1.5, 0.35, 0.06), toonMaterial(palette.wood), [0, 0.72, -0.38], { rot: [-0.15, 0, 0] }),
  ...[-0.65, 0.65].map((x) => part(geo.box(0.07, 0.42, 0.36), toonMaterial(palette.metal), [x, 0.21, -0.2])),
]

// Timetable board on a post, with amber row strips.
const timetableParts = (() => {
  const rows = [
    [1.68, 0.72],
    [1.56, 0.55],
    [1.44, 0.66],
    [1.32, 0.48],
  ]
  return [
    part(geo.cyl(0.05, 0.06, 1.0, 8), toonMaterial(palette.door), [0, 0.5, 0]),
    part(geo.roundedBox(0.95, 0.75, 0.06, 0.02, 3), toonMaterial(palette.groundEdge), [0, 1.05, 0], { ink: 0.012 }),
    // header strip
    part(
      geo.box(0.8, 0.09, 0.02),
      toonMaterial(palette.boardCream, { emissive: palette.boardCream, emissiveIntensity: 0.12 }),
      [0, 1.33, 0.035],
    ),
    // amber timetable rows, left-aligned
    ...rows.map(([y, w]) =>
      part(geo.box(w, 0.045, 0.02), glowMaterial(palette.windowGlow, 0.8), [-0.42 + w / 2, y - 0.5, 0.035]),
    ),
  ]
})()

// Payphone box (muted teal, NOT red) with a lit panel.
const payphoneParts = [
  part(geo.roundedBox(0.62, 1.25, 0.5, 0.05, 3), toonMaterial(palette.phone), [0, 0.625, 0], { ink: 0.015 }),
  // top cap
  part(geo.box(0.66, 0.06, 0.54), toonMaterial(palette.wallShade), [0, 1.28, 0]),
  // lit panel
  part(geo.box(0.4, 0.45, 0.02), glowMaterial(palette.lampGlow, 0.55), [0, 0.95, 0.26]),
  // handset
  part(geo.box(0.07, 0.3, 0.06), toonMaterial(palette.door), [0.36, 0.7, 0.27]),
  // coin slot trim
  part(geo.box(0.12, 0.2, 0.02), toonMaterial(palette.wallShade), [-0.18, 0.62, 0.26]),
]

// Vending machine with lit panels.
const vendingParts = (() => {
  const cols = [-0.24, -0.08, 0.08, 0.24]
  const rowsY = [1.42, 1.67, 1.92]
  const slotColors = [palette.windowGlow, palette.lampGlow, palette.boardCream]
  return [
    part(geo.roundedBox(0.85, 1.7, 0.65, 0.05, 3), toonMaterial(palette.wall), [0, 0.85, 0], { ink: 0.015 }),
    // dark backing panel: only the product slots and top sign glow,
    // so Bloom keeps them as distinct shelves instead of one block
    part(geo.box(0.7, 1.1, 0.03), toonMaterial(palette.door), [0, 1.05, 0.335]),
    // shelf dividers between the lit slot rows
    ...[1.045, 1.295].map((y) => part(geo.box(0.66, 0.03, 0.02), toonMaterial(palette.metal), [0, y, 0.352])),
    // product slots
    ...rowsY.flatMap((y, r) =>
      cols.map((x, c) =>
        part(geo.box(0.12, 0.16, 0.02), glowMaterial(slotColors[(r + c) % 3], 0.9), [x, y - 0.5, 0.355]),
      ),
    ),
    // top sign strip
    // z 0.345 (not 0.335): its front face must sit in front of the backing
    // panel's (both were at z 0.35 where they overlap -> z-fighting flicker)
    part(geo.box(0.75, 0.14, 0.03), glowMaterial(palette.windowGlow, 0.8), [0, 1.55, 0.345]),
    // dispenser slot
    part(geo.box(0.5, 0.18, 0.03), toonMaterial(palette.door), [0, 0.32, 0.335]),
  ]
})()

// One lamp post with a warm lantern head. The head sits below the canopy
// roof line so its light pools on the platform, not on rooftops.
// `dir` is the side the arm points to (1 = right, -1 = left).
const lampPost = ([x, y, z], dir) => [
  // base
  part(geo.cyl(0.11, 0.13, 0.12, 10), toonMaterial(palette.wallShade), [x, y + 0.06, z]),
  // pole
  part(geo.cyl(0.045, 0.06, 1.9, 10), toonMaterial(palette.metal), [x, y + 1.01, z], { ink: 0.01 }),
  // arm
  part(geo.box(0.5, 0.05, 0.05), toonMaterial(palette.metal), [x + 0.22 * dir, y + 1.94, z]),
  // lantern head
  part(geo.sphere(0.11, 12, 12), glowMaterial(palette.lampGlow, 1.5), [x + 0.42 * dir, y + 1.82, z]),
  part(geo.cone(0.15, 0.1, 10), toonMaterial(palette.roof), [x + 0.42 * dir, y + 1.96, z]),
]
const lampPostParts = lampPost([0, 0, 0], 1)
// its twin at the right end of the platform, past the sign: scenery only,
// its real light is in Scenery.jsx
stationStaticParts.push(...lampPost([2.8, 0.5, 1.05], 1))

export default function Station() {
  return (
    <group>
      <Batched name="about" position={[1.5, 0.5, 0.75]} parts={nameBoardParts}>
        <Text
          font={NAME_FONT}
          fontSize={0.36}
          color={palette.ink}
          anchorX="center"
          anchorY="middle"
          position={[0, 1.24, 0.045]}
        >
          月見台
        </Text>
        <Text
          font={NAME_FONT}
          fontSize={0.14}
          color={palette.ink}
          anchorX="center"
          anchorY="middle"
          position={[0, 0.93, 0.045]}
        >
          Tsukimidai
        </Text>
      </Batched>
      <Batched name="projects" position={[-1.3, 0.5, -0.55]} parts={shelterParts} />
      <Batched name="education" position={[-5.6, 0.5, 0.85]} rotation={[0, 0.12, 0]} parts={timetableParts} />
      <Batched name="contact" position={[-6.9, 0.5, 0.55]} rotation={[0, 0.2, 0]} parts={payphoneParts} />
      <Batched name="github" position={[2.5, 0.5, -0.85]} rotation={[0, -0.15, 0]} parts={vendingParts} />
      <Batched name="skills" position={[-4.8, 0.5, 1.05]} parts={lampPostParts}>
        {/* the second real light in the scene */}
        <pointLight position={[0.42, 1.76, 0]} color={palette.lampLight} intensity={7} distance={6} decay={2} />
      </Batched>
    </group>
  )
}
