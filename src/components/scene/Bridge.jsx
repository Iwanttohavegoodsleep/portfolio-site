import { palette } from '../../theme'
import { toonMaterial } from './toon.jsx'
import { geo, part } from './batch.jsx'

// Steel truss railway bridge where the platform/tracks end, spanning the
// river (river channel is x 3.5..6.5; bridge deck x 3.0..7.0).
// Open X truss sides, tracks continue on the deck. Fully static: merged
// into the scene-wide static batch in Scenery.jsx.
export const bridgeStaticParts = (() => {
  const x0 = 3.0
  const x1 = 7.0
  const cx = (x0 + x1) / 2
  const len = x1 - x0
  const deckTop = 0.12
  const trussZ = [1.72, 3.48] // just outside the deck edges (deck z 1.65..3.55)
  const chordY = [0.2, 1.5] // bottom + top chord heights
  const panels = 4
  const panelW = len / panels
  const metal = toonMaterial(palette.metal)
  const parts = []

  // deck
  parts.push(
    part(geo.roundedBox(len, 0.17, 1.9, 0.03, 3), toonMaterial(palette.wallShade), [cx, deckTop - 0.085, 2.6], {
      ink: 0.015,
    }),
  )
  // underside girder
  parts.push(part(geo.box(len, 0.3, 1.5), metal, [cx, -0.12, 2.6]))
  // piers standing in the water
  for (const x of [4.15, 5.85]) {
    parts.push(part(geo.box(0.45, 0.5, 1.3), toonMaterial(palette.concrete), [x, -0.18, 2.6], { ink: 0.012 }))
  }

  // sleepers + rails continuing on the deck
  for (let i = 0; i < 7; i++) {
    parts.push(part(geo.box(0.26, 0.07, 1.6), toonMaterial(palette.woodDark), [x0 + 0.3 + i * 0.6, deckTop + 0.035, 2.6]))
  }
  for (const z of [2.15, 3.05]) {
    parts.push(part(geo.box(len, 0.09, 0.07), metal, [cx, deckTop + 0.1, z]))
  }

  // truss sides: bottom/top chords, verticals, X diagonals
  const midY = (chordY[0] + chordY[1]) / 2
  const dy = chordY[1] - chordY[0]
  const diagLen = Math.hypot(panelW, dy)
  const angle = Math.atan2(dy, panelW)
  for (const z of trussZ) {
    for (const y of chordY) {
      parts.push(part(geo.box(len + 0.1, 0.08, 0.07), metal, [cx, y, z], { ink: 0.01 }))
    }
    for (let i = 0; i <= panels; i++) {
      parts.push(part(geo.box(0.07, dy, 0.06), metal, [x0 + i * panelW, midY, z]))
    }
    for (let i = 0; i < panels; i++) {
      const xa = x0 + i * panelW
      const midX = xa + panelW / 2
      parts.push(part(geo.box(diagLen, 0.055, 0.05), metal, [midX, midY, z], { rot: [0, 0, angle] }))
      parts.push(part(geo.box(diagLen, 0.055, 0.05), metal, [midX, midY, z], { rot: [0, 0, -angle] }))
    }
  }

  // tracks continue onto the right bank and off into the fog (step C: the
  // line no longer ends mid-air; the level crossing sits at x=10.5)
  parts.push(part(geo.box(15, 0.12, 1.9), toonMaterial(palette.ballast), [14.5, 0.06, 2.6]))
  for (const z of [2.15, 3.05]) {
    parts.push(part(geo.box(15, 0.09, 0.07), metal, [14.5, 0.22, z]))
  }
  for (let x = 7.3; x <= 21.5; x += 0.6) {
    parts.push(part(geo.box(0.26, 0.07, 1.6), toonMaterial(palette.woodDark), [x, 0.155, 2.6]))
  }

  return parts
})()
