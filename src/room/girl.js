// Loads the baked character (public/girl, made by .eval/redo/bake.html) and builds three rigs that move as one:
// face, hair and body come from different models, so each keeps its own skeleton and follows the body's head.
import * as THREE from 'three'
import {
  MToonMaterial, VRMSpringBoneManager, VRMSpringBoneJoint, VRMSpringBoneCollider, VRMSpringBoneColliderShapeSphere,
} from '@pixiv/three-vrm'

// raise this after every re-bake, so no browser mixes old and new files (that breaks her face)
const BAKE = 3
// her skin, hair and clothes are lit brighter than the room: it washes her out, and her eyes look flat and dead
const GLOW = 1.3
const color = (a) => new THREE.Color().setRGB(a[0], a[1], a[2], THREE.LinearSRGBColorSpace)

export async function loadGirl(base, onProgress) {
  const [json, bin] = await Promise.all([
    fetch(`${base}girl/girl.json?v=${BAKE}`).then((r) => r.json()),
    fetch(`${base}girl/girl.bin?v=${BAKE}`).then((r) => r.arrayBuffer()),
  ])
  onProgress?.(0.4)
  let done = 0
  const loader = new THREE.TextureLoader()
  const textures = await Promise.all(json.tex.map(async (t, i) => {
    const map = await loader.loadAsync(`${base}girl/t${i}.webp?v=${BAKE}`)
    map.colorSpace = json.masks?.includes(i) ? THREE.NoColorSpace : THREE.SRGBColorSpace
    map.flipY = t.flipY
    map.anisotropy = 4
    if (t.wrap) map.wrapS = THREE.RepeatWrapping
    done += 1
    onProgress?.(0.4 + (0.6 * done) / json.tex.length)
    return map
  }))

  const attr = (Type, [offset, length], size, norm = false) =>
    new THREE.BufferAttribute(new Type(bin, offset, length), size, norm)
  const root = new THREE.Group()
  const rigs = {}

  for (const r of json.rigs) {
    const nodes = r.nodes.map((n) => {
      const b = new THREE.Bone()
      b.position.fromArray(n.t)
      b.quaternion.fromArray(n.q)
      b.scale.fromArray(n.s)
      return b
    })
    r.nodes.forEach((n, i) => (n.p < 0 ? root : nodes[n.p]).add(nodes[i]))
    const bones = Object.fromEntries(Object.entries(r.hum).map(([k, i]) => [k, nodes[i]]))
    const inverses = nodes.map((_, i) => (r.inv[i] ? new THREE.Matrix4().fromArray(r.inv[i]) : new THREE.Matrix4()))
    const rig = { scene: nodes[0], nodes, bones, meshes: [], springs: null }
    root.updateMatrixWorld(true)

    for (const m of r.meshes) {
      // only the bones this mesh uses, so phones with few uniforms are fine too
      const joints = new Uint8Array(bin, ...m.j)
      const used = [...new Set(joints)]
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', attr(Float32Array, m.pos, 3))
      g.setAttribute('normal', attr(Int8Array, m.nor, 3, true))
      g.setAttribute('uv', attr(Float32Array, m.uv, 2))
      g.setAttribute('skinIndex', new THREE.BufferAttribute(joints.map((j) => used.indexOf(j)), 4))
      g.setAttribute('skinWeight', attr(Uint8Array, m.w, 4, true))
      g.setIndex(attr(Uint16Array, m.idx, 1))
      if (m.blink || m.sad) {
        const zero = [m.pos[0], m.pos[1]]
        g.morphTargetsRelative = true
        g.morphAttributes.position = [m.blink, m.sad].map((d) =>
          d ? attr(Float32Array, d, 3) : new THREE.BufferAttribute(new Float32Array(zero[1]), 3))
      }
      const p = m.mat
      const settings = {
        name: p.name, map: textures[p.map] ?? null, shadeMultiplyTexture: p.shadeMap ? textures[p.map] ?? null : null,
        shadingShiftFactor: p.shift, shadingToonyFactor: p.toony, giEqualizationFactor: p.gi,
        parametricRimFresnelPowerFactor: p.rimPow, parametricRimLiftFactor: p.rimLift, rimLightingMixFactor: p.rimMix,
        alphaTest: p.alphaTest, transparent: p.transparent, depthWrite: p.depthWrite, side: p.side, v0CompatShade: true,
      }
      const make = (extra) => {
        const mat = new MToonMaterial({ ...settings, ...extra })
        mat.color.copy(color(p.color)).multiplyScalar(GLOW)
        mat.shadeColorFactor.copy(color(p.shade)).multiplyScalar(GLOW)
        mat.parametricRimColorFactor.copy(color(p.rim))
        mat.matcapFactor.set(0)
        mat.update(0) // passes the cut-out threshold on; without it, transparent cloth is drawn black
        return mat
      }
      const skeleton = new THREE.Skeleton(used.map((i) => nodes[i]), used.map((i) => inverses[i]))
      const mesh = new THREE.SkinnedMesh(g, make({}))
      mesh.bind(skeleton, new THREE.Matrix4())
      mesh.frustumCulled = false
      mesh.renderOrder = p.order
      root.add(mesh)
      rig.meshes.push(mesh)
      if (p.olW) {
        const mat = make({ isOutline: true, side: THREE.BackSide })
        mat.outlineWidthMode = p.olMode
        mat.outlineWidthFactor = p.olW
        mat.outlineWidthMultiplyTexture = textures[p.olMap] ?? null // keeps the line off her lips, nose and eyes
        mat.outlineColorFactor.copy(color(p.olC))
        mat.outlineLightingMixFactor = p.olMix
        const line = new THREE.SkinnedMesh(g, mat)
        line.bind(skeleton, new THREE.Matrix4())
        line.frustumCulled = false
        line.renderOrder = p.order
        line.userData.outline = true
        root.add(line)
        rig.meshes.push(line)
      }
    }

    if (r.joints.length) {
      const springs = new VRMSpringBoneManager()
      const colliders = new Map()
      for (const j of r.joints) {
        const group = j.g.map((c) => {
          const key = `${c.n}|${c.o}|${c.r}`
          if (!colliders.has(key)) {
            const col = new VRMSpringBoneCollider(
              new VRMSpringBoneColliderShapeSphere({ offset: new THREE.Vector3(...c.o), radius: c.r }))
            nodes[c.n].add(col)
            colliders.set(key, col)
          }
          return colliders.get(key)
        })
        springs.addJoint(new VRMSpringBoneJoint(nodes[j.b], j.c < 0 ? null : nodes[j.c],
          { ...j.s, gravityDir: new THREE.Vector3(...j.s.gravityDir) }, group.length ? [{ colliders: group, name: '' }] : []))
      }
      root.updateMatrixWorld(true)
      springs.setInitState()
      rig.springs = springs
    }
    rigs[r.name] = rig
  }

  // hair clip, choker, bow and loose strands
  const blush = new THREE.MeshBasicMaterial({ map: blushMap(), transparent: true, opacity: 0, depthWrite: false })
  for (const e of json.extra) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', attr(Float32Array, e.pos, 3))
    g.setIndex(attr(Uint16Array, e.idx, 1))
    let mat = blush
    if (e.blush) g.setAttribute('uv', attr(Float32Array, e.uv, 2))
    else {
      g.setAttribute('normal', attr(Int8Array, e.nor, 3, true))
      g.setAttribute('color', attr(Float32Array, e.col, 3))
      mat = e.toon
        ? new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide })
        : new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })
    }
    const mesh = new THREE.Mesh(g, mat)
    mesh.frustumCulled = false
    if (e.blush) mesh.renderOrder = 25
    rigs.body.bones[e.bone].add(mesh)
  }
  return { root, rigs, blush, sole: json.st, poses: json.poses }
}

function blushMap() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 62)
  g.addColorStop(0, 'rgba(255,70,120,.95)')
  g.addColorStop(0.5, 'rgba(255,80,130,.5)')
  g.addColorStop(1, 'rgba(255,90,140,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
