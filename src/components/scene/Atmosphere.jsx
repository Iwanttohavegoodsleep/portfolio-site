import { useMemo } from 'react'
import { Instances, Instance, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { palette } from '../../theme'

// Soft glow pools on the ground under each lamp: transparent radial-gradient
// decals (additive, no real lights). All pools share one instanced draw call.
// [x, y, z, diameter]
const POOLS = [
  // station lamp post (platform top y = 0.5)
  [-4.38, 0.515, 1.05, 2.6],
  // riverside path lamps (path top y = 0.05, moved to z=4.15 in step C)
  [-6.8, 0.065, 4.15, 1.5],
  [-3.8, 0.065, 4.15, 1.5],
  [-0.8, 0.065, 4.15, 1.5],
  [2.2, 0.065, 4.15, 1.5],
  // town street lamps (street top y = 0.04)
  [-6.2, 0.055, -2.45, 1.7],
  [-3.2, 0.055, -2.45, 1.7],
  [0.6, 0.055, -2.45, 1.7],
  [2.6, 0.055, -2.45, 1.7],
]

export function GlowPools() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)')
    g.addColorStop(0.7, 'rgba(255,255,255,0.18)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: texture,
        color: palette.lampGlow,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [texture],
  )

  return (
    <Instances geometry={geometry} material={material} limit={POOLS.length} frustumCulled={false}>
      {POOLS.map(([x, y, z, d], i) => (
        <Instance key={i} position={[x, y, z]} scale={[d, 1, d]} />
      ))}
    </Instances>
  )
}

// A few pale silver petals drifting slowly over the town (optional
// atmosphere; cool colour, no red/pink).
export default function Atmosphere() {
  return (
    <group>
      <GlowPools />
      <Sparkles
        count={16}
        scale={[12, 2.5, 6]}
        position={[-1, 1.8, -2.5]}
        size={2.0}
        speed={0.1}
        opacity={0.45}
        color={palette.star}
      />
    </group>
  )
}
