import { palette } from '../../theme'
import { toonMaterial, glowMaterial } from './toon.jsx'
import { geo, part } from './batch.jsx'

// The old wooden station house behind the platform: tiled roof whose eaves reach
// over the platform, plaster and dark timber, lit lattice windows, a small front
// gable with a clock. Scenery only; merged into the static batch (Scenery.jsx).
const T = toonMaterial
const TIMBER = '#262a3c'
const PLASTER = '#5b5c74'
const X = -3.3 // centre
const W = 4.2
const Z = -1.75 // front wall
const D = 1.2
const EAVE = 2.45
const TILT = 0.52
const DX = -3.95 // door

// a tiled slope: `y`,`z` = ridge line, falling towards side * z
const slope = (x, w, y, z, len, side, tilt = TILT) => {
  const c = Math.cos(tilt)
  const s = Math.sin(tilt)
  const at = (along, up) => [y - s * along + c * up, z + side * (c * along + s * up)]
  const ribs = Math.round(w / 0.2)
  return [
    part(geo.box(w, 0.08, len), T(palette.roof), [x, ...at(len / 2, 0)], { rot: [side * tilt, 0, 0], ink: 0.015 }),
    ...Array.from({ length: ribs + 1 }, (_, i) =>
      part(geo.box(0.05, 0.04, len), T(palette.wallShade), [x - w / 2 + 0.03 + (i * (w - 0.06)) / ribs, ...at(len / 2, 0.055)], { rot: [side * tilt, 0, 0] }),
    ),
  ]
}
const RIDGE_Z = Z - D / 2
const RIDGE_Y = EAVE + Math.tan(TILT) * (D / 2) + 0.1

// lattice window: warm paper light behind dark bars
const lattice = (x, y, w, h, bars) => [
  part(geo.box(w + 0.1, h + 0.1, 0.04), T(TIMBER), [x, y, Z + 0.02]),
  part(geo.plane(w, h), glowMaterial('#e0a552', 0.35), [x, y, Z + 0.045]),
  ...Array.from({ length: bars }, (_, i) => part(geo.box(0.022, h, 0.02), T(TIMBER), [x - w / 2 + ((i + 1) * w) / (bars + 1), y, Z + 0.055])),
  part(geo.box(w, 0.025, 0.02), T(TIMBER), [x, y + h * 0.2, Z + 0.055]),
]
export const stationHouseParts = [
  part(geo.box(W, EAVE, D), T(PLASTER), [X, EAVE / 2, RIDGE_Z], { ink: 0.015 }),
  // plaster ends up to the ridge
  part(geo.prism([[-D / 2, 0], [D / 2, 0], [0, RIDGE_Y - EAVE - 0.06]], W), T(PLASTER), [X, EAVE, RIDGE_Z], { rot: [0, Math.PI / 2, 0] }),
  // dark boards below, timber posts and beam
  part(geo.box(W + 0.03, 0.75, 0.05), T('#393547'), [X, 0.5 + 0.375, Z + 0.01]),
  ...[-2.1, -1.25, -0.05, 0.75, 1.45, 2.1].map((x) => part(geo.box(0.09, EAVE - 0.5, 0.07), T(TIMBER), [X + x, (EAVE + 0.5) / 2, Z + 0.03])),
  part(geo.box(W, 0.09, 0.07), T(TIMBER), [X, 2.25, Z + 0.03]),
  // windows and the sliding doors
  ...lattice(-4.98, 1.68, 0.62, 0.7, 5),
  ...lattice(-2.98, 1.68, 0.56, 0.7, 5),
  ...lattice(-2.2, 1.68, 0.5, 0.7, 4),
  ...lattice(-1.52, 1.68, 0.46, 0.7, 4),
  ...lattice(DX - 0.27, 1.27, 0.46, 1.4, 4),
  ...lattice(DX + 0.27, 1.27, 0.46, 1.4, 4),
  // main roof
  ...slope(X, W + 0.7, RIDGE_Y, RIDGE_Z, 1.32, 1),
  ...slope(X, W + 0.7, RIDGE_Y, RIDGE_Z, 1.0, -1),
  part(geo.box(W + 0.78, 0.13, 0.17), T(palette.wallShade), [X, RIDGE_Y + 0.07, RIDGE_Z], { ink: 0.015 }),
  // small front gable over the door, with the clock
  part(geo.prism([[-0.72, 0], [0.72, 0], [0, 0.56]], 0.9), T(PLASTER), [DX, 2.5, Z - 0.02], { ink: 0.015 }),
  ...[1, -1].map((s) => part(geo.box(0.98, 0.08, 1.12), T(palette.roof), [DX + s * 0.4, 2.8, Z + 0.03], { rot: [0, 0, -s * 0.66], ink: 0.015 })),
  part(geo.box(0.13, 0.12, 1.18), T(palette.wallShade), [DX, 3.12, Z + 0.03], { ink: 0.01 }),
  part(geo.cyl(0.17, 0.17, 0.05, 20), T(TIMBER), [DX, 2.72, Z + 0.45], { rot: [Math.PI / 2, 0, 0] }),
  part(geo.circle(0.14, 20), glowMaterial('#f0dcae', 0.35), [DX, 2.72, Z + 0.48]),
  // 11:58, as the intro caption says
  part(geo.box(0.014, 0.11, 0.01), T(palette.ink), [DX - 0.0115, 2.774, Z + 0.49], { rot: [0, 0, 0.21] }),
  part(geo.box(0.02, 0.07, 0.01), T(palette.ink), [DX, 2.755, Z + 0.49], { rot: [0, 0, 0.017] }),
]

// one pale blossom tree at the quiet left end
const BX = -9.6
const BZ = -1.7
export const blossomParts = [
  part(geo.cyl(0.09, 0.16, 1.5, 7), T(TIMBER), [BX, 0.75, BZ], { rot: [0, 0, -0.1], ink: 0.012 }),
  part(geo.cyl(0.04, 0.08, 1.1, 6), T(TIMBER), [BX + 0.42, 1.75, BZ], { rot: [0, 0, -0.8] }),
  part(geo.cyl(0.04, 0.08, 1.0, 6), T(TIMBER), [BX - 0.3, 1.8, BZ], { rot: [0, 0, 0.7] }),
  ...[
    [0, 2.55, 0, 0.72, 0], [0.75, 2.25, 0.1, 0.55, 1], [-0.7, 2.3, 0, 0.55, 0], [0.35, 2.95, -0.1, 0.45, 1],
    [-0.35, 2.9, 0.1, 0.42, 1], [1.15, 1.9, 0.15, 0.34, 0], [-1.1, 1.95, 0.1, 0.34, 1], [0.1, 2.2, 0.45, 0.42, 1],
  ].map(([x, y, z, r, k]) => part(geo.ico(r, 1), T(k ? '#aeabcf' : '#918fb8'), [BX + x, y, BZ + z], { scale: [1, 0.78, 1] })),
]
