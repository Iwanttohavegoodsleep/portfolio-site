// T5: edge-of-the-city station (city setting, countryside calm): node mockups/trainmix.mjs -> mockups/trainmix.html
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { c, S, sky, moon, glow, house, pole, wires, vending, lampPost, bench, tag, vig } from './scenes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const T = 'font-family="Georgia,serif"';
const rnd = (seed) => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
const ghost = (x, y, h, label) => {
  const r = h * 0.09, w = h * 0.3;
  return `<g opacity=".75"><circle cx="${x}" cy="${y - h + r}" r="${r}" fill="none" stroke="${c.text}" stroke-width="2.5" stroke-dasharray="7 6"/>
  <path d="M${x - w / 2} ${y} L${x - w / 3} ${y - h + 2.3 * r} Q${x} ${y - h + 1.9 * r} ${x + w / 3} ${y - h + 2.3 * r} L${x + w / 2} ${y} Z" fill="none" stroke="${c.text}" stroke-width="2.5" stroke-dasharray="7 6"/>
  <text x="${x}" y="${y + 26}" fill="${c.text}" ${T} font-size="19" font-style="italic" text-anchor="middle">${label}</text></g>`;
};
const fireflies = (n, x0, y0, w, h, seed = 4) => { const r = rnd(seed); let o = ''; for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h; o += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="9" fill="${c.lamp}" opacity=".12"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.6" fill="${c.lamp}" opacity=".9"/>`; } return o; };
const tree = (x, y, s = 1) => `<rect x="${x - 7 * s}" y="${y - 90 * s}" width="${14 * s}" height="${90 * s}" fill="${c.ink}"/>
  <circle cx="${x}" cy="${y - 140 * s}" r="${70 * s}" fill="#1f2a2e" ${S(2.5)}/><circle cx="${x - 50 * s}" cy="${y - 110 * s}" r="${48 * s}" fill="#1f2a2e" ${S(2.5)}/><circle cx="${x + 52 * s}" cy="${y - 108 * s}" r="${46 * s}" fill="#1f2a2e" ${S(2.5)}/>
  <circle cx="${x + 20 * s}" cy="${y - 160 * s}" r="${30 * s}" fill="#2b3a3c" opacity=".8"/>`;
const grass = (x0, x1, y, seed = 9) => { const r = rnd(seed); let o = ''; for (let x = x0; x < x1; x += 9) { const h = 14 + r() * 26; o += `<path d="M${x} ${y} q${2 + r() * 4} -${h / 2} ${r() * 8 - 4} -${h}" stroke="${r() < 0.5 ? '#2b3a3c' : '#22302f'}" stroke-width="3" fill="none"/>`; } return o; };

function scene(mode = 'canal') {
  const id = 'm5' + mode;
  const river = mode === 'river';
  const r = rnd(21);
  // distant skyline: low, far, glowing
  let city = '';
  for (let i = 0; i < 18; i++) { const w = 30 + r() * 50, h = 50 + r() * 150, x = 40 + i * 52; city += `<rect x="${x}" y="${470 - h}" width="${w}" height="${h}" fill="#241e33"/>`; for (let k = 0; k < 6; k++) city += `<rect x="${x + 5 + (k % 2) * 14}" y="${480 - h + 10 + Math.floor(k / 2) * 18}" width="5" height="7" fill="${c.win}" opacity="${r() < 0.5 ? 0.65 : 0.12}"/>`; }
  const tower = `<rect x="560" y="210" width="10" height="260" fill="#241e33"/><circle cx="565" cy="212" r="5" fill="${c.lamp}"/>${glow(id + 't', 565, 212, 26)}`;
  return `${sky(id, 520)}${moon(1250, 190, 135)}
  <!-- distant city glow on the left, hills on the right -->
  <ellipse cx="500" cy="470" rx="600" ry="90" fill="${c.lamp}" opacity=".07"/>
  ${tower}${city}
  <path d="M960 470 C1100 400 1250 430 1380 400 C1480 380 1550 410 1600 400 L1600 480 L960 480Z" fill="#1d2140"/>
  <rect y="470" width="1600" height="60" fill="${c.far}"/>
  <!-- nearby houses behind the fence -->
  ${house(40, 400, 190, 130, { wins: 2, lit: [0], roofH: 55 })}${house(260, 420, 150, 110, { wins: 1, lit: [0], roofH: 45, door: false })}
  ${tree(1420, 530, 1)}${tree(1530, 535, 0.75)}
  <!-- back fence + grass -->
  <rect y="510" width="1600" height="30" fill="${c.ground}"/>${grass(0, 1600, 540, 3)}
  ${[...Array(33)].map((_, i) => `<rect x="${i * 50}" y="490" width="5" height="50" fill="${c.concrete}"/>`).join('')}<path d="M0 500 H1600 M0 520 H1600" stroke="${c.concrete}" stroke-width="3"/>
  <!-- platform -->
  <rect y="540" width="${river ? 1270 : 1600}" height="150" fill="${c.concrete}" ${S(3)}/><rect y="672" width="${river ? 1270 : 1600}" height="14" fill="${c.accent}" opacity=".9"/>
  ${[...Array(53)].map((_, i) => `<rect x="${i * 30 + 4}" y="675" width="14" height="8" fill="${c.wall}" opacity=".5"/>`).join('')}
  <!-- short canopy over the middle + wooden shelter -->
  <rect x="380" y="330" width="560" height="26" fill="${c.roof}" ${S(3)}/>${[400, 900].map((x) => `<rect x="${x}" y="356" width="14" height="230" fill="${c.ink}"/>`).join('')}
  ${glow(id + 'c1', 520, 370, 150)}${glow(id + 'c2', 790, 370, 150)}<rect x="480" y="356" width="80" height="9" fill="${c.lamp}"/><rect x="750" y="356" width="80" height="9" fill="${c.lamp}"/>
  <rect x="470" y="430" width="300" height="160" fill="#5a4230" ${S(3)}/><rect x="485" y="445" width="270" height="145" fill="#3a2a20"/>
  ${bench(495, 590, 250)}
  <!-- station name board -->
  <rect x="980" y="430" width="200" height="70" fill="${c.text}" ${S(3)}/><text x="1080" y="465" fill="${c.ink}" ${T} font-size="28" text-anchor="middle">月見台</text><text x="1080" y="490" fill="${c.ink}" ${T} font-size="15" text-anchor="middle">Tsukimidai</text>
  <rect x="995" y="500" width="8" height="90" fill="${c.ink}"/><rect x="1157" y="500" width="8" height="90" fill="${c.ink}"/>
  <!-- timetable, vending pair, lamp, phone -->
  <rect x="200" y="460" width="120" height="110" fill="${c.groundDark}" ${S(3)}/>${[...Array(4)].map((_, i) => `<rect x="212" y="${476 + i * 22}" width="${60 + (i * 19) % 40}" height="7" fill="${c.lamp}" opacity=".8"/>`).join('')}<rect x="255" y="570" width="8" height="20" fill="${c.ink}"/>
  ${vending(id + 'v', 1220, 590, 2)}
  ${lampPost(id + 'l', 1400, 590, 230)}
  <rect x="80" y="470" width="60" height="120" fill="#3d5a4a" ${S(3)}/><rect x="90" y="488" width="40" height="40" fill="${c.lamp}" opacity=".6" ${S(2)}/>
  <!-- railroad crossing at the far right end -->
  ${river ? '' : `<rect x="1530" y="400" width="8" height="190" fill="${c.ink}"/><path d="M1500 420 l66 30 M1566 420 l-66 30" stroke="${c.text}" stroke-width="10"/><circle cx="1518" cy="470" r="10" fill="${c.lamp}" ${S(2)}/>${glow(id + 'x', 1518, 470, 46)}`}
  <!-- wires -->
  ${pole(30, 540, 360)}${pole(1480, 540, 360)}${wires([[[0, 205], [1440, 220], 70], [[70, 228], [1600, 240], 70]])}
  <!-- tracks -->
  <rect y="690" width="1600" height="130" fill="${c.groundDark}"/>${[...Array(40)].map((_, i) => `<rect x="${i * 42}" y="720" width="18" height="80" fill="${c.shade}"/>`).join('')}
  <rect y="735" width="1600" height="7" fill="${c.text}" opacity=".5"/><rect y="782" width="1600" height="7" fill="${c.text}" opacity=".5"/>
  ${mode === 'canal' ? `
  <!-- near side: grass, a little canal catching the moon, fireflies -->
  <rect y="820" width="1600" height="180" fill="#1c2420"/>${grass(0, 1600, 840, 7)}
  <rect y="900" width="1600" height="60" fill="#1a2140"/>${[...Array(8)].map((_, i) => `<rect x="${1230 + (i % 3) * 14}" y="${906 + i * 6}" width="${60 - i * 6}" height="3" fill="${c.moon}" opacity="${0.6 - i * 0.06}"/>`).join('')}
  ${grass(0, 1600, 970, 13)}
  ${fireflies(16, 0, 800, 1600, 190, 5)}` : ''}
  ${mode === 'none' ? `
  <!-- near side: just a grassy bank and fireflies -->
  <rect y="820" width="1600" height="180" fill="#1c2420"/>${grass(0, 1600, 840, 7)}${grass(0, 1600, 900, 11)}${grass(0, 1600, 960, 13)}${grass(0, 1600, 1000, 17)}
  ${fireflies(24, 0, 800, 1600, 190, 5)}` : ''}
  ${river ? `
  <!-- the river: flows toward you, passing under the railway bridge on the right -->
  <rect y="820" width="1600" height="180" fill="#1c2420"/>${grass(0, 1600, 840, 7)}
  <polygon points="1290,690 1600,690 1600,1000 380,1000 980,860" fill="#1a2140"/>
  <polygon points="1290,690 1600,690 1600,1000 380,1000 980,860" fill="${c.halo}" opacity=".05"/>
  ${[...Array(14)].map((_, i) => `<rect x="${1180 + (i % 3) * 16 - i * 4}" y="${850 + i * 10}" width="${80 - i * 4}" height="3" fill="${c.moon}" opacity="${0.6 - i * 0.035}"/>`).join('')}
  ${[...Array(10)].map((_, i) => `<path d="M${900 + i * 60} ${900 + (i * 23) % 90} h${30 + (i % 3) * 14}" stroke="${c.halo}" stroke-width="2" opacity=".25"/>`).join('')}
  ${[...Array(14)].map((_, i) => `<rect x="${1290 + i * 22}" y="${720 + (i % 4) * 14}" width="4" height="${30 - (i % 3) * 6}" fill="${c.lamp}" opacity=".35"/>`).join('')}
  <!-- railway truss bridge -->
  <rect x="1270" y="680" width="330" height="26" fill="${c.wall}" ${S(3)}/>
  <path d="M1270 680 L1300 600 L1600 600 M1300 600 L1340 680 L1380 600 L1420 680 L1460 600 L1500 680 L1540 600 L1580 680" stroke="${c.concrete}" stroke-width="7" fill="none"/>
  <path d="M1270 680 L1300 600 L1600 600" stroke="${c.ink}" stroke-width="2" fill="none"/>
  <rect x="1330" y="706" width="40" height="130" fill="${c.concrete}" ${S(2.5)}/><rect x="1500" y="706" width="40" height="150" fill="${c.concrete}" ${S(2.5)}/>
  ${fireflies(14, 0, 800, 900, 190, 5)}${grass(0, 760, 990, 13)}` : ''}
  ${ghost(620, 590, 170, 'sits on the bench')}${ghost(1080, 430, 140, 'on the station sign')}${river ? ghost(1440, 600, 150, 'on the bridge') + ghost(300, 860, 200, 'on the riverbank') : ghost(300, 860, 200, 'in the tall grass')}
  ${vig(id)}
  ${tag(990, 415, 'About')}${tag(520, 412, 'Projects')}${tag(210, 445, 'Education')}${tag(1230, 440, 'GitHub')}${tag(70, 455, 'Contact')}${tag(1410, 330, 'Skills')}`;
}

const AR = 273 / 789;
const place = (fx, fy, H) => ({ left: ((fx - (H * AR) / 2) / 16).toFixed(2), bottom: ((1000 - fy) / 10).toFixed(2), h: (H / 10).toFixed(2) });
const g = place(1200, 680, 240);
const variants = [
  ['1. Keep the little canal', 'A narrow canal on the near side of the tracks, just catching the moon. Quiet and subtle.', 'canal'],
  ['2. A proper river with a railway bridge', 'The platform ends where a truss bridge carries the tracks over a river. The river flows toward you, reflecting the moon and the station lights. The bridge is another spot for her.', 'river'],
  ['3. No water', 'Only a grassy bank with tall grass and fireflies across the tracks.', 'none'],
];
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>T5 water options</title><style>
body{margin:0;background:var(--background,#fff);color:var(--foreground,#171717);font-family:system-ui,sans-serif}
h2{font:600 20px Georgia,serif;margin:22px 0 4px}p{margin:0 0 10px;font-size:14px;color:var(--muted-foreground,#555);max-width:78ch}
.f{position:relative;aspect-ratio:16/10;border-radius:var(--radius,8px);overflow:hidden;background:#0E1430}
.f svg{position:absolute;inset:0;width:100%;height:100%}.f img{position:absolute;filter:drop-shadow(0 0 10px rgba(255,208,138,.18))}
.n{position:absolute;left:3%;top:4%;font:700 clamp(16px,3.4vw,34px) Georgia,serif;color:#EFE3C8;text-shadow:0 2px 10px #000}
.n small{display:block;font:500 clamp(9px,1.3vw,13px) system-ui;opacity:.85;margin-top:4px}
</style></head><body>
<p>T5, a quiet station on the edge of the city, with three choices for the water across the tracks.</p>
${variants.map(([t, d, m]) => `<h2>${t}</h2><p>${d}</p><div class="f"><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${scene(m)}</svg>
<img src="girl-cutout.png" alt="" style="left:${g.left}%;bottom:${g.bottom}%;height:${g.h}%"><div class="n">Your Name<small>BS Computer Science, 3rd year</small></div></div>`).join('\n')}
</body></html>`;
writeFileSync(join(here, 'trainmix.html'), html);
console.log('wrote mockups/trainmix.html');
