// Midnight blue palette — the single chosen palette, picked by the user on
// 2026-12-21 as "Twilight fade" and revised to full midnight in phase 2a
// step A (see skills/moonlit-style-guide/SKILL.md): the scene must read as
// midnight, not dusk. Blues and silvers only in sky/background; warm amber
// stays only on lamps, lit windows, the vending machine and the gold line.
// Every visible colour in the scene and UI is defined here once.

export const MOON_POSITION = [-6.0, 3.0, -16]

export const palette = {
  id: 'midnight-blue',

  // sky: stepped cel bands, top to bottom (painted as the scene background).
  // Anchor colours are palette entries; SkyBands interpolates between them
  // in hard steps. Near-black navy at the top, deep blue, then a soft
  // moonlit blue haze at the horizon line (~mid-screen in the default
  // view), fading to dark navy in the void below the floating diorama.
  skyBands: [
    [0.0, '#070A1A'], // near-black navy (top)
    [0.26, '#121A3A'], // deep blue
    [0.38, '#1B2A4E'], // night blue
    [0.46, '#2A3A66'], // moonlit blue haze at the horizon
    [0.6, '#182444'], // fade below the horizon
    [0.8, '#0A0E1F'], // dark navy (void below the diorama)
    [1.0, '#0A0E1F'],
  ],
  fog: '#2A3A66', // fog matches the horizon haze blue

  // light: cool blue-lavender ambient + moonlight
  ambient: '#4E5478',
  ambientIntensity: 1.0,
  moonLight: '#C9D0F0',
  moonLightIntensity: 1.5,

  // moon + sky objects
  moon: '#F1F3FA', // moon silver
  moonHalo: '#A9BEE8', // cool silver-blue glow (not parchment)
  star: '#E8ECF6', // star white
  cloud: '#4A5D8C', // cel clouds near the moon (lighter than the sky)

  // silhouettes
  silhouette: '#151C36', // dark navy (far city, hills, tower)
  ink: '#0A0C14', // outlines

  // ground: moonlit blue-greys (cooler than the old sunset-warm tones)
  ground: '#2E3350', // moonlit ground
  groundEdge: '#171C30', // slab front / underside
  ballast: '#1A1E33',

  // structures
  wall: '#3D4360', // cool stone
  wallShade: '#2C3149',
  roof: '#1B2038', // night roof
  wood: '#4C4658', // cool weathered wood
  woodDark: '#2A2E42',
  metal: '#5A6178', // cool steel
  concrete: '#3D4360',
  door: '#10131F',
  foliage: '#1E2A3C', // deep blue-green night foliage
  phone: '#3D5A4A', // payphone box: muted teal (task requirement; not red)

  // emissive (toneMapped={false} so Bloom picks them up)
  // KEEP WARM: small warm lights against the blue night
  windowGlow: '#FFC266', // lamp amber (lit windows)
  windowDark: '#141A2E', // unlit windows
  lampGlow: '#FFD08A', // soft amber
  lampLight: '#FFC266',
  accent: '#C79A3E', // old gold (safety line, UI accent)
  boardCream: '#EFE3C8', // parchment (station name board)

  // water + atmosphere (derived from the palette's midnight blues)
  water: '#1A2750', // deep water blue
  waterLight: '#2E4270', // moonlit sheen on the water
  mist: '#8FA3C8', // low river mist

  bloomIntensity: 0.5,

  // ui css vars
  cssVars: {
    '--ui-accent': '#C79A3E',
    '--ui-accent-soft': 'rgba(199, 154, 62, 0.45)',
    '--ui-text': '#EFE3C8',
    '--ui-dim': 'rgba(185, 169, 142, 0.85)',
    '--ui-panel': 'rgba(22, 18, 30, 0.9)',
    '--ui-panel-border': 'rgba(239, 227, 200, 0.25)',
    '--ui-tag-bg': 'rgba(22, 18, 32, 0.92)',
  },
}
