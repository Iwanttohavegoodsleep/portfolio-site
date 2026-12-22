import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// Glides the camera to the open section's object and back to exactly where the
// visitor had it. OrbitControls stays mounted but disabled meanwhile, so its
// limits don't fight the glide and are back in force afterwards.
//
// `at` = the object, `d` = camera distance, `y` = camera height. The girl may
// be sitting on the sign or the departure board in a dress: keep y >= 2.8, and
// >= 3.3 for the three objects at the board, so no view looks up at her.
export const VIEWS = {
  about: { at: [-6.4, 1.55, -0.2], d: 5.8, y: 3 },
  contact: { at: [-5.05, 1.45, -0.15], d: 5.4, y: 2.9 },
  education: { at: [-3.3, 1.5, -0.3], d: 5.4, y: 2.9 },
  projects: { at: [-1.5, 1.5, -0.55], d: 6.2, y: 3 },
  github: { at: [1.2, 2.1, -0.6], d: 6, y: 3.6 },
  skills: { at: [0.55, 1.2, -0.5], d: 5.6, y: 3.4 },
  certificates: { at: [1.8, 1.3, -0.4], d: 5.4, y: 3.4 },
}
const ANGLE = 0.2 // slightly from the right, like the default view
const SECONDS = 1.2

// Wide screens: the object stands left of centre. Phones: in the top part.
function viewOf(id, aspect) {
  const { at, d, y } = VIEWS[id]
  const phone = aspect < 0.75
  const side = phone ? 0 : d * 0.34
  const dist = phone ? d * 1.35 : d
  const target = new THREE.Vector3(at[0] + side * Math.cos(ANGLE), phone ? at[1] - 1.9 : at[1], at[2] - side * Math.sin(ANGLE))
  const position = new THREE.Vector3(target.x + dist * Math.sin(ANGLE), y, target.z + dist * Math.cos(ANGLE))
  return { position, target }
}

// lift: px the picture is moved up at home, so the phone menu doesn't cover the station
export default function CameraRig({ section, instant, lift }) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls)
  const aspect = useThree((s) => s.size.width / s.size.height)
  const home = useRef(null) // where the visitor had the camera
  const glide = useRef(null)
  const looking = useRef(new THREE.Vector3())
  const lifted = useRef({ y: 0, size: null })

  useEffect(() => {
    if (!controls) return
    if (section && !home.current) {
      // stop any leftover spin first, or it would carry on after the glide back
      controls.enableDamping = false
      controls.update()
      controls.enableDamping = true
      controls.enabled = false
      home.current = { position: camera.position.clone(), target: controls.target.clone() }
      looking.current.copy(controls.target)
    }
    if (!home.current) return
    const to = section ? viewOf(section, aspect) : home.current
    glide.current = { t: 0, from: { position: camera.position.clone(), target: looking.current.clone() }, to, back: !section }
  }, [section, aspect, camera, controls])

  useFrame(({ size }, delta) => {
    const l = lifted.current
    const goal = section ? 0 : lift
    if (l.y !== goal || l.size !== size) {
      l.y = instant || Math.abs(goal - l.y) < 0.3 ? goal : THREE.MathUtils.damp(l.y, goal, 5, Math.min(delta, 0.05))
      l.size = size
      if (l.y) camera.setViewOffset(size.width, size.height, 0, l.y, size.width, size.height)
      else camera.clearViewOffset()
    }
    const g = glide.current
    if (!g) return
    g.t = instant ? 1 : Math.min(1, g.t + Math.min(delta, 0.05) / SECONDS)
    const k = THREE.MathUtils.smootherstep(g.t, 0, 1)
    camera.position.lerpVectors(g.from.position, g.to.position, k)
    looking.current.lerpVectors(g.from.target, g.to.target, k)
    camera.lookAt(looking.current)
    if (g.t < 1) return
    glide.current = null
    if (g.back) {
      home.current = null
      controls.enabled = true
    }
  })
  return null
}
