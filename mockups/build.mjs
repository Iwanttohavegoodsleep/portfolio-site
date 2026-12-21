// Generates one mockup page per palette: node mockups/build.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const palettes = {
  moonlit: {
    title: 'Moonlit blue + crimson',
    swatches: [['Night indigo', '#0E1430'], ['Prussian', '#1F2B5C'], ['Mist blue', '#8E9BC0'], ['Moon silver', '#EEF1F7'], ['Crimson', '#B0182F']],
    sky: ['#0B1029', '#111a3f', '#18245a', '#22306e'], far: '#0a0f26', ink: '#070a1c',
    moon: '#F1F3FA', halo: '#AFC0F0', stars: '#DCE3FF',
    wall: '#2a3566', wallShade: '#1d2650', roof: '#141c42', slab: '#26305e', slabFront: '#161d40',
    window: '#FFD98A', lamp: '#FFE3A3', accent: '#B0182F',
    panel: 'rgba(10,14,38,0.86)', text: '#EEF1F7', muted: '#9AA6CB', page: '#0E1430', card: '#162050',
  },
  sepia: {
    title: 'Sepia gothic',
    swatches: [['Umber night', '#231910'], ['Walnut', '#45311F'], ['Faded ink', '#A28E70'], ['Parchment', '#EFE3C8'], ['Old gold', '#C79A3E']],
    sky: ['#1d140c', '#2a1d12', '#3a2919', '#4c3621'], far: '#1a120a', ink: '#120c06',
    moon: '#F4E7C6', halo: '#E0C48A', stars: '#F0DDB0',
    wall: '#5a4229', wallShade: '#44311e', roof: '#2c1f12', slab: '#4a3520', slabFront: '#2e2013',
    window: '#FFC266', lamp: '#FFD08A', accent: '#C79A3E',
    panel: 'rgba(30,21,12,0.88)', text: '#EFE3C8', muted: '#B7A27F', page: '#231910', card: '#33251a',
  },
  mono: {
    title: 'Monochrome + red',
    swatches: [['Graphite', '#16161A'], ['Slate', '#2E2E34'], ['Ash', '#8D8D93'], ['Bone', '#ECEAE5'], ['Blood red', '#C8102E']],
    sky: ['#121215', '#19191d', '#222227', '#2c2c32'], far: '#0f0f12', ink: '#060607',
    moon: '#ECEAE5', halo: '#C8102E', stars: '#d8d8d8',
    wall: '#3a3a40', wallShade: '#2a2a2f', roof: '#1c1c20', slab: '#34343a', slabFront: '#1f1f23',
    window: '#ECEAE5', lamp: '#F2F2F2', accent: '#C8102E',
    panel: 'rgba(14,14,17,0.88)', text: '#ECEAE5', muted: '#9a9aa0', page: '#16161A', card: '#222227',
  },
  // Blends of moonlit blue + sepia glow (no crimson)
  'blend-amber': {
    title: 'Blend D: blue night, amber glow',
    swatches: [['Night indigo', '#0E1430'], ['Prussian', '#1F2B5C'], ['Moon silver', '#EEF1F7'], ['Lamp amber', '#FFC266'], ['Old gold', '#C79A3E']],
    sky: ['#0B1029', '#111a3f', '#18245a', '#22306e'], far: '#0a0f26', ink: '#070a1c',
    moon: '#F1F3FA', halo: '#AFC0F0', stars: '#DCE3FF',
    wall: '#2a3566', wallShade: '#1d2650', roof: '#141c42', slab: '#26305e', slabFront: '#161d40',
    window: '#FFC266', lamp: '#FFD08A', accent: '#C79A3E',
    panel: 'rgba(10,14,38,0.88)', text: '#EEF1F7', muted: '#A9B2CF', page: '#0E1430', card: '#162050',
  },
  'blend-sepiamoon': {
    title: 'Blend E: blue night, sepia moon',
    swatches: [['Night indigo', '#0E1430'], ['Dusk slate', '#2A3150'], ['Parchment moon', '#F4E7C6'], ['Honey', '#E0B464'], ['Umber panel', '#241A12']],
    sky: ['#0B1029', '#121b3d', '#1a2350', '#25305f'], far: '#0b0f22', ink: '#08091a',
    moon: '#F4E7C6', halo: '#E0C48A', stars: '#F3E6C4',
    wall: '#363a55', wallShade: '#272a42', roof: '#181a2e', slab: '#2e3150', slabFront: '#1a1c33',
    window: '#FFC266', lamp: '#FFD08A', accent: '#E0B464',
    panel: 'rgba(36,26,18,0.9)', text: '#F4E7C6', muted: '#C2AE88', page: '#141a33', card: '#241a12',
  },
  'blend-twilight': {
    title: 'Blend F: twilight fade (blue sky into sepia horizon)',
    swatches: [['Night indigo', '#0E1430'], ['Violet dusk', '#3A3043'], ['Sepia horizon', '#5A4230'], ['Moon silver', '#EEF1F7'], ['Old gold', '#C79A3E']],
    sky: ['#0E1430', '#1c2147', '#3a3043', '#5a4230'], far: '#20180f', ink: '#0c0a10',
    moon: '#F1F3FA', halo: '#D9C49A', stars: '#E8E4F2',
    wall: '#4a3c3a', wallShade: '#372c2b', roof: '#1f1c2c', slab: '#3b3242', slabFront: '#221c26',
    window: '#FFC266', lamp: '#FFD08A', accent: '#C79A3E',
    panel: 'rgba(22,18,30,0.9)', text: '#EFE3C8', muted: '#B9A98E', page: '#161220', card: '#2a2230',
  },
};

// deterministic stars
function stars(c) {
  let s = 7, out = '';
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 90; i++) {
    const x = r() * 1600, y = r() * 520, rad = r() < 0.15 ? 2.2 : 1.1;
    out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rad}" fill="${c.stars}" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
  }
  return out;
}


// Original character (NOT any existing character): "Yoru", a playful, cat-like vampire girl.
// Long flowing moonlight-silver hair with two little cat-ear tufts, gold cat eyes with slit pupils,
// a sly smile with one fang, dark plum coat over a cream collar with a gold ribbon.
// Poses: 'perch' (crouched on a fence hugging her knees, like a cat), 'sit' (swinging legs), 'stand' (leaning, hands behind back).
function girl(c, { x, y, pose = 'sit', s = 1 }) {
  const hair = '#E6E2EE', hairShade = '#B4ACCB', coat = '#2B2340', cream = '#EFE3C8', skin = '#F6E8DC', leg = '#1a1522', eye = '#E8B44A';
  const up = pose === 'stand' ? -56 : 0;
  const tilt = pose === 'stand' ? 5 : pose === 'perch' ? -9 : -6;
  const limb = (d, w = 10) => `<path d="${d}" fill="none" stroke="${c.ink}" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${leg}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const legsBehind = pose === 'stand'
    ? limb('M-8 -44 L-9 -4') + limb('M8 -44 L10 -4') + `<ellipse cx="-10" cy="0" rx="9" ry="5" fill="${c.ink}"/><ellipse cx="11" cy="0" rx="9" ry="5" fill="${c.ink}"/>`
    : pose === 'sit'
      ? limb('M-10 8 L-16 46') + limb('M9 8 L20 44') + `<ellipse cx="-17" cy="49" rx="8" ry="5" fill="${c.ink}"/><ellipse cx="22" cy="47" rx="8" ry="5" fill="${c.ink}" transform="rotate(-20 22 47)"/>`
      : '';
  const legsFront = pose === 'perch'
    ? limb('M-12 0 L6 -30 L12 4', 11) + limb('M-2 2 L16 -26 L22 6', 11) +
      `<circle cx="7" cy="-28" r="5" fill="${skin}" stroke="${c.ink}" stroke-width="1.5"/><circle cx="17" cy="-25" r="5" fill="${skin}" stroke="${c.ink}" stroke-width="1.5"/>`
    : '';
  const arms = pose === 'perch' ? ''
    : pose === 'stand'
      ? `<path d="M-19 -46 C-28 -30 -26 -14 -14 -8 M19 -46 C28 -30 26 -14 14 -8" fill="none" stroke="${c.ink}" stroke-width="2.5"/>`
      : `<path d="M-19 -46 C-30 -28 -32 -8 -30 2 M19 -46 C30 -28 32 -8 30 2" fill="none" stroke="${c.ink}" stroke-width="2.5"/><circle cx="-30" cy="3" r="4.5" fill="${skin}" stroke="${c.ink}" stroke-width="1.5"/><circle cx="30" cy="3" r="4.5" fill="${skin}" stroke="${c.ink}" stroke-width="1.5"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    ${legsBehind}
    <g transform="translate(0 ${up}) rotate(${tilt / 2} 0 0)">
      <!-- long flowing back hair -->
      <path d="M-26 -100 C-52 -92 -56 -40 -48 0 C-45 16 -54 30 -42 40 C-36 31 -31 36 -22 44 C-25 22 -22 -10 -20 -40 L20 -40 C22 -10 25 22 22 44 C31 36 36 31 42 40 C54 30 45 16 48 0 C56 -40 52 -92 26 -100 Z" fill="${hairShade}" stroke="${c.ink}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-28 2 C-27 16 -33 26 -40 36 M30 4 C29 16 34 26 40 36" fill="none" stroke="${c.ink}" stroke-width="1.2" opacity=".5"/>
      <!-- coat body -->
      <path d="M-19 -52 L19 -52 L29 4 L-29 4 Z" fill="${coat}" stroke="${c.ink}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-12 -52 L0 -38 L12 -52 Z" fill="${cream}" stroke="${c.ink}" stroke-width="1.8"/>
      <path d="M-5 -45 L0 -41 L5 -45 L5 -37 L0 -41 L-5 -37 Z" fill="${c.accent}" stroke="${c.ink}" stroke-width="1"/>
      <path d="M0 -38 L0 4" stroke="${c.ink}" stroke-width="1.5" opacity=".6"/>
      ${arms}
      ${legsFront}
      <!-- head, tilted like a curious cat -->
      <g transform="rotate(${tilt} 0 -78)">
        <circle cx="0" cy="-78" r="25" fill="${skin}" stroke="${c.ink}" stroke-width="2.5"/>
        <!-- cat-ear tufts -->
        <path d="M-19 -96 L-25 -113 L-8 -102 Z M19 -96 L25 -113 L8 -102 Z" fill="${hair}" stroke="${c.ink}" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- soft side-swept bangs -->
        <path d="M-26 -86 C-28 -112 24 -114 26 -88 C20 -98 10 -99 4 -92 C-1 -99 -14 -100 -19 -92 C-22 -90 -24 -88 -26 -86 Z" fill="${hair}" stroke="${c.ink}" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- front locks falling over the shoulders -->
        <path d="M-25 -84 C-33 -56 -28 -24 -33 6 C-24 -2 -21 -34 -18 -66 Z M25 -84 C33 -56 28 -24 33 6 C24 -2 21 -34 18 -66 Z" fill="${hair}" stroke="${c.ink}" stroke-width="2" stroke-linejoin="round"/>
        <!-- cat eyes: almond, lifted outer corners, slit pupils -->
        <path d="M-17 -74 Q-9 -86 -1 -77 Q-8 -67 -17 -74 Z" fill="${eye}" stroke="${c.ink}" stroke-width="1.4"/><path d="M-18 -74 Q-9 -87 0 -77" fill="none" stroke="${c.ink}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M17 -74 Q9 -86 1 -77 Q8 -67 17 -74 Z" fill="${eye}" stroke="${c.ink}" stroke-width="1.4"/><path d="M18 -74 Q9 -87 0 -77" fill="none" stroke="${c.ink}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M-18 -74 l-4 -4 M18 -74 l4 -4" stroke="${c.ink}" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="-8.8" cy="-76" rx="1.4" ry="4.6" fill="${c.ink}"/><ellipse cx="8.8" cy="-76" rx="1.4" ry="4.6" fill="${c.ink}"/>
        <circle cx="-6" cy="-79" r="1.5" fill="#fff"/><circle cx="11.5" cy="-79" r="1.5" fill="#fff"/>
        <ellipse cx="-14" cy="-65" rx="4" ry="2" fill="#E9A3A8" opacity=".55"/><ellipse cx="14" cy="-65" rx="4" ry="2" fill="#E9A3A8" opacity=".55"/>
        <!-- sly cat smile with one fang -->
        <path d="M-6 -62 Q-3 -59 0 -62 Q3 -59 6 -62" fill="none" stroke="${c.ink}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M2.2 -60.6 l1 3.2 l1.1 -2.9" fill="#fff" stroke="${c.ink}" stroke-width=".8"/>
      </g>
    </g>
  </g>`;
}

function scene(c, { highlight = null, label = null, id = 's', vb = '0 0 1600 1000', who = null } = {}) {
  const hl = (k) => (highlight === k ? `stroke="${c.accent}" stroke-width="5"` : `stroke="${c.ink}" stroke-width="3"`);
  return `
<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Painted night street under a full moon">
  <defs>
    <radialGradient id="${id}glow"><stop offset="0" stop-color="${c.lamp}" stop-opacity=".75"/><stop offset="1" stop-color="${c.lamp}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}win"><stop offset="0" stop-color="${c.window}" stop-opacity=".55"/><stop offset="1" stop-color="${c.window}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  </defs>
  <!-- stepped cel sky -->
  <rect width="1600" height="1000" fill="${c.sky[0]}"/>
  <rect y="300" width="1600" height="700" fill="${c.sky[1]}"/>
  <rect y="460" width="1600" height="540" fill="${c.sky[2]}"/>
  <rect y="580" width="1600" height="420" fill="${c.sky[3]}"/>
  ${stars(c)}
  <!-- moon with painted halos -->
  <circle cx="1130" cy="250" r="330" fill="${c.halo}" opacity=".06"/>
  <circle cx="1130" cy="250" r="250" fill="${c.halo}" opacity=".09"/>
  <circle cx="1130" cy="250" r="190" fill="${c.halo}" opacity=".14"/>
  <circle cx="1130" cy="250" r="150" fill="${c.moon}"/>
  <path d="M1130 100 a150 150 0 0 1 0 300 a120 150 0 0 0 0 -300z" fill="${c.halo}" opacity=".16"/>
  <circle cx="1085" cy="215" r="18" fill="${c.halo}" opacity=".18"/><circle cx="1170" cy="300" r="12" fill="${c.halo}" opacity=".15"/>
  <g transform="translate(0,-150)">
  <!-- power lines -->
  <path d="M0 330 Q 420 400 820 345 T 1600 360" stroke="${c.ink}" stroke-width="2" fill="none" opacity=".8"/>
  <path d="M0 350 Q 420 425 820 368 T 1600 385" stroke="${c.ink}" stroke-width="2" fill="none" opacity=".8"/>
  <!-- distant rooftops -->
  <path d="M0 640 L0 560 L90 560 L90 520 L150 490 L210 520 L210 575 L330 575 L330 540 L420 540 L420 600 L560 600 L560 530 L610 505 L660 530 L660 610 L1500 610 L1500 520 L1560 520 L1560 560 L1600 560 L1600 640Z" fill="${c.far}"/>
  <rect x="1360" y="470" width="14" height="170" fill="${c.ink}"/><rect x="1330" y="485" width="74" height="8" fill="${c.ink}"/>
  <!-- diorama slab -->
  <polygon points="190,700 1410,700 1530,800 70,800" fill="${c.slab}" stroke="${c.ink}" stroke-width="3"/>
  <polygon points="70,800 1530,800 1530,860 70,860" fill="${c.slabFront}" stroke="${c.ink}" stroke-width="3"/>
  <polygon points="260,780 1340,780 1300,760 300,760" fill="${c.ink}" opacity=".18"/>
  <!-- house left (About) -->
  <polygon points="290,520 430,410 570,520" fill="${c.roof}" stroke="${c.ink}" stroke-width="3"/>
  <rect x="310" y="520" width="240" height="220" fill="${c.wall}" stroke="${c.ink}" stroke-width="3"/>
  <rect x="470" y="520" width="80" height="220" fill="${c.wallShade}"/>
  <circle cx="400" cy="600" r="110" fill="url(#${id}win)"/>
  <rect x="355" y="560" width="90" height="80" fill="${c.window}" ${hl('about')}/>
  <line x1="400" y1="560" x2="400" y2="640" stroke="${c.ink}" stroke-width="3"/><line x1="355" y1="600" x2="445" y2="600" stroke="${c.ink}" stroke-width="3"/>
  <rect x="470" y="650" width="44" height="90" fill="${c.roof}" stroke="${c.ink}" stroke-width="3"/>
  <!-- school gate (Education) -->
  <rect x="640" y="580" width="26" height="170" fill="${c.wall}" ${hl('education')}/>
  <rect x="790" y="580" width="26" height="170" fill="${c.wall}" ${hl('education')}/>
  <rect x="620" y="562" width="216" height="22" fill="${c.roof}" ${hl('education')}/>
  <path d="M666 640 H790 M666 690 H790" stroke="${c.ink}" stroke-width="3"/>
  <!-- lamp post (Contact) + bench (Projects) -->
  <circle cx="930" cy="520" r="160" fill="url(#${id}glow)"/>
  <polygon points="870,760 1000,760 1020,775 850,775" fill="${c.lamp}" opacity=".18"/>
  <rect x="924" y="530" width="12" height="230" fill="${c.ink}" ${hl('contact')}/>
  <path d="M906 512 h48 l-8 26 h-32z" fill="${c.lamp}" ${hl('contact')}/>
  <rect x="860" y="700" width="140" height="16" fill="${c.wallShade}" ${hl('projects')}/>
  <rect x="860" y="676" width="140" height="10" fill="${c.wallShade}" ${hl('projects')}/>
  <rect x="870" y="716" width="10" height="38" fill="${c.ink}"/><rect x="980" y="716" width="10" height="38" fill="${c.ink}"/>
  <!-- house right -->
  <polygon points="1040,560 1160,470 1280,560" fill="${c.roof}" stroke="${c.ink}" stroke-width="3"/>
  <rect x="1060" y="560" width="200" height="190" fill="${c.wall}" stroke="${c.ink}" stroke-width="3"/>
  <rect x="1190" y="560" width="70" height="190" fill="${c.wallShade}"/>
  <circle cx="1120" cy="620" r="70" fill="url(#${id}win)"/>
  <rect x="1095" y="595" width="50" height="50" fill="${c.window}" stroke="${c.ink}" stroke-width="3"/>
  <!-- signboard (Skills) -->
  <rect x="1338" y="640" width="10" height="120" fill="${c.ink}"/>
  <rect x="1290" y="600" width="106" height="62" fill="${c.wallShade}" ${hl('skills')}/>
  <path d="M1305 620 h76 M1305 640 h52" stroke="${c.muted}" stroke-width="4"/>
  <!-- vending machine (GitHub activity) -->
  <rect x="566" y="626" width="64" height="124" rx="3" fill="${c.wallShade}" ${hl('github')}/>
  <rect x="574" y="636" width="48" height="58" fill="${c.lamp}" opacity=".85" stroke="${c.ink}" stroke-width="2"/>
  ${[0,1,2].map((r) => [0,1,2,3].map((k) => `<rect x="${578 + k * 11}" y="${641 + r * 18}" width="7" height="13" rx="2" fill="${c.wallShade}" opacity=".75"/>`).join('')).join('')}
  <rect x="580" y="704" width="36" height="10" fill="${c.ink}"/><circle cx="598" cy="660" r="70" fill="url(#${id}glow)" opacity=".45"/>
  <!-- low fence -->
  ${[110,148,186,224,262,300].map((x) => `<rect x="${x}" y="680" width="9" height="66" fill="${c.wallShade}" stroke="${c.ink}" stroke-width="2.5"/>`).join('')}
  <rect x="100" y="688" width="218" height="9" fill="${c.wallShade}" stroke="${c.ink}" stroke-width="2.5"/><rect x="100" y="716" width="218" height="9" fill="${c.wallShade}" stroke="${c.ink}" stroke-width="2.5"/>
  ${who ? girl(c, who) : ''}
  </g>
  <rect width="1600" height="1000" fill="url(#${id}vig)"/>
  ${label ? `<g><rect x="${label.x}" y="${label.y}" width="${label.w}" height="40" rx="3" fill="${c.panel}" stroke="${c.accent}" stroke-width="1.5"/><text x="${label.x + label.w / 2}" y="${label.y + 27}" fill="${c.text}" font-family="Shippori Mincho" font-size="22" text-anchor="middle">${label.t}</text></g>` : ''}
</svg>`;
}


// Fake contribution data shaped like a real student year: quiet early, busy from September.
function contrib(c) {
  let seed = 11; const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const lv = ['#2a2230', '#5a4230', '#8a6a3a', c.accent, c.lamp];
  let cells = '';
  for (let w = 0; w < 53; w++) for (let d = 0; d < 7; d++) {
    const busy = w > 38 ? 0.55 : w > 34 ? 0.35 : 0.05;
    const v = r() < busy ? 1 + Math.floor(r() * (w > 48 ? 4 : 3)) : 0;
    cells += `<i style="background:${lv[v]};grid-column:${w + 1};grid-row:${d + 1}"></i>`;
  }
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m, i) => `<span style="grid-column:${Math.round(i * 4.4) + 1}">${m}</span>`).join('');
  return `<div class="gh"><div class="ghm">${months}</div><div class="ghg">${cells}</div>
  <div class="ghl"><span>214 contributions in the last year</span><span>Less ${lv.map((x) => `<i style="background:${x}"></i>`).join('')} More</span></div></div>`;
}

const projects = [
  ['Barangay Queue System', 'Web app that replaced paper numbers at our barangay hall.', 'Laravel, MySQL'],
  ['Pomodoro Study Buddy', 'Mobile timer that locks distracting apps during review.', 'React Native'],
  ['Sign Language Reader', 'Thesis prototype that reads basic FSL hand signs from a webcam.', 'Python, OpenCV'],
];

function textbox(c, { tag, lines, cards = false, small = false, extra = '' }) {
  return `<div class="box ${small ? 'sm' : ''}">
    <span class="tag">${tag}</span>
    ${lines.map((l) => `<p>${l}</p>`).join('')}
    ${extra}
    ${cards ? `<div class="cards">${projects.map(([t, d, k]) => `<div class="card"><b>${t}</b><span>${d}</span><i>${k}</i></div>`).join('')}</div>` : ''}
    <span class="adv">▼</span>
  </div>`;
}

function page(key) {
  const c = palettes[key];
  const css = `
  .mk{--bg:${c.page};--tx:${c.text};--mu:${c.muted};--ac:${c.accent};--pn:${c.panel};--cd:${c.card};color:var(--foreground,#171717);font-family:'Zen Kaku Gothic New',system-ui,sans-serif}
  .mk h2{font:600 20px 'Shippori Mincho',serif;margin:18px 0 8px}
  .mk .cap{font-size:13px;color:var(--muted-foreground,#666);margin:0 0 8px}
  .sw{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 4px}
  .sw div{flex:1 1 90px;border-radius:var(--radius,8px);overflow:hidden;border:1px solid var(--border,#ddd);font-size:12px}
  .sw i{display:block;height:44px}.sw span{display:block;padding:5px 7px;line-height:1.3}
  .scr{position:relative;border-radius:var(--radius,8px);overflow:hidden;aspect-ratio:16/10;background:var(--bg)}
  .scr svg{position:absolute;inset:0;width:100%;height:100%}
  .name{position:absolute;left:3.2%;top:4.5%;font:800 clamp(20px,4.4cqi,44px)/1.1 'Shippori Mincho',serif;color:var(--tx);letter-spacing:.04em;text-shadow:0 2px 12px rgba(0,0,0,.6)}
  .name small{display:block;font:500 clamp(10px,1.6cqi,15px)/1.4 'Zen Kaku Gothic New';color:var(--tx);opacity:.85;letter-spacing:.03em;margin-top:.45em}
  .scr{container-type:inline-size}
  .links{position:absolute;right:3%;top:4.5%;display:flex;gap:1.6em;font:400 clamp(9px,1.5cqi,14px) 'Zen Kaku Gothic New';color:var(--tx)}
  .links span{white-space:nowrap;border-bottom:1px solid var(--ac);padding-bottom:2px}
  .box{position:absolute;left:3%;right:3%;bottom:4%;background:var(--pn);border:1px solid color-mix(in srgb,var(--ac) 55%,transparent);outline:1px solid color-mix(in srgb,var(--tx) 10%,transparent);outline-offset:-6px;border-radius:3px;padding:clamp(14px,2.6cqi,26px) clamp(14px,3cqi,30px) clamp(12px,2cqi,20px);color:var(--tx);font:400 clamp(11px,1.9cqi,18px)/1.65 'Shippori Mincho',serif}
  .box p{margin:0 0 .3em;max-width:60ch}
  .tag{position:absolute;top:-1.05em;left:1.2em;background:var(--bg);border:1px solid var(--ac);padding:.1em .9em;font:600 clamp(10px,1.6cqi,15px)/1.6 'Shippori Mincho',serif;color:var(--tx)}
  .adv{position:absolute;right:1em;bottom:.5em;color:var(--ac);font-size:.85em}
  .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:.8em;margin:.6em 0 .2em}
  .card{border-left:2px solid var(--ac);padding:.2em .8em;display:flex;flex-direction:column;gap:.15em;font-size:.82em;line-height:1.4}
  .card b{font-weight:600}.card span{color:var(--mu)}.card i{font-style:normal;font-family:'Zen Kaku Gothic New';font-size:.85em;color:var(--tx);opacity:.85}
  .gh{max-width:min(100%,60cqi);margin:.5em 0 .2em;font:400 .62em/1.3 'Zen Kaku Gothic New',sans-serif;color:var(--mu)}
  .ghm{display:grid;grid-template-columns:repeat(53,1fr);margin-bottom:3px}.ghm span{grid-row:1;white-space:nowrap}
  .ghg{display:grid;grid-template-columns:repeat(53,1fr);grid-template-rows:repeat(7,auto);gap:1.5px}
  .ghg i{aspect-ratio:1;border-radius:2px}
  .ghl{display:flex;justify-content:space-between;margin-top:5px}.ghl i{display:inline-block;width:.8em;height:.8em;border-radius:2px;margin:0 1px;vertical-align:-1px}
  .plain .gh{font-size:11px;max-width:100%}
  .row{display:grid;grid-template-columns:1.6fr 1fr;gap:14px;align-items:start}
  .plain{background:var(--bg);color:var(--tx);border-radius:var(--radius,8px);padding:28px 30px;font:400 14px/1.65 'Zen Kaku Gothic New',sans-serif}
  .plain h3{font:800 28px/1.1 'Shippori Mincho',serif;margin:0}
  .plain .sub{color:var(--mu);margin:4px 0 16px}
  .plain h4{font:600 16px 'Shippori Mincho',serif;margin:16px 0 4px;border-bottom:1px solid color-mix(in srgb,var(--ac) 50%,transparent);padding-bottom:3px}
  .plain ul{margin:4px 0;padding-left:18px}.plain a{color:var(--tx);border-bottom:1px solid var(--ac);text-decoration:none}
  .plain .top{display:flex;justify-content:space-between;align-items:start;gap:12px}
  .plain .top span{font-size:13px;border:1px solid var(--ac);padding:4px 10px;border-radius:2px;white-space:nowrap}
  .phone{justify-self:center;width:100%;max-width:240px;aspect-ratio:390/844;border-radius:28px;border:6px solid #2b2b2b;position:relative;overflow:hidden;background:var(--bg);container-type:inline-size}
  .phone svg{position:absolute;inset:0;width:100%;height:100%}
  .phone .name{font-size:24px;top:3.5%;left:6%}.phone .name small{font-size:11px}
  .phone .links{font-size:11px;gap:1.2em;top:12.5%;left:6%;right:auto}
  .phone .box{font-size:12.5px;padding:16px 14px 12px;bottom:3%}
  .phone .tag{font-size:11px}
  @media (max-width:640px){.row{grid-template-columns:1fr}.cards{grid-template-columns:1fr}}
  `;
  const name = `<div class="name">Your Name<small>BS Computer Science, 3rd year</small></div>`;
  const links = `<div class="links"><span>Resume PDF</span><span>Plain view</span></div>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Mockup: ${c.title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;600;800&family=Zen+Kaku+Gothic+New:wght@400;500&display=swap" rel="stylesheet">
<style>body{margin:0;background:var(--background,#fff)}${css}</style></head><body><div class="mk">
<div class="sw">${c.swatches.map(([n, h]) => `<div><i style="background:${h}"></i><span>${n}<br>${h}</span></div>`).join('')}</div>

<h2>Yoru, close up</h2><p class="cap">Original cat-like vampire girl. Perched on a fence, sitting on the bench, leaning by the lamp.</p>
<div class="scr" style="aspect-ratio:3/1.25"><svg viewBox="0 0 900 375" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Character sheet">
<rect width="900" height="375" fill="${c.sky[1]}"/><rect y="250" width="900" height="125" fill="${c.sky[2]}"/>
<circle cx="760" cy="80" r="46" fill="${c.moon}" opacity=".9"/>
<rect x="60" y="292" width="200" height="12" fill="${c.wallShade}" stroke="${c.ink}" stroke-width="3"/><rect x="80" y="292" width="10" height="80" fill="${c.wallShade}" stroke="${c.ink}" stroke-width="3"/><rect x="230" y="292" width="10" height="80" fill="${c.wallShade}" stroke="${c.ink}" stroke-width="3"/>
<rect x="360" y="296" width="190" height="16" fill="${c.wallShade}" stroke="${c.ink}" stroke-width="3"/><rect x="372" y="312" width="10" height="56" fill="${c.ink}"/><rect x="528" y="312" width="10" height="56" fill="${c.ink}"/>
<rect x="736" y="120" width="12" height="250" fill="${c.ink}"/>
${girl(c, { x: 160, y: 290, pose: 'perch', s: 2.1 })}
${girl(c, { x: 455, y: 294, pose: 'sit', s: 2.1 })}
${girl(c, { x: 690, y: 368, pose: 'stand', s: 2.1 })}
</svg></div>

<h2>1. Landing</h2><p class="cap">Drag to rotate the street. Hovering an object names it; here the lamp post leads to Contact. Yoru is perched on the fence like a cat.</p>
<div class="scr">${scene(c, { id: 'a' + key, who: { x: 200, y: 684, pose: 'perch', s: 1.5 }, highlight: 'contact', label: { x: 860, y: 290, w: 140, t: 'Contact' } })}${name}${links}
${textbox(c, { tag: '???', lines: ['The moon is too bright to sleep tonight.', 'Click something on the street to learn about me.'] })}</div>

<h2>2. Projects open</h2><p class="cap">Clicking the bench opens the text box on Projects. Yoru has moved to the bench.</p>
<div class="scr">${scene(c, { id: 'b' + key, who: { x: 968, y: 702, pose: 'sit', s: 1.5 }, highlight: 'projects' })}${name}${links}
${textbox(c, { tag: 'Projects', lines: ['These are the things I built when I should have been sleeping.'], cards: true })}</div>

<h2>2b. GitHub activity</h2><p class="cap">Clicking the glowing vending machine shows your live GitHub contribution graph, recoloured to the twilight palette. Yoru leans on the machine.</p>
<div class="scr">${scene(c, { id: 'g' + key, who: { x: 700, y: 750, pose: 'stand', s: 1.4 }, highlight: 'github' })}${name}${links}
${textbox(c, { tag: 'GitHub', lines: ['Every square is a night I pushed code instead of sleeping.'], extra: contrib(c) })}</div>

<div class="row">
<div><h2>3. Plain view</h2><p class="cap">For recruiters and slow laptops: same content, no 3D.</p>
<div class="plain"><div class="top"><div><h3>Your Name</h3><div class="sub">BS Computer Science, 3rd year</div></div><span>Download resume</span></div>
<h4>About</h4><p>I like building small tools that solve real problems for people around me, and I'm comfortable on both the web and mobile side.</p>
<h4>Projects</h4><ul>${projects.map(([t, d, k]) => `<li><b>${t}</b>: ${d} <i>(${k})</i></li>`).join('')}</ul>
<h4>GitHub activity</h4>${contrib(c)}
<h4>Skills</h4><p>JavaScript, React, PHP/Laravel, Python, MySQL, Git</p>
<h4>Contact</h4><p><a>your.email@example.com</a> &nbsp; <a>github.com/yourname</a></p></div></div>
<div><h2>4. Phone</h2><p class="cap">390 px wide, text box open on Contact. Yoru leans by the lamp.</p>
<div class="phone">${scene(c, { id: 'c' + key, who: { x: 1010, y: 764, pose: 'stand', s: 1.4 }, highlight: 'contact', vb: '700 0 520 1000' })}${name}${links}
${textbox(c, { tag: 'Contact', lines: ['Write to me at your.email@example.com. I usually answer within a day.'], small: true })}</div></div>
</div></div></body></html>`;
}

for (const key of Object.keys(palettes).filter((k) => !process.argv[2] || k.startsWith(process.argv[2]))) {
  writeFileSync(join(here, `palette-${key}.html`), page(key));
  console.log('wrote', `mockups/palette-${key}.html`);
}
