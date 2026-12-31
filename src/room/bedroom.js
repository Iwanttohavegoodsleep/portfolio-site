// Her room, split into sets (SETS below), so each part of the page shows only its own things.
// Everything solid in a set is merged into two meshes (surfaces and ink lines); only things that change stay separate.
import * as THREE from 'three'
import { signal, setSignalTime, WAVES, STATIC, RINGS, HEART, THREAD } from './signals.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const V = THREE.Vector3
const HALF = Math.PI / 2
// which sets are out in each part. `core` is the shell and what lies on the floor
const SETS = {
  opening: ['desk', 'bed', 'posters'], skills: ['desk', 'bed', 'posters'], about: ['desk', 'bed', 'posters'], contact: ['desk', 'bed', 'posters'],
  projects: ['tv'], certificates: ['certs'], github: ['bed', 'year'],
}
export const HEAD_FONT = '"Archivo Black", "Arial Black", sans-serif'
export const MONO = '"Room Mono", ui-monospace, monospace'

const drawing = (w, h, draw) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
export function cover(x, im, X, Y, W, H, focus = 0.5) { // fill a frame without stretching the face
  const k = Math.max(W / im.width, H / im.height)
  const w = W / k
  const h = H / k
  x.drawImage(im, (im.width - w) * focus, (im.height - h) / 2, w, h, X, Y, W, H)
}
const wrap = (x, text, width) => text.split(' ').reduce((lines, word) => {
  const next = `${lines.at(-1)} ${word}`.trim()
  if (x.measureText(next).width > width && lines.at(-1)) lines.push(word)
  else lines[lines.length - 1] = next
  return lines
}, [''])

const LILAC = '#dccbff'
const glass = (x, w, h) => { // dark glass, a little light in the middle
  const g = x.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.62)
  g.addColorStop(0, '#3d2088')
  g.addColorStop(1, '#170a35')
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
}
// one skill group: as big as it fits
const screenArt = (title, items) => drawing(1024, 794, (x, w, h) => {
  glass(x, w, h)
  x.fillStyle = '#f6f1ff'
  x.font = `94px ${HEAD_FONT}`
  x.fillText(title, 52, 136, w - 104)
  const two = items.length > 5
  const rows = two ? Math.ceil(items.length / 2) : items.length
  const step = Math.min(118, 580 / rows)
  x.font = `bold ${two ? 62 : 66}px ${MONO}`
  x.fillStyle = LILAC
  items.forEach((t, i) => {
    const col = two ? Math.floor(i / rows) : 0
    x.fillText(t, 52 + col * 480, 256 + (i % rows) * step, two ? 440 : w - 104)
  })
})
// her own computer: a terminal, small and dim. It types, waits, and starts again
const terminal = (lines) => {
  const all = lines.join('\n')
  let last = ''
  let ink
  const draw = (count, cursor) => {
    const [x, w, h] = ink
    glass(x, w, h)
    x.font = `27px ${MONO}`
    const shown = all.slice(0, count).split('\n')
    shown.forEach((l, i) => {
      x.fillStyle = lines[i].startsWith('>') ? LILAC : '#8a6cd6'
      x.fillText(l, 44, 72 + i * 43)
    })
    if (!cursor) return
    x.fillStyle = LILAC
    x.fillRect(48 + x.measureText(shown.at(-1)).width, 50 + (shown.length - 1) * 43, 17, 30)
  }
  const map = drawing(800, 620, (...a) => { ink = a; draw(all.length, true) })
  map.userData.type = (t) => {
    const beat = Math.floor(t * 9) // nine small steps a second are enough for typing
    const u = (beat / 9) % (all.length / 13 + 9)
    const count = Math.min(all.length, Math.floor(u * 13))
    const cursor = count < all.length || beat % 9 < 5
    const now = `${count} ${cursor}`
    if (now === last) return
    last = now
    draw(count, cursor)
    map.needsUpdate = true
  }
  return map
}

// a certificate as dark film: the real scan in the colours of her screens, with its file name under it
const TONES = Array.from({ length: 256 }, (_, v) => {
  const u = v / 255
  const [a, b, t] = u < 0.5 ? [[15, 8, 32], [88, 52, 176], u * 2] : [[88, 52, 176], [226, 212, 255], u * 2 - 1]
  return a.map((n, i) => n + (b[i] - n) * t)
})
const film = (c, i, im, big) => drawing(big ? 960 : 704, big ? 654 : 492, (x, w, H) => {
  const h = H - 52
  x.fillStyle = '#0b0617'
  x.fillRect(0, 0, w, H)
  if (im) {
    const k = Math.max(w / im.width, h / im.height)
    x.drawImage(im, (im.width - w / k) / 2, (im.height - h / k) * 0.35, w / k, h / k, 0, 0, w, h)
    const d = x.getImageData(0, 0, w, h)
    const p = d.data
    let sum = 0
    for (let j = 0; j < p.length; j += 16) sum += p[j] * 0.3 + p[j + 1] * 0.59 + p[j + 2] * 0.11
    const light = sum / (p.length / 16) > 100 // white paper becomes dark
    for (let j = 0; j < p.length; j += 4) {
      const v = p[j] * 0.3 + p[j + 1] * 0.59 + p[j + 2] * 0.11
      const t = TONES[Math.round(light ? 255 * (1 - v / 255) ** 0.6 : v)] // thin print on white paper stays readable
      p[j] = t[0]
      p[j + 1] = t[1]
      p[j + 2] = t[2]
    }
    x.putImageData(d, 0, 0)
  } else {
    glass(x, w, h)
    x.strokeStyle = '#6b48c4'
    x.lineWidth = 3
    x.strokeRect(30, 30, w - 60, h - 60)
    x.fillStyle = '#eee4ff'
    x.textAlign = 'center'
    let size = big ? 78 : 60
    let lines
    do {
      x.font = `${size}px ${HEAD_FONT}`
      lines = wrap(x, c.name, w - 130)
      size -= 2
    } while (lines.length > 3 || lines.some((l) => x.measureText(l).width > w - 126))
    lines.forEach((l, j) => x.fillText(l, w / 2, h * 0.44 + (j - (lines.length - 1) / 2) * size * 1.18 + size * 0.3))
    x.font = `bold ${big ? 30 : 26}px ${MONO}`
    x.fillStyle = '#b79bf5'
    x.fillText(`${c.issuer}   ${c.date}`, w / 2, h - 66, w - 110)
  }
  x.fillStyle = 'rgba(6,3,14,.3)'
  for (let y = 0; y < h; y += 6) x.fillRect(0, y, w, 2)
  x.strokeStyle = big ? '#c9a0ff' : '#5a3f9c'
  x.lineWidth = big ? 6 : 4
  x.strokeRect(2, 2, w - 4, h - 4)
  x.textAlign = 'left'
  x.font = `bold ${big ? 27 : 28}px ${MONO}`
  x.fillStyle = big ? '#f1ecfb' : '#bda8ea'
  let name = `${String(i + 1).padStart(2, '0')} ${c.name.toLowerCase()}`
  while (x.measureText(name).width > w - 8) name = `${name.replace(/…$/, '').slice(0, -1).trimEnd()}…`
  x.fillText(name, 2, H - 14)
})

export function buildBedroom({ skills, certificates, projects, days, posters, sleepy, terminal: typed, facts }) {
  const room = new THREE.Group()
  const sets = {}
  let set
  const into = (name) => { // everything made after this belongs to that set
    set = sets[name] ??= { group: new THREE.Group(), solids: [], inks: [] }
    room.add(set.group)
  }
  into('core')
  const m = new THREE.Matrix4()
  const add = (geo, color, x, y, z, ry = 0, rz = 0, rx = 0, ink = true) => {
    m.compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(1, 1, 1))
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    const c = new THREE.Color(color)
    const n = g.attributes.position.count
    const cols = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) cols.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    set.solids.push(g.applyMatrix4(m))
    if (ink) set.inks.push(new THREE.EdgesGeometry(geo, 35).applyMatrix4(m))
  }
  const box = (w, h, d, r = 0.015) => new RoundedBoxGeometry(w, h, d, 2, r)
  const block = (w, h, d) => new THREE.BoxGeometry(w, h, d)
  const tube = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s)
  const picture = (map, w, h, x, y, z, ry = 0, rz = 0, lit = true, tint = '#fff') => {
    const Mat = lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new Mat({ map, color: tint }))
    p.position.set(x, y, z)
    p.rotation.set(0, ry, rz, 'YXZ')
    set.group.add(p)
    return p
  }

  // shell
  add(block(5, 0.05, 6.6), '#120e1b', 0, -0.025, 1.3)
  add(block(5, 3, 0.05), '#221b34', 0, 1.5, -1.75)
  add(block(0.05, 3, 6.6), '#221b34', -2.2, 1.5, 1.3)
  add(block(0.05, 3, 6.6), '#221b34', 2.35, 1.5, 1.3)
  for (let i = 0; i < 21; i++) add(block(5, 0.004, 0.006), '#1b1626', 0, 0.002, -1.6 + i * 0.3, 0, 0, 0, false)

  into('desk')
  // desk and stool
  add(box(2.3, 0.05, 0.72), '#40365a', 0, 0.62, -1.33)
  for (const x of [-1.1, 1.1]) add(box(0.05, 0.62, 0.68), '#312945', x, 0.31, -1.33)
  add(tube(0.17, 0.17, 0.05, 28), '#312945', -0.4, 0.385, -0.66)
  add(tube(0.025, 0.025, 0.36, 12), '#221c30', -0.4, 0.18, -0.66)
  add(tube(0.15, 0.17, 0.02, 28), '#221c30', -0.4, 0.01, -0.66)

  // five monitors, one per skill group, all where she can't block them, and her own at the lower left
  const spots = [[0.06, 0.65, -1.4, 0.68, 0.54, 0], [-0.7, 1.12, -1.42, 0.62, 0.49, 0.16], [0.76, 0.65, -1.36, 0.62, 0.49, -0.2],
    [0, 1.2, -1.45, 0.62, 0.49, 0], [0.7, 1.16, -1.43, 0.62, 0.49, -0.16], [-0.7, 0.65, -1.36, 0.6, 0.46, 0.22]]
  const screens = spots.map(([x, y, z, w, h, ry], i) => {
    add(box(w, h, 0.4, 0.03), '#4d4465', x, y + h / 2, z, ry)
    const idle = signal([WAVES, STATIC, HEART, RINGS, WAVES][i] ?? STATIC, 640, 496, '#fff', i * 1.7)
    const s = picture(skills[i] ? screenArt(skills[i].short ?? skills[i].group, skills[i].items) : terminal(typed), w * 0.86, h * 0.8,
      x + Math.sin(ry) * 0.204, y + h * 0.54, z + Math.cos(ry) * 0.204, ry, 0, false)
    if (skills[i]) Object.assign(s.userData, { skill: i, text: s.material, idle })
    const lamp = new THREE.SphereGeometry(0.007, 8, 8)
    add(lamp, '#c9a8ff', x + w * 0.38, y + h * 0.07, z + 0.206, 0, 0, 0, false)
    return s
  })

  // keyboard, cans, noodle cups, books
  add(box(0.46, 0.022, 0.15, 0.008), '#575069', -0.36, 0.657, -1.06)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++)
    add(block(0.029, 0.008, 0.022), (i * 5 + j * 3) % 11 ? '#8a83a0' : '#a88be8', -0.36 - 0.187 + j * 0.034, 0.672, -1.11 + i * 0.031, 0, 0, 0, false)
  const can = (x, z, c, y = 0.645, lying = 0) =>
    add(tube(0.031, 0.031, 0.115, 16), c, x, y + (lying ? 0.031 : 0.058), z, lying * 0.7, lying ? HALF : 0)
  can(-0.72, -1.08, '#7e57d6'); can(-0.8, -1.03, '#c5bdd8'); can(1.02, -1.02, '#7e57d6'); can(1.09, -1.08, '#4b4358')
  const cup = (x, y, z) => {
    add(tube(0.058, 0.043, 0.095, 20), '#ece6f5', x, y + 0.048, z)
    add(tube(0.0555, 0.051, 0.03, 20), '#8f63d8', x, y + 0.052, z)
  }
  cup(0.43, 0.645, -1.04); cup(-0.92, 0.645, -1.08)
  const books = (x, y, z, n) => {
    const c = ['#5a4a86', '#a79fbb', '#2d2740', '#7d5bc4', '#4a4260']
    for (let i = 0; i < n; i++) add(block(0.2, 0.028, 0.28), c[i % 5], x + Math.sin(i * 7) * 0.015, y + 0.014 + i * 0.029, z, Math.sin(i * 5) * 0.22)
  }
  books(1, 0.645, -1.3, 6)
  // on the floor between the desk and the bed
  can(-1.3, 0.25, '#7e57d6', 0, 1); can(-1.12, 0.05, '#c5bdd8', 0, 1); can(-1.45, -0.1, '#7e57d6', 0)
  can(0.85, 0.2, '#c5bdd8', 0, 1); can(0.98, -0.1, '#7e57d6', 0)
  cup(-1, 0, 0.32); cup(-1.2, 0, -0.35)
  books(-1.75, 0, -1.45, 15); books(-1.98, 0, -1.2, 9); books(-1.5, 0, -1.5, 7)

  into('bed')
  // bed, pillows, two cat plushies, clothes on the floor
  add(box(1.02, 0.3, 2.1, 0.03), '#2f2840', 1.78, 0.15, -0.55)
  add(box(1, 0.2, 2.06, 0.07), '#8a80a6', 1.78, 0.36, -0.55)
  add(box(0.98, 0.12, 1.25, 0.055), '#4d4170', 1.76, 0.47, -0.1)
  add(box(0.72, 0.14, 0.4, 0.065), '#c9c1da', 1.8, 0.53, -1.33, 0.1)
  add(box(0.6, 0.13, 0.36, 0.06), '#a99fc0', 1.72, 0.6, -1.4, -0.15, 0, 0.3)
  const eyes = []
  for (const [x, y, z, s] of [[1.95, 0.62, -0.9, 1], [2.05, 0.6, 0.2, 0.8]]) {
    add(new THREE.SphereGeometry(0.12 * s, 20, 16), '#1f1a2c', x, y, z)
    for (const d of [-1, 1]) {
      add(new THREE.ConeGeometry(0.035 * s, 0.08 * s, 4), '#1f1a2c', x, y + 0.125 * s, z + d * 0.06 * s)
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014 * s, 10, 8), new THREE.MeshBasicMaterial({ color: '#d9c7ff' }))
      eye.position.set(x - 0.112 * s, y + 0.02 * s, z + d * 0.04 * s)
      set.group.add(eye)
      eyes.push(eye)
    }
  }
  for (let i = 0; i < 9; i++) {
    const g = new THREE.IcosahedronGeometry(0.17, 2)
    const p = g.attributes.position
    for (let j = 0; j < p.count; j++) {
      const n = 1 + 0.18 * Math.sin(p.getX(j) * 31 + i) * Math.cos(p.getZ(j) * 27 + i * 2)
      p.setXYZ(j, p.getX(j) * n, p.getY(j) * n * 0.42, p.getZ(j) * n)
    }
    g.computeVertexNormals()
    add(g, ['#3a3150', '#6b5f86', '#1f1a2c'][i % 3], 1.02 + Math.sin(i * 2.4) * 0.16, 0.06 + i * 0.022, 0.62 + Math.cos(i * 2.1) * 0.16, i, 0, 0, false)
  }

  into('desk')
  // cables
  const cable = (pts, c = '#0d0a14', thick = 0.011) => add(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map((p) => new V(...p))), pts.length * 3 + 20, thick, 6), c, 0, 0, 0, 0, 0, 0, false)
  cable([[-0.3, 0.6, -1.6], [-0.5, 0.2, -1.1], [-0.9, 0.012, -0.6], [-0.4, 0.012, -0.1], [-0.9, 0.012, 0.5], [-1.7, 0.012, 0.9]])
  cable([[0.2, 0.6, -1.6], [0.4, 0.15, -1], [0.1, 0.012, -0.6], [0.6, 0.012, -0.2], [0.3, 0.012, 0.5], [0.8, 0.012, 1.4]])
  cable([[0, 0.6, -1.6], [0.1, 0.2, -1.2], [-0.4, 0.012, -0.8], [0.2, 0.012, -0.4], [-0.5, 0.012, 0.3], [-0.2, 0.012, 1.2]], '#5b3aa6')
  cable([[-0.36, 1.66, -1.55], [-0.5, 2.1, -1.6], [-0.9, 2.4, -1.65], [-1.2, 3, -1.65]])
  cable([[0.36, 1.68, -1.55], [0.6, 2, -1.6], [0.5, 2.5, -1.65], [0.9, 3, -1.65]])
  cable([[0.69, 1.1, -1.55], [1, 1.5, -1.62], [1.2, 2.2, -1.68], [1, 3, -1.68]], '#5b3aa6')
  cable([[-0.68, 1.1, -1.55], [-1.05, 1.4, -1.62], [-1.1, 2, -1.68], [-0.7, 3, -1.68]])

  // more wires than anyone needs
  const WIRE = '#33284f'
  for (const [a, b, c, thick] of [
    [[-1.5, 3, -1.6], [-1.75, 2, -1.62], [-1.32, 1.6, -1.6], 0.012], [[-0.9, 3, -1.6], [-0.5, 2.3, -1.5], [-0.78, 1.6, -1.5], 0.009],
    [[-0.2, 3, -1.6], [0.32, 2.4, -1.5], [0.12, 1.68, -1.5], 0.013], [[0.25, 3, -1.6], [-0.4, 2.2, -1.5], [-0.1, 1.68, -1.5], 0.008],
    [[1.1, 3, -1.6], [0.5, 2.3, -1.5], [0.76, 1.64, -1.5], 0.012], [[-1.9, 3, -1.62], [-0.6, 1.9, -1.55], [0.62, 1.66, -1.5], 0.007],
    [[-1.35, 1.2, -1.56], [-1.75, 0.6, -1.4], [-1.3, 0.012, -0.8], 0.011], [[-1.1, 0.9, -1.56], [-1.4, 0.4, -1.4], [-1.7, 0.012, -0.5], 0.009],
  ]) cable([a, b, c], WIRE, thick)
  // three small spare screens beside the desk
  for (const [x, y, w, h, kind] of [[-1.42, 1.38, 0.34, 0.26, WAVES], [-1.33, 1.03, 0.27, 0.21, STATIC], [-1.6, 1.09, 0.14, 0.12, HEART]]) {
    add(box(w + 0.05, h + 0.06, 0.14, 0.012), '#3a3150', x, y, -1.62)
    picture(null, w, h, x, y + 0.008, -1.547).material = signal(kind, 320, 250, '#c9c2da', x)
  }

  into('posters')
  // outside: a moon, wires, nobody
  const view = drawing(720, 600, (x, w, h) => {
    const sky = x.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#0d0720')
    sky.addColorStop(1, '#4a2a86')
    x.fillStyle = sky
    x.fillRect(0, 0, w, h)
    x.fillStyle = '#cdb8f5'
    x.beginPath()
    x.arc(470, 170, 74, 0, 7)
    x.fill()
    x.strokeStyle = x.fillStyle = '#08050f'
    const poles = [150, 560]
    for (const p of poles) {
      x.fillRect(p - 6, 120, 12, h)
      for (const y of [160, 205, 250]) x.fillRect(p - 74, y, 148, 7)
    }
    x.lineWidth = 3
    for (const y of [160, 205, 250]) for (const d of [-68, 68]) {
      for (const [a, b] of [[-300, poles[0]], [poles[0], poles[1]], [poles[1], 1010]]) {
        x.beginPath()
        x.moveTo(a + d, y)
        x.quadraticCurveTo((a + b) / 2 + d, y + 86, b + d, y)
        x.stroke()
      }
    }
    ;[70, 118, 56, 96, 142, 62, 108, 80].forEach((t, i) => x.fillRect(i * 90, h - t, 91, t))
    x.fillStyle = '#a98bf0'
    for (let i = 0; i < 5; i++) x.fillRect(38 + i * 151, h - 40 - (i * 17 % 30), 8, 11)
  })
  add(box(1.02, 0.86, 0.05, 0.01), '#0d0a14', 1.62, 1.66, -1.72)
  picture(view, 0.94, 0.78, 1.62, 1.66, -1.692, 0, 0, false, '#b9b0cc')
  add(block(0.022, 0.78, 0.02), '#0d0a14', 1.62, 1.66, -1.685)
  add(block(0.94, 0.018, 0.02), '#0d0a14', 1.62, 1.66, -1.685)

  // the secret: a sleepy photo with a sticky note. Hidden until About, so it doesn't spoil the joke
  const secret = []
  if (sleepy) {
    secret.push(picture(drawing(300, 372, (x, w, h) => {
      x.fillStyle = '#f4effb'
      x.fillRect(0, 0, w, h)
      cover(x, sleepy, 14, 14, 272, 320)
    }), 0.17, 0.21, -1.18, 1.12, -1.712, 0, 0.09, false, '#a894d6'))
    secret.push(picture(drawing(200, 200, (x, w, h) => {
      x.fillStyle = '#b48cff'
      x.fillRect(0, 0, w, h)
      x.fillStyle = '#1b1628'
      x.font = `bold 40px ${MONO}`
      x.textAlign = 'center'
      posters.sticky.forEach((l, i) => x.fillText(l, 100, 90 + i * 50))
    }), 0.085, 0.085, -1.27, 1.03, -1.709, 0, -0.12, false, '#a894d6'))
  }

  // a soft glow around everything that shines; `flat` is the way the wall faces
  const haloMap = drawing(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.35, '#666')
    g.addColorStop(1, '#000')
    x.fillStyle = g
    x.fillRect(0, 0, 64, 64)
  })
  const glows = (list, flat) => {
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: haloMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), list.length)
    const q = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), flat)
    list.forEach((o, i) => {
      mesh.setMatrixAt(i, m.compose(new V(o.x, o.y, o.z), q, new V(o.size, o.size, 1)))
      mesh.setColorAt(i, o.tone)
    })
    set.group.add(mesh)
    return mesh
  }
  // the light of the screens on the wall behind them
  const shine = (x, y, z, size, k, flat) => glows([{ x, y, z, size, tone: new THREE.Color('#6a35d8').multiplyScalar(k) }], flat)
  into('desk')
  shine(0, 1.15, -1.715, 3.4, 0.4, 0)
  // Certificates: every file open on one big dark screen. The exam is a bit bigger than the rest
  into('certs')
  shine(-2.165, 1.36, 0.36, 4.4, 0.55, HALF)
  const PX = 0.0018 // the screen is drawn in pixels, 1392 by 652
  const DESK = { z: 0.36, y: 1.36 }
  const slab = new THREE.Mesh(new RoundedBoxGeometry(1420 * PX, 690 * PX, 0.05, 2, 0.016), new THREE.MeshLambertMaterial({ color: '#453a60' }))
  slab.rotation.y = HALF
  set.group.add(slab)
  const face = picture(drawing(64, 32, (x, w, h) => { x.fillStyle = '#0f0720'; x.fillRect(0, 0, w, h) }), 1392 * PX, 652 * PX, -2.13, DESK.y, DESK.z, HALF, 0, false)
  slab.position.set(-2.158, DESK.y, DESK.z)
  const papers = certificates.map((c, i) => {
    const big = i === 0
    const [w, h] = big ? [398, 271] : [304, 212.5] // with the file name under it
    const p = picture(film(c, i, null, big), w * PX, h * PX, -2.126, 0, 0, HALF, 0, false)
    p.userData = { certificate: i, home: new V(), lift: 0, size: [w * PX / 2, h * PX / 2], w, h }
    return p
  })
  const note = picture(drawing(796, 600, (x, w, h) => {
    x.fillStyle = '#0f0720'
    x.fillRect(0, 0, w, h)
    x.font = `bold 32px ${MONO}`
    facts.forEach(([a, b], i) => {
      x.fillStyle = '#8a6cd6'
      x.fillText(a, 0, 40 + i * 54)
      x.fillStyle = i ? '#bda8ea' : LILAC
      x.fillText(b, 190, 40 + i * 54, w - 190)
    })
  }), 398 * PX, 300 * PX, -2.126, 0, 0, HALF, 0, false)
  const thread = picture(null, 398 * PX, 80 * PX, -2.125, 0, 0, HALF)
  thread.material = signal(THREAD, 796, 160)
  const dead = picture(null, 304 * PX, 190 * PX, -2.126, 0, 0, HALF) // the empty place on the screen keeps searching
  dead.material = signal(STATIC, 420, 262, '#4a4458')
  // px, py: middle of a picture, counted from the top left corner of the screen
  const put = (p, px, py, W, H) => p.position.set(-2.126, DESK.y + (H / 2 - py) * PX, DESK.z + (W / 2 - px) * PX)
  const arrange = (tall) => { // phones: three by three, the names are in the list below it
    const [W, H] = tall ? [992, 700] : [1392, 652]
    face.scale.set(W / 1392, H / 652, 1)
    slab.scale.set((W + 28) / 1420, (H + 38) / 690, 1)
    note.visible = thread.visible = dead.visible = !tall
    papers.forEach((p, i) => {
      const { w, h } = p.userData
      const k = tall && !i ? 304 / 398 : 1
      p.userData.fit = k
      if (tall) put(p, 20 + 152 + (i % 3) * 324, 22 + 106 + Math.floor(i / 3) * 222, W, H)
      else if (!i) put(p, 18 + w / 2, 18 + h / 2, W, H)
      else put(p, 434 + 152 + ((i - 1) % 3) * 320, 18 + h / 2 + Math.floor((i - 1) / 3) * 213, W, H)
      p.userData.home.copy(p.position)
    })
    put(note, 18 + 199, 470, W, H)
    put(thread, 18 + 199, 530, W, H)
    thread.position.x += 0.001
    put(dead, 434 + 152 + 640, 18 + 95 + 426, W, H)
  }
  arrange(false)
  for (const [a, b, c, thick] of [
    [[-2.1, 3, 0.4], [-2.12, 2.4, 0.75], [-2.15, 1.98, 0.5], 0.012], [[-2.1, 3, 0.1], [-2.12, 2.5, -0.2], [-2.15, 1.98, 0.25], 0.008],
    [[-2.1, 3, -0.3], [-2.12, 2.3, 0.05], [-2.15, 1.98, -0.4], 0.013], [[-2.1, 3, -0.9], [-2.12, 2.3, -0.7], [-2.15, 1.8, -0.88], 0.009],
    [[-2.12, 2.3, -1.7], [-2.14, 1.7, -1.3], [-2.15, 1.55, -0.88], 0.008], [[-2.15, 0.76, 1.2], [-2.05, 0.3, 0.9], [-1.7, 0.012, 0.4], 0.012],
    [[-2.15, 0.76, -0.3], [-2, 0.25, -0.5], [-1.5, 0.012, -0.2], 0.01], [[-2.15, 0.76, 0.6], [-2.05, 0.2, 0.2], [-1.4, 0.012, 0.9], 0.008],
    [[-2.15, 0.9, -0.88], [-2.1, 0.5, -1.2], [-2, 0.012, -1.7], 0.012],
  ]) cable([a, b, c], WIRE, thick)

  // the projects corner: one old TV on a low cabinet. Each project is a channel
  into('tv')
  const TV = { x: -1.86, z: 1.42 }
  shine(-2.165, 1, TV.z, 2.9, 0.4, HALF)
  add(box(0.62, 0.36, 1.7, 0.02), '#211b30', TV.x, 0.18, TV.z)
  for (const d of [-0.42, 0.42]) add(box(0.02, 0.28, 0.76, 0.008), '#2a2340', TV.x + 0.31, 0.18, TV.z + d)
  add(box(0.5, 0.86, 1.12, 0.045), '#40375a', TV.x, 0.79, TV.z)
  add(box(0.03, 0.72, 0.94, 0.012), '#221c30', TV.x + 0.245, 0.83, TV.z)
  for (let i = 0; i < 3; i++) add(tube(0.013, 0.013, 0.014, 12), '#c9a8ff', TV.x + 0.254, 0.425, TV.z - 0.44 + i * 0.055, 0, HALF, 0, false)
  for (let i = 0; i < 9; i++) add(block(0.008, 0.028, 0.008), '#312945', TV.x + 0.252, 0.425, TV.z + 0.24 + i * 0.024, 0, 0, 0, false)
  add(box(0.24, 0.06, 0.24, 0.01), '#221c30', TV.x + 0.12, 0.39, TV.z + 0.7) // console, with a memory card in it
  add(block(0.02, 0.018, 0.05), '#a35bff', TV.x + 0.245, 0.395, TV.z + 0.74, 0, 0, 0, false)
  for (const [a, b, c, thick] of [
    [[-2, 3, 1.75], [-2.08, 2.1, 2.1], [-1.98, 1.22, 1.72], 0.013], [[-2, 3, 1.2], [-2.08, 2.2, 0.9], [-1.98, 1.22, 1.15], 0.01],
    [[-2, 3, 0.2], [-2.1, 1.9, 0.5], [-2, 1.1, 0.9], 0.008], [[-2, 0.5, 0.85], [-1.8, 0.1, 0.6], [-1.3, 0.012, 0.85], 0.011],
    [[-2.1, 2.6, 3], [-2.12, 2, 2.4], [-2, 1.15, 1.95], 0.009],
    [[-2, 3, 1.5], [-1.9, 2.2, 1.35], [-1.95, 1.2, 1.42], 0.016], [[-2, 3, 1.05], [-1.86, 2.4, 1.3], [-1.95, 1.2, 1.08], 0.007],
    [[-2, 3, 2.1], [-2, 2.3, 1.7], [-1.95, 1.2, 1.8], 0.01], [[-2.1, 3, -0.4], [-2.12, 2.2, 0.1], [-1.95, 1.2, 1], 0.006],
    [[-1.72, 1.24, 1.98], [-1.5, 0.7, 2.06], [-1.52, 0.012, 1.7], 0.012], [[-1.8, 1.23, 0.88], [-1.56, 0.8, 0.8], [-1.6, 0.4, 0.7], 0.008],
    [[-1.55, 0.35, 1.9], [-1.4, 0.05, 1.6], [-0.9, 0.012, 1.9], 0.013], [[-1.55, 0.3, 1.2], [-1.35, 0.03, 1.1], [-0.7, 0.012, 1.3], 0.01],
    [[-1.4, 0.012, 2.3], [-1.1, 0.02, 1.5], [-0.3, 0.012, 1.1], 0.009], [[-1.5, 0.3, 1.5], [-1.2, 0.02, 1.4], [-0.6, 0.012, 0.7], 0.007],
  ]) cable([a, b, c], WIRE, thick)

  const tvArt = document.createElement('canvas')
  tvArt.width = 1280 // drawn as 1024 by 768, sharper because it is looked at up close
  tvArt.height = 960
  const tvInk = tvArt.getContext('2d')
  tvInk.scale(1.25, 1.25)
  tvInk.fillStyle = '#1b1040'
  tvInk.fillRect(0, 0, 1024, 768)
  const tvMap = new THREE.CanvasTexture(tvArt)
  tvMap.colorSpace = THREE.SRGBColorSpace
  tvMap.anisotropy = 8
  const tv = picture(tvMap, 0.88, 0.66, TV.x + 0.264, 0.83, TV.z, HALF, 0, false)
  tv.userData.size = [0.44, 0.33]
  const shots = projects.map((p) => p.shots.map(() => null))
  const channel = { on: '', at: -9 }

  into('year')
  // the right wall: a year of real commits as blocks of light. The more that day, the further it sticks out
  const WALL = 2.325
  const SPEED = 38 // weeks per second when the year fills up
  const step = 0.0405
  const rise = 0.054
  const start = new Date(`${days[0][0]}T00:00:00Z`).getUTCDay()
  const weeks = Math.ceil((days.length + start) / 7)
  const zOf = (week) => 0.45 - (weeks - 1 - week) * step // the wall runs away from you, so week 0 is at the far end
  const long = weeks * step
  const middle = zOf((weeks - 1) / 2)
  add(block(0.012, rise * 7 + 0.05, long + 0.05), '#120e1c', WALL - 0.004, 1.9 - rise * 3, middle)
  const yearSpot = new THREE.Object3D() // where the year hangs, for keepClear in stage.js
  yearSpot.geometry = new THREE.PlaneGeometry(long, rise * 7)
  yearSpot.position.set(WALL, 1.9 - rise * 3, middle)
  yearSpot.rotation.y = -HALF
  set.group.add(yearSpot)
  const cell = new THREE.BoxGeometry(1, rise * 0.8, step * 0.8)
  const shade = new Float32Array(72) // front bright, sides darker, so the blocks read as solid
  for (let v = 0; v < 24; v++) shade.fill(v >= 4 && v < 8 ? 1 : v >= 8 && v < 12 ? 0.62 : 0.4, v * 3, v * 3 + 3)
  cell.setAttribute('color', new THREE.BufferAttribute(shade, 3))
  const commits = new THREE.InstancedMesh(cell, new THREE.MeshBasicMaterial({ vertexColors: true }), days.length)
  const tones = ['#2c2441', '#6a40cc', '#8f5cf5', '#b48dff', '#efe4ff'].map((c) => new THREE.Color(c))
  const halos = [] // soft light around everything that glows
  const info = days.map(([, count, level], i) => {
    const week = Math.floor((i + start) / 7)
    const y = 1.9 - ((i + start) % 7) * rise
    const deep = level ? 0.02 + level * 0.02 : 0.007
    commits.setMatrixAt(i, m.makeScale(deep, 1, 1).setPosition(WALL - 0.01 - deep / 2, y, zOf(week)))
    const d = { week, count, tone: tones[level], seed: (i * 7.31) % 6.28, k: 0 }
    if (count) halos.push({ day: d, x: WALL - 0.014 - deep, y, z: zOf(week), size: 0.13 + level * 0.035, tone: tones[Math.min(level, 3)], power: 0.3 + level * 0.07 })
    return d
  })
  commits.computeBoundingSphere()
  set.group.add(commits)

  const clear = (map, w, h, x, y, z, tint = '#fff') => {
    const p = picture(map, w, h, x, y, z, -HALF, 0, false, tint)
    Object.assign(p.material, { transparent: true, depthWrite: false })
    return p
  }
  clear(drawing(2048, 48, (x, w) => {
    x.fillStyle = '#b9a4ea'
    x.font = `bold 36px ${MONO}`
    let last = days[0][0].slice(0, 7)
    days.forEach(([date], i) => {
      if (date.slice(0, 7) === last) return
      last = date.slice(0, 7)
      const month = new Date(`${date}T00:00:00Z`).toLocaleString('en', { month: 'short', timeZone: 'UTC' })
      x.fillText(month, (Math.floor((i + start) / 7) / weeks) * w, 36)
    })
  }), long, long * 48 / 2048, WALL - 0.012, 1.975, middle)

  // her neon sign: the same year as a heartbeat. Weeks without commits are flat
  const sums = Array(weeks).fill(0)
  info.forEach((d) => { sums[d.week] += d.count })
  const most = Math.max(...sums)
  const beatMap = drawing(2048, 300, (x, w, h) => {
    x.fillStyle = '#000'
    x.fillRect(0, 0, w, h)
    const base = 190
    const s = w / weeks
    const line = new Path2D()
    line.moveTo(0, base)
    sums.forEach((n, i) => {
      if (!n) return
      const a = 34 + 116 * Math.sqrt(n / most)
      for (const [u, v] of [[0.08, 0], [0.24, 0.2], [0.52, -1], [0.78, 0.48], [0.94, 0]]) line.lineTo((i + u) * s, base + v * a)
    })
    line.lineTo(w, base)
    x.lineJoin = 'round'
    x.globalCompositeOperation = 'lighter'
    // green = glow, red = the tube itself
    for (const [wide, c] of [[54, 14], [38, 18], [26, 26], [16, 44]]) {
      x.lineWidth = wide
      x.strokeStyle = `rgb(0 ${c} 0)`
      x.stroke(line)
    }
    x.lineWidth = 7
    x.strokeStyle = 'rgb(255 0 0)'
    x.stroke(line)
  })
  beatMap.colorSpace = THREE.NoColorSpace
  const heart = new THREE.Mesh(new THREE.PlaneGeometry(long, long * 300 / 2048), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { map: { value: beatMap }, shown: { value: 1 }, beat: { value: -1 }, base: { value: 0.75 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      uniform sampler2D map; uniform float shown, beat, base; varying vec2 vUv;
      void main(){
        vec2 t = texture2D(map, vUv).rg;
        float behind = beat - vUv.x;
        float k = base + (behind > 0. ? 1.5 * exp(-behind * 9.) : 0.);
        float fade = smoothstep(0., .02, vUv.x) * smoothstep(1., .98, vUv.x) * step(vUv.x, shown);
        gl_FragColor = vec4((vec3(1., .62, .95) * t.r + vec3(.62, .13, .85) * t.g * 1.5) * k * fade, 1.);
      }`,
  }))
  heart.position.set(WALL - 0.02, 1.4, middle)
  heart.rotation.y = -HALF
  set.group.add(heart)

  const haloMesh = glows(halos, -HALF)

  // a shelf, a poster and her to-do list on the rest of that wall
  add(box(0.17, 0.022, 0.74, 0.006), '#5a4e74', WALL - 0.085, 0.98, 0.44)
  for (const z of [0.16, 0.72]) add(block(0.12, 0.05, 0.014), '#312945', WALL - 0.06, 0.945, z)
  const spines = ['#7d5bc4', '#cfc5e4', '#4a4260', '#a88be8', '#5a4a86', '#e6def4', '#3a3150', '#8f63d8']
  let at = 0.1
  for (let i = 0; i < 9; i++) {
    const thick = 0.018 + (i * 5 % 4) * 0.004
    const tallness = 0.14 + (i * 7 % 5) * 0.011
    add(block(0.11, tallness, thick), spines[i % 8], WALL - 0.075, 0.991 + tallness / 2, at + thick / 2, 0, 0, i === 8 ? -0.2 : 0)
    at += thick + (i === 7 ? 0.018 : 0.0015)
  }
  add(tube(0.034, 0.026, 0.05, 14), '#cfc5e4', WALL - 0.08, 1.016, 0.46) // a cactus, the one plant she can keep alive
  add(new THREE.SphereGeometry(0.031, 12, 10), '#5c7a6c', WALL - 0.08, 1.062, 0.46)
  add(new THREE.SphereGeometry(0.014, 10, 8), '#ff9fd0', WALL - 0.08, 1.096, 0.46)
  add(tube(0.031, 0.031, 0.115, 16), '#7e57d6', WALL - 0.075, 1.049, 0.57)
  add(tube(0.031, 0.031, 0.115, 16), '#c5bdd8', WALL - 0.09, 1.049, 0.645)
  add(new THREE.SphereGeometry(0.045, 16, 12), '#1f1a2c', WALL - 0.08, 1.034, 0.745)
  for (const d of [-1, 1]) add(new THREE.ConeGeometry(0.014, 0.034, 4), '#1f1a2c', WALL - 0.08, 1.082, 0.745 + d * 0.024)

  picture(drawing(400, 540, (x, w, h) => {
    x.fillStyle = '#1a1030'
    x.fillRect(0, 0, w, h)
    const g = x.createLinearGradient(0, 60, 0, 330)
    g.addColorStop(0, '#f3e8ff')
    g.addColorStop(1, '#8a4fe8')
    x.fillStyle = g
    x.beginPath()
    x.arc(200, 200, 132, 0, 7)
    x.fill()
    x.fillStyle = '#1a1030'
    for (let i = 0; i < 6; i++) x.fillRect(0, 214 + i * 22, w, 3 + i * 2.4)
    x.fillStyle = '#0b0714' // roofs under the moon
    ;[70, 120, 88, 150, 104, 64, 130, 92].forEach((t, i) => x.fillRect(i * 50, 410 - t, 51, t))
    x.fillStyle = '#ffd9f0'
    for (let i = 0; i < 9; i++) x.fillRect(16 + i * 43, 352 + (i * 37 % 40), 8, 10)
    x.fillStyle = '#e8dcff'
    x.fillRect(0, 410, w, 130)
    x.fillStyle = '#1a1030'
    x.textAlign = 'center'
    x.font = `64px ${HEAD_FONT}`
    x.fillText(posters.night, w / 2, 500, w - 40)
  }), 0.35, 0.47, WALL - 0.004, 1.06, -1.2, -HALF, 0.035)
  for (const [a, b, c, thick] of [
    [[2.2, 3, -1.5], [2.3, 2.3, -1.3], [2.31, 1.95, -1.5], 0.011], [[2.2, 3, 0.1], [2.3, 2.5, 0.4], [2.31, 1.96, 0.35], 0.012],
    [[2.2, 3, -0.6], [2.3, 2.4, -0.3], [2.31, 1.96, -0.6], 0.008], [[2.31, 1.55, 0.5], [2.25, 1.2, 1.1], [2.2, 0.3, 1.3], 0.01],
    [[2.31, 1.4, -1.62], [2.2, 0.9, -1.72], [1.9, 0.3, -1.72], 0.01],
  ]) cable([a, b, c], WIRE, thick)

  into('bed')
  // on the bed: a handheld she forgot to switch off, and her headphones
  add(box(0.09, 0.018, 0.17, 0.008), '#cfc5e4', 1.7, 0.542, 0.1, 0.9)
  const handheld = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.085), new THREE.MeshBasicMaterial({ color: '#b78cff' }))
  handheld.rotation.set(-HALF, 0, 0.9)
  handheld.position.set(1.7, 0.5525, 0.1)
  set.group.add(handheld)
  add(new THREE.TorusGeometry(0.075, 0.009, 8, 24, Math.PI * 1.15), '#8f63d8', 1.98, 0.545, -0.12, 0.4, 0, HALF)
  for (const d of [-1, 1]) add(tube(0.034, 0.034, 0.026, 16), '#221c30', 1.98 + d * 0.069, 0.55, -0.12 - d * 0.03, 0.4, HALF)

  for (const { group, solids, inks } of Object.values(sets)) {
    if (!solids.length) continue
    group.add(new THREE.Mesh(mergeGeometries(solids), new THREE.MeshLambertMaterial({ vertexColors: true })))
    if (inks.length) group.add(new THREE.LineSegments(mergeGeometries(inks), new THREE.LineBasicMaterial({ color: '#07050c' })))
    solids.concat(inks).forEach((g) => g.dispose())
  }

  const lamps = [[0, 1.1, -0.9, '#9a63ff', 2.6], [-0.8, 1.3, -0.7, '#7a48f0', 1.4], [0.9, 1.3, -0.7, '#a878ff', 1.4],
    [1.9, 1.5, -0.3, '#8b5cf0', 0.9], [-1.6, 1.4, 0.1, '#8b6cf0', 1.1]].map(([x, y, z, c, i]) => {
    const l = new THREE.PointLight(c, i * 0.5, 4, 1.7)
    l.position.set(x, y, z)
    l.userData.full = i * 0.5
    room.add(l)
    return l
  })

  const tint = new THREE.Color()
  return {
    room, screens, papers, lamps, secret, tv,
    // put out the things of this part, put away the rest
    show(part) {
      for (const [name, { group }] of Object.entries(sets)) group.visible = name === 'core' || SETS[part].includes(name)
      screens.forEach((s) => { if (s.userData.idle) s.material = part === 'skills' ? s.userData.text : s.userData.idle })
    },
    textures() { // everything that is drawn later, so it can be sent to the graphics card while loading
      const all = new Set(screens.map((s) => s.userData.text?.map).filter(Boolean))
      room.traverse((o) => o.material?.map && all.add(o.material.map))
      return all
    },
    arrange,
    film(i, im) { // a certificate's scan has arrived
      if (!im) return
      papers[i].material.map.dispose()
      papers[i].material.map = film(certificates[i], i, im, i === 0)
    },
    // the small life of the room: screens, her terminal, and the cats, who blink one after the other
    live(t) {
      setSignalTime(t)
      if (sets.desk.group.visible) screens[5].material.map.userData.type(t)
      eyes.forEach((e, i) => {
        const u = (t + (i > 1 ? 2.3 : 0)) % 5.2
        e.scale.y = u < 0.22 ? Math.max(0.08, Math.abs(u / 0.11 - 1)) : 1
      })
    },
    // a project's picture has arrived, so the TV can show it
    print(i, j, im) {
      if (!im) return
      shots[i][j] = im
      channel.stale = true
    },
    // the TV shows picture j of project i; changing gives a moment of noise. near: the visitor is right in front of it
    play(i, j, t, calm, near) {
      const on = `${i} ${j} ${near}`
      const fresh = on !== channel.on || channel.stale
      if (on !== channel.on) Object.assign(channel, { on, at: t })
      channel.stale = false
      const slip = (t - channel.at) % 6.5 // the signal slips for a moment now and then
      const noise = calm ? 0 : Math.max(0, 1 - (t - channel.at) / 0.32, slip > 6.3 ? 0.16 : 0)
      if (!fresh && noise <= 0 && !channel.busy) return
      channel.busy = noise > 0
      const x = tvInk
      x.fillStyle = projects[i].tone
      x.fillRect(0, 0, 1024, 768)
      const im = shots[i][j] ?? shots[i][0]
      if (im) cover(x, im, 0, 0, 1024, 656)
      for (let k = 0; k < noise * 26; k++) {
        x.fillStyle = ['#f1ecfb', '#8354ea', '#0c0912', '#c9a0ff'][k % 4]
        x.fillRect(Math.random() * 900 - 100, Math.random() * 768, 200 + Math.random() * 600, 4 + Math.random() * 34)
      }
      x.fillStyle = 'rgba(12,9,18,.88)'
      x.fillRect(0, 656, 1024, 112)
      x.fillStyle = '#fff'
      x.font = `58px ${HEAD_FONT}`
      x.fillText(projects[i].name, 40, 732)
      x.font = `bold 46px ${MONO}`
      x.textAlign = 'right'
      x.fillStyle = '#c9a0ff'
      x.fillText(near ? `${j + 1}/${projects[i].shots.length}` : `${projects[i].shots.length} pics`, 890, 730)
      x.textAlign = 'left'
      x.fillStyle = x.strokeStyle = '#fff'
      x.lineWidth = 7
      x.beginPath()
      if (near) for (const [a, b] of [[934, 684], [980, 712], [934, 740]]) x.lineTo(a, b)
      else for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { // four corners: it gets bigger
        x.moveTo(956 + a * 26, 712 + b * 9)
        x.lineTo(956 + a * 26, 712 + b * 26)
        x.lineTo(956 + a * 9, 712 + b * 26)
      }
      near ? x.fill() : x.stroke()
      tvMap.needsUpdate = true
    },
    // the screens flicker on one after another at the very start
    power(t) {
      const on = (i) => {
        const u = t - 0.35 - i * 0.28
        if (u <= 0) return 0.03
        return u > 0.55 ? 1 : Math.sin(u * 70 + i) > 0.1 ? 0.9 : 0.12
      }
      screens.forEach((s, i) => s.material.color.setScalar(on([2, 0, 3, 1, 4, 5][i])))
      const all = screens.reduce((a, _, i) => a + on(i), 0) / 6
      lamps.forEach((l) => { l.intensity = l.userData.full * (0.12 + 0.88 * all) })
    },
    signs: [yearSpot, heart],
    commitWall: commits,
    // the year fills up from the first week to the last, then a heartbeat runs through it. `over` is the day you point at
    commits(t, moving, over = null) {
      const shown = moving ? (t * SPEED) / weeks : 1
      const beat = moving && shown > 1.1 ? ((t - (weeks * 1.1) / SPEED) * 0.24) % 1.35 : moving ? Math.min(shown, 1.35) : -1
      heart.material.uniforms.shown.value = shown
      heart.material.uniforms.beat.value = beat
      info.forEach((d, i) => {
        const u = t * SPEED - d.week
        const behind = beat - d.week / weeks
        d.k = u < 0 ? 0.14 : 1 + (d.count && behind > 0 ? 0.85 * Math.exp(-behind * 11) : 0) + (d.count && moving ? 0.1 * Math.sin(t * 2.2 + d.seed) : 0)
        commits.setColorAt(i, i === over ? tint.set('#fff') : tint.copy(d.tone).multiplyScalar(d.k))
      })
      commits.instanceColor.needsUpdate = true
      halos.forEach((o, i) => {
        const k = o.day ? (o.day.k < 0.5 ? 0 : o.day.k * o.day.k) : 0
        haloMesh.setColorAt(i, tint.copy(o.tone).multiplyScalar(o.power * k))
      })
      haloMesh.instanceColor.needsUpdate = true
    },
  }
}
