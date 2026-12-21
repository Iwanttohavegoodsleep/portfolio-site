// Train setting, 4 variations: node mockups/train.mjs -> mockups/train.html
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { c, S, sky, moon, glow, pole, wires, vending, lampPost, bench, tag, vig } from './scenes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const T = 'font-family="Georgia,serif"';
const ghost = (x, y, h, label) => {
  const r = h * 0.09, w = h * 0.3;
  return `<g opacity=".75"><circle cx="${x}" cy="${y - h + r}" r="${r}" fill="none" stroke="${c.text}" stroke-width="2.5" stroke-dasharray="7 6"/>
  <path d="M${x - w / 2} ${y} L${x - w / 3} ${y - h + 2.3 * r} Q${x} ${y - h + 1.9 * r} ${x + w / 3} ${y - h + 2.3 * r} L${x + w / 2} ${y} Z" fill="none" stroke="${c.text}" stroke-width="2.5" stroke-dasharray="7 6"/>
  <text x="${x}" y="${y + 26}" fill="${c.text}" ${T} font-size="19" font-style="italic" text-anchor="middle">${label}</text></g>`;
};
const rnd = (seed) => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
const fireflies = (n, x0, y0, w, h, seed = 4) => { const r = rnd(seed); let o = ''; for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h; o += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="9" fill="${c.lamp}" opacity=".12"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.6" fill="${c.lamp}" opacity=".9"/>`; } return o; };
// side view of one train car; windows lit
function car(x, y, w, h = 190, { seed = 1 } = {}) {
  const r = rnd(seed);
  let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#c9c3cf" ${S(3)}/>
  <rect x="${x}" y="${y + h - 46}" width="${w}" height="16" fill="${c.accent}"/><rect x="${x}" y="${y + h - 30}" width="${w}" height="8" fill="${c.wall}"/>
  <rect x="${x + 6}" y="${y - 10}" width="${w - 12}" height="14" rx="6" fill="${c.concrete}" ${S(2)}/>`;
  const doors = [0.18, 0.5, 0.82].map((f) => x + w * f - 34);
  doors.forEach((dx) => { o += `<rect x="${dx}" y="${y + 22}" width="68" height="${h - 30}" fill="#a8a2b0" ${S(2.5)}/><rect x="${dx + 8}" y="${y + 34}" width="22" height="60" fill="${c.lamp}" opacity=".9"/><rect x="${dx + 38}" y="${y + 34}" width="22" height="60" fill="${c.lamp}" opacity=".9"/>`; });
  for (let wx = x + 20; wx < x + w - 70; wx += 74) {
    if (doors.some((dx) => wx + 60 > dx - 4 && wx < dx + 72)) continue;
    o += `<rect x="${wx}" y="${y + 30}" width="60" height="64" rx="5" fill="${c.lamp}" ${S(2)}/>`;
    if (r() < 0.35) o += `<circle cx="${wx + 30}" cy="${y + 70}" r="11" fill="${c.shade}" opacity=".55"/><rect x="${wx + 18}" y="${y + 80}" width="24" height="14" fill="${c.shade}" opacity=".55"/>`;
  }
  return o;
}
const spill = (x, y, w, depth, spread = 60) => `<polygon points="${x},${y} ${x + w},${y} ${x + w + spread},${y + depth} ${x - spread},${y + depth}" fill="${c.lamp}" opacity=".13"/>`;

// V1. The last train pulls in
function arriving() {
  const id = 't1';
  let lights = '';
  for (let x = 30; x < 1600; x += 74) lights += spill(x, 600, 60, 170, 40);
  return `${sky(id, 380)}${moon(1330, 140, 105)}
  <path d="M0 380 L0 320 L160 320 L160 290 L300 290 L300 340 L900 340 L900 300 L1100 300 L1100 350 L1600 350 L1600 380Z" fill="${c.far}"/>
  <!-- overhead wires and gantries -->
  ${[200, 800, 1400].map((x) => `<rect x="${x}" y="150" width="10" height="250" fill="${c.ink}"/>`).join('')}<path d="M0 175 H1600 M0 200 H1600" stroke="${c.ink}" stroke-width="3"/>
  <rect y="380" width="1600" height="40" fill="${c.groundDark}"/>
  <!-- train -->
  ${car(-60, 400, 860, 200, { seed: 3 })}${car(810, 400, 860, 200, { seed: 8 })}
  <rect x="800" y="430" width="10" height="150" fill="${c.ink}"/>
  <!-- platform -->
  <rect y="600" width="1600" height="400" fill="${c.concrete}"/><path d="M0 600 H1600" stroke="${c.ink}" stroke-width="4"/>
  <rect y="618" width="1600" height="16" fill="${c.accent}" opacity=".9"/>${[...Array(53)].map((_, i) => `<rect x="${i * 30 + 4}" y="621" width="14" height="10" fill="${c.wall}" opacity=".5"/>`).join('')}
  ${lights}
  ${[...Array(8)].map((_, i) => `<path d="M0 ${700 + i * 40} H1600" stroke="${c.ink}" stroke-width="1" opacity=".18"/>`).join('')}
  <!-- canopy edge + hanging sign + lamps -->
  <rect x="0" y="0" width="1600" height="60" fill="${c.roof}" ${S(3)}/>${[120, 520, 920, 1320].map((x) => `${glow(id + x, x + 40, 70, 130)}<rect x="${x}" y="60" width="80" height="10" fill="${c.lamp}"/>`).join('')}
  <path d="M700 60 v40 M900 60 v40" stroke="${c.ink}" stroke-width="3"/><rect x="640" y="100" width="320" height="80" fill="${c.text}" ${S(3)}/>
  <text x="800" y="142" fill="${c.ink}" ${T} font-size="32" text-anchor="middle">月見台</text><text x="800" y="170" fill="${c.ink}" ${T} font-size="17" text-anchor="middle">Tsukimidai · last train 0:42</text>
  <!-- props in front -->
  ${bench(80, 900, 200)}${vending(id + 'v', 1380, 900, 2)}
  <rect x="1120" y="760" width="150" height="150" fill="${c.groundDark}" ${S(3)}/>${[...Array(5)].map((_, i) => `<rect x="1132" y="${775 + i * 24}" width="${70 + (i * 19) % 50}" height="8" fill="${c.lamp}" opacity=".8"/>`).join('')}<rect x="1190" y="910" width="10" height="60" fill="${c.ink}"/>
  <rect x="380" y="780" width="70" height="140" fill="#3d5a4a" ${S(3)}/><rect x="392" y="800" width="46" height="50" fill="${c.lamp}" opacity=".6" ${S(2)}/>
  ${ghost(180, 870, 230, 'sits on the bench')}${ghost(500, 590, 170, 'in the train door')}${ghost(1000, 920, 240, 'by the timetable')}
  ${vig(id)}
  ${tag(670, 205, 'About')}${tag(1030, 410, 'Projects')}${tag(1130, 745, 'Education')}${tag(1400, 740, 'GitHub')}${tag(390, 765, 'Contact')}${tag(100, 840, 'Skills')}`;
}

// V2. Countryside station in the rice fields
function rural() {
  const id = 't2';
  return `${sky(id, 560)}${moon(1180, 200, 120)}
  <path d="M0 520 C200 420 360 470 520 430 C700 380 820 470 1000 440 C1180 410 1300 470 1600 430 L1600 600 L0 600Z" fill="#1d2140"/>
  <path d="M0 560 C240 500 480 540 700 510 C950 480 1200 540 1600 500 L1600 600 L0 600Z" fill="${c.far}"/>
  <!-- rice paddies reflecting the moon -->
  <rect y="600" width="1600" height="400" fill="#1a2140"/>
  ${[640, 720, 830].map((y) => `<path d="M0 ${y} H1600" stroke="${c.ground}" stroke-width="10"/>`).join('')}
  ${[...Array(10)].map((_, i) => `<rect x="${1130 + (i % 3) * 14}" y="${650 + i * 16}" width="${70 - i * 5}" height="4" fill="${c.moon}" opacity="${0.55 - i * 0.04}"/>`).join('')}
  ${[...Array(60)].map((_, i) => { const r = rnd(i + 2); return `<path d="M${(r() * 1600).toFixed(0)} ${(860 + r() * 140).toFixed(0)} l4 -18 l4 18" stroke="${c.ground}" stroke-width="3" fill="none"/>`; }).join('')}
  <!-- single track on an embankment -->
  <path d="M0 610 H1600" stroke="${c.concrete}" stroke-width="16"/><path d="M0 604 H1600 M0 616 H1600" stroke="${c.text}" stroke-width="2" opacity=".5"/>
  <!-- short platform + wooden shelter -->
  <polygon points="380,600 1100,600 1120,660 360,660" fill="${c.concrete}" ${S(3)}/><rect x="370" y="622" width="740" height="8" fill="${c.accent}" opacity=".8"/>
  <polygon points="520,420 820,420 850,450 490,450" fill="${c.roof}" ${S(3)}/><rect x="520" y="450" width="300" height="150" fill="#5a4230" ${S(3)}/>
  <rect x="540" y="470" width="260" height="130" fill="#3a2a20"/>${glow(id + 's', 670, 470, 160)}<rect x="650" y="452" width="40" height="12" fill="${c.lamp}"/>
  ${bench(560, 600, 220)}
  <rect x="860" y="470" width="150" height="56" fill="${c.text}" ${S(3)}/><text x="935" y="505" fill="${c.ink}" ${T} font-size="26" text-anchor="middle">月見野</text>
  <rect x="872" y="526" width="8" height="74" fill="${c.ink}"/><rect x="990" y="526" width="8" height="74" fill="${c.ink}"/>
  ${vending(id + 'v', 430, 600, 1)}
  ${lampPost(id + 'l', 1060, 600, 200)}
  <rect x="1130" y="500" width="70" height="44" fill="${c.shade}" ${S(2)}/><rect x="1162" y="544" width="6" height="66" fill="${c.ink}"/>
  ${pole(1350, 640, 300)}${pole(1550, 650, 260)}${pole(200, 640, 300)}${wires([[[160, 360], [1310, 360], 60], [[1390, 360], [1600, 400], 20], [[0, 380], [160, 360], 10]])}
  ${fireflies(26, 0, 640, 1600, 330)}
  ${ghost(1250, 900, 220, 'in the rice field path')}${ghost(935, 470, 140, 'on the station sign')}${ghost(240, 600, 170, 'on the embankment')}
  ${vig(id)}
  ${tag(870, 455, 'About')}${tag(600, 560, 'Projects')}${tag(1140, 485, 'Skills')}${tag(560, 405, 'Education')}${tag(440, 445, 'GitHub')}${tag(1070, 380, 'Contact')}`;
}

// V3. Elevated city station above the streets
function elevated() {
  const id = 't3';
  let city = ''; const r = rnd(12);
  for (let i = 0; i < 26; i++) { const w = 40 + r() * 70, h = 120 + r() * 300, x = i * 64 - 20; city += `<rect x="${x}" y="${560 - h}" width="${w}" height="${h + 40}" fill="${i % 2 ? c.far : '#1b1626'}"/>`; for (let k = 0; k < 10; k++) city += `<rect x="${x + 6 + (k % 3) * 14}" y="${570 - h + 12 + Math.floor(k / 3) * 24}" width="7" height="10" fill="${c.win}" opacity="${r() < 0.45 ? 0.75 : 0.12}"/>`; }
  let streetLights = ''; for (let x = 20; x < 1600; x += 60) streetLights += `<circle cx="${x}" cy="${905 + (x % 120 ? 0 : 8)}" r="3" fill="${c.lamp}" opacity=".7"/>`;
  return `${sky(id, 520)}${moon(1180, 170, 140)}${city}
  <!-- street far below -->
  <rect y="840" width="1600" height="160" fill="#16121d"/>${streetLights}
  ${[...Array(10)].map((_, i) => `<rect x="${i * 170}" y="940" width="60" height="6" fill="${c.lamp}" opacity=".35"/>`).join('')}
  <!-- footbridge crossing above -->
  <rect x="0" y="230" width="1600" height="40" fill="${c.wall}" ${S(3)}/><rect x="0" y="210" width="1600" height="20" fill="${c.concrete}" ${S(2)}/>${[...Array(20)].map((_, i) => `<rect x="${i * 84}" y="230" width="6" height="40" fill="${c.ink}" opacity=".5"/>`).join('')}
  ${[...Array(8)].map((_, i) => `${glow(id + 'f' + i, 100 + i * 200, 272, 60)}`).join('')}
  <!-- gantries + wires -->
  ${[150, 750, 1350].map((x) => `<rect x="${x}" y="270" width="12" height="320" fill="${c.ink}"/><rect x="${x - 60}" y="330" width="132" height="8" fill="${c.ink}"/>`).join('')}<path d="M0 360 H1600 M0 382 H1600" stroke="${c.ink}" stroke-width="2.5"/>
  <!-- elevated platform deck -->
  <rect y="590" width="1600" height="150" fill="${c.concrete}" ${S(3)}/><rect y="606" width="1600" height="12" fill="${c.accent}" opacity=".9"/>
  <rect y="740" width="1600" height="100" fill="${c.groundDark}" ${S(3)}/>${[...Array(9)].map((_, i) => `<rect x="${60 + i * 190}" y="740" width="44" height="100" fill="${c.shade}" ${S(2)}/>`).join('')}
  <!-- glass railing -->
  <rect y="660" width="1600" height="80" fill="${c.halo}" opacity=".08"/><path d="M0 660 H1600" stroke="${c.text}" stroke-width="3" opacity=".5"/>
  ${[...Array(17)].map((_, i) => `<rect x="${i * 100}" y="660" width="4" height="80" fill="${c.text}" opacity=".3"/>`).join('')}
  <!-- props on the deck -->
  ${bench(300, 660, 180)}${vending(id + 'v', 900, 660, 2)}${lampPost(id + 'l', 1150, 660, 230)}
  <rect x="1250" y="470" width="200" height="120" fill="${c.groundDark}" ${S(3)}/>${[...Array(4)].map((_, i) => `<rect x="1264" y="${490 + i * 24}" width="${110 + (i * 23) % 50}" height="8" fill="${c.lamp}" opacity=".8"/>`).join('')}<rect x="1340" y="590" width="10" height="70" fill="${c.ink}"/>
  <rect x="560" y="400" width="280" height="70" fill="${c.text}" ${S(3)}/><text x="700" y="445" fill="${c.ink}" ${T} font-size="30" text-anchor="middle">月見台 Tsukimidai</text><path d="M620 380 v20 M780 380 v20" stroke="${c.ink}" stroke-width="3"/>
  <rect x="80" y="520" width="70" height="140" fill="#3d5a4a" ${S(3)}/>
  ${ghost(390, 630, 170, 'sits on the bench')}${ghost(1500, 210, 160, 'on the footbridge')}${ghost(1150, 660, 180, 'under the lamp')}
  ${vig(id)}
  ${tag(580, 385, 'About')}${tag(320, 595, 'Projects')}${tag(1260, 455, 'Education')}${tag(910, 505, 'GitHub')}${tag(90, 505, 'Contact')}${tag(1020, 300, 'Skills')}`;
}

// V4. Inside the empty last train
function carriage() {
  const id = 't4';
  const vx = 800, vy = 470; // vanishing point
  const P = (x, y, t) => [vx + (x - vx) * t, vy + (y - vy) * t];
  let seats = '', straps = '', wins = '';
  for (let i = 0; i < 5; i++) {
    const t0 = 1 - i * 0.17, t1 = t0 - 0.12;
    const [lx0, ly0] = P(0, 560, t0), [lx1, ly1] = P(0, 560, t1);
    wins += `<polygon points="${P(0, 220, t0)} ${P(0, 220, t1)} ${lx1},${ly1} ${lx0},${ly0}" fill="#1a2140" ${S(2.5)}/><polygon points="${P(1600, 220, t0)} ${P(1600, 220, t1)} ${P(1600, 560, t1)} ${P(1600, 560, t0)}" fill="#1a2140" ${S(2.5)}/>`;
    straps += [P(560, 0, t0 - 0.06), P(1040, 0, t0 - 0.06)].map(([x, y]) => { const s = t0 - 0.06; return `<path d="M${x} ${y} v${70 * s}" stroke="${c.ink}" stroke-width="${3 * s}"/><circle cx="${x}" cy="${y + 70 * s + 14 * s}" r="${14 * s}" fill="none" stroke="${c.text}" stroke-width="${4 * s}"/>`; }).join('');
  }
  const [a, b] = [P(0, 600, 1), P(0, 600, 0.3)], [a2, b2] = [P(0, 760, 1), P(0, 760, 0.3)];
  seats = `<polygon points="${a} ${b} ${b2} ${a2}" fill="#4a3048" ${S(3)}/><polygon points="${P(1600, 600, 1)} ${P(1600, 600, 0.3)} ${P(1600, 760, 0.3)} ${P(1600, 760, 1)}" fill="#4a3048" ${S(3)}/>`;
  return `<rect width="1600" height="1000" fill="#d9d1c4"/>
  <!-- ceiling + light strips -->
  <polygon points="0,0 1600,0 ${P(1600, 0, 0.3)} ${P(0, 0, 0.3)}" fill="#e9e2d6"/>
  <polygon points="${P(700, 0, 1)} ${P(900, 0, 1)} ${P(900, 0, 0.3)} ${P(700, 0, 0.3)}" fill="#fff6dc" opacity=".95"/>
  <!-- walls -->
  <polygon points="0,0 ${P(0, 0, 0.3)} ${P(0, 1000, 0.3)} 0,1000" fill="#c9c0b2" ${S(2)}/><polygon points="1600,0 ${P(1600, 0, 0.3)} ${P(1600, 1000, 0.3)} 1600,1000" fill="#c9c0b2" ${S(2)}/>
  ${wins}
  <!-- the night through the windows: moon on the right side -->
  ${glow(id + 'm', 1480, 330, 120)}<circle cx="1470" cy="320" r="46" fill="${c.moon}"/>
  ${[...Array(18)].map((_, i) => { const r = rnd(i + 30); return `<rect x="${(r() * 140 + (i % 2 ? 20 : 1440)).toFixed(0)}" y="${(430 + r() * 100).toFixed(0)}" width="5" height="5" fill="${c.win}" opacity=".8"/>`; }).join('')}
  <!-- ad panels above the windows -->
  ${[[0.95, 'About'], [0.78, 'Skills']].map(([t]) => `<polygon points="${P(30, 120, t)} ${P(30, 120, t - 0.13)} ${P(30, 200, t - 0.13)} ${P(30, 200, t)}" fill="${c.text}" ${S(2)}/>`).join('')}
  <polygon points="${P(1570, 120, 0.95)} ${P(1570, 120, 0.82)} ${P(1570, 200, 0.82)} ${P(1570, 200, 0.95)}" fill="${c.accent}" opacity=".85" ${S(2)}/>
  ${seats}
  <!-- floor -->
  <polygon points="0,1000 1600,1000 ${P(1600, 1000, 0.3)} ${P(0, 1000, 0.3)}" fill="#6b6170"/><polygon points="${P(700, 1000, 1)} ${P(900, 1000, 1)} ${P(900, 1000, 0.3)} ${P(700, 1000, 0.3)}" fill="#fff6dc" opacity=".12"/>
  <!-- far door with route map + LED sign -->
  <rect x="${vx - 120}" y="${vy - 170}" width="240" height="330" fill="#a8a2b0" ${S(3)}/><rect x="${vx - 100}" y="${vy - 140}" width="200" height="140" fill="#1a2140" ${S(2)}/><circle cx="${vx + 40}" cy="${vy - 90}" r="26" fill="${c.moon}"/>
  <rect x="${vx - 170}" y="${vy - 250}" width="340" height="60" fill="${c.groundDark}" ${S(2.5)}/><text x="${vx}" y="${vy - 212}" fill="${c.lamp}" ${T} font-size="24" text-anchor="middle">Next: Tsukimidai</text>
  <rect x="${vx - 220}" y="${vy - 170}" width="80" height="120" fill="${c.text}" ${S(2)}/>${[0, 1, 2, 3].map((i) => `<circle cx="${vx - 180}" cy="${vy - 150 + i * 28}" r="5" fill="${c.accent}"/>`).join('')}<path d="M${vx - 180} ${vy - 150} v84" stroke="${c.accent}" stroke-width="2"/>
  <rect x="${vx + 140}" y="${vy - 120}" width="70" height="90" fill="${c.groundDark}" ${S(2)}/><rect x="${vx + 150}" y="${vy - 110}" width="50" height="40" fill="${c.lamp}" opacity=".7"/>
  ${straps}
  ${ghost(300, 760, 330, 'sits on the seat')}${ghost(1250, 760, 330, 'leans by the window')}${ghost(800, 650, 180, 'at the far door')}
  <rect width="1600" height="1000" fill="url(#${id}v)"/>
  <defs><radialGradient id="${id}v" cx=".5" cy=".45" r=".8"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></radialGradient><radialGradient id="${id}mg"><stop offset="0" stop-color="${c.lamp}" stop-opacity=".7"/><stop offset="1" stop-color="${c.lamp}" stop-opacity="0"/></radialGradient></defs>
  ${tag(70, 105, 'About')}${tag(300, 105, 'Skills')}${tag(1380, 105, 'Projects')}${tag(560, 290, 'Education')}${tag(820, 245, 'GitHub')}${tag(940, 330, 'Contact')}`;
}

const AR = 273 / 789;
const place = (fx, fy, H) => ({ left: ((fx - (H * AR) / 2) / 16).toFixed(2), bottom: ((1000 - fy) / 10).toFixed(2), h: (H / 10).toFixed(2) });
const scenes = [
  ['T1. The last train pulls in', 'A suburban station at 0:42. The last train has stopped, its windows pouring warm light across the platform. Overhead wires, a hanging station sign, a timetable, vending machines, a bench. She stands on the yellow line, right in front of the open door.', arriving, place(760, 860, 300)],
  ['T2. Countryside station in the rice fields', 'A tiny one-platform station called Tsukimino ("moon field"), with a wooden shelter, one lamp, one vending machine and the name board. Rice paddies reflect the moon, mountains sit behind, and fireflies drift over the fields. She stands at the end of the platform.', rural, place(1080, 640, 220)],
  ['T3. Elevated station above the city', 'A platform high above the streets: the city glows below, a footbridge crosses overhead, and the skyline fills the background under a huge moon. Glass railing, gantries, wires. She stands at the railing looking down at the city.', elevated, place(700, 662, 230)],
  ['T4. Inside the empty last train', 'Inside the carriage, just her and you: long seats, hanging straps, the moon sliding past the windows, ad panels, a route map and an LED sign reading "Next: Tsukimidai". She stands in the aisle.', carriage, place(800, 840, 420)],
];
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Train setting, 4 takes</title><style>
body{margin:0;background:var(--background,#fff);color:var(--foreground,#171717);font-family:system-ui,sans-serif}
h2{font:600 20px Georgia,serif;margin:22px 0 4px}p{margin:0 0 10px;font-size:14px;color:var(--muted-foreground,#555);max-width:78ch}
.f{position:relative;aspect-ratio:16/10;border-radius:var(--radius,8px);overflow:hidden;background:#0E1430}
.f svg{position:absolute;inset:0;width:100%;height:100%}.f img{position:absolute;filter:drop-shadow(0 0 10px rgba(255,208,138,.18))}
.n{position:absolute;left:3%;top:4%;font:700 clamp(16px,3.4vw,34px) Georgia,serif;color:#EFE3C8;text-shadow:0 2px 10px #000}
.n small{display:block;font:500 clamp(9px,1.3vw,13px) system-ui;opacity:.85;margin-top:4px}
</style></head><body>
<p>Four takes on the train idea. Solid figure = where she is now; dashed outlines = other spots she moves to; gold tags = clickable sections.</p>
${scenes.map(([t, d, fn, g]) => `<h2>${t}</h2><p>${d}</p><div class="f"><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${fn()}</svg>
<img src="girl-cutout.png" alt="" style="left:${g.left}%;bottom:${g.bottom}%;height:${g.h}%"><div class="n">Your Name<small>BS Computer Science, 3rd year</small></div></div>`).join('\n')}
</body></html>`;
writeFileSync(join(here, 'train.html'), html);
console.log('wrote mockups/train.html');
