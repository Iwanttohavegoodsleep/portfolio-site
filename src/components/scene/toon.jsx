import * as THREE from 'three'
import { Outlines } from '@react-three/drei'
import { palette } from '../../theme'

// Shared 4-step gradient map for every MeshToonMaterial in the scene, so
// shading falls into flat painted bands (cel style). NearestFilter keeps the
// steps hard.
function makeGradientMap(steps = [105, 155, 205, 255]) {
  const data = new Uint8Array(steps.length * 4)
  steps.forEach((v, i) => {
    data[i * 4] = v
    data[i * 4 + 1] = v
    data[i * 4 + 2] = v
    data[i * 4 + 3] = 255
  })
  const texture = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat)
  texture.minFilter = THREE.NearestFilter
  texture.magFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
  return texture
}

export const gradientMap = makeGradientMap()

// ---------------------------------------------------------------------------
// Shared material caches (phase 2a step B): ONE material instance per
// colour + parameter set, created once and reused by every mesh that needs
// it. Sharing materials is what allows static meshes to be merged into a
// handful of draw calls (see batch.js) instead of one call per mesh.
// ---------------------------------------------------------------------------

// stable key for an options object (key order independent)
const optsKey = (opts) =>
  Object.keys(opts)
    .sort()
    .map((k) => `${k}:${opts[k]}`)
    .join('|')

const toonCache = new Map()

// Shared MeshToonMaterial (cel-shaded, shared gradient map).
export function toonMaterial(color, opts = {}) {
  const key = `toon|${color}|${optsKey(opts)}`
  let m = toonCache.get(key)
  if (!m) {
    // flatShading is not a constructor property in three r187 (setValues
    // warns); R3F's applyProps used to set it post-construction, so do the
    // same to keep the original flat-shaded look without console warnings.
    const { flatShading, ...rest } = opts
    m = new THREE.MeshToonMaterial({ color, gradientMap, ...rest })
    if (flatShading) m.flatShading = true
    toonCache.set(key, m)
  }
  return m
}

const glowCache = new Map()

// Shared emissive glow material: unlit-looking, excluded from tone mapping
// so Bloom picks it up. For lamps, windows, light strips.
export function glowMaterial(color, intensity = 2.2, opts = {}) {
  const key = `glow|${color}|${intensity}|${optsKey(opts)}`
  let m = glowCache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: intensity,
      toneMapped: false,
      ...opts,
    })
    glowCache.set(key, m)
  }
  return m
}

const basicCache = new Map()

// Shared MeshBasicMaterial. `key` must uniquely identify the parameter set
// (include texture identity for mapped materials).
export function basicMaterial(key, params) {
  let m = basicCache.get(key)
  if (!m) {
    m = new THREE.MeshBasicMaterial(params)
    basicCache.set(key, m)
  }
  return m
}

// JSX helpers for the few meshes that stay unmerged (animated water etc.).
// They are cache-backed, so materials are still shared scene-wide.
export function Toon({ color, ...props }) {
  return <primitive object={toonMaterial(color, props)} attach="material" />
}

// Thin ink outline for a mesh (wrap as a child of the mesh).
export function Ink({ thickness = 0.015, ...props }) {
  return <Outlines thickness={thickness} color={palette.ink} {...props} />
}
