import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import Train, { TRAIN_LENGTH } from './Train'
import { girl } from './Character'

// First load: the empty platform, then the last train rushes past and the camera
// dips to watch it. When it has gone, the camera rises to the normal view and she
// is sitting on the departure board.
//
//   wait (girl loaded, at most 4 s) -> dip + train passes -> last car leaves -> glide
//
// The train is too low to hide her, so she is switched on while the dip keeps the
// board above the top of the frame.
//
// Modesty: she is only visible from REVEAL on, with the camera at y >= 3.3 and rising.
const START = { position: new THREE.Vector3(1.7, 3.4, 7.6), target: new THREE.Vector3(0.2, 2.15, 0) }
const MIN_WAIT = 1.3
const MAX_WAIT = 4
const SPEED = 14 // about two cars a second: under the 3 flashes a second safety limit
const NOSE_FROM = -13 // out of frame on the left
const REVEAL = 1 // the camera rises when the tail passes this x
const DIP = [0.3, 1.2] // seconds after the train sets off
const DIP_HIDES = 1.75 // nothing on the board above this height stays in frame
const GLIDE = 2.8
const GONE = 34 // the tail is out of every view

const VISIT_KEY = 'intro-seen'
export function wantsIntro() {
  const q = new URLSearchParams(window.location.search)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (q.has('intro')) return true // always play: for showing and testing it
  if (q.has('nointro')) return false
  if (import.meta.env.DEV && [...q].length) return false // test pages (?girl=, ?spot= ...)
  try {
    return !sessionStorage.getItem(VISIT_KEY)
  } catch {
    return true
  }
}

// phase: 'wait' | 'play' | 'title' run the intro; 'skip' and 'off' end it at once.
export default function Intro({ phase, home, target, setPhase }) {
  const camera = useThree((s) => s.camera)
  const train = useRef()
  const st = useRef({ t: 0, go: null, frames: 0, shown: false, late: 0, done: false }).current
  const over = phase === 'skip' || phase === 'off'

  // before the first frame, so she never flashes up
  useLayoutEffect(() => {
    if (!over) girl.fade.value = 0
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!over) return
    try {
      sessionStorage.setItem(VISIT_KEY, '1')
    } catch {
      // private mode: it just plays again next time
    }
    if (st.done) return
    st.done = true
    camera.position.set(...home)
    camera.lookAt(...target)
    if (girl.ready && !st.shown) {
      st.shown = true
      girl.fade.value = 1
    }
  }, [over]) // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    // She wasn't loaded in time: fade her in when she is. Once she has been shown,
    // her fade belongs to Character.jsx again (clicks).
    if (!st.shown && girl.ready && (st.done || st.late > 0 || (train.current && train.current.position.x > REVEAL))) {
      girl.fade.value = st.late = Math.min(1, st.late + dt)
      st.shown = st.late === 1
    }
    if (st.done) return

    // a few drawn frames first (shaders, textures), then the curtain of black lifts
    if (++st.frames === 4) setPhase('play')
    if (st.frames > 4) st.t += dt
    if (st.go == null && ((girl.ready && st.t >= MIN_WAIT) || st.t >= MAX_WAIT)) st.go = st.t

    const run = st.go == null ? 0 : st.t - st.go
    const nose = NOSE_FROM + SPEED * run
    const tail = nose - TRAIN_LENGTH
    if (train.current) {
      train.current.position.x = tail
      train.current.visible = tail < GONE
    }
    const dip = THREE.MathUtils.smootherstep(run, ...DIP)
    if (!st.shown && girl.ready && dip === 1 && tail < REVEAL - 1) {
      st.shown = true
      girl.fade.value = 1
    }

    const clearAt = (REVEAL - NOSE_FROM + TRAIN_LENGTH) / SPEED - 0.25
    const g = THREE.MathUtils.clamp((run - clearAt) / GLIDE, 0, 1)
    const k = THREE.MathUtils.smootherstep(g, 0, 1)
    camera.position.set(
      THREE.MathUtils.lerp(START.position.x, home[0], k),
      THREE.MathUtils.lerp(START.position.y, home[1], k),
      THREE.MathUtils.lerp(START.position.z, home[2], k),
    )
    // tilt down until the top edge of the frame passes below the board (depends on the field of view)
    const pitch = Math.atan((START.position.y - DIP_HIDES) / (START.position.z + 0.3)) + THREE.MathUtils.degToRad(camera.fov / 2)
    const lowY = START.position.y - Math.tan(pitch) * (START.position.z - START.target.z)
    from.copy(START.target)
    from.y = THREE.MathUtils.lerp(START.target.y, lowY, dip)
    look.set(...target).sub(from).multiplyScalar(k).add(from)
    camera.lookAt(look)
    if (g > 0.65 && phase === 'play') setPhase('title')
    if (g === 1) {
      st.done = true
      setPhase('off')
    }
  })

  return over ? null : <Train ref={train} />
}
const look = new THREE.Vector3()
const from = new THREE.Vector3()
