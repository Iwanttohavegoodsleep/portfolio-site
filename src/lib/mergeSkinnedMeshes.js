import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// ---------------------------------------------------------------------------
// Merge a VRM's skinned meshes by material to cut draw calls (phase 2a step C,
// part 6: the girl's 62 hair strands + body parts -> a handful of meshes).
//
// How it works:
// - Every skinned mesh sharing one skeleton can be merged per material: bake
//   each source mesh's bindMatrix into a clone of its geometry (positions +
//   normals), merge the clones, and bind the merged SkinnedMesh to the same
//   skeleton with an identity bindMatrix. The skinning math then reproduces
//   the original world transform exactly (verified visually + numerically).
// - VRoid clones materials per mesh (same name/params, different instances),
//   so groups are keyed by a material SIGNATURE (name, type, colour, flags),
//   not by instance uuid; the merged mesh reuses the first instance.
// - Meshes with morph targets (the face: expressions/blink) are never touched.
// - Multi-material meshes (VRoid base + "(Outline)" passes — the outline is a
//   second BackSide pass over the SAME vertices, not duplicated data) are
//   merged per material like any other.
// - Kept multi-material meshes whose base material no other mesh uses get
//   their outline pass dropped (tops/shoes: invisible at scene scale); shared
//   materials (body silhouette, face) keep theirs.
//
// Returns stats for the report.
// ---------------------------------------------------------------------------

const KEEP_ATTRS = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']

function matSignature(m) {
  return [
    m.name,
    m.type,
    m.color?.getHexString?.() ?? '',
    m.emissive?.getHexString?.() ?? '',
    m.transparent ? 1 : 0,
    m.opacity,
    m.side,
    m.outlineWidthMode ?? '',
    m.map?.uuid ?? '',
  ].join('|')
}

function bakeBindMatrix(geometry, bindMatrix) {
  const g = geometry.clone()
  // keep only the attributes every VRM mesh shares, so merges never fail
  for (const name of Object.keys(g.attributes)) {
    if (!KEEP_ATTRS.includes(name)) g.deleteAttribute(name)
  }
  g.applyMatrix4(bindMatrix) // positions (+ normals via normalMatrix)
  return g
}

export function mergeSkinnedMeshes(root) {
  root.updateMatrixWorld(true)

  const meshes = []
  root.traverse((o) => {
    if (o.isSkinnedMesh) meshes.push(o)
  })
  const before = meshes.length

  // collect merge candidates: skinned, no morph targets
  const candidates = meshes.filter((m) => !m.geometry.morphAttributes.position?.length)

  // group entries by (skeleton, material signature); each entry is a full geometry
  const keyOf = (m, mat) => `${m.skeleton.uuid}|${matSignature(mat)}`
  const groups = new Map()
  const meshMaterials = new Map() // mesh -> [materials]
  for (const m of candidates) {
    const mats = Array.isArray(m.material) ? m.material : [m.material]
    meshMaterials.set(m, mats)
    for (const mat of mats) {
      const key = keyOf(m, mat)
      if (!groups.has(key)) groups.set(key, { skeleton: m.skeleton, material: mat, entries: [] })
      groups.get(key).entries.push({ mesh: m, geometry: m.geometry })
    }
  }

  // a mesh can only be removed if every material it uses merges (group size > 1)
  const removable = new Set()
  for (const m of candidates) {
    const mats = meshMaterials.get(m)
    if (mats.every((mat) => groups.get(keyOf(m, mat)).entries.length > 1)) {
      removable.add(m)
    }
  }

  // rebuild groups from removable meshes only
  const mergeGroups = new Map()
  for (const m of removable) {
    for (const mat of meshMaterials.get(m)) {
      const key = keyOf(m, mat)
      if (!mergeGroups.has(key)) mergeGroups.set(key, { skeleton: m.skeleton, material: mat, entries: [] })
      mergeGroups.get(key).entries.push({ mesh: m, geometry: m.geometry })
    }
  }

  let mergedCount = 0
  const identity = new THREE.Matrix4()
  const groupSizes = []
  for (const { skeleton, material, entries } of mergeGroups.values()) {
    groupSizes.push(`${material.name}:${entries.length}`)
    if (entries.length < 2) continue
    const geos = entries.map(({ mesh, geometry }) => bakeBindMatrix(geometry, mesh.bindMatrix))
    // mergeGeometries needs consistent indexing across the group
    const anyNonIndexed = geos.some((g) => !g.index)
    const prepared = anyNonIndexed ? geos.map((g) => (g.index ? g.toNonIndexed() : g)) : geos
    const merged = mergeGeometries(prepared, false)
    if (!merged) throw new Error('mergeSkinnedMeshes: merge failed for ' + material.name)
    const mesh = new THREE.SkinnedMesh(merged, material)
    mesh.name = `merged:${material.name}`
    mesh.frustumCulled = false
    root.add(mesh)
    mesh.bind(skeleton, identity)
    mergedCount++
    for (const g of geos) g.dispose()
    if (prepared !== geos) for (const g of prepared) g.dispose()
  }

  // remove the source meshes that were fully merged
  let removed = 0
  for (const m of removable) {
    const mats = meshMaterials.get(m)
    const allMerged = mats.every((mat) => {
      const g = mergeGroups.get(keyOf(m, mat))
      return g && g.entries.length > 1
    })
    if (allMerged) {
      m.parent?.remove(m)
      m.geometry.dispose()
      removed++
    }
  }

  // drop the outline pass on kept multi-material meshes whose base material
  // signature is used by no other mesh (tops/shoes) — the outline is a second
  // BackSide pass over the same vertices, so a single material draws it once
  for (const m of candidates) {
    if (!m.parent) continue // already removed by the merge
    const mats = Array.isArray(m.material) ? m.material : null
    if (!mats || mats.length < 2) continue
    const baseSig = matSignature(mats[0])
    const baseUsedElsewhere = meshes.some(
      (o) =>
        o !== m &&
        o.parent &&
        (Array.isArray(o.material) ? o.material : [o.material]).some((x) => matSignature(x) === baseSig),
    )
    if (!baseUsedElsewhere) m.material = mats[0]
  }

  let after = 0
  root.traverse((o) => {
    if (o.isMesh) after += Array.isArray(o.material) ? o.material.length : 1
  })
  return {
    before,
    after,
    mergedMeshes: mergedCount,
    removedMeshes: removed,
    groupSizes,
    removableCount: removable.size,
    candidateCount: candidates.length,
  }
}
