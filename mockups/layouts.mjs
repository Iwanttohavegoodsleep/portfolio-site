// Three clickable station mockups. node mockups/layouts.mjs -> mockups/layout-{a,b,c}.html
import { writeFileSync, readFileSync } from 'node:fs'
const content = JSON.parse(readFileSync(new URL('../src/content.json', import.meta.url)))
const U = 140, F = 640 // px per metre, y of the floor line objects stand on
const P = { sky: ['#070A1A', '#0c1229', '#121A3A', '#1B2A4E', '#2A3A66'], ink: '#0A0C14', far: '#1c2747', mid: '#151C36', moon: '#F1F3FA', wall: '#3D4360', shade: '#2C3149', roof: '#1B2038', wood: '#4C4658', woodL: '#5d5569', dark: '#2A2E42', metal: '#5A6178', ground: '#2E3350', front: '#171C30', amber: '#FFC266', lamp: '#FFD08A', gold: '#C79A3E', cream: '#EFE3C8', mist: '#8FA3C8', phone: '#3D5A4A', water: '#1A2750', sheen: '#2E4270', leaf: '#1E2A3C', leafL: '#2b3b55' }
const rnd = (s) => () => ((s = (s * 9301 + 49297) % 233280) / 233280)
const S = `stroke="${P.ink}" stroke-width="3" stroke-linejoin="round"`
const r = (x, y, w, h, f, o = S) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`
const n = (x, y, w, h, f, op = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" opacity="${op}"/>`
const poly = (p, f, o = S) => `<polygon points="${p}" fill="${f}" ${o}/>`
const c = (x, y, q, f, o = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${o}/>`
const t = (x, y, s, z, f = P.cream, a = 'middle') => `<text x="${x}" y="${y}" font-size="${z}" fill="${f}" text-anchor="${a}">${s}</text>`
const glow = (x, y, q, op = 1) => `<circle cx="${x}" cy="${y}" r="${q}" fill="url(#gl)" opacity="${op}"/>`
const pool = (x, y, w, op = .16) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * .16}" fill="${P.lamp}" opacity="${op}"/>`

// ---- clickable object: marker + name tag shown on hover/focus ----
const hot = (id, name, mx, my, body) => { const w = name.length * 11 + 30
  return `<g class="hot" data-s="${id}" tabindex="0" role="button" aria-label="${name}"><g class="obj">${body}</g><g class="mark"><path d="M${mx} ${my - 7} l7 7 -7 7 -7 -7z" fill="${P.lamp}" ${S.replace('3', '1.5')}/></g><g class="name"><rect x="${mx - w / 2}" y="${my - 17}" width="${w}" height="34" rx="3" fill="#16121e" stroke="${P.gold}" stroke-width="1.5"/>${t(mx, my + 7, name, 20)}</g></g>` }

// commit squares copied by eye from the user's screenshot: "week,day,level"
const HOT = new Map('11,0,1 12,2,1 14,2,1 19,6,1 20,2,1 36,4,1 36,5,1 36,6,1 37,2,1 38,0,1 38,4,1 38,5,1 38,6,1 40,1,1 42,2,1 42,3,1 42,4,1 42,5,1 42,6,1 43,4,1 43,5,1 46,6,2 47,0,1 48,0,1 49,0,1 49,1,1 49,2,1 49,3,1 49,4,1 49,5,1 49,6,1 50,0,4 50,1,3 50,2,3 50,3,4 50,4,1 50,5,2 50,6,4 51,0,2 51,3,2 51,4,1 51,5,1 51,6,1 52,1,1'.split(' ').map((s) => { const [w, d, l] = s.split(','); return [w + ',' + d, +l] }))
const LV = { led: ['#1d2238', '#6b5226', '#97732f', '#d9a544', '#ffdc9c'], flap: ['#cdbf9f', '#c9a55c', '#a97f2c', '#7c5a1c', '#4a3410'] }
const squares = (x, y, cell, set, round = 0) => { let s = ''; for (let w = 0; w < 53; w++) for (let d = 0; d < 7; d++) { if (w === 52 && d > 1) continue; const q = cell * .8; s += `<rect x="${(x + w * cell).toFixed(1)}" y="${(y + d * cell).toFixed(1)}" width="${q.toFixed(1)}" height="${q.toFixed(1)}" rx="${round ? q / 2 : 1}" fill="${LV[set][HOT.get(w + ',' + d) ?? 0]}"/>` } return s }

// ---- station pieces; x = left edge, all stand on F unless y is given ----
const canopyLights = (xs, y) => xs.map((x) => glow(x + 45, y + 10, 120, .55) + n(x, y, 90, 8, P.lamp)).join('')
const cat = (x, y) => `<g>${`<path d="M${x} ${y} c-4 -26 18 -34 38 -32 c26 0 34 16 32 32z" fill="#c98f5c" ${S}/><path d="M${x + 20} ${y - 31} c10 -3 22 0 28 7 c-8 9 -22 8 -28 -7z" fill="#5b4a4a"/><circle cx="${x + 62}" cy="${y - 11}" r="12" fill="#e6d9c8" ${S}/><path d="M${x + 53} ${y - 19} l2 -10 7 7z M${x + 64} ${y - 22} l8 -7 1 11z" fill="#c98f5c"/>`}${t(x + 78, y - 38, 'z', 20)}${t(x + 92, y - 58, 'z', 26)}</g>`
const posters = (x, y) => { let s = r(x, y, 82, 66, P.dark) + n(x + 6, y + 6, 70, 54, '#1A2750'); const q = rnd(5); for (let i = 0; i < 24; i++) s += n(x + 9 + (i % 6) * 11, y + 9 + Math.floor(i / 6) * 12.5, 9.5, 11, ['#2E4270', '#5b7fb0', '#A9BEE8', P.phone, P.gold][Math.floor(q() * 5)])
  s += r(x + 104, y, 82, 66, P.dark) + n(x + 110, y + 6, 70, 54, P.cream); for (let i = 0; i < 16; i++) s += n(x + 114 + (i % 8) * 8, y + (i < 8 ? 10 : 36), 6.5, 20, [P.phone, P.gold, P.sheen, P.ink, P.mist][(i * 3) % 5]); return s }
const bench = (x, w, col = P.woodL) => r(x + 14, F - 45, 10, 45, P.metal) + r(x + w - 24, F - 45, 10, 45, P.metal) + r(x, F - 53, w, 11, col)
const shelter = (x) => r(x, F - 200, 290, 200, P.wood) + n(x + 12, F - 188, 266, 188, '#3b3647') + [1, 2, 3, 4, 5].map((i) => n(x + 12 + i * 44, F - 188, 2, 188, P.ink, .3)).join('') + glow(x + 145, F - 180, 150, .7) + posters(x + 52, F - 160) + c(x + 145, F - 176, 9, P.lamp, S) + poly(`${x - 16},${F - 196} ${x + 306},${F - 196} ${x + 296},${F - 214} ${x - 6},${F - 214}`, P.roof) + bench(x + 28, 234) + cat(x + 40, F - 53)
const mangaPile = (x, y) => [P.phone, P.cream, P.gold, P.sheen].map((f, i) => r(x + (i % 2) * 4, y - 8 - i * 8, 34, 8, f, S.replace('3', '2'))).join('')
const lockers = (x, wood) => { const w = 168, h = 168; let s = r(x, F - h, w, h, wood ? P.wood : P.shade); for (let i = 0; i < 6; i++) { const a = x + 9 + (i % 3) * 51, b = F - h + 9 + (i > 2 ? 78 : 0); s += r(a, b, 47, 72, wood ? P.woodL : P.mist, S.replace('3', '2')) + n(a + 10, b + 10, 27, 13, wood ? P.cream : P.amber) + (wood ? n(a + 21, b + 40, 5, 16, P.ink) : c(a + 37, b + 42, 3.5, P.ink)) } return s }
const timetable = (x, y = F - 205, legs = true) => (legs ? r(x + 15, y + 100, 8, F - y - 100, P.dark) + r(x + 113, y + 100, 8, F - y - 100, P.dark) : '') + r(x, y, 136, 106, P.front) + n(x + 9, y + 9, 118, 15, P.cream) + [96, 70, 84, 58].map((w, i) => n(x + 12, y + 34 + i * 17, w, 7, P.amber) + n(x + 114, y + 34 + i * 17, 10, 7, P.amber, .6)).join('')
const stamp = (x) => r(x, F - 78, 88, 78, P.wood) + poly(`${x - 6},${F - 78} ${x + 94},${F - 78} ${x + 86},${F - 92} ${x + 2},${F - 92}`, P.woodL) + n(x + 16, F - 89, 34, 8, P.cream) + r(x + 60, F - 104, 14, 18, P.gold, S.replace('3', '2')) + r(x + 4, F - 158, 80, 46, P.cream) + [0, 1, 2, 3].map((i) => c(x + 17 + i * 18, F - 135, 7, 'none', `stroke="${P.gold}" stroke-width="3"`)).join('') + r(x + 8, F - 112, 5, 22, P.dark) + r(x + 75, F - 112, 5, 22, P.dark)
const phone = (x) => r(x, F - 178, 88, 178, P.phone) + r(x - 5, F - 186, 98, 11, P.shade) + n(x + 13, F - 164, 62, 78, P.lamp, .75) + r(x + 24, F - 140, 40, 46, P.shade, S.replace('3', '2')) + n(x + 29, F - 134, 10, 34, P.ink) + [0, 1, 2, 3, 4, 5].map((i) => c(x + 48 + (i % 2) * 9, F - 128 + Math.floor(i / 2) * 10, 2.6, P.cream)).join('')
const sign = (x, w = 250) => r(x + 16, F - 215, 10, 215, P.dark) + r(x + w - 26, F - 215, 10, 215, P.dark) + glow(x + w / 2, F - 165, 190, .45) + r(x, F - 222, w, 122, P.cream) + r(x - 7, F - 231, w + 14, 12, P.dark) + t(x + w / 2, F - 156, '月見台', 50, P.ink) + t(x + w / 2, F - 122, 'Tsukimidai', 21, P.ink)
const lampPost = (x, dir = 1) => glow(x + 48 * dir, F - 262, 190, .9) + r(x - 5, F - 285, 10, 285, P.metal) + r(x - 11, F - 16, 22, 16, P.shade) + r(dir > 0 ? x : x - 54, F - 287, 54, 6, P.metal) + c(x + 48 * dir, F - 262, 15, P.lamp, S) + poly(`${x + 48 * dir - 21},${F - 272} ${x + 48 * dir + 21},${F - 272} ${x + 48 * dir + 6},${F - 287} ${x + 48 * dir - 6},${F - 287}`, P.roof) + pool(x + 48 * dir, F + 26, 130)
const boardLED = (x, y, cell, note = 'commits, last 12 months') => { const w = cell * 53 + 34; return glow(x + w / 2, y + 60, w * .5, .28) + r(x, y, w, cell * 7 + 54, '#0d101c') + r(x - 6, y - 8, w + 12, 11, P.metal) + t(x + 17, y + 29, 'DEPARTURES', 20, P.amber, 'start') + t(x + w - 17, y + 29, note, 17, P.mist, 'end') + squares(x + 17, y + 42, cell, 'led', 1) }
const boardFlap = (x, y, cell) => { const w = cell * 53 + 34; return r(x, y, w, cell * 7 + 58, P.wood) + n(x + 8, y + 8, w - 16, cell * 7 + 42, P.cream) + t(x + 17, y + 30, '発車 Departures', 19, P.ink, 'start') + t(x + w - 17, y + 30, 'commits, last 12 months', 16, '#5a4a2c', 'end') + squares(x + 17, y + 41, cell, 'flap') }
const bush = (x, y, s = 1) => [[0, 0, 28], [30, 4, 22], [-28, 5, 20]].map(([a, b, q]) => c(x + a * s, y - 14 * s + b * s, q * s, P.leaf, S)).join('') + c(x + 6 * s, y - 24 * s, 11 * s, P.leafL)
const pot = (x) => bush(x, F - 26, .55) + poly(`${x - 17},${F - 22} ${x + 17},${F - 22} ${x + 12},${F} ${x - 12},${F}`, P.shade)
const lantern = (x, y, ch) => `<path d="M${x} ${y - 16}v14" stroke="${P.ink}" stroke-width="3"/>` + glow(x, y + 20, 80, .8) + `<ellipse cx="${x}" cy="${y + 20}" rx="19" ry="24" fill="${P.lamp}" ${S}/>` + n(x - 11, y - 5, 22, 5, P.ink) + n(x - 11, y + 41, 22, 5, P.ink) + t(x, y + 27, ch, 19, P.ink)
const tree = (x, y, s) => r(x - 7 * s, y - 130 * s, 14 * s, 130 * s, P.mid) + [[0, -190, 78], [-62, -150, 54], [60, -152, 56]].map(([a, b, q]) => c(x + a * s, y + b * s, q * s, P.leaf, S)).join('') + [[18, -215, 30], [-58, -166, 20], [64, -172, 20]].map(([a, b, q]) => c(x + a * s, y + b * s, q * s, P.leafL)).join('')
const house = (x, y, w, h, lit) => r(x, y - h, w, h, P.shade) + poly(`${x - 16},${y - h} ${x + w / 2},${y - h - 62} ${x + w + 16},${y - h}`, P.roof) + lit.map((i) => n(x + 22 + i * 54, y - h + 26, 34, 34, P.amber) + n(x + 38 + i * 54, y - h + 26, 2, 34, P.ink)).join('')

// ---- shared night, river, tracks and bridge ----
const back = (moon) => { const q = rnd(21); let s = P.sky.map((f, i) => n(0, i * 105, 1600, 1000, f)).join('')
  for (let i = 0; i < 90; i++) s += c((q() * 1600).toFixed(0), (q() * 380).toFixed(0), (q() * 1.6 + .5).toFixed(1), P.moon, `opacity="${(q() * .7 + .2).toFixed(2)}"`)
  s += c(moon[0], moon[1], moon[2] * 2.3, 'url(#ml)') + c(...moon, P.moon) + c(moon[0] - 32, moon[1] - 20, moon[2] * .17, '#dce1ef') + c(moon[0] + 36, moon[1] + 32, moon[2] * .24, '#e2e6f2')
  const cloud = (x, y, k) => `<path d="M${x} ${y} q${10 * k} -${30 * k} ${44 * k} -${22 * k} q${22 * k} -${34 * k} ${60 * k} -${10 * k} q${44 * k} -${14 * k} ${50 * k} ${32 * k}z" fill="#4A5D8C" opacity=".6"/>`
  s += cloud(moon[0] - 190, moon[1] + 90, 1) + cloud(1370, 130, .9) + cloud(60, 230, .8)
  for (let i = 0; i < 30; i++) { const w = 38 + q() * 50, h = 60 + q() * 190, x = i * 54 - 10; s += n(x.toFixed(0), (565 - h).toFixed(0), w.toFixed(0), h.toFixed(0), i % 3 ? P.far : '#22305a'); for (let k = 0; k < 8; k++) if (q() < .45) s += n((x + 7 + (k % 2) * 17).toFixed(0), (577 - h + Math.floor(k / 2) * 24).toFixed(0), 6, 9, P.amber, (.25 + q() * .5).toFixed(2)) }
  return s + `<path d="M1180 560 C1300 490 1420 520 1600 478 V640 H1180z" fill="${P.mid}"/>` + n(0, 552, 1600, 60, P.mid) }
const fence = () => [...Array(27)].map((_, i) => n(i * 49, 560, 5, 55, P.metal, .7)).join('') + n(0, 570, 1290, 4, P.metal, .7) + n(0, 592, 1290, 4, P.metal, .7)
const wires = () => [[60, 180, 640, 215], [640, 215, 1310, 190], [1310, 190, 1640, 230]].map(([a, b, x, y]) => [0, 16].map((d) => `<path d="M${a} ${b + d} Q${(a + x) / 2} ${b + d + 60} ${x} ${y + d}" fill="none" stroke="${P.ink}" stroke-width="2"/>`).join('')).join('') + [60, 1310].map((x) => r(x - 6, 165, 12, 450, P.mid) + r(x - 38, 178, 76, 8, P.mid)).join('')
const platform = () => r(-10, 612, 1300, 92, P.wall) + n(0, 612, 1288, 26, P.ground) + n(0, 684, 1288, 11, P.gold) + r(-10, 704, 1300, 34, P.front)
const front = () => { const q = rnd(8); let s = n(0, 738, 1600, 74, '#1A1E33') + [...Array(39)].map((_, i) => n(i * 42, 752, 20, 48, P.dark)).join('') + n(0, 762, 1600, 7, P.metal) + n(0, 788, 1600, 7, P.metal)
  s += poly('1290,812 1600,812 1600,1000 820,1000', P.water, '') + poly('0,812 1290,812 820,1000 0,1000', '#161d31', '') + n(0, 826, 1230, 14, P.wall)
  for (let i = 0; i < 26; i++) { const y = 830 + q() * 160; s += n((1290 - (y - 812) * 1.6 + q() * 380).toFixed(0), y.toFixed(0), (24 + q() * 70).toFixed(0), 3, q() < .5 ? P.mist : P.sheen, .6) }
  for (let x = 0; x < 1210; x += 11) { const h = 9 + q() * 24; s += `<path d="M${x} 872 q3 -${(h / 2).toFixed(0)} ${(q() * 8 - 4).toFixed(0)} -${h.toFixed(0)}" stroke="${P.leafL}" stroke-width="3" fill="none"/>` }
  s += [150, 520, 890].map((x) => glow(x, 788, 80, .8) + r(x - 3, 790, 6, 52, P.ink) + c(x, 788, 8, P.lamp, S) + pool(x, 836, 90, .2)).join('')
  s += r(1286, 730, 330, 28, P.wall) + `<path d="M1290 730 L1334 500 H1610 M1334 500 L1385 730 L1436 500 L1487 730 L1538 500 L1589 730" fill="none" stroke="${P.ink}" stroke-width="17"/><path d="M1290 730 L1334 500 H1610 M1334 500 L1385 730 L1436 500 L1487 730 L1538 500 L1589 730" fill="none" stroke="${P.metal}" stroke-width="11"/>` + r(1390, 800, 44, 100, P.wall) + r(1540, 800, 44, 120, P.wall)
  for (let i = 0; i < 16; i++) { const x = (q() * 1200).toFixed(0), y = (560 + q() * 330).toFixed(0); s += c(x, y, 8, P.lamp, 'opacity=".14"') + c(x, y, 2.3, P.lamp) }
  return s }

// ---- the three layouts ----
const A = { key: 'a', title: 'Rooftop board', look: 'A small modern city stop: steel, glass light, and a dot-matrix board glowing on the roof.', moon: [1115, 175, 112],
  good: 'Clear order of importance: board, then shelter, then sign. Nothing can block the board.', bad: 'The phone and vending machine go, so Contact shares the name sign with About me.',
  art: house(60, 612, 190, 130, [0, 1]) + tree(1010, 612, .8) + fence() + platform()
    + r(436, 344, 11, F - 344, P.metal) + r(968, 344, 11, F - 344, P.metal) + r(400, 326, 612, 20, P.roof) + canopyLights([500, 830], 346) + pool(620, F + 24, 210, .12)
    + hot('github', 'GitHub', 880, 166, r(500, 300, 9, 28, P.metal) + r(905, 300, 9, 28, P.metal) + boardLED(420, 187, 10.2))
    + hot('projects', 'Projects', 640, 452 - 40, shelter(494)) + hot('skills', 'Skills', 894, 448, lockers(810)) + hot('education', 'Education', 128, 412, timetable(60)) + lampPost(385) + hot('certificates', 'Certificates', 272, 458, stamp(228)) + hot('about', 'About me + Contact', 1160, 380, sign(1035)) + pot(1010),
  spots: [['edge', 655, 180], ['bench', 715, 588], ['edge', 1090, 409], ['lean', 393, 640]] }
const B = { key: 'b', title: 'Old wooden station', look: 'A countryside station hall: a long tiled roof, paper lanterns and a paper departure board with ink-gold squares.', moon: [1180, 165, 112],
  good: 'The coziest look, closest to an old visual novel background. Everything sits under one roof.', bad: 'The busiest middle, and the board is smaller because it hangs under the roof.',
  art: tree(60, 612, .9) + house(1040, 612, 170, 120, [0, 1]) + fence() + platform()
    + n(190, 352, 820, F - 352, '#332f42') + [...Array(20)].map((_, i) => n(190 + i * 41, 352, 2, F - 352, P.ink, .35)).join('')
    + [190, 1000].map((x) => r(x, 350, 16, F - 350, P.woodL)).join('') + poly('130,352 1070,352 960,232 240,232', P.roof) + [...Array(23)].map((_, i) => `<path d="M${250 + i * 32} 236 L${148 + i * 41} 350" stroke="${P.shade}" stroke-width="4"/>`).join('') + r(228, 222, 744, 14, P.shade) + r(124, 350, 952, 11, P.woodL) + pool(600, F + 24, 380, .13)
    + hot('github', 'GitHub', 600, 366, boardFlap(367, 372, 8.2)) + lantern(262, 378, '月') + lantern(326, 378, '見') + lantern(880, 378, '台') + lantern(944, 378, '駅')
    + hot('education', 'Education', 283, 466, timetable(215, 478, false) + r(222, 584, 8, 56, P.dark) + r(336, 584, 8, 56, P.dark)) + hot('skills', 'Skills', 448, 526 - 24, `<g transform="translate(0 ${F * .22}) scale(1 .78)">${lockers(364, true)}</g>`) + hot('certificates', 'Certificates', 600, 592, `<g transform="translate(0 ${F * .22}) scale(1 .78)">${stamp(556)}</g>`)
    + hot('projects', 'Projects', 800, 500, posters(700, 508) + bench(676, 290) + cat(690, F - 53) + mangaPile(912, F - 53))
    + hot('contact', 'Contact', 74, 436, phone(30)) + lampPost(150, -1) + hot('about', 'About me', 1200, 380, sign(1090, 190).replace('font-size="50"', 'font-size="44"')) + pot(1062),
  spots: [['edge', 740, 226], ['bench', 868, 588], ['edge', 1140, 409], ['lean', 158, 640]] }
const D = { key: 'c', title: 'Open garden stop', look: 'No big roof. Small pieces stand in the open among plants, with the most sky and the board on its own legs.', moon: [770, 180, 125],
  good: 'The calmest and airiest. Visitors read left to right, from who you are to what you do.', bad: 'The board is closer to the bridge, so turning the camera can cover part of it.',
  art: tree(500, 612, 1.05) + tree(1230, 612, .8) + fence() + platform() + [0, 420, 560, 880, 1000, 1120].map((x) => bush(x + 20, 616, .9)).join('')
    + hot('about', 'About me', 205, 380, sign(40, 240)) + hot('contact', 'Contact', 354, 430, phone(310)) + lampPost(425) + hot('education', 'Education', 548, 412, timetable(480))
    + hot('projects', 'Projects', 790, 402, shelter(645))
    + hot('github', 'GitHub', 1125, 318, r(985, 440, 10, F - 440, P.dark) + r(1262, 440, 10, F - 440, P.dark) + boardLED(965, 334, 5.5, 'my commits')) + hot('skills', 'Skills', 1080, 500 - 6, `<g transform="translate(0 ${F * .22}) scale(1 .78)">${lockers(1000)}</g>`) + hot('certificates', 'Certificates', 1210, 592, `<g transform="translate(0 ${F * .22}) scale(1 .78)">${stamp(1176)}</g>`) + pot(622) + pot(958),
  spots: [['edge', 100, 409], ['bench', 868, 588], ['edge', 1050, 327], ['lean', 433, 640]] }

// ---- text for the box (real content, her voice for the opening line) ----
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const card = (h, sub, b = '') => `<div class="card"><b>${esc(h)}</b><span>${esc(sub)}</span>${b ? `<i>${esc(b)}</i>` : ''}</div>`
const ed = content.education, ct = content.contact
const contact = `<p class="rows">Email: ${esc(ct.email)}<br>LinkedIn: jose-romualdo-bibera<br>GitHub: ${esc(content.meta.githubUser)}</p>`
const about = `<p>This is ${esc(content.about.name)}’s station. ${esc(content.about.degree)}, ${esc(content.about.school)}, ${esc(content.about.location)}.</p>`
const big = `<svg viewBox="0 0 1060 142" class="graph" role="img" aria-label="Commit graph">${squares(0, 0, 20, 'led')}</svg>`
const TEXT = (k) => ({ about: ['About me', about + (k === 'a' ? contact : '')], contact: ['Contact', '<p>The line is open. It’s a quiet night, so they’ll hear it ring.</p>' + contact],
  github: ['GitHub', '<p>Every lit square is a day something was built. December has been busy.</p>' + big],
  projects: ['Projects', '<p>Two posters so far. There’s room on the wall for more.</p><div class="cards two">' + content.projects.map((p) => card(p.name, p.context, p.tech.join(', '))).join('') + '</div>'],
  skills: ['Skills', '<p>One locker for each kind of tool. Go on, they’re not locked.</p><div class="cards">' + content.skills.map((s) => card(s.group, s.items.join(', '))).join('') + '</div>'],
  education: ['Education', `<p>On schedule. Final stop: June 2027.</p><div class="cards two">${card(ed.school, ed.degree, ed.dates)}${card(ed.honors[0], ed.exams[0].name, ed.exams[0].date)}</div>`],
  certificates: ['Certificates', '<p>Seven stamps collected.</p><div class="cards">' + content.certifications.map((x) => card(x.name, x.issuer, x.date)).join('') + '</div>'] })
const AT = { edge: .582, bench: .582, lean: .908 }, G = U * 1.8
const css = `*{box-sizing:border-box}body{margin:0;background:#161220;color:#EFE3C8;font:16px/1.6 'Zen Kaku Gothic New',sans-serif}main{max-width:1440px;margin:auto;padding:18px 20px 40px}
h1{font:600 28px/1.2 'Shippori Mincho',serif;margin:14px 0 2px}p{margin:0 0 8px}main>p{color:#B9A98E;max-width:75ch}nav{display:flex;flex-wrap:wrap;gap:6px 22px}nav a{color:#EFE3C8;text-decoration:none;padding:4px 0;border-bottom:2px solid transparent}nav a[aria-current]{border-color:#C79A3E}
.f{position:relative;aspect-ratio:16/10;overflow:hidden;margin:14px 0;background:#0A0E1F;container-type:inline-size}.scroll{position:absolute;inset:0;overflow:hidden}.stage{position:relative;width:100%;height:100%}.stage>svg{position:absolute;inset:0;width:100%;height:100%;font-family:'Shippori Mincho',serif}
.n{position:absolute;left:2.4%;top:2.6%;font:600 clamp(16px,2.5cqi,38px)/1.2 'Shippori Mincho',serif;pointer-events:none}.n small{display:block;font:400 clamp(11px,1.1cqi,16px) 'Zen Kaku Gothic New';color:#B9A98E}.links{position:absolute;right:2.4%;top:3%;display:flex;gap:1.5em;font-size:clamp(11px,1.15cqi,16px)}.links span{border-bottom:1px solid #C79A3E}
.hot{cursor:pointer;outline:none}.hot .obj{transition:filter .2s}.hot:hover .obj,.hot:focus-visible .obj,.hot.on .obj{filter:brightness(1.35) drop-shadow(0 0 9px rgba(255,208,138,.55))}.hot:hover .mark,.hot:focus-visible .mark,.hot.on .mark,.names .mark{opacity:0}.name{opacity:0;transition:opacity .15s;pointer-events:none}.hot:hover .name,.hot:focus-visible .name,.hot.on .name,.names .name{opacity:1}
#girl{position:absolute;padding:0;border:0;background:none;cursor:pointer;transition:opacity .6s;pointer-events:none;width:${G / 16}%}#girl img{display:block;width:100%}#girl i{position:absolute;left:33%;top:18%;width:34%;height:62%;pointer-events:auto}#girl.out{opacity:0}#girl:focus-visible i{outline:2px solid #C79A3E}
.box{position:absolute;left:7%;right:7%;bottom:3%;background:rgba(22,18,30,.93);border:1px solid #C79A3E;padding:clamp(14px,2cqi,28px) clamp(14px,2.2cqi,32px) clamp(12px,1.4cqi,20px);font:400 clamp(14px,1.35cqi,19px)/1.55 'Shippori Mincho',serif}.box[hidden]{display:none}.tab{position:absolute;top:-1.1em;left:1.4em;background:#161220;border:1px solid #C79A3E;padding:0 .9em}#x{position:absolute;right:8px;top:6px;background:none;border:0;color:#EFE3C8;font:inherit;cursor:pointer;min-width:36px;min-height:32px}
.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:8px 18px;font:400 clamp(12px,1.05cqi,15px)/1.4 'Zen Kaku Gothic New',sans-serif}.cards.two{grid-template-columns:1fr 1fr}.card b,.card span,.card i{display:block}.card span{color:#c9bda6}.card i{font-style:normal;color:#FFD08A}.graph{width:100%;height:auto;display:block}
.opt{display:flex;flex-wrap:wrap;gap:8px 28px;align-items:center}.opt label{cursor:pointer}dl{display:grid;grid-template-columns:auto 1fr;gap:4px 16px;margin:12px 0;max-width:80ch}dt{color:#C79A3E}dd{margin:0}
@media(max-width:700px){main{padding:12px}.f{aspect-ratio:auto;height:640px}.scroll{overflow-x:auto}.stage{width:1024px}.box{left:2%;right:2%;max-height:60%;overflow:auto}.tab{position:static;display:inline-block;margin-bottom:8px}.cards,.cards.two{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}`
const L = [A, B, D]
for (const o of L) {
  const box = TEXT(o.key)
  writeFileSync(new URL(`layout-${o.key}.html`, import.meta.url), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${o.key.toUpperCase()}. ${o.title}</title><link href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;600&family=Zen+Kaku+Gothic+New&display=swap" rel="stylesheet"><style>${css}</style></head><body><main>
<nav aria-label="Options">${L.map((p) => `<a href="layout-${p.key}.html"${p === o ? ' aria-current="page"' : ''}>${p.key.toUpperCase()}. ${p.title}</a>`).join('')}</nav><h1>${o.title}</h1><p>${o.look}</p>
<div class="f" id="f"><div class="scroll" tabindex="-1"><div class="stage"><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="gl"><stop offset="0" stop-color="${P.lamp}" stop-opacity=".55"/><stop offset=".4" stop-color="${P.lamp}" stop-opacity=".16"/><stop offset="1" stop-color="${P.lamp}" stop-opacity="0"/></radialGradient><radialGradient id="ml"><stop offset=".4" stop-color="#A9BEE8" stop-opacity=".45"/><stop offset="1" stop-color="#A9BEE8" stop-opacity="0"/></radialGradient></defs>
${back(o.moon)}${wires()}${o.art}${front()}</svg><button id="girl" aria-label="The girl. Click to make her move"><img src="girl-edge.png" alt=""><i></i></button></div></div>
<div class="n">${esc(content.meta.title)}<small>${esc(content.meta.subtitle)}</small></div><div class="links"><span>Resume PDF</span><span>Plain view</span></div><div class="box" id="box" hidden role="region" aria-live="polite"><span class="tab"></span><button id="x" aria-label="Close">✕</button><div id="body"></div></div></div>
<div class="opt"><span>Click any object to open its section. Click her to send her to her next spot.</span><label><input type="checkbox" id="names"> Show all names</label></div>
<dl><dt>Good</dt><dd>${o.good}</dd><dt>Weak</dt><dd>${o.bad}</dd></dl><p>The commit squares are copied by eye from your screenshot. The real site would use your actual data.</p></main>
<script>const T=${JSON.stringify(box).replace(/</g, '\\u003c')},SP=${JSON.stringify(o.spots)},AT=${JSON.stringify(AT)},$=(i)=>document.getElementById(i),g=$('girl'),hs=[...document.querySelectorAll('.hot')];let i=0,busy=0
const put=()=>{const[p,x,y]=SP[i];g.firstChild.src='girl-'+p+'.png';g.style.left=(x-${G / 2})/16+'%';g.style.top=(y-${G}*AT[p])/10+'%'};put();['bench','lean'].forEach(p=>new Image().src='girl-'+p+'.png')
g.onclick=()=>{if(busy)return;busy=1;g.classList.add('out');setTimeout(()=>{i=(i+1)%SP.length;put();setTimeout(()=>{g.classList.remove('out');busy=0},80)},620)}
const close=()=>{$('box').hidden=true;hs.forEach(h=>h.classList.remove('on'))},open=(h)=>{close();h.classList.add('on');const[a,b]=T[h.dataset.s];document.querySelector('.tab').textContent=a;$('body').innerHTML=b;$('box').hidden=false}
hs.forEach(h=>{h.onclick=()=>open(h);h.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(h)}}});$('x').onclick=close;addEventListener('keydown',e=>e.key==='Escape'&&close());document.querySelector('.scroll').scrollLeft=230;$('names').onchange=e=>$('f').classList.toggle('names',e.target.checked)</script></body></html>`)
}
