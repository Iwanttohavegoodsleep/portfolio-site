import { useMemo } from 'react'
import * as THREE from 'three'
import { Html } from '@react-three/drei'
import { palette } from '../../theme'
import { batchParts } from './batch.jsx'

// Click target for one section object: invisible hit box(es) around the
// object, a gentle glow while highlighted, its name (quiet until you point
// at the object or the name), and a small gold diamond on touch screens.
//
// Hit boxes use visible={false}: three's raycaster does not skip invisible
// objects and R3F keeps handled objects in its interaction list regardless
// of visibility, so they still receive pointer events at zero draw calls.
// Boxes are sized to enclose the object's visible surfaces without
// enclosing the girl (she sits on the name board, in the shelter and on
// the departure board and must stay clickable herself): anything of hers
// is either above a box's top face or in front of its front face, so the
// nearest hit is always hers and her stopPropagation wins.
//
// All materials here are created per hotspot and belong to that object
// alone — scene materials are shared and must never be mutated for a glow.
export default function Hotspot({
  id,
  label,
  boxes,
  parts,
  top,
  labelAt = top,
  highlighted,
  isTouch,
  onHover,
  onHoverOut,
  onLabel,
  onOpen,
}) {
  const glowMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(palette.lampGlow),
        transparent: true,
        opacity: 0.055,
        polygonOffset: true, // same surface as the object: win the depth test cleanly
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  )
  // the glow is the object's own shape drawn once more, so only it lights up
  const glow = useMemo(() => batchParts(parts), [parts])
  const diamondMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.lampGlow), toneMapped: false }),
    [],
  )

  // Touch has no hover: hover highlight is a mouse/keyboard affair only.
  const over = (e) => {
    if (isTouch) return
    e.stopPropagation()
    onHover(id)
  }
  const out = () => {
    if (isTouch) return
    onHoverOut(id)
  }
  const click = (e) => {
    e.stopPropagation()
    if (e.delta > 6) return // the press moved: a drag to rotate, not a click
    onOpen(id)
  }

  return (
    <group name={`hotspot-${id}`}>
      {boxes.map((b, i) => (
        <mesh
          key={i}
          visible={false}
          position={b.center}
          onPointerOver={over}
          onPointerOut={out}
          onClick={click}
        >
          <boxGeometry args={b.size} />
        </mesh>
      ))}

      {/* gentle glow, only while this object is highlighted */}
      {highlighted &&
        glow.map((g, i) => (
          <mesh key={i} geometry={g.geometry} position={g.position} material={glowMaterial} raycast={() => null} />
        ))}

      {/* touch screens: a small gold diamond above each object */}
      {isTouch && (
        <mesh position={[top[0], top[1] - 0.28, top[2]]} material={diamondMaterial} raycast={() => null}>
          <octahedronGeometry args={[0.12, 0]} />
        </mesh>
      )}

      {/* The name. It sits on top of the canvas, so its presses stop here: otherwise they would also
          start a camera drag or reach whatever stands behind it. Keyboard users get .section-nav. */}
      <Html position={labelAt} zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
        <button
          type="button"
          tabIndex={-1}
          className={highlighted ? 'scene-label hot' : 'scene-label'}
          onPointerEnter={(e) => e.pointerType !== 'touch' && onLabel(id)}
          onPointerLeave={() => onLabel(null)}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onOpen(id)
          }}
        >
          {label}
        </button>
      </Html>
    </group>
  )
}
