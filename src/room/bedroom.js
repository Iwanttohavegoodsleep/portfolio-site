// Her room. Everything solid is merged into two meshes (surfaces and ink lines); only things that change stay separate.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const V = THREE.Vector3
const HALF = Math.PI / 2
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

const CAT = ['..#......#..', '.###....###.', '.##########.', '############', '#.#.####.#.#', '##.######.##', '#.#.####.#.#',
  '#####..#####', '###.####.###', '.##......##.', '..########..']

const glass = (x, w, h) => {
  const g = x.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 560)
  g.addColorStop(0, '#7443dd')
  g.addColorStop(1, '#2c1470')
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
}
// one skill group: as big as it fits
const screenArt = (title, items) => drawing(1024, 794, (x, w, h) => {
  glass(x, w, h)
  x.fillStyle = '#ffffff'
  x.font = `94px ${HEAD_FONT}`
  x.fillText(title, 52, 136, w - 104)
  const two = items.length > 5
  const rows = two ? Math.ceil(items.length / 2) : items.length
  const step = Math.min(118, 580 / rows)
  x.font = `bold ${two ? 62 : 66}px ${MONO}`
  items.forEach((t, i) => {
    const col = two ? Math.floor(i / rows) : 0
    x.fillText(t, 52 + col * 480, 256 + (i % rows) * step, two ? 440 : w - 104)
  })
})
// her own screen, the one she sits in front of: code, no text to read
const codeArt = () => drawing(800, 620, (x, w, h) => {
  glass(x, w, h)
  for (let i = 0; i < 13; i++) {
    let at = 50 + [0, 1, 1, 2, 2, 3, 2, 1, 0, 0, 1, 2, 1][i] * 46
    for (let k = 0; k < 1 + ((i * 5) % 3); k++) {
      const long = 60 + ((i * 97 + k * 61) % 170)
      x.fillStyle = ['#f6f1ff', '#c9a8ff', '#ff9fd0', '#8fd3ff'][(i + k * 2) % 4]
      x.fillRect(at, 46 + i * 42, long, 17)
      at += long + 22
    }
  }
})

export function buildBedroom({ skills, certificates, projects, days, posters, sleepy }) {
  const room = new THREE.Group()
  const solids = []
  const inks = []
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
    solids.push(g.applyMatrix4(m))
    if (ink) inks.push(new THREE.EdgesGeometry(geo, 35).applyMatrix4(m))
  }
  const box = (w, h, d, r = 0.015) => new RoundedBoxGeometry(w, h, d, 2, r)
  const block = (w, h, d) => new THREE.BoxGeometry(w, h, d)
  const tube = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s)
  const picture = (map, w, h, x, y, z, ry = 0, rz = 0, lit = true, tint = '#fff') => {
    const Mat = lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new Mat({ map, color: tint }))
    p.position.set(x, y, z)
    p.rotation.set(0, ry, rz, 'YXZ')
    room.add(p)
    return p
  }

  // shell
  add(block(5, 0.05, 6.6), '#1c1728', 0, -0.025, 1.3)
  add(block(5, 3, 0.05), '#262039', 0, 1.5, -1.75)
  add(block(0.05, 3, 6.6), '#262039', -2.2, 1.5, 1.3)
  add(block(0.05, 3, 6.6), '#262039', 2.35, 1.5, 1.3)
  for (let i = 0; i < 21; i++) add(block(5, 0.004, 0.006), '#1b1626', 0, 0.002, -1.6 + i * 0.3, 0, 0, 0, false)

  // desk and stool
  add(box(2.3, 0.05, 0.72), '#4b4160', 0, 0.62, -1.33)
  for (const x of [-1.1, 1.1]) add(box(0.05, 0.62, 0.68), '#3a3249', x, 0.31, -1.33)
  add(tube(0.17, 0.17, 0.05, 28), '#3a3249', -0.4, 0.385, -0.66)
  add(tube(0.025, 0.025, 0.36, 12), '#221c30', -0.4, 0.18, -0.66)
  add(tube(0.15, 0.17, 0.02, 28), '#221c30', -0.4, 0.01, -0.66)

  // five monitors, one per skill group, all where she can't block them, and her own at the lower left
  const spots = [[0.06, 0.65, -1.4, 0.68, 0.54, 0], [-0.7, 1.12, -1.42, 0.62, 0.49, 0.16], [0.76, 0.65, -1.36, 0.62, 0.49, -0.2],
    [0, 1.2, -1.45, 0.62, 0.49, 0], [0.7, 1.16, -1.43, 0.62, 0.49, -0.16], [-0.7, 0.65, -1.36, 0.6, 0.46, 0.22]]
  const screens = spots.map(([x, y, z, w, h, ry], i) => {
    add(box(w, h, 0.4, 0.03), '#6a6478', x, y + h / 2, z, ry)
    const s = picture(skills[i] ? screenArt(skills[i].short ?? skills[i].group, skills[i].items) : codeArt(), w * 0.86, h * 0.8,
      x + Math.sin(ry) * 0.204, y + h * 0.54, z + Math.cos(ry) * 0.204, ry, 0, false)
    if (skills[i]) s.userData.skill = i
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
  can(-1.3, 0.25, '#7e57d6', 0, 1); can(-1.12, 0.05, '#c5bdd8', 0, 1); can(-1.45, -0.1, '#7e57d6', 0)
  can(0.85, 0.2, '#c5bdd8', 0, 1); can(0.98, -0.1, '#7e57d6', 0)
  const cup = (x, y, z) => {
    add(tube(0.058, 0.043, 0.095, 20), '#ece6f5', x, y + 0.048, z)
    add(tube(0.0555, 0.051, 0.03, 20), '#8f63d8', x, y + 0.052, z)
  }
  cup(0.43, 0.645, -1.04); cup(-0.92, 0.645, -1.08); cup(-1, 0, 0.32); cup(-1.2, 0, -0.35)
  const books = (x, y, z, n) => {
    const c = ['#5a4a86', '#a79fbb', '#2d2740', '#7d5bc4', '#4a4260']
    for (let i = 0; i < n; i++) add(block(0.2, 0.028, 0.28), c[i % 5], x + Math.sin(i * 7) * 0.015, y + 0.014 + i * 0.029, z, Math.sin(i * 5) * 0.22)
  }
  books(1, 0.645, -1.3, 6); books(-1.75, 0, -1.45, 15); books(-1.98, 0, -1.2, 9); books(-1.5, 0, -1.5, 7)

  // bed, pillows, two cat plushies, clothes on the floor
  add(box(1.02, 0.3, 2.1, 0.03), '#2f2840', 1.78, 0.15, -0.55)
  add(box(1, 0.2, 2.06, 0.07), '#8a80a6', 1.78, 0.36, -0.55)
  add(box(0.98, 0.12, 1.25, 0.055), '#4d4170', 1.76, 0.47, -0.1)
  add(box(0.72, 0.14, 0.4, 0.065), '#c9c1da', 1.8, 0.53, -1.33, 0.1)
  add(box(0.6, 0.13, 0.36, 0.06), '#a99fc0', 1.72, 0.6, -1.4, -0.15, 0, 0.3)
  for (const [x, y, z, s] of [[1.95, 0.62, -0.9, 1], [2.05, 0.6, 0.2, 0.8]]) {
    add(new THREE.SphereGeometry(0.12 * s, 20, 16), '#1f1a2c', x, y, z)
    for (const d of [-1, 1]) {
      add(new THREE.ConeGeometry(0.035 * s, 0.08 * s, 4), '#1f1a2c', x, y + 0.125 * s, z + d * 0.06 * s)
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014 * s, 10, 8), new THREE.MeshBasicMaterial({ color: '#d9c7ff' }))
      eye.position.set(x - 0.112 * s, y + 0.02 * s, z + d * 0.04 * s)
      room.add(eye)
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

  // posters (original art)
  const catPoster = drawing(400, 560, (x, w, h) => {
    x.fillStyle = '#16121f'
    x.fillRect(0, 0, w, h)
    x.fillStyle = '#b695ff'
    CAT.forEach((r, j) => [...r].forEach((k, i) => k === '#' && x.fillRect(62 + i * 23, 120 + j * 23, 23.5, 23.5)))
    x.fillStyle = '#ece6f7'
    x.font = `bold 44px ${MONO}`
    x.textAlign = 'center'
    x.fillText(posters.cat, w / 2, 470, w - 40)
  })
  const ringPoster = drawing(400, 560, (x, w, h) => {
    x.fillStyle = '#cfc5e4'
    x.fillRect(0, 0, w, h)
    x.strokeStyle = '#1b1628'
    x.lineWidth = 5
    for (let i = 0; i < 9; i++) {
      x.beginPath()
      x.ellipse(200, 240, 170 - i * 18, (170 - i * 18) * 0.62, 0, 0, 7)
      x.stroke()
    }
    x.fillStyle = '#1b1628'
    x.beginPath()
    x.arc(200, 240, 34, 0, 7)
    x.fill()
    x.font = `54px ${HEAD_FONT}`
    x.textAlign = 'center'
    x.fillText(posters.rings, 200, 480, w - 40)
  })
  const note = drawing(400, 300, (x, w, h) => {
    x.fillStyle = '#5f3cb0'
    x.fillRect(0, 0, w, h)
    x.fillStyle = '#f0eaff'
    x.font = `bold 40px ${MONO}`
    x.textAlign = 'center'
    posters.note.forEach((l, i) => x.fillText(l, 200, 130 + i * 58))
  })
  picture(ringPoster, 0.42, 0.59, -1.3, 1.62, -1.715, 0, 0.04)
  picture(catPoster, 0.4, 0.56, 1.3, 1.56, -1.715, 0, -0.05)
  picture(note, 0.42, 0.31, -1.84, 1.8, -1.715, 0, -0.06)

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

  // certificates taped to the left wall
  const papers = certificates.map((c, i) => {
    const map = drawing(520, 370, (x, w, h) => {
      x.fillStyle = ['#eee9f6', '#d9d0ea', '#c6b9e2'][i % 3]
      x.fillRect(0, 0, w, h)
      x.strokeStyle = '#5a4a86'
      x.lineWidth = 8
      x.strokeRect(20, 20, w - 40, h - 40)
      x.fillStyle = '#1b1628'
      x.textAlign = 'center'
      x.font = `bold 38px ${MONO}`
      const lines = wrap(x, c.name, w - 84).slice(0, 4)
      lines.forEach((l, j) => x.fillText(l, w / 2, 160 - lines.length * 23 + j * 47 + 20))
      x.font = `28px ${MONO}`
      x.fillStyle = '#5a4a86'
      x.fillText(c.issuer, w / 2, 322, w - 80)
    })
    const p = picture(map, 0.46, 0.327, -2.165, 1.82 - Math.floor(i / 3) * 0.4 + Math.sin(i * 3) * 0.018,
      0.36 - (i % 3) * 0.5 + Math.sin(i * 5) * 0.02, HALF, Math.sin(i * 4) * 0.05)
    p.userData = { certificate: i, home: p.position.clone(), lift: 0 }
    return p
  })

  // the projects corner: an old TV on a low cabinet, and one PC game box per project on the shelf above
  const TV = { x: -1.86, z: 1.42 }
  add(box(0.62, 0.36, 1.5, 0.02), '#3a3249', TV.x, 0.18, TV.z)
  for (const d of [-0.37, 0.37]) add(box(0.02, 0.28, 0.66, 0.008), '#4b4160', TV.x + 0.31, 0.18, TV.z + d)
  add(box(0.5, 0.72, 0.94, 0.045), '#6a6478', TV.x, 0.72, TV.z)
  add(box(0.03, 0.6, 0.78, 0.012), '#221c30', TV.x + 0.245, 0.745, TV.z)
  for (let i = 0; i < 3; i++) add(tube(0.012, 0.012, 0.014, 12), '#c9a8ff', TV.x + 0.254, 0.405, TV.z - 0.36 + i * 0.05, 0, HALF, 0, false)
  add(box(0.24, 0.06, 0.3, 0.01), '#221c30', TV.x + 0.12, 0.39, TV.z + 0.6) // console, with a memory card in it
  add(block(0.02, 0.018, 0.05), '#a35bff', TV.x + 0.245, 0.395, TV.z + 0.66, 0, 0, 0, false)
  add(tube(0.031, 0.031, 0.115, 16), '#7e57d6', TV.x + 0.14, 0.418, TV.z - 0.63)
  const pad = (x, z, r, c) => {
    add(box(0.09, 0.025, 0.13, 0.011), c, x, 0.018, z, r)
    for (const d of [-1, 1]) add(tube(0.011, 0.011, 0.014, 10), '#0d0a14', x + Math.sin(r) * d * 0.035, 0.036, z + Math.cos(r) * d * 0.035, 0, 0, 0, false)
  }
  pad(-1.05, 1.2, 0.5, '#575069')
  pad(-1.2, 1.72, -0.4, '#8f63d8')
  cable([[-1.05, 0.02, 1.2], [-1.2, 0.012, 1.45], [-1.42, 0.012, 1.7], [-1.55, 0.012, 2], [-1.6, 0.3, 2.05]], '#0d0a14', 0.005)
  cable([[-1.2, 0.02, 1.72], [-1.32, 0.012, 1.9], [-1.5, 0.012, 1.95], [-1.62, 0.3, 2.03]], '#0d0a14', 0.005)
  add(box(0.16, 0.026, 1.36, 0.006), '#5a4e74', -2.095, 1.3, TV.z)
  for (const d of [-0.58, 0.58]) add(block(0.12, 0.06, 0.016), '#3a3249', -2.115, 1.26, TV.z + d)

  const tvArt = document.createElement('canvas')
  tvArt.width = 1024
  tvArt.height = 768
  const tvInk = tvArt.getContext('2d')
  tvInk.fillStyle = '#1b1040'
  tvInk.fillRect(0, 0, 1024, 768)
  const tvMap = new THREE.CanvasTexture(tvArt)
  tvMap.colorSpace = THREE.SRGBColorSpace
  tvMap.anisotropy = 8
  const tv = picture(tvMap, 0.73, 0.548, TV.x + 0.264, 0.745, TV.z, HALF, 0, false)
  const shots = projects.map(() => null)
  const face = (p, im) => drawing(420, 588, (x, w, h) => { // front of the box
    x.fillStyle = p.tone
    x.fillRect(0, 0, w, h)
    x.fillStyle = '#0d0a14'
    x.fillRect(0, 0, w, 54)
    x.fillStyle = '#e6def4'
    x.font = `bold 27px ${MONO}`
    x.fillText('PC CD-ROM', 20, 37)
    if (im) cover(x, im, 0, 54, w, 330, p.focus ?? 0.5)
    x.fillStyle = p.ink
    x.textAlign = 'center'
    const words = p.name.split(' ')
    x.font = `${words.length > 1 ? 72 : 78}px ${HEAD_FONT}`
    words.forEach((t, i) => x.fillText(t, w / 2, (words.length > 1 ? 462 : 505) + i * 74, w - 40))
  })
  const games = projects.map((p, i) => {
    const side = new THREE.MeshLambertMaterial({ color: p.tone })
    const front = new THREE.MeshLambertMaterial({ map: face(p, null) })
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.476, 0.34), [front, side, side, side, side, side])
    // the TV and the boxes are read from z+ to z-, that is left to right when you face them
    g.position.set(-2.08, 1.551, TV.z + (1 - i) * 0.43)
    g.rotation.y = [0.05, -0.03, 0.04][i % 3]
    g.userData = { project: i, home: g.position.clone(), lift: 0 }
    room.add(g)
    return g
  })
  const channel = { on: -1, at: -9 }

  // the right wall: a year of real commits as blocks of light. The more that day, the further it sticks out
  const WALL = 2.325
  const step = 0.0405
  const rise = 0.054
  const start = new Date(`${days[0][0]}T00:00:00Z`).getUTCDay()
  const weeks = Math.ceil((days.length + start) / 7)
  const zOf = (week) => 0.45 - (weeks - 1 - week) * step // the wall runs away from you, so week 0 is at the far end
  const long = weeks * step
  const middle = zOf((weeks - 1) / 2)
  add(block(0.012, rise * 7 + 0.05, long + 0.05), '#120e1c', WALL - 0.004, 1.9 - rise * 3, middle)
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
  room.add(commits)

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
  room.add(heart)

  // fairy lights along the top, taped up in loops
  const bulbs = []
  const wire = []
  for (let i = 0; i <= 44; i++) {
    const u = (i / 44) * 5
    const y = 2.13 - 0.07 * Math.sin((u % 1) * Math.PI) + 0.02 * Math.sin(Math.floor(u) * 2.3)
    const z = -1.68 + (i / 44) * 3.1
    wire.push([WALL - 0.012, y, z])
    if (i % 2) bulbs.push({ x: WALL - 0.022, y: y - 0.018, z, seed: i * 2.17, tone: new THREE.Color(['#ffb3dc', '#c9a0ff', '#ffe3c4'][(i >> 1) % 3]) })
  }
  cable(wire, '#0d0a14', 0.0035)
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0105, 8, 6), new THREE.MeshBasicMaterial(), bulbs.length)
  bulbs.forEach((b, i) => {
    bulbMesh.setMatrixAt(i, m.makeTranslation(b.x, b.y, b.z))
    bulbMesh.setColorAt(i, b.tone)
    halos.push({ bulb: b, x: b.x - 0.004, y: b.y, z: b.z, size: 0.17, tone: b.tone, power: 0.34 })
  })
  room.add(bulbMesh)
  const haloMap = drawing(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.35, '#666')
    g.addColorStop(1, '#000')
    x.fillStyle = g
    x.fillRect(0, 0, 64, 64)
  })
  const haloMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: haloMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), halos.length)
  const wallward = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), -HALF)
  halos.forEach((o, i) => {
    haloMesh.setMatrixAt(i, m.compose(new V(o.x, o.y, o.z), wallward, new V(o.size, o.size, 1)))
    haloMesh.setColorAt(i, o.tone)
  })
  room.add(haloMesh)

  // a shelf, a poster and her to-do list on the rest of that wall
  add(box(0.17, 0.022, 0.74, 0.006), '#5a4e74', WALL - 0.085, 0.98, 0.44)
  for (const z of [0.16, 0.72]) add(block(0.12, 0.05, 0.014), '#3a3249', WALL - 0.06, 0.945, z)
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
  picture(drawing(340, 380, (x, w, h) => {
    x.fillStyle = '#e9dcff'
    x.fillRect(0, 0, w, h)
    x.fillStyle = '#1b1628'
    x.font = `46px ${HEAD_FONT}`
    x.fillText(posters.todo[0], 30, 70)
    x.font = `bold 34px ${MONO}`
    posters.todo.slice(1).forEach((t, i) => {
      const y = 140 + i * 66
      const done = i === posters.todo.length - 2 // only the last one got done
      x.lineWidth = 5
      x.strokeStyle = '#1b1628'
      x.strokeRect(30, y - 27, 28, 28)
      x.fillText(t, 76, y, w - 96)
      if (!done) return
      x.strokeStyle = '#8b3df0'
      x.lineWidth = 9
      x.beginPath()
      x.moveTo(32, y - 16)
      x.lineTo(44, y - 3)
      x.lineTo(70, y - 38)
      x.stroke()
    })
  }), 0.22, 0.246, WALL - 0.004, 1.42, 0.63, -HALF, -0.05)

  // on the bed: a handheld she forgot to switch off, and her headphones
  add(box(0.09, 0.018, 0.17, 0.008), '#cfc5e4', 1.7, 0.542, 0.1, 0.9)
  const handheld = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.085), new THREE.MeshBasicMaterial({ color: '#b78cff' }))
  handheld.rotation.set(-HALF, 0, 0.9)
  handheld.position.set(1.7, 0.5525, 0.1)
  room.add(handheld)
  add(new THREE.TorusGeometry(0.075, 0.009, 8, 24, Math.PI * 1.15), '#8f63d8', 1.98, 0.545, -0.12, 0.4, 0, HALF)
  for (const d of [-1, 1]) add(tube(0.034, 0.034, 0.026, 16), '#221c30', 1.98 + d * 0.069, 0.55, -0.12 - d * 0.03, 0.4, HALF)

  const solid = new THREE.Mesh(mergeGeometries(solids), new THREE.MeshLambertMaterial({ vertexColors: true }))
  const ink = new THREE.LineSegments(mergeGeometries(inks), new THREE.LineBasicMaterial({ color: '#07050c' }))
  room.add(solid, ink)
  solids.concat(inks).forEach((g) => g.dispose())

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
    room, screens, papers, lamps, secret, games, tv,
    // a project's picture has arrived: print it on the box, and the TV can show it
    print(i, im) {
      if (!im) return
      shots[i] = im
      const front = games[i].material[0]
      front.map.dispose()
      front.map = face(projects[i], im)
      channel.on = -1
    },
    // the TV plays project i; changing the channel gives a moment of noise
    play(i, t, calm) {
      const fresh = i !== channel.on
      if (fresh) Object.assign(channel, { on: i, at: t })
      const noise = calm ? 0 : Math.max(0, 1 - (t - channel.at) / 0.32)
      if (!fresh && noise <= 0 && !channel.busy) return
      channel.busy = noise > 0
      const x = tvInk
      x.fillStyle = projects[i].tone
      x.fillRect(0, 0, 1024, 768)
      if (shots[i]) cover(x, shots[i], 0, 0, 1024, 656)
      for (let k = 0; k < noise * 26; k++) {
        x.fillStyle = ['#f1ecfb', '#8354ea', '#0c0912', '#c9a0ff'][k % 4]
        x.fillRect(Math.random() * 900 - 100, Math.random() * 768, 200 + Math.random() * 600, 4 + Math.random() * 34)
      }
      x.fillStyle = 'rgba(12,9,18,.88)'
      x.fillRect(0, 656, 1024, 112)
      x.fillStyle = '#fff'
      x.font = `58px ${HEAD_FONT}`
      x.fillText(projects[i].name, 40, 732)
      x.beginPath()
      x.moveTo(934, 684)
      x.lineTo(980, 712)
      x.lineTo(934, 740)
      x.fill()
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
    commitWall: commits,
    // the year fills up from the first week to the last, then a heartbeat runs through it. `over` is the day you point at
    commits(t, moving, over = null) {
      const shown = moving ? (t * 17) / weeks : 1
      const beat = moving && shown > 1.1 ? ((t - (weeks * 1.1) / 17) * 0.24) % 1.35 : moving ? Math.min(shown, 1.35) : -1
      heart.material.uniforms.shown.value = shown
      heart.material.uniforms.beat.value = beat
      info.forEach((d, i) => {
        const u = t * 17 - d.week
        const behind = beat - d.week / weeks
        d.k = u < 0 ? 0.14 : 1 + (d.count && behind > 0 ? 0.85 * Math.exp(-behind * 11) : 0) + (d.count && moving ? 0.1 * Math.sin(t * 2.2 + d.seed) : 0)
        commits.setColorAt(i, i === over ? tint.set('#fff') : tint.copy(d.tone).multiplyScalar(d.k))
      })
      commits.instanceColor.needsUpdate = true
      halos.forEach((o, i) => {
        const k = o.day ? (o.day.k < 0.5 ? 0 : o.day.k * o.day.k) : moving ? 0.75 + 0.35 * Math.sin(t * 1.3 + o.bulb.seed) : 0.9
        haloMesh.setColorAt(i, tint.copy(o.tone).multiplyScalar(o.power * k))
      })
      haloMesh.instanceColor.needsUpdate = true
    },
  }
}
