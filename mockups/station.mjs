// FINAL setting: quiet station on the edge of the city, by a river with a railway bridge.
// node mockups/station.mjs -> mockups/station.html
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { c, S, sky, moon, glow, house, pole, wires, vending, lampPost, bench, tag, vig } from './scenes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const T = 'font-family="Georgia,serif"';
const rnd = (seed) => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
const water = '#18203f', waterLight = '#22305a';
const ghost = (x, y, h, label) => {
  const r = h * 0.09, w = h * 0.3;
  return `<g opacity=".7"><circle cx="${x}" cy="${y - h + r}" r="${r}" fill="none" stroke="${c.text}" stroke-width="2.5" stroke-dasharray="7 6"/>
  <path d="M${x - w / 2} ${y} L${x - w / 3} ${y - h + 2.3 * r} Q${x} ${y - h + 1.9 * r} ${x + w / 3} ${y - h + 2.3 * r} L${x + w / 2} ${y} Z" fill="none" stroke="${c.text}" stroke-width="2.5" stroke-dasharray="7 6"/>
  <text x="${x}" y="${y + 26}" fill="${c.text}" ${T} font-size="19" font-style="italic" text-anchor="middle">${label}</text></g>`;
};
const fireflies = (n, x0, y0, w, h, seed = 4) => { const r = rnd(seed); let o = ''; for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h; o += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="10" fill="${c.lamp}" opacity=".12"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.6" fill="${c.lamp}" opacity=".9"/>`; } return o; };
const grass = (x0, x1, y, seed = 9, col = ['#2b3a3c', '#22302f']) => { const r = rnd(seed); let o = ''; for (let x = x0; x < x1; x += 8) { const h = 14 + r() * 28; o += `<path d="M${x} ${y} q${2 + r() * 4} -${h / 2} ${r() * 8 - 4} -${h}" stroke="${r() < 0.5 ? col[0] : col[1]}" stroke-width="3" fill="none"/>`; } return o; };
const tree = (x, y, s = 1) => `<rect x="${x - 7 * s}" y="${y - 90 * s}" width="${14 * s}" height="${90 * s}" fill="${c.ink}"/>
  <circle cx="${x}" cy="${y - 140 * s}" r="${70 * s}" fill="#1f2a2e" ${S(2.5)}/><circle cx="${x - 50 * s}" cy="${y - 110 * s}" r="${48 * s}" fill="#1f2a2e" ${S(2.5)}/><circle cx="${x + 52 * s}" cy="${y - 108 * s}" r="${46 * s}" fill="#1f2a2e" ${S(2.5)}/>
  <circle cx="${x + 20 * s}" cy="${y - 160 * s}" r="${30 * s}" fill="#2b3a3c" opacity=".8"/>`;
// a reflection column of small strokes
const reflect = (x, y, n, w, col, op = 0.5, seed = 3) => { const r = rnd(seed); let o = ''; for (let i = 0; i < n; i++) o += `<rect x="${(x - w / 2 + r() * 10 - 5).toFixed(0)}" y="${y + i * 9}" width="${(w * (1 - i / (n + 2)) * (0.6 + r() * 0.4)).toFixed(0)}" height="3" fill="${col}" opacity="${(op * (1 - i / (n + 1))).toFixed(2)}"/>`; return o; };
// side view of one train car, facing left
function car(x, y, w, h = 190) {
  const r = rnd(7);
  let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#c9c3cf" ${S(3)}/>
  <rect x="${x}" y="${y + h - 48}" width="${w}" height="16" fill="${c.accent}"/><rect x="${x}" y="${y + h - 32}" width="${w}" height="8" fill="${c.wall}"/>
  <rect x="${x + 14}" y="${y + 26}" width="54" height="70" rx="8" fill="${c.lamp}" ${S(2.5)}/>`; // driver window
  for (let wx = x + 100; wx < x + w; wx += 76) {
    o += `<rect x="${wx}" y="${y + 30}" width="60" height="64" rx="5" fill="${c.lamp}" ${S(2)}/>`;
    if (r() < 0.3) o += `<circle cx="${wx + 30}" cy="${y + 70}" r="11" fill="${c.shade}" opacity=".5"/><rect x="${wx + 18}" y="${y + 80}" width="24" height="14" fill="${c.shade}" opacity=".5"/>`;
  }
  o += `<circle cx="${x + 20}" cy="${y + h - 60}" r="9" fill="#fff6dc" ${S(2)}/>`;
  return o;
}

function scene({ id = 'st', ghosts = true, tags = true } = {}) {
  const r = rnd(21);
  let city = '';
  for (let i = 0; i < 18; i++) { const w = 30 + r() * 50, h = 50 + r() * 150, x = 40 + i * 52; city += `<rect x="${x}" y="${470 - h}" width="${w}" height="${h}" fill="#241e33"/>`; for (let k = 0; k < 6; k++) city += `<rect x="${x + 5 + (k % 2) * 14}" y="${480 - h + 10 + Math.floor(k / 2) * 18}" width="5" height="7" fill="${c.win}" opacity="${r() < 0.5 ? 0.65 : 0.12}"/>`; }
  let pathLamps = '';
  [[120, 842], [420, 842], [720, 842]].forEach(([x, y], i) => { pathLamps += `${glow(id + 'pl' + i, x, y - 64, 70)}<rect x="${x - 3}" y="${y - 60}" width="6" height="60" fill="${c.ink}"/><circle cx="${x}" cy="${y - 64}" r="7" fill="${c.lamp}" ${S(1.5)}/>`; });
  return `${sky(id, 520)}${moon(880, 185, 125)}
  <!-- distant city glow + radio tower on the left -->
  <ellipse cx="480" cy="470" rx="620" ry="95" fill="${c.lamp}" opacity=".07"/>
  <rect x="560" y="210" width="10" height="260" fill="#241e33"/><circle cx="565" cy="212" r="5" fill="${c.lamp}"/>${glow(id + 'tw', 565, 212, 26)}
  ${city}
  <!-- far hills on the right -->
  <path d="M900 480 C1060 410 1220 440 1350 405 C1460 380 1540 410 1600 400 L1600 520 L900 520Z" fill="#1d2140"/>
  <rect y="470" width="1600" height="60" fill="${c.far}"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${1300 + i * 60}" cy="${500 + (i % 2) * 8}" r="2.5" fill="${c.lamp}" opacity=".7"/>`).join('')}
  <!-- houses behind the station fence -->
  ${house(40, 400, 190, 130, { wins: 2, lit: [0], roofH: 55 })}${house(260, 420, 150, 110, { wins: 1, lit: [0], roofH: 45, door: false })}
  ${tree(1150, 530, 0.8)}
  <!-- back fence + grass -->
  <rect y="510" width="1270" height="30" fill="${c.ground}"/>${grass(0, 1270, 540, 3)}
  ${[...Array(26)].map((_, i) => `<rect x="${i * 50}" y="490" width="5" height="50" fill="${c.concrete}"/>`).join('')}<path d="M0 500 H1270 M0 520 H1270" stroke="${c.concrete}" stroke-width="3"/>
  <!-- platform with light pools -->
  <rect y="540" width="1270" height="150" fill="${c.concrete}" ${S(3)}/>
  <ellipse cx="520" cy="600" rx="110" ry="22" fill="${c.lamp}" opacity=".07"/><ellipse cx="790" cy="600" rx="110" ry="22" fill="${c.lamp}" opacity=".07"/><ellipse cx="1120" cy="640" rx="90" ry="20" fill="${c.lamp}" opacity=".09"/>
  <rect y="672" width="1270" height="14" fill="${c.accent}" opacity=".9"/>${[...Array(42)].map((_, i) => `<rect x="${i * 30 + 4}" y="675" width="14" height="8" fill="${c.wall}" opacity=".5"/>`).join('')}
  <!-- short canopy + wooden shelter -->
  <rect x="380" y="330" width="560" height="26" fill="${c.roof}" ${S(3)}/>${[400, 900].map((x) => `<rect x="${x}" y="356" width="14" height="230" fill="${c.ink}"/>`).join('')}
  ${glow(id + 'c1', 520, 370, 150)}${glow(id + 'c2', 790, 370, 150)}<rect x="480" y="356" width="80" height="9" fill="${c.lamp}"/><rect x="750" y="356" width="80" height="9" fill="${c.lamp}"/>
  <rect x="470" y="430" width="300" height="160" fill="#5a4230" ${S(3)}/><rect x="485" y="445" width="270" height="145" fill="#3a2a20"/>
  <rect x="500" y="460" width="70" height="50" fill="${c.text}" opacity=".7" ${S(1.5)}/><rect x="590" y="455" width="60" height="70" fill="${c.accent}" opacity=".6" ${S(1.5)}/>
  ${bench(495, 590, 250)}
  <!-- station name board -->
  <rect x="960" y="430" width="200" height="70" fill="${c.text}" ${S(3)}/><text x="1060" y="465" fill="${c.ink}" ${T} font-size="28" text-anchor="middle">月見台</text><text x="1060" y="490" fill="${c.ink}" ${T} font-size="15" text-anchor="middle">Tsukimidai</text>
  <rect x="975" y="500" width="8" height="90" fill="${c.ink}"/><rect x="1137" y="500" width="8" height="90" fill="${c.ink}"/>
  <!-- timetable, phone, vending, lamp -->
  <rect x="200" y="460" width="120" height="110" fill="${c.groundDark}" ${S(3)}/>${[...Array(4)].map((_, i) => `<rect x="212" y="${476 + i * 22}" width="${60 + (i * 19) % 40}" height="7" fill="${c.lamp}" opacity=".8"/>`).join('')}<rect x="255" y="570" width="8" height="20" fill="${c.ink}"/>
  <rect x="80" y="470" width="60" height="120" fill="#3d5a4a" ${S(3)}/><rect x="90" y="488" width="40" height="40" fill="${c.lamp}" opacity=".6" ${S(2)}/>
  ${vending(id + 'v', 1180, 590, 1)}
  ${lampPost(id + 'l', 1120, 590, 230)}
  <!-- wires -->
  ${pole(30, 540, 360)}${pole(1250, 540, 360)}${wires([[[0, 205], [1210, 215], 60], [[70, 228], [1290, 238], 60], [[1290, 215], [1600, 260], 30]])}
  <!-- tracks on the ground -->
  <rect y="690" width="1270" height="130" fill="${c.groundDark}"/>${[...Array(31)].map((_, i) => `<rect x="${i * 42}" y="720" width="18" height="80" fill="${c.shade}"/>`).join('')}
  <rect y="735" width="1270" height="7" fill="${c.text}" opacity=".5"/><rect y="782" width="1270" height="7" fill="${c.text}" opacity=".5"/>
  <!-- near embankment + river flowing toward us -->
  <polygon points="0,820 1270,820 1270,850 760,1000 0,1000" fill="#1c2420"/>
  <rect y="832" width="1150" height="16" fill="${c.concrete}" opacity=".85"/>
  ${pathLamps}
  ${grass(0, 1150, 870, 7)}${grass(0, 1000, 930, 11)}${grass(0, 820, 995, 13)}
  <polygon points="1270,850 1600,850 1600,1000 760,1000" fill="${water}"/>
  <polygon points="1270,850 1600,850 1600,880 1180,880" fill="${waterLight}" opacity=".6"/>
  ${reflect(1100, 900, 10, 80, c.moon, 0.5, 5)}
  ${[0, 1, 2, 3, 4, 5].map((i) => reflect(1340 + i * 46, 870, 7, 26, c.lamp, 0.45, 10 + i)).join('')}
  ${[120, 420, 720].map((x, i) => x > 700 ? reflect(x + 120, 900, 5, 18, c.lamp, 0.4, 20 + i) : '').join('')}
  <!-- railway bridge: girder, piers, the last train crossing, truss in front -->
  <rect x="1270" y="790" width="330" height="40" fill="${c.wall}" ${S(3)}/>
  <rect x="1330" y="830" width="44" height="90" fill="${c.concrete}" ${S(2.5)}/><rect x="1520" y="830" width="44" height="100" fill="${c.concrete}" ${S(2.5)}/>
  ${glow(id + 'hl', 1300, 720, 120)}
  ${car(1290, 600, 700, 190)}
  <path d="M1270 790 L1300 600 L1600 600 M1300 600 L1340 790 L1380 600 L1420 790 L1460 600 L1500 790 L1540 600 L1580 790" stroke="${c.concrete}" stroke-width="8" fill="none"/>
  <path d="M1270 790 L1300 600 L1600 600" stroke="${c.ink}" stroke-width="2" fill="none"/>
  ${fireflies(16, 0, 860, 1000, 130, 5)}${fireflies(5, 980, 430, 260, 120, 8)}
  ${ghosts ? `${ghost(620, 590, 170, 'sits on the bench')}${ghost(1060, 430, 140, 'on the station sign')}${ghost(330, 960, 200, 'sits on the riverbank slope')}${ghost(860, 830, 170, 'walks the river path')}` : ''}
  ${vig(id)}
  ${tags ? `${tag(970, 415, 'About')}${tag(520, 412, 'Projects')}${tag(210, 445, 'Education')}${tag(1190, 440, 'GitHub')}${tag(70, 455, 'Contact')}${tag(1060, 330, 'Skills')}` : ''}`;
}

const AR = 273 / 789;
const place = (fx, fy, H) => ({ left: ((fx - (H * AR) / 2) / 16).toFixed(2), bottom: ((1000 - fy) / 10).toFixed(2), h: (H / 10).toFixed(2) });
const g = place(1225, 680, 235);
const girl = `<img src="girl-cutout.png" alt="" style="left:${g.left}%;bottom:${g.bottom}%;height:${g.h}%">`;
const name = `<div class="n">Your Name<small>BS Computer Science, 3rd year</small></div><div class="links"><span>Resume PDF</span><span>Plain view</span></div>`;
const projects = [['Barangay Queue System', 'Web app that replaced paper numbers at our barangay hall.', 'Laravel, MySQL'], ['Pomodoro Study Buddy', 'Mobile timer that locks distracting apps during review.', 'React Native'], ['Sign Language Reader', 'Thesis prototype that reads basic FSL hand signs from a webcam.', 'Python, OpenCV']];
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Final setting: Tsukimidai station</title><style>
body{margin:0;background:var(--background,#fff);color:var(--foreground,#171717);font-family:system-ui,sans-serif}
h2{font:600 20px Georgia,serif;margin:22px 0 4px}p{margin:0 0 10px;font-size:14px;color:var(--muted-foreground,#555);max-width:80ch}
.f{position:relative;aspect-ratio:16/10;border-radius:var(--radius,8px);overflow:hidden;background:#0E1430;container-type:inline-size}
.f svg{position:absolute;inset:0;width:100%;height:100%}.f img{position:absolute;filter:drop-shadow(0 0 10px rgba(255,208,138,.2))}
.n{position:absolute;left:3%;top:4%;font:700 clamp(16px,4cqi,40px) Georgia,serif;color:#EFE3C8;text-shadow:0 2px 10px #000}
.n small{display:block;font:500 clamp(9px,1.5cqi,14px) system-ui;opacity:.85;margin-top:4px}
.links{position:absolute;right:3%;top:4.5%;display:flex;gap:1.4em;font:500 clamp(9px,1.5cqi,14px) system-ui;color:#EFE3C8}.links span{border-bottom:1px solid #C79A3E;padding-bottom:2px}
.box{position:absolute;left:3%;right:3%;bottom:4%;background:rgba(22,18,30,.9);border:1px solid rgba(199,154,62,.6);outline:1px solid rgba(239,227,200,.1);outline-offset:-6px;border-radius:3px;padding:2.4cqi 2.8cqi 1.8cqi;color:#EFE3C8;font:400 clamp(11px,1.8cqi,18px)/1.6 Georgia,serif}
.box p{margin:0 0 .4em;color:#EFE3C8;font:inherit;max-width:none}.tag{position:absolute;top:-1.05em;left:1.2em;background:#161220;border:1px solid #C79A3E;padding:.1em .9em;font:600 clamp(10px,1.5cqi,15px)/1.6 Georgia,serif}
.adv{position:absolute;right:1em;bottom:.5em;color:#C79A3E}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:.8em}.card{border-left:2px solid #C79A3E;padding:.1em .8em;display:flex;flex-direction:column;font-size:.8em;line-height:1.4}.card span{color:#B9A98E}.card i{font-style:normal;font-family:system-ui;font-size:.85em}
</style></head><body>
<h2>Final setting: Tsukimidai, a quiet station on the edge of the city</h2>
<p>The city glows far off on the left. Up close: a short canopy, a wooden shelter, the name board, a timetable, a phone, a vending machine and one lamp. The platform ends at a steel truss bridge where the last train is crossing the river, its lit windows shimmering in the water. The river runs under the bridge from the far hills toward you, between grassy embankments with a lamp-lit path. Fireflies drift over the bank.</p>
<div class="f"><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${scene({ id: 'a' })}</svg>${girl}${name}</div>
<h2>How it looks with a section open</h2>
<p>Clicking the shelter opens Projects in the text box. Labels and dashed spots are hidden here; this is closer to what a visitor would see.</p>
<div class="f"><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${scene({ id: 'b', ghosts: false, tags: false })}</svg>${girl}${name}
<div class="box"><span class="tag">Projects</span><p>These are the things I built when I should have been sleeping.</p><div class="cards">${projects.map(([t, d, k]) => `<div class="card"><b>${t}</b><span>${d}</span><i>${k}</i></div>`).join('')}</div><span class="adv">▼</span></div></div>
</body></html>`;
writeFileSync(join(here, 'station.html'), html);
console.log('wrote mockups/station.html');
