// About: she breaks into his file. Five screens work at once: a terminal, a trace map, a firewall and two walls of data.
// The walls are drawn once and only slide, so they cost nothing; the other three redraw a few times a second until he is found.
import * as THREE from 'three'

export const FOUND = 1.35 // seconds after you arrive
export const INSIDE = 2.2 // then you go through the glass and see her from inside her screen
const STEP = 1 / 14 // the drawn screens move in small steps, like an old machine
const ROWS = 32
const [INK, PALE, VIOLET, DIM, RED] = ['#0a0418', '#efe6ff', '#a66bff', '#6a4bb5', '#ff3b62']

export function makeHack(copy, { MONO }) {
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(rnd() * 16)]).join('')
  const screen = (w, h) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    const x = c.getContext('2d')
    return { x, w, h, map, mat: new THREE.MeshBasicMaterial({ map }) }
  }
  const back = ({ x, w, h }) => {
    x.fillStyle = INK
    x.fillRect(0, 0, w, h)
    x.fillStyle = '#1c0d3f' // faint grid
    for (let i = 40; i < w; i += 40) x.fillRect(i, 0, 1, h)
    for (let i = 40; i < h; i += 40) x.fillRect(0, i, w, 1)
  }

  // a wall of text that slides up line by line
  const wall = (line) => {
    const s = screen(640, 1024)
    s.x.fillStyle = INK
    s.x.fillRect(0, 0, 640, 1024)
    s.x.font = `bold 23px ${MONO}`
    for (let i = 0; i < ROWS; i++) line(s.x, i * 32 + 24, i)
    s.map.wrapT = THREE.RepeatWrapping
    s.map.repeat.y = 0.47
    return s
  }
  const dump = wall((x, y, i) => {
    x.fillStyle = DIM
    x.fillText(`${(0x3fa0 + i * 16).toString(16)}`, 18, y)
    for (let k = 0; k < 8; k++) {
      x.fillStyle = rnd() < 0.12 ? '#fff' : rnd() < 0.3 ? VIOLET : '#8f78c9'
      x.fillText(hex(2), 108 + k * 46, y)
    }
    x.fillStyle = DIM
    x.fillText(hex(8), 496, y)
  })
  const scan = wall((x, y, i) => {
    const hit = i % 9 === 4
    if (hit) {
      x.fillStyle = VIOLET
      x.fillRect(0, y - 24, 640, 32)
    }
    x.fillStyle = hit ? INK : '#8f78c9'
    x.fillText(`node ${String(i * 37 % 256).padStart(3, '0')}.${String(i * 91 % 256).padStart(3, '0')}`, 18, y)
    x.fillText(hit ? 'open' : 'closed', 290, y)
    x.fillText('|'.repeat(2 + Math.floor(rnd() * 12)), 430, y)
  })

  // the trace: jumps from her, node to node, until it lands on him
  const trace = screen(640, 480)
  const nodes = Array.from({ length: 26 }, () => [30 + rnd() * 580, 30 + rnd() * 400])
  const path = [[52, 420], [150, 300], [118, 150], [268, 92], [352, 236], [520, 120], [470, 318]]
  const drawTrace = (u, t) => {
    const { x, w, h } = trace
    back(trace)
    x.lineWidth = 1.5
    x.strokeStyle = '#3c2480'
    nodes.forEach(([a, b], i) => nodes.slice(i + 1).forEach(([c, d]) => {
      if (Math.hypot(a - c, b - d) > 130) return
      x.beginPath()
      x.moveTo(a, b)
      x.lineTo(c, d)
      x.stroke()
    }))
    x.fillStyle = DIM
    nodes.forEach(([a, b]) => x.fillRect(a - 3, b - 3, 6, 6))
    const at = u * (path.length - 1)
    const n = Math.floor(at)
    const [a, b] = path[n]
    const [c, d] = path[Math.min(n + 1, path.length - 1)]
    const tip = [a + (c - a) * (at - n), b + (d - b) * (at - n)]
    x.strokeStyle = '#fff'
    x.lineWidth = 4
    x.beginPath()
    path.slice(0, n + 1).forEach((p) => x.lineTo(...p))
    x.lineTo(...tip)
    x.stroke()
    x.fillStyle = '#fff'
    path.slice(0, n + 1).forEach(([a, b]) => x.fillRect(a - 6, b - 6, 12, 12))
    const done = u >= 1
    const r = done ? 34 : 70 - 30 * u + 6 * Math.sin(t * 20)
    x.strokeStyle = done ? RED : VIOLET
    x.strokeRect(tip[0] - r, tip[1] - r, r * 2, r * 2)
    x.fillStyle = done ? RED : VIOLET
    x.fillRect(0, tip[1], w, 1.5)
    x.fillRect(tip[0], 0, 1.5, h)
    x.font = `bold 34px ${MONO}`
    x.fillText(done ? copy.place : copy.trace, 24, 458)
    trace.map.needsUpdate = true
  }

  // the firewall: a grid of blocks she takes over one by one. When it falls, they turn into her skull
  const wallScreen = screen(640, 480)
  const SKULL = ['..#########..', '.###########.', '#############', '#############', '##...###...##', '##...###...##', '##...###...##', '######.######', '.####...####.', '..#########..', '..#.##.##.#..', '..#.##.##.#..']
  const [COLS, LINES] = [23, 14]
  const cells = Array.from({ length: COLS * LINES }, (_, i) => {
    const [c, r] = [i % COLS, Math.floor(i / COLS)]
    return { c, r, falls: Math.min(0.97, Math.hypot(c - 4, (r - 10) * 1.3) / 24 + rnd() * 0.2), bone: SKULL[r - 1]?.[c - 5] === '#' } // it spreads from where she got in
  })
  const drawWall = (u, t) => {
    const { x, w } = wallScreen
    back(wallScreen)
    const done = u >= 1
    let taken = 0
    for (const { c, r, falls, bone } of cells) {
      const mine = u >= falls
      taken += mine
      x.fillStyle = done ? (bone ? '#fff' : '#3b1d86') : mine ? VIOLET : u > falls - 0.06 ? '#fff' : Math.sin(c * 9 + r * 5 + Math.floor(t * 9)) > 0.93 ? DIM : '#26124f'
      x.fillRect(32 + c * 25, 88 + r * 24.5, 21, 20.5)
    }
    x.font = `bold 36px ${MONO}`
    x.fillStyle = done ? '#fff' : PALE
    x.fillText(done ? copy.unlocked : copy.cracking, 32, 58)
    x.textAlign = 'right'
    x.fillStyle = done ? RED : VIOLET
    x.fillText(done ? 'root' : `${String(Math.floor((taken / cells.length) * 100)).padStart(2, '0')}%`, w - 32, 58)
    x.textAlign = 'left'
    wallScreen.map.needsUpdate = true
  }

  // her terminal: a program made of text boxes. First the log of the break-in, then his name in blocks
  const main = screen(820, 620)
  const total = copy.log.join('').length
  const BLOCKS = {
    J: ['..###', '...#.', '...#.', '#..#.', '.##..'], O: ['.###.', '#...#', '#...#', '#...#', '.###.'], S: ['.####', '#....', '.###.', '....#', '####.'],
    E: ['#####', '#....', '####.', '#....', '#####'], B: ['####.', '#...#', '####.', '#...#', '####.'], I: ['###', '.#.', '.#.', '.#.', '###'],
    R: ['####.', '#...#', '####.', '#..#.', '#...#'], A: ['.###.', '#...#', '#####', '#...#', '#...#'],
  }
  const pane = (x, X, Y, W, H, title, color = VIOLET) => {
    x.strokeStyle = color
    x.lineWidth = 3
    x.strokeRect(X, Y, W, H)
    x.font = `bold 26px ${MONO}`
    const wide = x.measureText(title).width
    x.fillStyle = INK
    x.fillRect(X + 18, Y - 6, wide + 20, 12)
    x.fillStyle = color
    x.fillText(title, X + 28, Y + 9)
  }
  const gauge = (x, X, Y, n, u) => { // [||||||    ]
    for (let i = 0; i < n; i++) {
      x.fillStyle = i < u * n ? (i > n * 0.75 ? '#fff' : VIOLET) : '#2a1559'
      x.fillRect(X + i * 14, Y, 9, 24)
    }
  }
  const blocks = (x, word, X, Y, size) => {
    for (const ch of word.toUpperCase()) {
      const rows = BLOCKS[ch] ?? []
      rows.forEach((row, r) => [...row].forEach((v, c) => v === '#' && x.fillRect(X + c * size, Y + r * size, size - 2, size - 2)))
      X += ((rows[0]?.length ?? 3) + 1) * size
    }
  }
  const drawMain = (t, glitch) => {
    const { x, w, h } = main
    x.fillStyle = INK
    x.fillRect(0, 0, w, h)
    const found = t >= FOUND
    const load = (i) => 0.55 + 0.4 * Math.sin(t * (5 + i * 1.7) + i * 2)
    if (!found) {
      pane(x, 20, 26, 780, 362, copy.target)
      let left = Math.floor((t / (FOUND - 0.25)) * total)
      x.font = `bold 38px ${MONO}`
      let y = 92
      for (const l of copy.log) {
        if (left <= 0) break
        const s = l.slice(0, left)
        x.fillStyle = l[0] === '>' ? '#fff' : '#b98cff'
        x.fillText(s, 46, y)
        if (left <= l.length) x.fillRect(52 + x.measureText(s).width, y - 31, 20, 38)
        else if (l[0] !== '>') {
          x.fillStyle = '#fff'
          x.fillText('ok', 730, y)
        }
        left -= l.length
        y += 62
      }
      pane(x, 20, 420, 380, 126, 'cpu', DIM)
      pane(x, 420, 420, 380, 126, 'net', DIM)
      for (const X of [40, 440]) for (let i = 0; i < 2; i++) gauge(x, X, 448 + i * 42, 24, load(i + X))
    } else {
      pane(x, 20, 26, 780, 362, copy.found)
      const size = 21
      for (const [dx, c] of glitch ? [[-14 * glitch, RED], [14 * glitch, VIOLET], [0, '#fff']] : [[5, '#5a2bc0'], [0, '#fff']]) {
        x.fillStyle = c
        copy.name.forEach((n, i) => blocks(x, n, 48 + dx, 66 + i * 156 + (c === '#5a2bc0' ? 5 : 0), size))
      }
      pane(x, 20, 420, 780, 126, copy.file, DIM)
      x.font = `bold 34px ${MONO}`
      x.fillStyle = PALE
      x.fillText(copy.what, 46, 496)
      gauge(x, 628, 470, 11, load(1))
    }
    // the row of keys every such program has
    x.font = `bold 26px ${MONO}`
    copy.keys.forEach((k, i) => {
      const X = 20 + i * 198
      x.fillStyle = found && i === 0 ? '#fff' : VIOLET
      x.fillRect(X, 570, 186, 36)
      x.fillStyle = INK
      x.fillText(k, X + 12, 597)
    })
    for (let i = 0; i < glitch * 12; i++) {
      const y = Math.random() * h
      x.drawImage(x.canvas, 0, y, w, 24, (Math.random() - 0.5) * 160 * glitch, y, w, 24)
    }
    main.map.needsUpdate = true
  }

  const all = [dump, trace, wallScreen, main, scan]
  drawTrace(0, 0)
  drawWall(0, 0)
  drawMain(0, 0)
  let last = -1
  let was = 0
  return {
    mats: all.map((s) => s.mat), // in the order of the desk's screens
    maps: all.map((s) => s.map),
    // t: seconds since you arrived. True at the one moment he is found
    update(t, calm) {
      const n = Math.floor(t / STEP)
      const hit = !calm && was < FOUND && t >= FOUND
      was = t
      const flash = calm ? 0 : Math.max(0, 1 - Math.abs(t - FOUND - 0.05) / 0.3)
      all.forEach((s, i) => s.mat.color.setScalar((i === 3 ? 1.08 : 0.8) + flash * 1.6))
      if (n === last) return hit
      const settled = last * STEP > FOUND + 0.8 && n > last
      last = n
      if (!calm) {
        const speed = t < FOUND ? 1 : 0.25 // it calms down afterwards
        const lines = Math.floor(t < FOUND ? n * speed : FOUND / STEP + (n - FOUND / STEP) * speed)
        dump.map.offset.y = 1 - (lines % ROWS) / ROWS
        scan.map.offset.y = 1 - (Math.floor(lines * 0.6) % ROWS) / ROWS
      }
      if (settled) return hit
      const u = Math.min(1, Math.max(0, (t - 0.35) / (FOUND - 0.45)))
      drawTrace(u, t)
      drawWall(u, t)
      drawMain(t, calm ? 0 : Math.max(0, 1 - (t - FOUND) / 0.6) * +(t >= FOUND))
      return hit
    },
  }
}
