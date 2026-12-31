// How she moves. Each frame, in this order:
//   1. acting: the current beat's pose, reached eyes first, then head, then body (each part eases in and settles)
//   2. real people: weight shifts and breathing from recorded motion, added on top
//   3. small life: breath, blinks, tiny eye darts, looking towards the pointer
//   4. contact: feet stay on the floor, hands stay on what they hold
import * as THREE from 'three'
import { loadAnimation } from '../lib/loadAnimation.js'

const V = THREE.Vector3
const Q = THREE.Quaternion
const FINGERS = /Thumb|Index|Middle|Ring|Little/
const HEAD_CHAIN = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftEye', 'rightEye']

// how much slower than written everything she does is played (1 = as written in acts.js)
export const PACE = 1.25
// delay before a part starts to follow (s), and how fast it moves
const FEEL = (k) => {
  if (/Eye/.test(k)) return [0, 32, 1]
  if (k === 'head') return [0.05, 8.6, 0.8]
  if (k === 'neck') return [0.07, 7.9, 0.84]
  if (/chest/i.test(k)) return [0.12, 6.5, 0.84]
  if (k === 'spine') return [0.14, 6, 0.86]
  if (/Shoulder/.test(k)) return [0.1, 7.5, 0.78]
  if (/Arm|Hand/.test(k)) return [0.13, 6.4, 0.85]
  if (FINGERS.test(k)) return [0.2, 7, 0.9]
  return [0.16, 5, 0.9]
}
// how much of the recorded motion each part takes
const MOCAP = { hips: 0.8, spine: 1, chest: 1, upperChest: 1, neck: 0.8, head: 0.75, leftShoulder: 0.7, rightShoulder: 0.7,
  leftUpperArm: 0.5, rightUpperArm: 0.5, leftLowerArm: 0.4, rightLowerArm: 0.4 }

const GRIP = { knuckle: [0.115, -0.085, -0.01], dir: [0.12, 0.3, 0.9], index: [0, 1, 0] }

const noise = (t, a) => (Math.sin(t * 1.1 + a) + Math.sin(t * 1.93 + a * 2.3) * 0.6 + Math.sin(t * 3.1 + a * 0.7) * 0.25) / 1.85

export async function loadMocap(base) {
  const names = ['standing-idle', 'bashful', 'sitting-idle']
  const out = {}
  await Promise.all(names.map(async (n) => {
    const clip = await loadAnimation(`${base}animations/${n}.anim`)
    const parts = {}
    for (const track of clip.tracks) {
      const key = track.name.match(/J_Bip_C_(\w+)\.(\w+)/)
      const side = track.name.match(/J_Bip_([LR])_(\w+)\.quaternion/)
      if (key && key[2] === 'position') parts.hipsPos = makeTrack(track, 3)
      else if (key) parts[key[1][0].toLowerCase() + key[1].slice(1)] = makeTrack(track, 4)
      else if (side) parts[(side[1] === 'L' ? 'left' : 'right') + side[2]] = makeTrack(track, 4)
    }
    out[n] = { duration: clip.duration, parts }
  }))
  return out
}

// samples a track as "difference from its average pose", looping without a jump
function makeTrack(track, size) {
  const n = track.times.length
  const mean = size === 4 ? new Q(0, 0, 0, 0) : new V()
  const at = (i, o) => o.fromArray(track.values, i * size)
  const first = size === 4 ? at(0, new Q()) : null
  const tmp = size === 4 ? new Q() : new V()
  for (let i = 0; i < n; i++) {
    at(i, tmp)
    if (size === 4) {
      const s = tmp.dot(first) < 0 ? -1 : 1
      mean.set(mean.x + tmp.x * s, mean.y + tmp.y * s, mean.z + tmp.z * s, mean.w + tmp.w * s)
    } else mean.addScaledVector(tmp, 1 / n)
  }
  if (size === 4) mean.normalize().invert()
  const dur = track.times[n - 1]
  const a = tmp.clone()
  const b = tmp.clone()
  const raw = (t, o) => {
    const f = (t / dur) * (n - 1)
    const i = Math.min(n - 2, Math.floor(f))
    at(i, a)
    at(i + 1, b)
    return size === 4 ? o.copy(a).slerp(b, f - i) : o.copy(a).lerp(b, f - i)
  }
  const c = tmp.clone()
  return (t, o) => {
    const fade = 0.8
    const len = dur - fade
    const u = ((t % len) + len) % len
    raw(u, o)
    if (u < fade) { // blend the end of the recording into its start
      raw(u + len, c)
      if (size === 4) o.slerp(c, 1 - smooth(u / fade))
      else o.lerp(c, 1 - smooth(u / fade))
    }
    return size === 4 ? o.premultiply(mean) : o.sub(mean)
  }
}
const smooth = (x) => x * x * (3 - 2 * x)

export class Motion {
  constructor(girl, mocap) {
    this.girl = girl
    this.mocap = mocap
    this.body = girl.rigs.body.bones
    this.x = {} // current angles
    this.g = {} // eased goal
    this.v = {}
    this.gv = {}
    this.face = { blink: 0.2, sad: 0.2, blush: 0 }
    this.look = new THREE.Vector2()
    this.lookNow = new THREE.Vector2()
    this.time = 0
    this.nextBlink = 2
    this.blinkAt = -9
    this.goalQueue = []
    this.card = new THREE.Matrix4() // the photo, in the room
    this.typing = 0
    this.deep = 0
    this.deep1 = 0
    this.lookSoft = new THREE.Vector2()
    this.sigh = -9
    this.reachAt = null // where her right hand goes when she switches the screen off
    this.reached = 0
  }

  // carry on from the pose she is in now, without a cut
  play(beats, idle = null) {
    this.act = { ...this.act, beats, idle }
    this.nextRandom = null
    this.clock = 0
    this.beat = 0
    this.sigh = -9
    this.setGoal(beats[0])
  }

  // start an act at once (hidden behind a glitch)
  start(act) {
    this.act = act
    this.clock = 0
    this.beat = 0
    this.goalQueue = []
    this.reachAt = null
    this.reached = 0
    this.nextRandom = null
    const first = act.beats[0]
    const pose = first.pose
    for (const k in pose) {
      this.x[k] = [...pose[k]]
      this.g[k] = [...pose[k]]
      this.v[k] = [0, 0, 0]
      this.gv[k] = [0, 0, 0]
    }
    this.goal = first
    this.said = null
    Object.assign(this.face, { blink: 0.2, sad: 0.2, blush: 0 }, first.face)
    this.applyAngles(this.x)
    this.placeOnGround(act)
    this.capture(act)
    this.settle = true
  }

  applyAngles(x) {
    const e = new THREE.Euler()
    for (const k in x) this.body[k]?.quaternion.setFromEuler(e.set(x[k][0], x[k][1], x[k][2], 'YXZ'))
    this.girl.rigs.body.scene.updateMatrixWorld(true)
  }

  // her root sits still in the room; only the body above it moves
  placeOnGround(act) {
    const { root, sole } = this.girl
    root.matrixAutoUpdate = false
    root.matrix.identity()
    root.updateMatrixWorld(true)
    const p = (k) => this.body[k].getWorldPosition(new V())
    this.hipsRest ??= this.body.hips.position.clone()
    this.body.hips.position.copy(this.hipsRest)
    root.updateMatrixWorld(true)
    const lf = p('leftFoot')
    const rf = p('rightFoot')
    const hp = p('hips')
    const o = act.seat
      ? new V(hp.x, hp.y - act.seat, hp.z)
      : new V((lf.x + rf.x) / 2, Math.min(lf.y, rf.y) - sole, (lf.z + rf.z) / 2)
    root.matrix.makeRotationY(act.yaw).setPosition(act.at[0], 0, act.at[1])
      .multiply(new THREE.Matrix4().makeTranslation(-o.x, -o.y, -o.z))
    root.updateMatrixWorld(true)
  }

  // remember where feet and hands belong in this pose
  capture(act) {
    this.pins = []
    const world = (b) => {
      b.updateWorldMatrix(true, false)
      const p = new V()
      const q = new Q()
      b.matrixWorld.decompose(p, q, new V())
      return { p, q }
    }
    const pin = (sd, limb, rel) => {
      const names = limb === 'leg' ? ['UpperLeg', 'LowerLeg', 'Foot'] : ['UpperArm', 'LowerArm', 'Hand']
      const chain = names.map((n) => this.body[sd + n])
      const { p, q } = world(chain[2])
      const base = rel ? this.body[rel] : null
      if (base) {
        const w = world(base)
        const inv = w.q.clone().invert()
        p.sub(w.p).applyQuaternion(inv)
        q.premultiply(inv)
      }
      this.pins.push({ chain, p, q, base, hand: limb === 'arm', sd })
    }
    pin('left', 'leg')
    pin('right', 'leg')
    if (act.soles) { // sitting on the bed: feet on the blanket, not in it
      const [height, forward] = act.soles
      const low = Math.min(this.pins[0].p.y, this.pins[1].p.y)
      for (const leg of this.pins) {
        leg.p.y += height - low
        leg.p.x += Math.sin(act.yaw) * forward
        leg.p.z += Math.cos(act.yaw) * forward
      }
    }
    this.girl.rigs.body.meshes.forEach((m) => { if (/Shoes/.test(m.material.name)) m.visible = !act.soles })
    if (act.photo) for (const sd of ['left', 'right']) this.pins.push(this.grip(sd))
    for (const [sd, rel] of act.hands ?? []) pin(sd, 'arm', rel === 'room' ? null : rel)
  }

  // how a hand holds the photo: from the side, fingers over the front edge, thumb behind.
  // Measured on the photo itself (x to her left, y up, z out of the picture), so the hands can't drift off it.
  grip(sd) {
    const s = sd === 'left' ? 1 : -1
    const b = this.body
    const local = (k) => b[k].position.clone()
    const basis = (f, up) => {
      const y = f.clone().normalize()
      const z = y.clone().cross(up).normalize()
      return new THREE.Matrix4().makeBasis(z.clone().cross(y).negate(), y, z)
    }
    const knuckle = local(`${sd}MiddleProximal`)
    const across = local(`${sd}IndexProximal`).sub(local(`${sd}LittleProximal`))
    const dir = new V(-s * GRIP.dir[0], GRIP.dir[1], GRIP.dir[2]).normalize()
    const index = new V(s * GRIP.index[0], GRIP.index[1], GRIP.index[2])
    const m = basis(dir, index).multiply(basis(knuckle, across).invert())
    const q = new Q().setFromRotationMatrix(m)
    const p = new V(s * GRIP.knuckle[0], GRIP.knuckle[1], GRIP.knuckle[2]).sub(knuckle.clone().applyQuaternion(q))
    return { chain: ['UpperArm', 'LowerArm', 'Hand'].map((n) => b[sd + n]), p, q, card: true, hand: true, sd }
  }

  // the photo hangs in front of her chest; `card` and `cardTurn` in a pose say where
  placeCard() {
    const c = this.x.card
    if (!c || !this.act.photo) return
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...this.x.cardTurn, 'YXZ')).setPosition(...c)
    const at = new V().setFromMatrixPosition(this.body.chest.matrixWorld)
    // follows her chest's place, but only half of its turning, as arms soften it
    const back = this.girl.rigs.body.scene.quaternion.clone().invert() // her model is built facing away
    const turn = this.girl.root.getWorldQuaternion(new Q()).slerp(this.body.chest.getWorldQuaternion(new Q()).multiply(back), 0.5)
    this.card.compose(at, turn, new V(1, 1, 1)).multiply(m)
  }

  update(dt, pointer, calm) {
    const { act, x, g, v, gv, body, face } = this
    if (!act) return
    this.time += dt
    this.clock += dt / PACE
    const t = this.time
    this.runBeats(calm)

    // 1. acting: a soft-start spring per part, started one after another
    const goal = this.goal.pose
    const since = this.clock - (this.goal.t0 ?? -9)
    const n = Math.max(1, Math.ceil(dt / 0.008))
    const h = dt / n
    for (const k in goal) {
      const [delay, w, z] = FEEL(k)
      x[k] ??= [...goal[k]]
      g[k] ??= [...x[k]]
      v[k] ??= [0, 0, 0]
      gv[k] ??= [0, 0, 0]
      const go = since >= delay * (this.goal.slow ?? 1)
      const wk = w / (this.goal.slow ?? 1) / PACE
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
        if (go) {
          gv[k][j] += (wk * wk * 6 * (goal[k][j] - g[k][j]) - 4.9 * wk * gv[k][j]) * h
          g[k][j] += gv[k][j] * h
        }
        v[k][j] += (wk * wk * 1.7 * (g[k][j] - x[k][j]) - 2.6 * wk * z * v[k][j]) * h
        x[k][j] += v[k][j] * h
      }
    }

    // 3. small life
    const life = calm ? 0.25 : 1
    const sigh = this.clock - this.sigh
    const breath = sigh > 0 && sigh < 3.6 ? Math.sin((sigh / 3.6) ** 0.72 * Math.PI) ** 2 : 0 // in quickly, out slowly
    this.deep1 += (breath - this.deep1) * Math.min(1, dt * 9) // twice smoothed, so a new sigh can start during an old one
    this.deep += (this.deep1 - this.deep) * Math.min(1, dt * 9)
    const deep = this.deep
    this.typing += ((this.goal.typing ? 1 : 0) - this.typing) * Math.min(1, dt * 4)
    const br = Math.sin(t * 1.62) * 0.5 + Math.sin(t * 1.62 - 0.6) * 0.5 + deep * 2.6
    const follow = this.goal.look ?? 0
    this.lookSoft.lerp(this.look.copy(pointer).multiplyScalar(follow * life), 1 - Math.exp(-dt * 6))
    this.lookNow.lerp(this.lookSoft, 1 - Math.exp(-dt * 7))
    const L = this.lookNow
    const add = {
      spine: [0.008 * br, 0, 0], chest: [0.02 * br, 0, 0],
      neck: [-0.008 * br + L.y * 0.05, L.x * 0.08, 0], head: [-0.01 * br + L.y * 0.08, L.x * 0.13, -L.x * 0.02],
      leftShoulder: [0, 0, -0.02 * br], rightShoulder: [0, 0, 0.02 * br],
    }
    const dart = Math.floor(t * 1.15 + Math.sin(Math.floor(t * 0.7)) * 0.5)
    const dx = 0.005 * Math.sin(dart * 12.9) * life + L.x * 0.07
    const dy = 0.004 * Math.sin(dart * 78.2) * life + L.y * 0.03
    add.leftEye = add.rightEye = [dy, dx, 0]
    for (const sd of ['left', 'right']) {
      const s = sd === 'left' ? 1 : -1
      ;['Index', 'Middle', 'Ring', 'Little'].forEach((f, i) => {
        let d = 0.04 * noise(t * 0.7, i * 0.6 + (s > 0 ? 0 : 5))
        d += this.typing * this.tap(t, i + (s > 0 ? 0 : 4))
        add[`${sd}${f}Proximal`] = [0, 0, s * d]
      })
    }

    const e = new THREE.Euler()
    for (const k in x) {
      const a = add[k] ?? [0, 0, 0]
      body[k]?.quaternion.setFromEuler(e.set(x[k][0] + a[0], x[k][1] + a[1], x[k][2] + a[2], 'YXZ'))
    }
    body.upperChest?.quaternion.identity()

    // 2. recorded human motion on top
    body.hips.position.copy(this.hipsRest)
    if (act.mocap) {
      const clip = this.mocap[act.mocap]
      const amount = (act.mocapAmount ?? 1) * life
      const mt = t * (act.mocapSpeed ?? 1)
      const q = new Q()
      const id = new Q()
      for (const k in MOCAP) {
        const track = clip.parts[k]
        if (!track || !body[k]) continue
        track(mt, q)
        body[k].quaternion.multiply(id.identity().slerp(q, Math.min(1, MOCAP[k] * amount)))
      }
      if (clip.parts.hipsPos) {
        const p = clip.parts.hipsPos(mt, new V())
        const s = amount * (act.seat ? 0.15 : 0.8)
        body.hips.position.x += THREE.MathUtils.clamp(p.x * s, -0.035, 0.035)
        body.hips.position.y += THREE.MathUtils.clamp(p.y * s, -0.02, 0.004)
        body.hips.position.z += THREE.MathUtils.clamp(p.z * s, -0.03, 0.03)
      }
    }
    if (!act.seat) body.hips.position.y -= 0.007 // soft knees, so the legs always reach the floor
    this.girl.rigs.body.scene.updateMatrixWorld(true)

    // 4. contact
    this.placeCard()
    this.reached += ((this.goal.reach ?? 0) - this.reached) * Math.min(1, dt * 7)
    for (const pin of this.pins) this.hold(pin, t)

    // face and hair follow the body's head
    const { face: faceRig, hair } = this.girl.rigs
    const headAt = body.head.getWorldPosition(new V())
    const inv = this.girl.root.matrixWorld.clone().invert()
    headAt.applyMatrix4(inv)
    for (const rig of [faceRig, hair]) {
      for (const k of HEAD_CHAIN) if (rig.bones[k] && body[k]) rig.bones[k].quaternion.copy(body[k].quaternion)
      rig.scene.updateMatrixWorld(true)
      const p = rig.bones.head.getWorldPosition(new V()).applyMatrix4(inv)
      rig.scene.position.add(headAt.clone().sub(p))
      rig.scene.updateMatrixWorld(true)
    }

    // hair and jacket strings
    for (const rig of [hair, this.girl.rigs.body]) {
      if (this.settle) {
        rig.springs?.reset()
        rig.scene.updateMatrixWorld(true)
        for (let i = 0; i < 40; i++) rig.springs?.update(1 / 60)
      } else rig.springs?.update(Math.min(dt, 1 / 30))
    }
    this.settle = false

    this.updateFace(dt, t, calm)
  }

  tap(t, i) { // bursts of keys with pauses to think
    const burst = Math.sin(t * 1.3) + Math.sin(t * 0.47 + 1) > -0.35
    return burst ? 0.4 * Math.max(0, Math.sin(t * (15 + (i % 4) * 2.3) + i * 2.1)) ** 2 : 0
  }

  // two-bone reach: bend the elbow or knee, then swing the limb until its end is on the spot
  hold(pin, t) {
    const [U, M, E] = pin.chain
    const target = pin.p.clone()
    const turn = pin.q.clone()
    if (pin.card) {
      const q = new Q().setFromRotationMatrix(this.card)
      target.applyMatrix4(this.card)
      turn.premultiply(q)
    } else if (pin.base) {
      pin.base.updateWorldMatrix(true, false)
      const p = new V()
      const q = new Q()
      pin.base.matrixWorld.decompose(p, q, new V())
      target.applyQuaternion(q).add(p)
      turn.premultiply(q)
    } else if (pin.hand && this.act.beats[0].typing) { // hands wander over the keys
      const s = pin.sd === 'left' ? 0 : 3
      target.x += this.typing * 0.014 * noise(t * 1.7, s)
      target.y += this.typing * 0.004 * noise(t * 4.3, s + 1)
      target.z += this.typing * 0.007 * noise(t * 1.4, s + 2)
    }
    const reach = this.reachAt && pin.hand && pin.sd === 'right' ? this.reached : 0
    if (reach) target.lerp(this.reachAt, reach)
    const at = (b) => new V().setFromMatrixPosition(b.matrixWorld)
    const a = at(U)
    let b = at(M)
    let c = at(E)
    const l1 = a.distanceTo(b)
    const l2 = b.distanceTo(c)
    const d = THREE.MathUtils.clamp(a.distanceTo(target), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.9985)
    const want = Math.acos(THREE.MathUtils.clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1))
    const u = a.clone().sub(b).normalize()
    const w = c.clone().sub(b).normalize()
    const now = Math.acos(THREE.MathUtils.clamp(u.dot(w), -1, 1))
    const axis = u.clone().cross(w)
    if (axis.lengthSq() > 1e-8) turnWorld(M, new Q().setFromAxisAngle(axis.normalize(), want - now))
    c = at(E)
    turnWorld(U, new Q().setFromUnitVectors(c.sub(a).normalize(), target.clone().sub(a).normalize()))
    const pq = E.parent.getWorldQuaternion(new Q()).invert()
    E.quaternion.copy(pq.multiply(turn))
    if (reach) E.quaternion.slerp(new Q(), reach) // the hand goes on in line with the arm
    E.updateMatrixWorld(true)
    if (import.meta.env.DEV) pin.miss = at(E).distanceTo(target)
  }

  runBeats(calm) {
    const { beats, idle } = this.act
    while (this.beat + 1 < beats.length && this.clock >= beats[this.beat + 1].at) {
      this.beat += 1
      this.setGoal(beats[this.beat])
    }
    if (this.beat + 1 < beats.length || !idle) return
    // after the scripted part she keeps living: random small beats, never the same one twice in a row
    this.nextRandom ??= this.clock + 1.6 + Math.random() * 1.4
    if (this.clock < this.nextRandom || calm) return
    let i = Math.floor(Math.random() * idle.length)
    if (i === this.lastIdle) i = (i + 1) % idle.length
    this.lastIdle = i
    this.setGoal(idle[i])
    this.nextRandom = this.clock + (idle[i].hold ?? 2.4) * (0.85 + Math.random() * 0.5)
  }

  setGoal(b) {
    const old = this.goal?.pose
    this.goal = { ...b, t0: this.clock }
    if (b.sigh) this.sigh = this.clock
    // people blink when they turn their head
    if (old && Math.abs(old.head[1] - b.pose.head[1]) + Math.abs(old.head[0] - b.pose.head[0]) > 0.2 && Math.random() < 0.8)
      this.blinkAt = this.time + 0.04
    this.onBeat?.(b)
  }

  updateFace(dt, t, calm) {
    const { face } = this
    const want = { blink: 0.2, sad: 0.25, blush: 0, ...this.goal.face }
    face.blink += (want.blink - face.blink) * Math.min(1, dt * 8)
    face.sad += (want.sad - face.sad) * Math.min(1, dt * 5)
    face.blush += (want.blush - face.blush) * Math.min(1, dt * 2.6)
    if (t > this.nextBlink) {
      this.blinkAt = t
      this.nextBlink = t + 4 + Math.random() * 4.5
    }
    const u = t - this.blinkAt
    const lid = u < 0 || u > 0.42 || calm ? 0 : u < 0.12 ? smooth(u / 0.12) : 1 - smooth((u - 0.12) / 0.3)
    const blink = Math.max(face.blink, lid)
    for (const m of this.girl.rigs.face.meshes) {
      if (!m.morphTargetInfluences?.length) continue
      m.morphTargetInfluences[0] = blink
      m.morphTargetInfluences[1] = face.sad * (1 - lid * 0.5)
    }
    this.girl.blush.opacity = face.blush * 0.55
  }
}

const pq = new Q()
function turnWorld(bone, dq) {
  bone.parent.getWorldQuaternion(pq)
  bone.quaternion.premultiply(pq.clone().invert().multiply(dq).multiply(pq))
  bone.updateMatrixWorld(true)
}
