import { palette } from '../../theme'
import content from '../../content.json'
import { toonMaterial, glowMaterial } from './toon.jsx'
import { geo, part, Batched } from './batch.jsx'
import { CommitBoard, NameSign, PillarPlate, EdgeTiles } from './signs.jsx'
import Hotspot from './Hotspot'

// ---------------------------------------------------------------------------
// Static scenery (platform + canopy): merged into the scene-wide static
// batch in Scenery.jsx. Everything here never moves and is never clicked.
// ---------------------------------------------------------------------------
export const stationStaticParts = [
  // platform slab: x -7.5..3.0, z -1.5..1.5, top at y=0.5
  part(geo.roundedBox(10.5, 0.5, 3, 0.05, 3), toonMaterial(palette.wall), [-2.25, 0.25, 0], { ink: 0.02 }),
  // darker front face trim
  part(geo.box(10.5, 0.42, 0.04), toonMaterial(palette.wallShade), [-2.25, 0.25, 1.51]),
  // white line at the very edge; the yellow warning tiles are EdgeTiles below
  part(geo.box(10.4, 0.012, 0.07), toonMaterial('#8d90a8'), [-2.25, 0.503, 1.4]),
  // track ballast: x -9.2..3.0 (meets the bridge deck), z 1.65..3.55
  part(geo.box(12.2, 0.12, 1.9), toonMaterial(palette.ballast), [-3.1, 0.06, 2.6]),
  // sleepers
  ...Array.from({ length: 20 }, (_, i) =>
    part(geo.box(0.26, 0.07, 1.6), toonMaterial(palette.woodDark), [-9.0 + i * 0.6, 0.155, 2.6]),
  ),
  // rails
  ...[2.15, 3.05].map((z) => part(geo.box(12.2, 0.09, 0.07), toonMaterial(palette.metal), [-3.1, 0.22, z])),
  // ---- catenary poles along the far side of the track (z=3.45), skipping
  // the bridge span (x 3..7); the overhead wire itself lives in Town.jsx
  // (one merged line draw for all wires) ----
  ...[-9, -5.2, 9.5, 11.5, 13.5, 15.5].flatMap((x) => [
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
// The seven clickable section objects. Each stays a separate NAMED group
// (name = section id) and is merged internally per material. Positions/
// rotations are the group transforms from step A. Each group also carries a
// Hotspot: invisible hit box(es) + hover glow + name label + touch marker.
// Hit boxes hug the visible surfaces and stay clear of the girl's body at
// every spawn spot (see Hotspot.jsx), so her own clicks always win.
// ---------------------------------------------------------------------------

// Station name board: two posts, cream board, 月見台 big + Tsukimidai small.
const nameBoardParts = [
  ...[-0.8, 0.8].map((x) => part(geo.cyl(0.045, 0.05, 1.5, 8), toonMaterial(palette.door), [x, 0.75, -0.06])),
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
  // tiled gable roof: two slopes, tile ribs, ridge, and triangular wall ends
  ...[1, -1].flatMap((side) => {
    const tilt = 0.5
    const at = (along, up) => [Math.sin(tilt) * up + 1.94 - Math.sin(tilt) * along, side * (Math.cos(tilt) * along + Math.sin(tilt) * up)]
    return [
      part(geo.box(2.5, 0.07, 0.94), toonMaterial(palette.roof), [0, ...at(0.45, 0)], { rot: [side * tilt, 0, 0], ink: 0.015 }),
      ...Array.from({ length: 13 }, (_, i) =>
        part(geo.box(0.05, 0.035, 0.94), toonMaterial(palette.wallShade), [-1.2 + i * 0.2, ...at(0.45, 0.045)], { rot: [side * tilt, 0, 0] }),
      ),
    ]
  }),
  part(geo.box(2.56, 0.1, 0.14), toonMaterial(palette.wallShade), [0, 1.99, 0], { ink: 0.015 }),
  // wall ends and back wall, cut to stay just under the slopes
  ...[-1.01, 1.01].map((x) =>
    part(geo.prism([[-0.57, 0], [0.57, 0], [0.57, 0.13], [0, 0.44], [-0.57, 0.13]], 0.08), toonMaterial(palette.wood), [x, 1.44, 0], { rot: [0, Math.PI / 2, 0] }),
  ),
  part(geo.box(2.0, 0.14, 0.08), toonMaterial(palette.wood), [0, 1.51, -0.52]),
  // two matching framed posters on the back wall: paper, lit only by the lamp
  ...[-0.45, 0.45].flatMap((x) => [
    part(geo.box(0.5, 0.42, 0.02), toonMaterial(palette.woodDark), [x, 1.06, -0.48]),
    part(geo.plane(0.44, 0.36), toonMaterial(x < 0 ? palette.water : palette.boardCream), [x, 1.06, -0.465]),
  ]),
  // poster 1, Hubas: satellite map squares
  ...Array.from({ length: 20 }, (_, i) =>
    part(geo.plane(0.07, 0.07), toonMaterial([palette.waterLight, palette.phone, palette.mist, palette.water, palette.accent][(i * 7 + (i >> 2)) % 5]), [
      -0.45 + ((i % 5) - 2) * 0.078, 1.18 - Math.floor(i / 5) * 0.078, -0.46,
    ]),
  ),
  // poster 2, Manga Shelf: book spines on two shelves
  ...Array.from({ length: 14 }, (_, i) =>
    part(geo.plane(0.042, 0.13), toonMaterial([palette.wood, palette.phone, palette.accent, palette.waterLight, palette.ink][(i * 3) % 5]), [
      0.45 + ((i % 7) - 3) * 0.054, i < 7 ? 1.15 : 0.98, -0.46,
    ]),
  ),
  // a pile of manga on the bench
  ...[palette.phone, palette.boardCream, palette.accent, palette.waterLight].map((c, i) =>
    part(geo.box(0.15, 0.035, 0.2), toonMaterial(c), [0.64, 0.383 + i * 0.036, -0.17], { rot: [0, i * 0.25 - 0.3, 0], ink: 0.01 }),
  ),
  // ceiling lamp: the visible source of the platform light in Scenery.jsx
  part(geo.cyl(0.012, 0.012, 0.1, 6), toonMaterial(palette.metal), [-0.1, 1.41, 0.3]),
  part(geo.sphere(0.06, 10, 10), glowMaterial(palette.lampGlow, 1.5), [-0.1, 1.33, 0.3]),
  // bench: seat 0.365 above the platform, so the girl's feet reach the floor
  part(geo.box(1.5, 0.07, 0.4), toonMaterial(palette.wood), [0, 0.33, -0.2], { ink: 0.01 }),
  part(geo.box(1.5, 0.35, 0.06), toonMaterial(palette.wood), [0, 0.6, -0.38], { rot: [-0.15, 0, 0] }),
  ...[-0.65, 0.65].map((x) => part(geo.box(0.07, 0.3, 0.36), toonMaterial(palette.metal), [x, 0.15, -0.2])),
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
    part(geo.cyl(0.05, 0.06, 1.0, 8), toonMaterial(palette.door), [0, 0.5, -0.06]),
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
const lampPostParts = lampPost([0, 0, 0], -1)
// Departure board on two wooden legs: the commit graph (GitHub). Bulbs under it
// are the visible source of the light in Scenery.jsx.
const BOARD_W = 2.7
const boardParts = [
  ...[-1.25, 1.25].map((x) => part(geo.box(0.09, 1.5, 0.09), toonMaterial(palette.woodDark), [x, 0.75, 0], { ink: 0.01 })),
  part(geo.box(BOARD_W, 0.7, 0.09), toonMaterial(palette.wood), [0, 1.78, 0], { ink: 0.015 }),
  // cap rail: same depth as the name board's, so the girl can sit on it (top y = 2.695 in world space)
  part(geo.box(BOARD_W + 0.1, 0.065, 0.16), toonMaterial(palette.woodDark), [0, 2.1625, 0.02]),
  ...[-0.65, 0.65].flatMap((x) => [
    part(geo.cyl(0.01, 0.01, 0.08, 6), toonMaterial(palette.metal), [x, 1.4, 0.05]),
    part(geo.sphere(0.045, 10, 10), glowMaterial(palette.lampGlow, 1.5), [x, 1.34, 0.05]),
  ]),
]

// Wooden lockers: one door per skill group.
const lockerParts = [
  part(geo.box(1.2, 1.1, 0.4), toonMaterial(palette.woodDark), [0, 0.55, 0], { ink: 0.015 }),
  ...Array.from({ length: 6 }, (_, i) => [((i % 3) - 1) * 0.38, i < 3 ? 0.81 : 0.29]).flatMap(([x, y]) => [
    part(geo.box(0.34, 0.47, 0.02), toonMaterial(palette.wood), [x, y, 0.205], { ink: 0.01 }),
    part(geo.box(0.18, 0.08, 0.02), toonMaterial(palette.boardCream), [x, y + 0.13, 0.212]),
    part(geo.box(0.03, 0.1, 0.03), toonMaterial(palette.accent), [x + 0.1, y - 0.06, 0.215]),
  ]),
]

// Stamp stand: one stamp per certificate.
const stampParts = [
  part(geo.box(0.55, 0.52, 0.35), toonMaterial(palette.wood), [0, 0.26, 0], { ink: 0.015 }),
  part(geo.box(0.62, 0.04, 0.42), toonMaterial(palette.woodDark), [0, 0.55, 0.02], { rot: [0.25, 0, 0], ink: 0.01 }),
  part(geo.box(0.32, 0.01, 0.24), toonMaterial(palette.boardCream), [-0.09, 0.578, 0.03], { rot: [0.25, 0, 0] }),
  part(geo.cyl(0.035, 0.045, 0.11, 10), toonMaterial(palette.accent), [0.2, 0.61, 0.02], { ink: 0.01 }),
  ...[-0.22, 0.22].map((x) => part(geo.box(0.03, 0.5, 0.03), toonMaterial(palette.woodDark), [x, 0.7, -0.17])),
  part(geo.box(0.52, 0.27, 0.03), toonMaterial(palette.boardCream), [0, 0.86, -0.15], { ink: 0.01 }),
  ...[-0.18, -0.06, 0.06, 0.18].map((x) => part(geo.torus(0.04, 0.009, 5, 14), toonMaterial(palette.accent), [x, 0.86, -0.13])),
]

export default function Station({ highlight, isTouch, onHover, onHoverOut, onLabel, onOpen }) {
  const hot = (id) => ({
    id,
    label: content.sections[id].name,
    highlighted: highlight === id,
    isTouch,
    onHover,
    onHoverOut,
    onLabel,
    onOpen,
  })
  return (
    <group>
      <Batched name="about" position={[-6.4, 0.5, -0.2]} parts={nameBoardParts}>
        <NameSign width={1.68} height={0.74} position={[0, 1.12, 0.037]} />
        <Hotspot
          {...hot('about')}
          parts={nameBoardParts}
          boxes={[{ center: [0, 0.775, 0], size: [2.0, 1.55, 0.22] }]}
          top={[0, 1.9, 0]}
          labelAt={[0, 1.6, 0]}
        />
      </Batched>
      <Batched name="projects" position={[-1.5, 0.5, -0.55]} parts={shelterParts}>
        {/* four boxes (roof, back wall, two side walls) so the bench
            interior where the girl sits stays outside every hit box */}
        <Hotspot
          {...hot('projects')}
          parts={shelterParts}
          boxes={[
            { center: [0, 1.75, 0], size: [2.6, 0.6, 1.7] },
            { center: [0, 0.725, -0.675], size: [2.6, 1.45, 0.35] },
            { center: [-1.1, 0.725, 0], size: [0.4, 1.45, 1.2] },
            { center: [1.1, 0.725, 0], size: [0.4, 1.45, 1.2] },
          ]}
          top={[0, 2.4, 0]}
          labelAt={[0, 2.08, 0]}
        />
      </Batched>
      <Batched name="education" position={[-3.3, 0.5, -0.3]} rotation={[0, 0.08, 0]} parts={timetableParts}>
        <Hotspot
          {...hot('education')}
          parts={timetableParts}
          boxes={[{ center: [0, 0.725, 0], size: [1.0, 1.45, 0.2] }]}
          top={[0, 1.8, 0]}
          labelAt={[0, 1.5, 0]}
        />
      </Batched>
      <Batched name="contact" position={[-5.05, 0.5, -0.15]} rotation={[0, 0.1, 0]} parts={payphoneParts}>
        <Hotspot
          {...hot('contact')}
          parts={payphoneParts}
          boxes={[{ center: [0.03, 0.665, 0.01], size: [0.78, 1.33, 0.62] }]}
          top={[0.03, 1.7, 0.01]}
          labelAt={[0.03, 1.68, 0.01]} // clear of the lamp
        />
      </Batched>
      <Batched name="github" position={[1.2, 0.5, -0.6]} parts={boardParts}>
        <CommitBoard width={2.58} height={0.6} position={[0, 1.78, 0.048]} />
        {/* top face stops just under the girl's seat on the cap rail; the
            lockers and stamp stand below open their own sections */}
        <Hotspot
          {...hot('github')}
          parts={boardParts}
          boxes={[{ center: [0, 1.665, 0], size: [2.8, 0.93, 0.3] }]}
          top={[0, 2.45, 0]}
          labelAt={[0.75, 2.2, 0]} // beside her seat, not over her
        />
      </Batched>
      <Batched name="skills" position={[0.55, 0.5, -0.5]} parts={lockerParts}>
        <Hotspot
          {...hot('skills')}
          parts={lockerParts}
          boxes={[{ center: [0, 0.56, 0.01], size: [1.24, 1.12, 0.46] }]}
          top={[0, 1.45, 0.01]}
          labelAt={[0, 1.14, 0.01]}
        />
      </Batched>
      <Batched name="certificates" position={[1.8, 0.5, -0.4]} rotation={[0, 0.12, 0]} parts={stampParts}>
        <Hotspot
          {...hot('certificates')}
          parts={stampParts}
          boxes={[{ center: [0, 0.5, 0.02], size: [0.66, 1.0, 0.46] }]}
          top={[0, 1.3, 0.02]}
          labelAt={[0, 1.0, 0.02]}
        />
      </Batched>
      <Batched position={[-4.05, 0.5, 0.75]} parts={lampPostParts}>
        {/* also lights the name board and her on it */}
        <pointLight position={[-0.45, 1.72, 0.1]} color={palette.platformLight} intensity={7} distance={6} decay={2} />
        <PillarPlate position={[0, 1.3, 0.056]} />
      </Batched>
      <PillarPlate position={[2.45, 1.45, -0.55]} />
      <EdgeTiles length={10.2} position={[-2.25, 0.504, 1.17]} />
    </group>
  )
}
