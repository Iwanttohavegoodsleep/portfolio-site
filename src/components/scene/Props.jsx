import * as THREE from 'three'
import { palette } from '../../theme'
import { toonMaterial } from './toon.jsx'
import { geo, part } from './batch.jsx'

// ---------------------------------------------------------------------------
// Phase 2a step B, part 2: small lived-in props. All built from simple
// primitives in the same toon + ink-outline style (no downloaded models —
// primitives merge into the existing shared-material groups, which keeps the
// draw-call budget; see the builder report). Everything here is static and
// merges into the scene-wide static batch in Scenery.jsx.
//
// Palette rule: only existing palette colours are used, so almost every prop
// merges into a draw call that already exists.
// ---------------------------------------------------------------------------

const M = {
  metal: toonMaterial(palette.metal),
  ink: toonMaterial(palette.ink),
  door: toonMaterial(palette.door),
  wallShade: toonMaterial(palette.wallShade),
  concrete: toonMaterial(palette.concrete),
  foliage: toonMaterial(palette.foliage),
  wood: toonMaterial(palette.wood),
  woodDark: toonMaterial(palette.woodDark),
  boardCream: toonMaterial(palette.boardCream),
}

const _v = new THREE.Vector3()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _one = new THREE.Vector3(1, 1, 1)

// part with a fully baked world matrix (for props with a group transform,
// e.g. the leaned bicycle)
function bakedPart(geometry, material, matrix, ink = 0) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
  g.applyMatrix4(matrix)
  return part(g, material, [0, 0, 0], { ink })
}

function localMatrix(pos, rot = [0, 0, 0]) {
  _e.set(rot[0], rot[1], rot[2])
  _q.setFromEuler(_e)
  return new THREE.Matrix4().compose(_v.set(pos[0], pos[1], pos[2]), _q, _one)
}

export const propParts = (() => {
  const parts = []

  // ---- bicycle leaning on the lamp post (platform top y = 0.5) ----
  // (the back-fence line is occluded by the platform from the default
  // camera, so the bike leans on the lamp post at the front edge instead)
  {
    const base = new THREE.Matrix4().makeTranslation(-4.97, 0.5, 0.98)
    base.multiply(new THREE.Matrix4().makeRotationX(0.18)) // lean toward +z, against the post
    const add = (geometry, material, pos, rot = [0, 0, 0], ink = 0) =>
      parts.push(bakedPart(geometry, material, new THREE.Matrix4().multiplyMatrices(base, localMatrix(pos, rot)), ink))
    // wheels (torus lies in the XY plane, rolling along x); near-black tires
    // need no outline (it would be invisible anyway)
    add(geo.torus(0.16, 0.022, 6, 14), M.ink, [-0.27, 0.16, 0])
    add(geo.torus(0.16, 0.022, 6, 14), M.ink, [0.27, 0.16, 0])
    // frame tubes between local XY points
    const tube = (x1, y1, x2, y2, r, material, ink = 0) => {
      const dx = x2 - x1
      const dy = y2 - y1
      add(
        geo.cyl(r, r, Math.hypot(dx, dy), 6),
        material,
        [(x1 + x2) / 2, (y1 + y2) / 2, 0],
        [0, 0, Math.atan2(-dx, dy)],
        ink,
      )
    }
    tube(-0.27, 0.16, 0, 0.17, 0.012, M.metal) // chainstay
    tube(0, 0.17, -0.1, 0.44, 0.012, M.metal) // seat tube
    tube(-0.1, 0.44, 0.19, 0.43, 0.012, M.metal) // top tube
    tube(0, 0.17, 0.19, 0.43, 0.012, M.metal) // down tube
    tube(0.19, 0.43, 0.27, 0.16, 0.012, M.metal) // fork
    tube(-0.1, 0.44, -0.12, 0.47, 0.012, M.metal) // seat post
    tube(0.19, 0.43, 0.22, 0.5, 0.012, M.metal) // stem
    add(geo.box(0.14, 0.03, 0.05), M.door, [-0.12, 0.49, 0]) // seat
    add(geo.box(0.03, 0.03, 0.17), M.metal, [0.22, 0.51, 0]) // handlebar
  }

  // ---- potted plants on the platform ----
  // outline 0.015 reuses the existing wallShade|.015 group (bridge deck)
  const pot = (x, z, s = 1) => {
    parts.push(part(geo.cyl(0.075 * s, 0.06 * s, 0.13 * s, 10), M.wallShade, [x, 0.5 + 0.065 * s, z], { ink: 0.015 }))
    parts.push(part(geo.cyl(0.08 * s, 0.075 * s, 0.03 * s, 10), M.concrete, [x, 0.5 + 0.13 * s, z]))
    for (const [ox, oy, oz, r] of [
      [0, 0.2, 0, 0.065],
      [-0.045, 0.16, 0.02, 0.045],
      [0.04, 0.17, -0.025, 0.04],
    ]) {
      parts.push(part(geo.ico(r * s, 0), M.foliage, [x + ox * s, 0.5 + oy * s, z + oz * s], { scale: [1, 0.8, 1] }))
    }
  }
  pot(-7.05, 1.15)
  pot(-0.02, 1.2, 0.9)
  pot(-2.6, 1.15, 0.85)

  // ---- trash / recycling bin pair next to the vending machine ----
  const bin = (x, z, bodyMat) => {
    parts.push(part(geo.box(0.2, 0.26, 0.2), bodyMat, [x, 0.63, z], { ink: 0.015 }))
    parts.push(part(geo.box(0.22, 0.03, 0.22), M.metal, [x, 0.775, z], { ink: 0.01 }))
    parts.push(part(geo.box(0.1, 0.03, 0.02), M.ink, [x, 0.74, z + 0.1]))
  }
  bin(1.62, -0.32, M.wallShade)
  bin(1.88, -0.32, M.concrete)

  // ---- small blank notice board at the shelter's front-right corner,
  // angled toward the default camera ----
  {
    const base = new THREE.Matrix4().makeTranslation(-0.1, 0.5, 0.15)
    base.multiply(new THREE.Matrix4().makeRotationY(0.44))
    const add = (geometry, material, pos, rot = [0, 0, 0], ink = 0) =>
      parts.push(bakedPart(geometry, material, new THREE.Matrix4().multiplyMatrices(base, localMatrix(pos, rot)), ink))
    for (const lx of [-0.19, 0.19]) {
      add(geo.cyl(0.018, 0.02, 0.6, 6), M.woodDark, [lx, 0.3, 0], [0, 0, 0], 0.012)
    }
    add(geo.box(0.46, 0.3, 0.03), M.wood, [0, 0.47, 0], [0, 0, 0], 0.01)
    // blank paper shapes (no readable text); thin boxes so the ink outline
    // has volume (a plane's outline hull would z-fight)
    add(geo.box(0.13, 0.17, 0.004), M.boardCream, [-0.1, 0.48, 0.017], [0, 0, 0], 0.012)
    add(geo.box(0.11, 0.14, 0.004), M.boardCream, [0.09, 0.45, 0.017], [0, 0, 0.06], 0.012)
  }

  // ---- a couple of cardboard boxes (cool-toned, no brown) ----
  parts.push(part(geo.box(0.22, 0.2, 0.22), M.wood, [1.28, 0.6, -0.18], { rot: [0, 0.3, 0], ink: 0.01 }))
  parts.push(part(geo.box(0.17, 0.15, 0.17), M.wood, [1.31, 0.775, -0.15], { rot: [0, -0.2, 0], ink: 0.01 }))

  // ---- sleeping cat: pulled out of the static batch into Cat.jsx
  // (phase 2b: it breathes, flicks its tail/ears and lifts its head) ----

  // ---- reeds / tall grass clumps at the water's edge ----
  // (placed on the stretch of river in FRONT of the bridge — the water
  // behind the bridge is occluded by the truss from the default camera)
  const reedClump = (x, y, z, seed) => {
    for (let i = 0; i < 5; i++) {
      const h = 0.26 + ((seed + i * 7) % 5) * 0.045
      const ox = (((seed + i * 13) % 5) - 2) * 0.035
      const oz = (((seed + i * 29) % 5) - 2) * 0.035
      const lean = (((seed + i * 17) % 5) - 2) * 0.06
      parts.push(part(geo.cone(0.013, h, 4), M.foliage, [x + ox, y + h / 2, z + oz], { rot: [lean, 0, lean * 0.7] }))
    }
  }
  reedClump(3.62, -0.08, 4.2, 3)
  reedClump(3.7, -0.12, 4.7, 8)
  reedClump(3.66, -0.1, 5.2, 5)
  reedClump(6.38, -0.08, 4.3, 11)
  reedClump(6.3, -0.12, 5.0, 6)
  reedClump(6.42, -0.06, 5.6, 9)

  // ---- stepping stones half-submerged at the left bank ----
  for (const [x, y, z, s, rot] of [
    [4.15, -0.2, 3.7, 1.0, 0.4],
    [4.45, -0.21, 4.0, 0.8, 1.1],
    [4.25, -0.2, 4.3, 0.9, 2.0],
  ]) {
    parts.push(part(geo.ico(1, 0), M.concrete, [x, y, z], { scale: [0.16 * s, 0.05, 0.13 * s], rot: [0, rot, 0] }))
  }

  return parts
})()
