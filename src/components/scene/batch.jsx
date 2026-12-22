import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toCreasedNormals } from 'three-stdlib'
import { Ink, gradientMap } from './toon.jsx'

// ---------------------------------------------------------------------------
// Static-geometry batching (phase 2a step B): draw calls 513 -> <= 150.
//
// Scene files describe their static scenery as arrays of `part()`s (geometry
// + shared material + transform + optional ink outline). `batchParts` merges
// every part that shares a material (and outline thickness) into ONE mesh,
// so hundreds of small meshes collapse into a few dozen draw calls with an
// identical look. Moving things (clouds, mist, shimmer, petals) and the six
// clickable section groups stay separate.
// ---------------------------------------------------------------------------

// Geometry helpers — same shapes the JSX geometries produced.
export const geo = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  roundedBox: (w, h, d, radius = 0.05, smoothness = 4) => roundedBoxGeometry(w, h, d, radius, smoothness),
  cyl: (rTop, rBottom, h, seg = 8) => new THREE.CylinderGeometry(rTop, rBottom, h, seg),
  cone: (r, h, seg = 4) => new THREE.ConeGeometry(r, h, seg),
  sphere: (r, w = 12, h = 12) => new THREE.SphereGeometry(r, w, h),
  plane: (w, h) => new THREE.PlaneGeometry(w, h),
  ico: (r, detail = 0) => new THREE.IcosahedronGeometry(r, detail),
  circle: (r, seg = 20) => new THREE.CircleGeometry(r, seg),
  // a flat outline ([x, y] points) pushed `d` deep along z, centred on z = 0
  prism: (points, d) =>
    new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2),
  torus: (r, tube, radialSeg = 8, tubularSeg = 16) => new THREE.TorusGeometry(r, tube, radialSeg, tubularSeg),
}

// Exact replica of the geometry drei's <RoundedBox> builds (ExtrudeGeometry
// of a rounded-rect shape + bevel, centered, creased normals), so merged
// rounded boxes look identical to the JSX originals. Tagged so batchParts
// can replicate the original normal state (see below).
function roundedBoxGeometry(width, height, depth, radius0 = 0.05, smoothness = 4) {
  const eps = 0.00001
  const radius = radius0 - eps
  const shape = new THREE.Shape()
  shape.absarc(eps, eps, eps, -Math.PI / 2, -Math.PI, true)
  shape.absarc(eps, height - radius * 2, eps, Math.PI, Math.PI / 2, true)
  shape.absarc(width - radius * 2, height - radius * 2, eps, Math.PI / 2, 0, true)
  shape.absarc(width - radius * 2, eps, eps, 0, -Math.PI / 2, true)
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - radius * 2,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 1,
    bevelSize: radius - eps,
    bevelThickness: radius,
    curveSegments: smoothness,
  })
  g.center()
  toCreasedNormals(g, 0.4)
  g.userData.roundedBox = true
  return g
}

// One static part. `ink` = outline thickness in px (0 = no outline), matching
// the <Ink thickness> the JSX original had. Outline thickness is screen-space
// in drei's Outlines, so merging does not change it.
//
// Step C: ink values are quantized to three tiers (0.01 / 0.015 / 0.02) so
// parts that shared a material but differed only in outline thickness merge
// into ONE draw call. The visual difference is sub-pixel at scene scale.
const INK_TIERS = [0.01, 0.015, 0.02]
function quantizeInk(ink) {
  if (!ink) return 0
  let best = INK_TIERS[0]
  for (const t of INK_TIERS) if (Math.abs(t - ink) < Math.abs(best - ink)) best = t
  return best
}

export function part(geometry, material, pos = [0, 0, 0], { rot = [0, 0, 0], scale = [1, 1, 1], ink = 0 } = {}) {
  return { geometry, material, pos, rot, scale, ink: quantizeInk(ink) }
}

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()

// Merge parts into one mesh per (material, outline thickness) group.
// Returns [{ geometry, material, ink, position }]; `position` is the merged
// geometry's bounding-box centre (geometry is re-centred on it) so transparent
// groups keep a sensible depth-sort position.
//
// Normal-state replication (important for an identical look): in the JSX
// original, drei <Outlines> ran toCreasedNormals(parent.geometry, PI) on every
// inked mesh. That function MUTATES non-indexed geometries in place, so inked
// RoundedBoxes (ExtrudeGeometry = non-indexed) rendered with PI-creased base
// normals, while indexed geometries (boxes, cylinders, ...) kept their flat
// face normals (the crease was applied to a copy for the outline hull only).
// We bake that in per part, then RE-INDEX each merged geometry (mergeVertices)
// so the <Ink> below always creases a copy and never touches base normals.
//
// Plain painted parts (toon material with only a colour) all share ONE material:
// the colour is baked into the vertices, so a new colour costs no extra draw call.
const paintedMaterial = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap })
const isPlain = (m) =>
  m.isMeshToonMaterial && !m.map && !m.flatShading && !m.transparent && m.side === THREE.FrontSide && m.emissive.getHex() === 0
function bakeColor(g, c) {
  const a = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i)
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
}

export function batchParts(parts) {
  const groups = new Map()
  for (const p of parts) {
    const plain = isPlain(p.material)
    const material = plain ? paintedMaterial : p.material
    const key = `${material.uuid}|${p.ink}`
    let g = groups.get(key)
    if (!g) {
      g = { material, ink: p.ink, geometries: [] }
      groups.set(key, g)
    }
    const g2 = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone()
    if (p.ink && p.geometry.userData.roundedBox) toCreasedNormals(g2, Math.PI)
    _e.set(p.rot[0], p.rot[1], p.rot[2])
    _q.setFromEuler(_e)
    _m.compose(_p.set(p.pos[0], p.pos[1], p.pos[2]), _q, _s.set(p.scale[0], p.scale[1], p.scale[2]))
    g2.applyMatrix4(_m)
    if (plain) bakeColor(g2, p.material.color)
    g.geometries.push(g2)
  }
  const out = []
  for (const g of groups.values()) {
    const merged = g.geometries.length === 1 ? g.geometries[0] : mergeGeometries(g.geometries, false)
    if (!merged) throw new Error(`batchParts: merge failed for material ${g.material.uuid}`)
    const indexed = mergeVertices(merged)
    indexed.computeBoundingBox()
    const center = indexed.boundingBox.getCenter(new THREE.Vector3())
    indexed.translate(-center.x, -center.y, -center.z)
    out.push({ geometry: indexed, material: g.material, ink: g.ink, position: center.toArray() })
  }
  return out
}

// Renders a parts array as merged meshes inside one group. `name` marks the
// group (the six section groups use it: about/projects/education/github/
// contact/skills); extra children (Text, lights) render inside the group.
export function Batched({ parts, name, children, ...props }) {
  const merged = useMemo(() => batchParts(parts), [parts])
  return (
    <group name={name} {...props}>
      {merged.map((m, i) => (
        <mesh key={i} geometry={m.geometry} material={m.material} position={m.position}>
          {m.ink ? <Ink thickness={m.ink} /> : null}
        </mesh>
      ))}
      {children}
    </group>
  )
}
