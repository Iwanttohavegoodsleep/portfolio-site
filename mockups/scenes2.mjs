// Setting mockups, round 2 (8 ideas): node mockups/scenes2.mjs
// Output: mockups/scenes2.html (uses mockups/girl-cutout.png)
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { c, S, sky, moon, glow, house, pole, wires, vending, lampPost, bench, tag, vig } from './scenes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const T = 'font-family="Georgia,serif"';

// faint dashed "she might be here" marker; (x,y) = feet, h = height
const ghost = (x, y, h, label) => {
  const r = h * 0.09, w = h * 0.3;
  return `<g opacity=".75"><circle cx="${x}" cy="${y - h + r}" r="${r}" fill="none" stroke="${c.text}" stroke-width="2.5" stroke-dasharray="7 6"/>
  <path d="M${x - w / 2} ${y} L${x - w / 3} ${y - h + 2.3 * r} Q${x} ${y - h + 1.9 * r} ${x + w / 3} ${y - h + 2.3 * r} L${x + w / 2} ${y} Z" fill="none" stroke="${c.text}" stroke-width="2.5" stroke-dasharray="7 6"/>
  <text x="${x}" y="${y + 26}" fill="${c.text}" ${T} font-size="19" font-style="italic" text-anchor="middle">${label}</text></g>`;
};
const books = (x, y, w, h, seed = 1) => {
  let s = seed, o = '', bx = x;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const cols = [c.accent, c.shade, c.wall, '#6a4f3a', '#4b4060', c.concrete];
  while (bx < x + w - 8) { const bw = 9 + r() * 12, bh = h * (0.7 + r() * 0.3); o += `<rect x="${bx}" y="${y + h - bh}" width="${bw}" height="${bh}" fill="${cols[Math.floor(r() * cols.length)]}" stroke="${c.ink}" stroke-width="1.2"/>`; bx += bw + 1; }
  return o;
};
const lantern = (id, x, y, r = 16) => `${glow(id, x, y, r * 3.2)}<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.25}" fill="${c.lamp}" ${S(2)}/><path d="M${x - r} ${y} h${2 * r}" stroke="${c.accent}" stroke-width="1.5"/>`;

// 1. Your room at 2 a.m.
function room() {
  const id = 'r1';
  return `<rect width="1600" height="1000" fill="#241d2c"/>
  <!-- window with the night outside -->
  <defs><clipPath id="win1"><rect x="220" y="140" width="520" height="470"/></clipPath></defs>
  <g clip-path="url(#win1)">${sky(id + 's', 560)}${moon(560, 300, 110)}
    <path d="M220 610 L220 520 L300 520 L300 480 L380 480 L380 540 L520 540 L520 500 L600 470 L680 500 L680 560 L740 560 L740 610Z" fill="${c.far}"/>
    ${[...Array(14)].map((_, i) => `<rect x="${240 + i * 36}" y="${545 + (i % 3) * 14}" width="6" height="6" fill="${c.win}" opacity="${i % 3 ? .3 : .8}"/>`).join('')}</g>
  <rect x="220" y="140" width="520" height="470" fill="none" ${S(6)}/><rect x="478" y="140" width="8" height="470" fill="${c.ink}"/>
  <rect x="486" y="140" width="250" height="470" fill="${c.halo}" opacity=".06"/>
  <path d="M200 120 h560 v20 h-560z" fill="${c.shade}" ${S(2)}/>
  <path d="M120 110 Q170 380 150 640 L200 640 Q215 380 200 110Z M840 110 Q790 380 810 640 L760 640 Q745 380 760 110Z" fill="#4a3048" ${S(2.5)}/>
  <rect x="200" y="610" width="560" height="26" fill="${c.wall}" ${S(3)}/>
  <!-- floor -->
  <rect y="760" width="1600" height="240" fill="#2e2533"/><path d="M0 760 H1600" stroke="${c.ink}" stroke-width="3"/>
  ${[...Array(9)].map((_, i) => `<path d="M${i * 200 - 100} 1000 L${i * 200 + 60} 760" stroke="${c.ink}" stroke-width="1.5" opacity=".35"/>`).join('')}
  <!-- bed -->
  <rect x="40" y="700" width="420" height="120" rx="10" fill="#4b4060" ${S()}/><rect x="40" y="680" width="420" height="40" rx="12" fill="${c.text}" opacity=".85" ${S(2)}/><rect x="60" y="650" width="120" height="50" rx="18" fill="${c.text}" ${S(2)}/>
  ${glow(id + 'p', 330, 690, 50)}<rect x="312" y="680" width="36" height="20" rx="4" fill="${c.lamp}" ${S(2)}/>
  <!-- desk + laptop + second monitor + desk lamp -->
  <rect x="900" y="600" width="540" height="22" fill="${c.wall}" ${S()}/><rect x="920" y="622" width="18" height="140" fill="${c.ink}"/><rect x="1400" y="622" width="18" height="140" fill="${c.ink}"/>
  ${glow(id + 'l', 1040, 540, 190)}
  <path d="M980 600 L1120 600 L1130 590 L970 590Z" fill="${c.concrete}" ${S(2)}/><rect x="985" y="500" width="130" height="90" fill="${c.lamp}" ${S(2.5)}/>
  ${[...Array(6)].map((_, i) => `<rect x="${995}" y="${510 + i * 12}" width="${40 + (i * 23) % 70}" height="5" fill="${c.wall}" opacity=".6"/>`).join('')}
  <rect x="1160" y="440" width="220" height="140" fill="${c.groundDark}" ${S(3)}/><rect x="1262" y="580" width="16" height="20" fill="${c.ink}"/>
  ${[...Array(20)].map((_, w) => [...Array(7)].map((_, d) => `<rect x="${1170 + w * 10.2}" y="${455 + d * 10.5}" width="8" height="8" fill="${(w * 7 + d) % 5 === 0 || w > 14 && (w + d) % 2 ? c.accent : '#3a3043'}"/>`).join('')).join('')}
  <path d="M1400 600 L1400 470 L1350 430" stroke="${c.ink}" stroke-width="6" fill="none"/><path d="M1325 420 l50 -10 l-6 30z" fill="${c.lamp}" ${S(2)}/>
  <!-- corkboard + photo + bookshelf -->
  <rect x="920" y="230" width="220" height="150" fill="#7a5a3a" ${S(3)}/>${[[935, 245], [1000, 260], [1060, 240], [950, 310], [1030, 320]].map(([x, y]) => `<rect x="${x}" y="${y}" width="${50}" height="38" fill="${c.text}" opacity=".85" ${S(1.2)}/><circle cx="${x + 25}" cy="${y + 4}" r="3" fill="${c.accent}"/>`).join('')}
  <rect x="1180" y="250" width="110" height="140" fill="${c.text}" opacity=".9" ${S(2.5)}/><circle cx="1235" cy="300" r="26" fill="${c.shade}"/><rect x="1205" y="330" width="60" height="40" fill="${c.shade}"/>
  <rect x="1470" y="160" width="130" height="600" fill="${c.shade}" ${S(3)}/>${[0, 1, 2, 3, 4].map((i) => books(1478, 175 + i * 116, 116, 100, i + 3) + `<rect x="1470" y="${275 + i * 116}" width="130" height="8" fill="${c.wall}" ${S(1.5)}/>`).join('')}
  ${ghost(250, 690, 210, 'sits on the bed')}${ghost(1520, 760, 230, 'leans on the shelf')}${ghost(860, 600, 200, 'sits on the desk')}
  ${vig(id + 's')}
  ${tag(1190, 235, 'About')}${tag(990, 480, 'Projects')}${tag(930, 215, 'Skills')}${tag(1480, 145, 'Education')}${tag(1200, 425, 'GitHub')}${tag(300, 655, 'Contact')}`;
}

// 2. Konbini at midnight
function konbini() {
  const id = 'k';
  return `${sky(id, 520)}${moon(1250, 170, 110)}
  <path d="M0 520 L0 430 L140 430 L140 470 L260 470 L260 420 L360 420 L360 520Z M1500 520 L1500 440 L1600 440 L1600 520Z" fill="${c.far}"/>
  <rect y="520" width="1600" height="480" fill="${c.ground}"/><rect y="830" width="1600" height="170" fill="${c.groundDark}"/>
  <path d="M0 830 H1600" stroke="${c.ink}" stroke-width="4"/><path d="M0 920 H1600" stroke="${c.text}" stroke-width="5" stroke-dasharray="60 50" opacity=".3"/>
  <!-- store -->
  ${glow(id, 900, 640, 420)}
  <rect x="520" y="360" width="840" height="400" fill="${c.wall}" ${S()}/>
  <rect x="520" y="360" width="840" height="60" fill="${c.text}" ${S(2.5)}/><rect x="520" y="420" width="840" height="14" fill="${c.accent}"/>
  <text x="940" y="402" fill="${c.ink}" ${T} font-size="34" text-anchor="middle" font-weight="bold">TSUKIYO MART · 24h</text>
  <rect x="550" y="460" width="780" height="290" fill="${c.lamp}" opacity=".92" ${S(3)}/>
  ${[0, 1, 2, 3, 4].map((i) => `<rect x="${575 + i * 150}" y="490" width="120" height="200" fill="${c.wall}" opacity=".3"/>${[0, 1, 2, 3].map((k) => `<rect x="${580 + i * 150}" y="${500 + k * 48}" width="110" height="6" fill="${c.shade}" opacity=".5"/>`).join('')}`).join('')}
  <rect x="890" y="560" width="100" height="190" fill="${c.text}" opacity=".5" ${S(2)}/>
  <rect x="600" y="470" width="130" height="60" fill="${c.text}" ${S(2)}/><text x="665" y="508" fill="${c.ink}" ${T} font-size="18" text-anchor="middle">NEW!</text>
  <!-- freezer, payphone, vending, bikes, notice board -->
  <rect x="300" y="690" width="200" height="100" fill="${c.text}" ${S(3)}/><rect x="310" y="680" width="180" height="20" fill="${c.halo}" opacity=".7" ${S(2)}/>
  <rect x="1400" y="620" width="70" height="170" fill="#3d5a4a" ${S(3)}/><rect x="1412" y="640" width="46" height="60" fill="${c.lamp}" opacity=".6" ${S(2)}/>
  ${vending(id + 'v', 1480, 790, 1)}
  <rect x="180" y="600" width="100" height="70" fill="${c.shade}" ${S(2.5)}/><rect x="226" y="670" width="8" height="120" fill="${c.ink}"/>${[0, 1, 2].map((i) => `<rect x="${190 + i * 30}" y="${612 + (i % 2) * 8}" width="24" height="30" fill="${c.text}" opacity=".7"/>`).join('')}
  <circle cx="110" cy="770" r="26" fill="none" ${S(4)}/><circle cx="190" cy="770" r="26" fill="none" ${S(4)}/><path d="M110 770 L150 730 L190 770 M150 730 L140 715" stroke="${c.ink}" stroke-width="4" fill="none"/>
  ${pole(60, 830, 520)}${wires([[[20, 330], [1600, 300], 90], [[100, 356], [1600, 330], 90]])}
  ${ghost(400, 830, 220, 'sits on the curb')}${ghost(1220, 358, 170, 'on the store roof')}${ghost(1360, 790, 220, 'leans by the phone')}
  ${vig(id)}
  ${tag(880, 545, 'About')}${tag(600, 455, 'Projects')}${tag(1110, 450, 'Skills')}${tag(170, 585, 'Education')}${tag(1470, 640, 'GitHub')}${tag(1380, 600, 'Contact')}`;
}

// 3. Last-train platform
function platform() {
  const id = 'p';
  return `${sky(id, 560)}${moon(1250, 200, 130)}
  <path d="M0 560 L0 470 L200 470 L200 500 L420 500 L420 460 L700 460 L700 520 L1600 520 L1600 560Z" fill="${c.far}"/>
  <!-- tracks foreground -->
  <rect y="780" width="1600" height="220" fill="${c.groundDark}"/>${[...Array(40)].map((_, i) => `<rect x="${i * 42}" y="850" width="18" height="110" fill="${c.shade}"/>`).join('')}
  <rect y="868" width="1600" height="8" fill="${c.text}" opacity=".5"/><rect y="938" width="1600" height="8" fill="${c.text}" opacity=".5"/>
  <!-- platform -->
  <rect y="560" width="1600" height="220" fill="${c.concrete}" ${S()}/><rect y="760" width="1600" height="20" fill="${c.accent}" opacity=".85"/>
  <rect y="740" width="1600" height="10" fill="${c.text}" opacity=".5"/>
  <!-- canopy + lights + pillars -->
  <polygon points="0,250 1600,250 1600,290 0,290" fill="${c.roof}" ${S()}/>
  ${[150, 550, 950, 1350].map((x) => `<rect x="${x}" y="290" width="16" height="470" fill="${c.ink}"/>${glow(id + x, x + 8, 300, 150)}<rect x="${x - 50}" y="292" width="116" height="10" fill="${c.lamp}"/>`).join('')}
  <!-- station sign -->
  <rect x="640" y="330" width="320" height="90" fill="${c.text}" ${S(3)}/><text x="800" y="372" fill="${c.ink}" ${T} font-size="34" text-anchor="middle">月見台</text><text x="800" y="405" fill="${c.ink}" ${T} font-size="18" text-anchor="middle">Tsukimidai</text>
  <!-- timetable, ticket machine, lockers, phone -->
  <rect x="240" y="400" width="180" height="200" fill="${c.groundDark}" ${S(3)}/>${[...Array(8)].map((_, i) => `<rect x="255" y="${418 + i * 22}" width="${90 + (i * 17) % 60}" height="8" fill="${c.lamp}" opacity=".7"/>`).join('')}
  <rect x="1040" y="560" width="110" height="200" fill="${c.wall}" ${S(3)}/><rect x="1055" y="580" width="80" height="60" fill="${c.lamp}" opacity=".8" ${S(2)}/>
  <rect x="1180" y="520" width="150" height="240" fill="${c.shade}" ${S(3)}/>${[0, 1, 2].map((r) => [0, 1].map((k) => `<rect x="${1190 + k * 70}" y="${530 + r * 76}" width="62" height="68" fill="${c.wall}" ${S(1.5)}/><circle cx="${1240 + k * 70}" cy="${562 + r * 76}" r="3" fill="${c.accent}"/>`).join('')).join('')}
  ${vending(id + 'v', 1400, 760, 2)}
  <rect x="40" y="580" width="70" height="140" fill="#3d5a4a" ${S(3)}/><rect x="52" y="600" width="46" height="50" fill="${c.lamp}" opacity=".6" ${S(2)}/>
  ${bench(480, 740, 170)}${bench(760, 740, 170)}
  ${ghost(560, 740, 200, 'sits on the bench')}${ghost(300, 250, 170, 'on the canopy')}${ghost(990, 760, 210, 'by the sign')}
  ${vig(id)}
  ${tag(680, 315, 'About')}${tag(1190, 505, 'Projects')}${tag(1050, 545, 'Skills')}${tag(250, 385, 'Education')}${tag(1410, 610, 'GitHub')}${tag(40, 565, 'Contact')}`;
}

// 4. Summer festival at a shrine
function festival() {
  const id = 'f';
  const stall = (x, y, w, label) => `${glow(id + x, x + w / 2, y + 60, w * 0.8)}<rect x="${x}" y="${y}" width="${w}" height="160" fill="${c.wall}" ${S()}/>
    <path d="M${x - 10} ${y} h${w + 20} l-12 40 h-${w - 4}z" fill="${c.text}" ${S(2.5)}/>${[...Array(Math.floor(w / 30))].map((_, i) => `<rect x="${x + 4 + i * 30}" y="${y + 2}" width="14" height="36" fill="${c.accent}" opacity=".8"/>`).join('')}
    <rect x="${x + 12}" y="${y + 60}" width="${w - 24}" height="70" fill="${c.lamp}" opacity=".75" ${S(2)}/><text x="${x + w / 2}" y="${y + 104}" fill="${c.ink}" ${T} font-size="20" text-anchor="middle">${label}</text>`;
  return `${sky(id, 480)}${moon(800, 150, 110)}
  <rect y="480" width="1600" height="520" fill="${c.ground}"/>
  <polygon points="700,480 900,480 1250,1000 350,1000" fill="${c.concrete}" opacity=".7"/>
  <!-- shrine at the back -->
  <polygon points="650,420 800,350 950,420" fill="${c.roof}" ${S()}/><rect x="680" y="420" width="240" height="80" fill="${c.wall}" ${S()}/>${glow(id + 's', 800, 460, 120)}<rect x="760" y="440" width="80" height="50" fill="${c.win}" opacity=".7"/>
  <!-- big gate -->
  <rect x="560" y="370" width="26" height="420" fill="#5a2f24" ${S()}/><rect x="1014" y="370" width="26" height="420" fill="#5a2f24" ${S()}/>
  <path d="M480 350 Q800 310 1120 350 L1120 376 Q800 338 480 376Z" fill="#5a2f24" stroke="${c.accent}" stroke-width="3"/><rect x="530" y="420" width="540" height="20" fill="#5a2f24" stroke="${c.accent}" stroke-width="2"/>
  <!-- lantern strings -->
  <path d="M0 260 Q400 340 800 300 Q1200 340 1600 260" stroke="${c.ink}" stroke-width="2" fill="none"/>
  ${[...Array(15)].map((_, i) => { const x = 50 + i * 107, y = 280 + Math.sin(i / 14 * Math.PI) * 40; return lantern(id + 'l' + i, x, y + 18, 15); }).join('')}
  <!-- stalls -->
  ${stall(40, 560, 260, 'goldfish')}${stall(330, 620, 200, 'takoyaki')}${stall(1070, 620, 200, 'ring toss')}${stall(1300, 560, 270, 'masks')}
  <rect x="1480" y="820" width="70" height="120" fill="${c.shade}" ${S(2.5)}/><rect x="1440" y="790" width="150" height="40" fill="${c.text}" ${S(2)}/>
  ${ghost(170, 900, 200, 'by the goldfish stall')}${ghost(800, 500, 150, 'on the shrine steps')}${ghost(1430, 540, 170, 'on the stall roof')}
  ${vig(id)}
  ${tag(700, 405, 'About')}${tag(70, 545, 'Projects')}${tag(1100, 605, 'Skills')}${tag(640, 300, 'Education')}${tag(1330, 545, 'GitHub')}${tag(1450, 775, 'Contact')}`;
}

// 5. Riverside under a lamp-lit bridge
function river() {
  const id = 'rv';
  return `${sky(id, 520)}${moon(1180, 170, 120)}
  <path d="M0 520 L0 440 L180 440 L180 470 L360 470 L360 430 L520 430 L520 480 L1600 480 L1600 520Z" fill="${c.far}"/>
  ${[...Array(20)].map((_, i) => `<rect x="${30 + i * 78}" y="${490 + (i % 2) * 10}" width="7" height="7" fill="${c.win}" opacity=".5"/>`).join('')}
  <!-- far bank + river -->
  <rect y="520" width="1600" height="60" fill="${c.ground}"/>
  <rect y="580" width="1600" height="230" fill="#1a2140"/>
  ${[...Array(12)].map((_, i) => `<rect x="${1150 + (i % 3) * 18 - 20}" y="${600 + i * 18}" width="${60 - i * 3}" height="4" fill="${c.moon}" opacity="${0.6 - i * 0.04}"/>`).join('')}
  ${[...Array(18)].map((_, i) => `<path d="M${(i * 97) % 1600} ${620 + (i * 37) % 170} h${30 + i % 4 * 10}" stroke="${c.halo}" stroke-width="2" opacity=".25"/>`).join('')}
  <!-- arched bridge -->
  <path d="M220 470 Q800 330 1380 470 L1380 500 Q800 370 220 500Z" fill="${c.wall}" ${S()}/>
  <path d="M440 540 Q800 420 1160 540" stroke="${c.ink}" stroke-width="3" fill="none"/>
  ${[260, 520, 800, 1080, 1340].map((x) => { const y = 470 - Math.sin((x - 220) / 1160 * Math.PI) * 140; return `<rect x="${x - 4}" y="${y - 70}" width="8" height="70" fill="${c.ink}"/>${glow(id + x, x, y - 76, 70)}<circle cx="${x}" cy="${y - 76}" r="9" fill="${c.lamp}" ${S(2)}/>`; }).join('')}
  <path d="M220 450 Q800 310 1380 450" stroke="${c.ink}" stroke-width="5" fill="none"/>
  <rect x="440" y="500" width="30" height="120" fill="${c.wall}" ${S(2)}/><rect x="1130" y="500" width="30" height="120" fill="${c.wall}" ${S(2)}/>
  <!-- boat -->
  <path d="M560 720 h220 l-30 36 h-160z" fill="${c.shade}" ${S(3)}/>
  <!-- near grassy bank -->
  <path d="M0 800 Q400 770 800 790 T1600 780 L1600 1000 L0 1000Z" fill="${c.ground}" ${S()}/>
  ${[...Array(40)].map((_, i) => `<path d="M${i * 41} ${830 + (i % 3) * 8} l6 -22 l6 22" stroke="${c.shade}" stroke-width="2" fill="none"/>`).join('')}
  ${bench(180, 880, 170)}${vending(id + 'v', 1380, 880, 1)}
  <rect x="980" y="800" width="110" height="64" fill="${c.shade}" ${S(2.5)}/><rect x="1031" y="864" width="8" height="40" fill="${c.ink}"/>
  ${lampPost(id + 'l', 1250, 890, 260)}
  ${ghost(420, 860, 190, 'sits on the bank')}${ghost(670, 720, 170, 'in the boat')}${ghost(1250, 890, 200, 'under the lamp')}
  ${vig(id)}
  ${tag(200, 830, 'About')}${tag(580, 700, 'Projects')}${tag(990, 780, 'Skills')}${tag(700, 350, 'Education')}${tag(1390, 730, 'GitHub')}${tag(1260, 600, 'Contact')}`;
}

// 6. Old Western-style mansion
function mansion() {
  const id = 'm';
  const tallWin = (x, y, lit) => `<rect x="${x}" y="${y}" width="56" height="110" rx="28" fill="${lit ? c.win : c.groundDark}" ${S(2.5)}/><path d="M${x + 28} ${y} v110 M${x} ${y + 55} h56" stroke="${c.ink}" stroke-width="2"/>`;
  return `${sky(id, 560)}${moon(1300, 160, 120)}
  <rect y="700" width="1600" height="300" fill="${c.ground}"/>
  <!-- mansion -->
  <polygon points="380,330 800,180 1220,330" fill="${c.roof}" ${S()}/>
  <rect x="400" y="330" width="800" height="380" fill="${c.wall}" ${S()}/><rect x="1000" y="330" width="200" height="380" fill="${c.shade}"/>
  <rect x="1200" y="230" width="120" height="480" fill="${c.wall}" ${S()}/><polygon points="1190,230 1260,120 1330,230" fill="${c.roof}" ${S()}/>${tallWin(1232, 290, true)}
  ${[440, 540, 1040, 1110].map((x, i) => tallWin(x, 380, i % 2 === 0) + tallWin(x, 560, i !== 1)).join('')}
  <rect x="660" y="370" width="280" height="130" fill="${c.win}" opacity=".85" ${S(2.5)}/>${[0, 1, 2, 3].map((i) => `<path d="M${660 + i * 70} 370 v130" stroke="${c.ink}" stroke-width="2"/>`).join('')}
  <!-- balcony -->
  <rect x="620" y="500" width="360" height="18" fill="${c.shade}" ${S(2.5)}/>${[...Array(13)].map((_, i) => `<rect x="${630 + i * 27}" y="518" width="6" height="40" fill="${c.ink}"/>`).join('')}<rect x="620" y="556" width="360" height="10" fill="${c.shade}" ${S(2)}/>
  <rect x="740" y="590" width="120" height="120" rx="58" fill="${c.roof}" ${S(2.5)}/>
  <!-- greenhouse -->
  <polygon points="80,560 220,460 360,560" fill="${c.halo}" opacity=".25" ${S(2)}/><rect x="80" y="560" width="280" height="150" fill="${c.halo}" opacity=".18" ${S(2)}/>${[0, 1, 2, 3].map((i) => `<path d="M${80 + i * 70} 560 v150" stroke="${c.ink}" stroke-width="2"/>`).join('')}${glow(id + 'g', 220, 620, 120)}
  <!-- fountain -->
  <ellipse cx="800" cy="830" rx="170" ry="40" fill="${c.concrete}" ${S(3)}/><ellipse cx="800" cy="824" rx="140" ry="28" fill="#1a2140"/><rect x="790" y="740" width="20" height="90" fill="${c.concrete}" ${S(2)}/><ellipse cx="800" cy="740" rx="50" ry="12" fill="${c.concrete}" ${S(2)}/>
  <!-- iron fence + gate -->
  ${[...Array(40)].map((_, i) => (i < 15 || i > 24) ? `<path d="M${i * 40 + 10} 960 V880 l-6 -12 l6 -12 l6 12 l-6 12" stroke="${c.ink}" stroke-width="5" fill="none"/>` : '').join('')}
  <path d="M0 900 H600 M1000 900 H1600" stroke="${c.ink}" stroke-width="5"/>
  <path d="M610 960 V820 Q700 760 790 820 V960 M810 960 V820 Q900 760 990 820 V960" stroke="${c.ink}" stroke-width="6" fill="none"/>${[...Array(8)].map((_, i) => `<path d="M${630 + i * 22 + (i > 3 ? 40 : 0)} 960 V835" stroke="${c.ink}" stroke-width="3"/>`).join('')}
  ${lampPost(id + 'l', 560, 960, 230)}${lampPost(id + 'r', 1040, 960, 230)}
  ${ghost(960, 815, 180, 'on the fountain edge')}${ghost(1260, 230, 140, 'on the tower roof')}${ghost(700, 820, 170, 'on the gate')}
  ${vig(id)}
  ${tag(680, 355, 'About')}${tag(100, 450, 'Projects')}${tag(450, 365, 'Skills')}${tag(1240, 275, 'Education')}${tag(820, 725, 'GitHub')}${tag(1050, 700, 'Contact')}`;
}

// 7. Bookstore after hours
function bookstore() {
  const id = 'b';
  return `<rect width="1600" height="1000" fill="#211a26"/>
  <!-- back window with street + moon -->
  <defs><clipPath id="bw"><rect x="560" y="150" width="480" height="380"/></clipPath></defs>
  <g clip-path="url(#bw)">${sky(id + 's', 480)}${moon(900, 270, 90)}${house(600, 420, 150, 140, { wins: 1, lit: [0] })}${lampPost(id + 'sl', 860, 560, 200)}</g>
  <rect x="560" y="150" width="480" height="380" fill="none" ${S(6)}/><path d="M800 150 v380 M560 340 h480" stroke="${c.ink}" stroke-width="5"/>
  <text x="800" y="200" fill="${c.accent}" ${T} font-size="26" text-anchor="middle" opacity=".8">古書 · Old Books</text>
  <!-- floor -->
  <rect y="800" width="1600" height="200" fill="#2e2533"/><path d="M0 800 H1600" stroke="${c.ink}" stroke-width="3"/>
  <!-- tall shelves -->
  ${[[0, 60, 420], [1180, 60, 420]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${740}" fill="${c.shade}" ${S(3)}/>${[0, 1, 2, 3, 4, 5].map((i) => books(x + 14, y + 20 + i * 120, w - 28, 100, i + x) + `<rect x="${x}" y="${y + 120 + i * 120}" width="${w}" height="10" fill="${c.wall}" ${S(1.5)}/>`).join('')}`).join('')}
  <!-- rolling ladder -->
  <path d="M300 800 L420 60 M380 800 L490 60" stroke="#7a5a3a" stroke-width="12"/>${[...Array(12)].map((_, i) => `<path d="M${300 + i * 10 + 4} ${780 - i * 62} h${80}" stroke="#7a5a3a" stroke-width="7"/>`).join('')}
  <path d="M410 64 h90" stroke="${c.ink}" stroke-width="6"/>
  <!-- counter with register, lamp, laptop -->
  <rect x="640" y="640" width="520" height="160" fill="${c.wall}" ${S(3)}/><rect x="630" y="626" width="540" height="20" fill="#7a5a3a" ${S(2.5)}/>
  ${glow(id + 'l', 720, 560, 180)}<path d="M720 626 L720 540 L690 520" stroke="${c.ink}" stroke-width="5" fill="none"/><path d="M660 505 l60 -6 l-8 32z" fill="${c.lamp}" ${S(2)}/>
  <rect x="1020" y="560" width="110" height="66" fill="${c.concrete}" ${S(2.5)}/><rect x="1035" y="572" width="80" height="24" fill="${c.lamp}" opacity=".6"/>
  <path d="M790 626 L900 626 L908 618 L782 618Z" fill="${c.concrete}" ${S(2)}/><rect x="792" y="540" width="104" height="76" fill="${c.lamp}" ${S(2.5)}/>
  <rect x="940" y="590" width="60" height="36" fill="${c.text}" ${S(1.5)}/><rect x="946" y="600" width="48" height="16" fill="${c.accent}"/>
  <!-- reading chair by the window -->
  <rect x="460" y="660" width="120" height="140" rx="20" fill="#4a3048" ${S(3)}/>
  ${ghost(900, 626, 170, 'sits on the counter')}${ghost(520, 800, 170, 'reads in the chair')}${ghost(1390, 60, 150, 'on top of the shelf')}
  ${vig(id + 's')}
  ${tag(640, 135, 'About')}${tag(800, 520, 'Projects')}${tag(1200, 300, 'Skills')}${tag(40, 300, 'Education')}${tag(940, 570, 'GitHub')}${tag(1030, 540, 'Contact')}`;
}

// 8. Rooftops of the town
function rooftops() {
  const id = 'rt';
  const roof = (x, y, w, h, col = c.wall) => `<rect x="${x}" y="${y}" width="${w}" height="${1000 - y}" fill="${col}" ${S()}/><rect x="${x - 8}" y="${y - 10}" width="${w + 16}" height="14" fill="${c.concrete}" ${S(2)}/>${[...Array(Math.floor((1000 - y - 40) / 80))].map((_, r) => [...Array(Math.floor(w / 70))].map((_, k) => `<rect x="${x + 20 + k * 70}" y="${y + 40 + r * 80}" width="34" height="40" fill="${(r + k + x) % 3 ? c.groundDark : c.win}" opacity="${(r + k) % 3 ? .9 : .8}"/>`).join('')).join('')}`;
  return `${sky(id, 600)}${moon(800, 230, 170)}
  <path d="M0 640 L0 560 L100 560 L100 520 L240 520 L240 590 L1300 590 L1300 540 L1450 540 L1450 600 L1600 600 L1600 640Z" fill="${c.far}"/>
  ${roof(0, 620, 330)}${roof(360, 700, 300, c.shade)}${roof(690, 560, 260)}${roof(980, 680, 280, c.shade)}${roof(1290, 600, 320)}
  <!-- water tanks, antennas, laundry, AC units, skylight -->
  <rect x="740" y="470" width="8" height="90" fill="${c.ink}"/><rect x="890" y="470" width="8" height="90" fill="${c.ink}"/><rect x="720" y="400" width="200" height="80" rx="36" fill="${c.concrete}" ${S(3)}/>
  <path d="M150 620 V440 M110 470 h80 M120 500 h60" stroke="${c.ink}" stroke-width="5"/>
  <path d="M1350 600 V500 M1550 600 V500 M1350 510 Q1450 545 1550 510" stroke="${c.ink}" stroke-width="3" fill="none"/>
  ${[[1385, 520, c.text], [1430, 528, c.accent], [1480, 528, c.halo], [1520, 516, c.text]].map(([x, y, col]) => `<path d="M${x} ${y} h30 l-4 40 h-22z" fill="${col}" ${S(1.5)}/>`).join('')}
  <rect x="420" y="650" width="90" height="50" fill="${c.concrete}" ${S(2.5)}/><circle cx="465" cy="675" r="16" fill="none" stroke="${c.ink}" stroke-width="2"/>
  <rect x="1050" y="640" width="120" height="40" fill="${c.halo}" opacity=".35" ${S(2)}/>${glow(id + 'k', 1110, 660, 80)}
  <rect x="230" y="560" width="70" height="60" fill="${c.wall}" ${S(2.5)}/><rect x="245" y="575" width="40" height="45" fill="${c.lamp}" opacity=".85"/>
  ${pole(670, 760, 330)}${wires([[[630, 450], [1290, 470], 70], [[0, 480], [630, 450], 50]])}
  ${ghost(540, 700, 170, 'hops here')}${ghost(1120, 640, 160, 'peeks through the skylight')}${ghost(1460, 600, 170, 'under the laundry')}
  ${vig(id)}
  ${tag(240, 545, 'About')}${tag(1060, 625, 'Projects')}${tag(430, 635, 'Skills')}${tag(110, 425, 'Education')}${tag(740, 385, 'GitHub')}${tag(1370, 485, 'Contact')}`;
}

// girl placement: feet at (fx, fy) in SVG units, H = height in SVG units
const AR = 273 / 789;
const place = (fx, fy, H) => ({ left: ((fx - (H * AR) / 2) / 16).toFixed(2), bottom: ((1000 - fy) / 10).toFixed(2), h: (H / 10).toFixed(2) });

const scenes = [
  ['1. Your room at 2 a.m.', 'A student\'s room late at night. The laptop glows on the desk, the GitHub graph is on the second monitor, notes are pinned to the corkboard, and the phone lights up on the bed. She stands on the open window sill like a cat that let herself in.', room, place(560, 612, 260)],
  ['2. Konbini at midnight', 'A bright 24-hour convenience store on a dark street: posters in the window, a freezer, a payphone, a vending machine, bikes, a notice board. She stands on the ice-cream freezer outside.', konbini, place(400, 682, 250)],
  ['3. Last-train platform', 'An empty station platform waiting for the last train: a timetable board, ticket machine, lockers, vending machines, benches and the station sign. She stands at the platform edge, right on the yellow line.', platform, place(1000, 762, 240)],
  ['4. Summer festival at a shrine', 'Paper lanterns strung across a festival path, food and game stalls on both sides, a big shrine gate and a little shrine at the back. She stands on top of the gate.', festival, place(700, 352, 200)],
  ['5. Riverside under a lamp-lit bridge', 'A grassy embankment, the moon reflected in the river, an arched bridge lined with lamps, a boat, a bench and a vending machine. She stands on the bridge railing.', river, place(800, 384, 190)],
  ['6. Old Western-style mansion', 'A gothic Meiji-era manor: tall lit windows, a balcony, a tower, a greenhouse, a fountain and an iron gate. Her home. She stands on the balcony.', mansion, place(800, 505, 190)],
  ['7. Bookstore after hours', 'A tiny old bookshop lit by one lamp: tall shelves, a rolling ladder, a counter with a laptop and register, the moonlit street through the window. She stands on the rolling ladder.', bookstore, place(372, 430, 200)],
  ['8. Rooftops of the town', 'A cluster of rooftops under a huge moon: water tank, antennas, laundry lines, a skylight, lit windows below. She stands on the tallest roof and hops between them.', rooftops, place(830, 560, 220)],
];

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Setting mockups, round 2</title><style>
body{margin:0;background:var(--background,#fff);color:var(--foreground,#171717);font-family:system-ui,sans-serif}
h2{font:600 20px Georgia,serif;margin:22px 0 4px}p{margin:0 0 10px;font-size:14px;color:var(--muted-foreground,#555);max-width:78ch}
.f{position:relative;aspect-ratio:16/10;border-radius:var(--radius,8px);overflow:hidden;background:#0E1430}
.f svg{position:absolute;inset:0;width:100%;height:100%}.f img{position:absolute;filter:drop-shadow(0 0 10px rgba(255,208,138,.18))}
.n{position:absolute;left:3%;top:4%;font:700 clamp(16px,3.4vw,34px) Georgia,serif;color:#EFE3C8;text-shadow:0 2px 10px #000}
.n small{display:block;font:500 clamp(9px,1.3vw,13px) system-ui;opacity:.85;margin-top:4px}
</style></head><body>
<p>Solid figure = where she is now. Dashed outlines = other spots she moves to (every minute or so, when you open a section, or on reload). Gold tags = clickable sections. Her pose is a placeholder still; the real one is animated.</p>
${scenes.map(([t, d, fn, g], i) => `<section data-i="${i}"><h2>${t}</h2><p>${d}</p><div class="f"><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${fn()}</svg>
<img src="girl-cutout.png" alt="" style="left:${g.left}%;bottom:${g.bottom}%;height:${g.h}%"><div class="n">Your Name<small>BS Computer Science, 3rd year</small></div></div></section>`).join('\n')}
</body></html>`;
writeFileSync(join(here, 'scenes2.html'), html);
// split copies for inline chat display (4 per page)
const head = html.split('<section')[0];
const parts = html.split(/(?=<section)/).slice(1).map((s) => s.replace('</body></html>', ''));
writeFileSync(join(here, 'scenes2-part1.html'), head + parts.slice(0, 4).join('') + '</body></html>');
writeFileSync(join(here, 'scenes2-part2.html'), head + parts.slice(4).join('') + '</body></html>');
console.log('wrote mockups/scenes2.html (+ part1/part2)');
