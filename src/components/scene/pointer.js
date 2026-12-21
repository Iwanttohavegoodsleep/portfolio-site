import * as THREE from 'three'

// ---------------------------------------------------------------------------
// Pointer tracking shared by the living props (cat) and the girl (phase 2b).
// Tracks the pointer over the canvas and projects it onto a caller-given
// plane, so a character can look at "where the cursor points" in 3D.
// - Mouse: active while the pointer is over the canvas.
// - Touch: active only for TOUCH_ACTIVE_MS after the last touch event
//   (no hover on touch devices; she looks at the camera otherwise).
//
// Lifecycle: construct inside useEffect (NOT useMemo) — React StrictMode
// remounts dispose memoised instances while the reference survives.
// ---------------------------------------------------------------------------

const TOUCH_ACTIVE_MS = 4000

export class PointerTracker {
  constructor(domElement) {
    this.ndc = new THREE.Vector2()
    this.over = false
    this.lastType = 'mouse'
    this.lastTime = -Infinity
    this._ray = new THREE.Raycaster()
    this._plane = new THREE.Plane()
    this._hit = new THREE.Vector3()

    this._onMove = (e) => {
      const rect = domElement.getBoundingClientRect()
      this.ndc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      )
      this.over = true
      this.lastType = e.pointerType || 'mouse'
      this.lastTime = performance.now()
    }
    this._onLeave = () => {
      this.over = false
    }
    domElement.addEventListener('pointermove', this._onMove)
    domElement.addEventListener('pointerdown', this._onMove)
    domElement.addEventListener('pointerleave', this._onLeave)
    this._dom = domElement
  }

  get active() {
    if (this.lastType === 'touch') return performance.now() - this.lastTime < TOUCH_ACTIVE_MS
    return this.over
  }

  // World point where the pointer ray crosses the plane through `planePoint`
  // with `planeNormal`, or null when the pointer is inactive / misses.
  sample(camera, planePoint, planeNormal, out = new THREE.Vector3()) {
    if (!this.active) return null
    this._plane.setFromNormalAndCoplanarPoint(planeNormal, planePoint)
    this._ray.setFromCamera(this.ndc, camera)
    return this._ray.ray.intersectPlane(this._plane, out) ? out : null
  }

  dispose() {
    this._dom.removeEventListener('pointermove', this._onMove)
    this._dom.removeEventListener('pointerdown', this._onMove)
    this._dom.removeEventListener('pointerleave', this._onLeave)
  }
}
