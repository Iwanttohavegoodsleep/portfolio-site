import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { palette } from '../../theme'
import { gradientMap } from './toon.jsx'

// The last train: four cars in ONE mesh with one painted texture (one draw call).
// Its origin is the middle of the TAIL end, on the track's centre line; it points to +x.
const CAR = 6.2
const GAP = 0.3
const CARS = 4
export const TRAIN_LENGTH = CARS * (CAR + GAP) - GAP
const HALF_W = 0.74 // the bridge sides leave z 1.76..3.44
const BOTTOM = 0.46
const SHOULDER = 2.0
const TOP = 2.2 // real-train proportions for this track, and under the overhead wire (y 2.5)

// Texture layout (v up): top half = a car's side, bottom half = end face, then flat colours.
const PX = 1024
const ROOF_UV = [0.625, 0.25]
const DARK_UV = [0.875, 0.25]

// `lit` paints only what glows (black elsewhere); otherwise the full paintwork.
function paint(lit) {
  const c = document.createElement('canvas')
  c.width = c.height = PX
  const g = c.getContext('2d')
  const box = (color, x, y, w, h) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  box('#000', 0, 0, PX, PX)
  const glow = '#D9A25A'
  if (!lit) {
    box(palette.boardCream, 0, 0, PX, 290)
    box('#2B4A78', 0, 290, PX, 222)
    box(palette.accent, 0, 290, PX, 14)
    box('#1B2A4E', 0, 484, PX, 28)
    for (const x of [150, 790]) {
      // doors
      box(palette.ink, x - 4, 70, 92, 414)
      box('#D3C7AC', x, 74, 40, 406)
      box('#D3C7AC', x + 44, 74, 40, 406)
    }
    box(palette.ink, 0, 0, 5, 512)
    box(palette.ink, PX - 5, 0, 5, 512)
  }
  // One long band of light per car, split only by thin posts. Separate windows
  // would flicker about 15 times a second as they rush past, which is unsafe for
  // people with photosensitive epilepsy.
  box(lit ? '#000' : palette.ink, 24, 96, PX - 48, 146)
  const band = g.createLinearGradient(0, 100, 0, 238)
  band.addColorStop(0, '#E8B870')
  band.addColorStop(1, '#B9823F')
  g.fillStyle = band
  g.fillRect(28, 100, PX - 56, 138)
  box('#8A6233', 28, 212, PX - 56, 26) // seat backs
  for (const x of [146, 190, 234, 390, 512, 634, 786, 830, 874]) box('#6B4B2A', x, 100, 5, 138)

  // end face
  if (!lit) {
    box(palette.boardCream, 0, 512, 512, 290)
    box('#2B4A78', 0, 802, 512, 222)
    box(palette.accent, 0, 802, 512, 14)
    box(palette.ink, 50, 596, 412, 158)
    box(palette.roof, 512, 512, 256, 512)
    box('#0E1120', 768, 512, 256, 512)
  }
  for (const x of [56, 194, 332]) box('#7A5A34', x, 602, 124, 146)
  for (const x of [90, 422]) {
    g.fillStyle = lit ? palette.lampGlow : glow
    g.beginPath()
    g.arc(x, 880, 30, 0, 7)
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function buildGeometry() {
  // cross-section: straight sides and a curved roof
  const s = new THREE.Shape()
  s.moveTo(-HALF_W, BOTTOM)
  s.lineTo(HALF_W, BOTTOM)
  s.lineTo(HALF_W, SHOULDER)
  s.quadraticCurveTo(HALF_W, TOP, 0, TOP)
  s.quadraticCurveTo(-HALF_W, TOP, -HALF_W, SHOULDER)
  const body = new THREE.ExtrudeGeometry(s, { depth: CAR, bevelEnabled: false, curveSegments: 5 })
  body.rotateY(Math.PI / 2) // length along +x
  const { position: p, normal: n, uv } = body.attributes
  for (let i = 0; i < p.count; i++) {
    const v = (p.getY(i) - BOTTOM) / (TOP - BOTTOM)
    if (Math.abs(n.getZ(i)) > 0.99) uv.setXY(i, p.getX(i) / CAR, 0.5 + v * 0.5)
    else if (Math.abs(n.getX(i)) > 0.99) uv.setXY(i, ((p.getZ(i) + HALF_W) / (2 * HALF_W)) * 0.5, v * 0.5)
    else uv.setXY(i, ...ROOF_UV)
  }
  const dark = (w, h, d, x, y) => {
    const b = new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, 0)
    for (let i = 0; i < b.attributes.uv.count; i++) b.attributes.uv.setXY(i, ...DARK_UV)
    return b
  }
  const car = [body, dark(1.3, 0.26, 1.1, 1.1, 0.4), dark(1.3, 0.26, 1.1, CAR - 1.1, 0.4), dark(1.8, 0.2, 1.2, CAR / 2, 0.44)]
  const all = []
  for (let i = 0; i < CARS; i++) {
    const x = i * (CAR + GAP)
    for (const part of car) all.push(part.clone().translate(x, 0, 0))
    if (i) all.push(dark(GAP, 1.35, 1, x - GAP / 2, 1.2)) // gangway between the cars
  }
  return mergeGeometries(all)
}

export default function Train({ ref }) {
  const { geometry, material } = useMemo(() => {
    const emissiveMap = paint(true)
    const material = new THREE.MeshToonMaterial({ map: paint(false), gradientMap, emissive: '#fff', emissiveMap, emissiveIntensity: 0.75 })
    return { geometry: buildGeometry(), material }
  }, [])
  useEffect(
    () => () => {
      geometry.dispose()
      material.map.dispose()
      material.emissiveMap.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  // not culled: it is drawn once off-screen before it is needed, so its first pass doesn't stutter
  return <mesh ref={ref} geometry={geometry} material={material} position={[-60, 0, 2.6]} frustumCulled={false} />
}
