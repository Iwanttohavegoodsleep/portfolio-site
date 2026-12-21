// Setting mockups (twilight palette): node mockups/scenes.mjs
// Output: mockups/scenes.html (needs mockups/girl-cutout.png next to it)
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));

export const c = {
  sky: ['#0E1430', '#1c2147', '#3a3043', '#5a4230'], far: '#20180f', ink: '#0c0a10',
  moon: '#F1F3FA', halo: '#D9C49A', stars: '#E8E4F2',
  wall: '#4a3c3a', shade: '#372c2b', roof: '#1f1c2c', ground: '#3b3242', groundDark: '#221c26',
  win: '#FFC266', lamp: '#FFD08A', accent: '#C79A3E', concrete: '#5b5060', text: '#EFE3C8',
};
export const S = (w = 3) => `stroke="${c.ink}" stroke-width="${w}" stroke-linejoin="round"`;

export function sky(id, horizon = 600) {
  let s = 5, st = '';
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 110; i++) st += `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(r() * horizon * 0.8).toFixed(0)}" r="${r() < 0.15 ? 2.2 : 1.1}" fill="${c.stars}" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`;
  return `<defs>
    <radialGradient id="${id}g"><stop offset="0" stop-color="${c.lamp}" stop-opacity=".7"/><stop offset="1" stop-color="${c.lamp}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}v" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  </defs>
  <rect width="1600" height="1000" fill="${c.sky[0]}"/>
  <rect y="${horizon * 0.42}" width="1600" height="1000" fill="${c.sky[1]}"/>
  <rect y="${horizon * 0.7}" width="1600" height="1000" fill="${c.sky[2]}"/>
  <rect y="${horizon * 0.9}" width="1600" height="1000" fill="${c.sky[3]}"/>${st}`;
}
export const moon = (x, y, r = 150) => `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="${c.halo}" opacity=".06"/><circle cx="${x}" cy="${y}" r="${r * 1.6}" fill="${c.halo}" opacity=".09"/><circle cx="${x}" cy="${y}" r="${r * 1.25}" fill="${c.halo}" opacity=".14"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c.moon}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.2}" r="${r * 0.12}" fill="${c.halo}" opacity=".2"/><circle cx="${x + r * 0.25}" cy="${y + r * 0.35}" r="${r * 0.08}" fill="${c.halo}" opacity=".18"/>`;
export const glow = (id, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}g)"/>`;
export function house(x, y, w, h, { roofH = 70, wins = 2, lit = [0], door = true } = {}) {
  let o = `<polygon points="${x - 14},${y} ${x + w / 2},${y - roofH} ${x + w + 14},${y}" fill="${c.roof}" ${S()}/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c.wall}" ${S()}/><rect x="${x + w * 0.72}" y="${y}" width="${w * 0.28}" height="${h}" fill="${c.shade}"/>`;
  for (let i = 0; i < wins; i++) {
    const wx = x + 18 + i * ((w - 36) / Math.max(wins, 1)), on = lit.includes(i);
    o += `<rect x="${wx}" y="${y + 24}" width="${(w - 36) / wins - 14}" height="40" fill="${on ? c.win : c.groundDark}" ${S(2.5)}/>`;
  }
  if (door) o += `<rect x="${x + w * 0.62}" y="${y + h - 62}" width="30" height="62" fill="${c.roof}" ${S(2.5)}/>`;
  return o;
}
export const pole = (x, y, h) => `<rect x="${x - 6}" y="${y - h}" width="12" height="${h}" fill="${c.ink}"/><rect x="${x - 40}" y="${y - h + 20}" width="80" height="7" fill="${c.ink}"/><rect x="${x - 28}" y="${y - h + 46}" width="56" height="6" fill="${c.ink}"/>`;
export const wires = (pts) => pts.map(([a, b, sag]) => `<path d="M${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + sag} ${b[0]} ${b[1]}" stroke="${c.ink}" stroke-width="2" fill="none"/>`).join('');
export function vending(id, x, y, n = 2) {
  let o = '';
  for (let i = 0; i < n; i++) {
    const vx = x + i * 66;
    o += `<rect x="${vx}" y="${y - 130}" width="60" height="130" rx="3" fill="${c.shade}" ${S()}/><rect x="${vx + 7}" y="${y - 120}" width="46" height="60" fill="${c.lamp}" opacity=".9" ${S(2)}/>`;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) o += `<rect x="${vx + 10 + k * 10.5}" y="${y - 116 + r * 19}" width="7" height="14" rx="2" fill="${c.shade}" opacity=".7"/>`;
    o += `<rect x="${vx + 12}" y="${y - 44}" width="36" height="10" fill="${c.ink}"/>`;
  }
  return glow(id, x + n * 33, y - 90, 130) + o;
}
export const lampPost = (id, x, y, h = 230) => glow(id, x, y - h, 170) + `<rect x="${x - 5}" y="${y - h}" width="10" height="${h}" fill="${c.ink}"/><path d="M${x - 22} ${y - h - 14} h44 l-8 22 h-28z" fill="${c.lamp}" ${S(2.5)}/>`;
export const bench = (x, y, w = 130) => `<rect x="${x}" y="${y - 40}" width="${w}" height="12" fill="${c.shade}" ${S(2.5)}/><rect x="${x}" y="${y - 22}" width="${w}" height="12" fill="${c.shade}" ${S(2.5)}/><rect x="${x + 8}" y="${y - 10}" width="8" height="10" fill="${c.ink}"/><rect x="${x + w - 16}" y="${y - 10}" width="8" height="10" fill="${c.ink}"/>`;
export const tag = (x, y, t) => `<g><path d="M${x} ${y - 7} l7 7 l-7 7 l-7 -7z" fill="${c.accent}"/><rect x="${x + 14}" y="${y - 15}" width="${t.length * 11 + 18}" height="30" rx="2" fill="rgba(22,18,30,.88)" stroke="${c.accent}" stroke-width="1.2"/><text x="${x + 23}" y="${y + 6}" fill="${c.text}" font-family="Georgia,serif" font-size="17">${t}</text></g>`;
export const vig = (id) => `<rect width="1600" height="1000" fill="url(#${id}v)"/>`;

// ---------- A: street with railroad crossing ----------
function sceneA() {
  const id = 'A';
  return `${sky(id, 560)}${moon(1180, 210, 140)}
  <path d="M0 560 L0 470 L120 470 L120 430 L200 400 L280 430 L280 490 L420 490 L420 450 L560 450 L560 520 L1000 520 L1000 470 L1180 470 L1180 500 L1600 500 L1600 560Z" fill="${c.far}"/>
  ${[...Array(28)].map((_, i) => `<rect x="${40 + i * 56}" y="${510 + (i % 3) * 10}" width="8" height="8" fill="${c.win}" opacity="${i % 4 ? 0.25 : 0.7}"/>`).join('')}
  <rect y="560" width="1600" height="440" fill="${c.ground}"/>
  <!-- road receding -->
  <polygon points="620,560 900,560 1360,1000 160,1000" fill="${c.groundDark}"/>
  <path d="M760 580 L760 610 M760 650 L760 700 M760 760 L760 840 M760 900 L760 1000" stroke="${c.text}" stroke-width="6" opacity=".35"/>
  <!-- rail tracks across -->
  <rect x="0" y="690" width="1600" height="56" fill="${c.concrete}" ${S(2)}/>
  ${[...Array(40)].map((_, i) => `<rect x="${i * 40 + 6}" y="694" width="14" height="48" fill="${c.shade}"/>`).join('')}
  <rect x="0" y="702" width="1600" height="6" fill="${c.text}" opacity=".55"/><rect x="0" y="730" width="1600" height="6" fill="${c.text}" opacity=".55"/>
  <!-- left houses with block wall -->
  ${house(40, 470, 220, 190, { wins: 2, lit: [1] })}${house(300, 500, 170, 160, { wins: 1, lit: [0], roofH: 60 })}
  <rect x="0" y="610" width="520" height="56" fill="${c.concrete}" ${S()}/>${[...Array(13)].map((_, i) => `<path d="M${i * 40} 610 v56" stroke="${c.ink}" stroke-width="1.5" opacity=".5"/>`).join('')}
  <!-- convenience store right -->
  ${glow(id, 1290, 560, 260)}
  <rect x="1120" y="470" width="360" height="200" fill="${c.wall}" ${S()}/><rect x="1120" y="470" width="360" height="40" fill="${c.accent}" opacity=".8" ${S(2)}/>
  <rect x="1140" y="525" width="320" height="130" fill="${c.lamp}" opacity=".85" ${S(2.5)}/>${[0, 1, 2, 3].map((i) => `<rect x="${1150 + i * 78}" y="540" width="60" height="70" fill="${c.wall}" opacity=".35"/>`).join('')}
  ${vending(id + 'v', 920, 668, 2)}
  <!-- crossing signals -->
  ${[560, 1095].map((x) => `<rect x="${x - 5}" y="520" width="10" height="250" fill="${c.ink}"/><path d="M${x - 40} 545 l80 40 M${x + 40} 545 l-80 40" stroke="${c.text}" stroke-width="12"/><path d="M${x - 40} 545 l80 40 M${x + 40} 545 l-80 40" stroke="${c.ink}" stroke-width="2" fill="none"/><circle cx="${x - 22}" cy="615" r="13" fill="${c.lamp}" ${S(2)}/><circle cx="${x + 22}" cy="615" r="13" fill="${c.roof}" ${S(2)}/>${glow(id, x - 22, 615, 60)}`).join('')}
  <rect x="580" y="700" width="230" height="10" fill="${c.text}" ${S(2)}/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${590 + i * 46}" y="700" width="22" height="10" fill="${c.ink}"/>`).join('')}
  <!-- poles + wires -->
  ${pole(240, 640, 420)}${pole(1560, 660, 430)}${wires([[[200, 240], [1520, 250], 120], [[280, 266], [1600, 276], 120], [[0, 300], [200, 240], 30]])}
  <!-- bus stop -->
  <rect x="80" y="760" width="8" height="170" fill="${c.ink}"/><circle cx="84" cy="755" r="30" fill="${c.accent}" ${S(2.5)}/>${bench(110, 930, 150)}
  ${lampPost(id + 'l', 470, 930, 300)}
  ${vig(id)}
  ${tag(150, 560, 'About')}${tag(1300, 455, 'Projects')}${tag(935, 515, 'GitHub')}${tag(570, 515, 'Skills')}${tag(110, 740, 'Education')}${tag(480, 600, 'Contact')}`;
}

// ---------- B: hilltop park above the town ----------
function sceneB() {
  const id = 'B';
  let town = '';
  let s = 3; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 260; i++) { const y = 610 + r() * 160; town += `<rect x="${(r() * 1600).toFixed(0)}" y="${y.toFixed(0)}" width="${r() < 0.3 ? 5 : 3}" height="3" fill="${c.win}" opacity="${(0.25 + r() * 0.7).toFixed(2)}"/>`; }
  return `${sky(id, 620)}${moon(820, 260, 190)}
  <path d="M0 640 C 300 600 500 620 800 600 C 1100 585 1300 610 1600 590 L1600 800 L0 800Z" fill="${c.far}"/>${town}
  <path d="M0 700 C 200 690 300 700 420 720 L520 1000 L0 1000Z" fill="${c.far}" opacity=".7"/>
  <!-- hilltop -->
  <path d="M0 800 C 300 770 600 760 900 770 C 1200 780 1400 760 1600 770 L1600 1000 L0 1000Z" fill="${c.ground}" ${S()}/>
  <!-- stone stairs coming up from the bottom -->
  ${[...Array(7)].map((_, i) => `<polygon points="${560 + i * 16},${1000 - i * 30} ${860 - i * 16},${1000 - i * 30} ${852 - i * 16},${1000 - i * 30 - 30} ${568 + i * 16},${1000 - i * 30 - 30}" fill="${i % 2 ? c.concrete : c.shade}" ${S(2)}/>`).join('')}
  <!-- shrine gate (dark weathered wood, gold edges) -->
  <rect x="610" y="560" width="22" height="230" fill="${c.roof}" ${S()}/><rect x="788" y="560" width="22" height="230" fill="${c.roof}" ${S()}/>
  <path d="M560 548 Q710 520 860 548 L860 566 Q710 540 560 566Z" fill="${c.roof}" stroke="${c.accent}" stroke-width="3"/><rect x="590" y="600" width="240" height="16" fill="${c.roof}" stroke="${c.accent}" stroke-width="2"/>
  <!-- small shrine -->
  <polygon points="1040,650 1130,600 1220,650" fill="${c.roof}" ${S()}/><rect x="1060" y="650" width="140" height="110" fill="${c.wall}" ${S()}/>${glow(id, 1130, 700, 90)}<rect x="1100" y="680" width="60" height="50" fill="${c.win}" opacity=".8" ${S(2)}/>
  <!-- swings -->
  <path d="M190 620 L230 800 M410 620 L370 800 M190 620 H410" stroke="${c.ink}" stroke-width="9" fill="none"/>
  <path d="M245 625 v120 M285 625 v120 M315 625 v110 M355 625 v110" stroke="${c.ink}" stroke-width="2"/><rect x="238" y="743" width="54" height="8" fill="${c.shade}" ${S(2)}/><rect x="308" y="733" width="54" height="8" fill="${c.shade}" ${S(2)}/>
  ${lampPost(id + 'l', 1360, 800, 250)}${bench(1390, 800, 150)}
  <!-- railing at the cliff edge -->
  <path d="M0 780 H560 M860 780 H1600" stroke="${c.concrete}" stroke-width="6"/>${[...Array(30)].map((_, i) => (i * 56 < 560 || i * 56 > 860) ? `<rect x="${i * 56}" y="760" width="6" height="30" fill="${c.concrete}"/>` : '').join('')}
  <!-- notice board -->
  <rect x="930" y="700" width="90" height="60" fill="${c.shade}" ${S(2.5)}/><rect x="950" y="760" width="8" height="40" fill="${c.ink}"/><rect x="992" y="760" width="8" height="40" fill="${c.ink}"/>
  ${vig(id)}
  ${tag(1145, 585, 'About')}${tag(260, 600, 'Projects')}${tag(940, 680, 'Skills')}${tag(700, 500, 'Education')}${tag(1430, 740, 'GitHub')}${tag(1370, 520, 'Contact')}`;
}

// ---------- C: school rooftop ----------
function sceneC() {
  const id = 'C';
  let city = '';
  let s = 9; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 22; i++) { const w = 50 + r() * 70, h = 80 + r() * 220, x = i * 75 - 20; city += `<rect x="${x}" y="${640 - h}" width="${w}" height="${h + 60}" fill="${c.far}"/>`; for (let k = 0; k < 8; k++) city += `<rect x="${x + 8 + (k % 3) * 16}" y="${650 - h + 14 + Math.floor(k / 3) * 26}" width="7" height="10" fill="${c.win}" opacity="${r() < 0.5 ? 0.7 : 0.15}"/>`; }
  return `${sky(id, 600)}${moon(1250, 200, 140)}${city}
  <!-- rooftop floor -->
  <polygon points="0,700 1600,700 1600,1000 0,1000" fill="${c.ground}" ${S()}/>
  ${[...Array(9)].map((_, i) => `<path d="M0 ${740 + i * 32} H1600" stroke="${c.groundDark}" stroke-width="2"/>`).join('')}
  <!-- chain-link fence -->
  <defs><pattern id="mesh" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 0 L22 22 M22 0 L0 22" stroke="${c.concrete}" stroke-width="1.6"/></pattern></defs>
  <rect x="0" y="520" width="1600" height="180" fill="url(#mesh)" opacity=".8"/><path d="M0 520 H1600 M0 700 H1600" stroke="${c.concrete}" stroke-width="7"/>
  ${[...Array(9)].map((_, i) => `<rect x="${i * 200}" y="510" width="9" height="195" fill="${c.concrete}" ${S(1.5)}/>`).join('')}
  <!-- stairwell box with door + light -->
  <rect x="180" y="460" width="320" height="300" fill="${c.wall}" ${S()}/><rect x="410" y="460" width="90" height="300" fill="${c.shade}"/>
  <rect x="270" y="590" width="90" height="170" fill="${c.roof}" ${S(2.5)}/><circle cx="345" cy="680" r="6" fill="${c.accent}"/>
  ${glow(id, 315, 560, 120)}<rect x="295" y="548" width="40" height="18" fill="${c.lamp}" ${S(2)}/>
  <!-- water tank -->
  <rect x="210" y="350" width="8" height="110" fill="${c.ink}"/><rect x="460" y="350" width="8" height="110" fill="${c.ink}"/>
  <rect x="190" y="270" width="300" height="90" rx="40" fill="${c.concrete}" ${S()}/>
  ${bench(780, 880, 170)}${bench(1150, 900, 170)}
  ${vending(id + 'v', 1380, 800, 1)}
  <rect x="980" y="740" width="120" height="70" fill="${c.shade}" ${S(2.5)}/><path d="M995 760 h90 M995 780 h60" stroke="${c.text}" stroke-width="4" opacity=".5"/>
  ${vig(id)}
  ${tag(330, 520, 'About')}${tag(820, 830, 'Projects')}${tag(990, 720, 'Skills')}${tag(240, 250, 'Education')}${tag(1400, 650, 'GitHub')}${tag(1190, 850, 'Contact')}`;
}

// ---------- D: street that climbs to the park ----------
function sceneD() {
  const id = 'D';
  return `${sky(id, 520)}${moon(900, 180, 140)}
  <!-- upper level: hilltop park on the right -->
  <path d="M760 520 C 900 470 1200 460 1600 470 L1600 640 L760 640Z" fill="${c.ground}" ${S()}/>
  <rect x="1180" y="330" width="20" height="160" fill="${c.roof}" ${S()}/><rect x="1330" y="330" width="20" height="160" fill="${c.roof}" ${S()}/>
  <path d="M1140 318 Q1265 296 1390 318 L1390 334 Q1265 314 1140 334Z" fill="${c.roof}" stroke="${c.accent}" stroke-width="3"/><rect x="1160" y="365" width="210" height="14" fill="${c.roof}" stroke="${c.accent}" stroke-width="2"/>
  ${lampPost(id + 'u', 1480, 500, 200)}${bench(960, 505, 140)}
  <!-- retaining wall + stairs -->
  <rect x="760" y="560" width="840" height="190" fill="${c.concrete}" ${S()}/>${[...Array(14)].map((_, i) => `<path d="M${760 + i * 60} 560 v190" stroke="${c.ink}" stroke-width="1.4" opacity=".45"/>`).join('')}
  ${[...Array(9)].map((_, i) => `<rect x="${640 + i * 14}" y="${750 - i * 24 - 24}" width="${150}" height="24" fill="${i % 2 ? c.concrete : c.shade}" ${S(2)}/>`).join('')}
  <path d="M640 750 L768 530" stroke="${c.text}" stroke-width="4" opacity=".6"/>
  <!-- lower level: the street -->
  <rect y="750" width="1600" height="250" fill="${c.groundDark}" ${S(2)}/>
  <path d="M0 880 H1600" stroke="${c.text}" stroke-width="5" stroke-dasharray="40 40" opacity=".3"/>
  ${house(30, 560, 200, 190, { wins: 2, lit: [0, 1] })}${house(270, 590, 160, 160, { wins: 1, lit: [] })}
  ${vending(id + 'v', 450, 750, 2)}
  ${pole(600, 760, 470)}${pole(1540, 760, 470)}${wires([[[560, 310], [1500, 320], 110], [[640, 336], [1580, 346], 110], [[0, 330], [560, 310], 40]])}
  ${lampPost(id + 'l', 1100, 760, 240)}
  <rect x="1250" y="690" width="100" height="60" fill="${c.shade}" ${S(2.5)}/><rect x="1296" y="750" width="8" height="10" fill="${c.ink}"/>
  ${vig(id)}
  ${tag(70, 545, 'About')}${tag(980, 455, 'Projects')}${tag(1260, 670, 'Skills')}${tag(1180, 280, 'Education')}${tag(470, 585, 'GitHub')}${tag(1110, 480, 'Contact')}`;
}

const scenes = [
  ['A. Night street with a railroad crossing', 'Rows of small houses, a block wall, telephone poles with sagging wires, a railroad crossing with warning lights, glowing vending machines, a convenience store, a bus stop. She stands on top of the block wall, watching you.', sceneA, { left: 17, bottom: 38.6, h: 30 }],
  ['B. Hilltop park above the sleeping town', 'Stone stairs up to a small park with a shrine gate, swings, a tiny shrine and one lamp. Below, the whole town glows. She stands at the railing, the town behind her.', sceneB, { left: 54, bottom: 21, h: 36 }],
  ['C. School rooftop at night', 'Chain-link fence, water tank, the stairwell door with its single light, benches, a vending machine, the city skyline. She stands on the stairwell roof next to the water tank.', sceneC, { left: 22, bottom: 54, h: 26 }],
  ['D. A street that climbs up to the park', 'Two levels: the night street below, stone stairs climbing to a hilltop with a shrine gate and a bench. She waits at the top of the stairs, looking down at you.', sceneD, { left: 46.5, bottom: 47, h: 26 }],
];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Setting mockups</title><style>
body{margin:0;background:var(--background,#fff);color:var(--foreground,#171717);font-family:system-ui,sans-serif}
h2{font:600 20px Georgia,serif;margin:22px 0 4px}p{margin:0 0 10px;font-size:14px;color:var(--muted-foreground,#555);max-width:75ch}
.f{position:relative;aspect-ratio:16/10;border-radius:var(--radius,8px);overflow:hidden;background:#0E1430}
.f svg{position:absolute;inset:0;width:100%;height:100%}.f img{position:absolute;filter:drop-shadow(0 0 10px rgba(255,208,138,.18))}
.n{position:absolute;left:3%;top:4%;font:700 clamp(16px,3.4vw,34px) Georgia,serif;color:#EFE3C8;text-shadow:0 2px 10px #000}
.n small{display:block;font:500 clamp(9px,1.3vw,13px) system-ui;opacity:.85;margin-top:4px}
</style></head><body>
<p>Tags show where each section would be clicked. Her pose is a placeholder still render; the real one will be animated (sitting, leaning, idle) with expressions.</p>
${scenes.map(([t, d, fn, g]) => `<h2>${t}</h2><p>${d}</p><div class="f"><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${fn()}</svg>
<img src="girl-cutout.png" alt="" style="left:${g.left}%;bottom:${g.bottom}%;height:${g.h}%"><div class="n">Your Name<small>BS Computer Science, 3rd year</small></div></div>`).join('\n')}
</body></html>`;
writeFileSync(join(here, 'scenes.html'), html);
console.log('wrote mockups/scenes.html');
}
