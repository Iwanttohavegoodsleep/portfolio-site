import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { palette } from '../../theme'
import { gradientMap, toonMaterial } from './toon.jsx'

// ---------------------------------------------------------------------------
// The cat asleep on the shelter bench: "Sleeping Cat" by Psu (CC BY 4.0, see
// public/CREDITS.md). It breathes slowly and little z's drift up from it.
// 3 draw calls: cat, its painted outline shell, and the z's (one instanced mesh).
// ---------------------------------------------------------------------------

const SEAT = [-1.92, 0.865, -0.74] // on the bench seat
const SCALE = 0.19 // model is ~2 units wide -> ~0.38 m
const TURN = -0.55 // sleeping face towards the visitor
const BREATH = 3.6 // seconds
const Z_COUNT = 3
const Z_LIFE = 4.2 // seconds per z
const Z_FROM = [0.1, 0.17, 0.08] // just above the head, relative to SEAT

// a hand-drawn z, so no extra font is needed
function zTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')
  x.strokeStyle = '#fff'
  x.lineWidth = 9
  x.lineCap = x.lineJoin = 'round'
  x.beginPath()
  x.moveTo(17, 17)
  x.lineTo(46, 17)
  x.lineTo(18, 47)
  x.lineTo(47, 47)
  x.stroke()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const _m = new THREE.Matrix4()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()
const _c = new THREE.Color()

export default function Cat() {
  const gltf = useLoader(GLTFLoader, '/models/props/sleeping-cat.glb')
  const cat = useRef()
  const zs = useRef()

  const model = useMemo(() => {
    const root = gltf.scene.clone()
    root.traverse((o) => {
      if (!o.isMesh) return
      // the file's materials ignore light; swap them so the cat belongs to the night
      const map = o.material.map
      o.material = map
        ? new THREE.MeshToonMaterial({
            map,
            color: '#5d6280', // dim and cool: the shelter lamp is right above it
            gradientMap,
            side: THREE.DoubleSide,
            emissive: '#ffffff',
            emissiveMap: map,
            emissiveIntensity: 0.05, // keeps the calico patches readable in the shade
          })
        : toonMaterial(palette.ink)
    })
    return root
  }, [gltf])

  const zMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: zTexture(),
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending, // fading to black = fading out
      }),
    [],
  )

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime
    const b = Math.sin((t / BREATH) * Math.PI * 2)
    cat.current.scale.set(SCALE * (1 + 0.008 * b), SCALE * (1 + 0.045 * b), SCALE * (1 + 0.008 * b))

    for (let i = 0; i < Z_COUNT; i++) {
      const p = (t / Z_LIFE + i / Z_COUNT) % 1
      const size = 0.06 + 0.08 * p
      _p.set(
        SEAT[0] + Z_FROM[0] + 0.16 * p + Math.sin(p * 7 + i) * 0.015,
        SEAT[1] + Z_FROM[1] + 0.34 * p,
        SEAT[2] + Z_FROM[2] + 0.08 * p,
      )
      _m.compose(_p, camera.quaternion, _s.set(size, size, size))
      zs.current.setMatrixAt(i, _m)
      const fade = Math.min(1, p * 5) * Math.min(1, (1 - p) * 2.2)
      zs.current.setColorAt(i, _c.set(palette.boardCream).multiplyScalar(0.75 * fade))
    }
    zs.current.instanceMatrix.needsUpdate = true
    zs.current.instanceColor.needsUpdate = true
  })

  return (
    <group name="cat">
      <group ref={cat} position={SEAT} rotation={[0, TURN, 0]} scale={SCALE}>
        <primitive object={model} position={[-0.27, 0, 0]} />
      </group>
      <instancedMesh ref={zs} args={[undefined, undefined, Z_COUNT]} material={zMaterial} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
    </group>
  )
}
