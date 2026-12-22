import { useMemo } from 'react'
import * as THREE from 'three'
import contributions from '../../contributions.json'
import { palette } from '../../theme'
import { gradientMap } from './toon.jsx'

// Painted faces for the station signs, drawn on canvas. The font file holds only
// the letters used here: add new ones with a new subset, or they fall back.
const font = new FontFace('Station Signs', 'url(fonts/station-signs.ttf)')
document.fonts.add(font)
const F = '"Station Signs", serif'

// draws now, and again once the font has loaded
function useFace(w, h, px, draw) {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = px
    c.height = Math.round((px * h) / w)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    const paint = () => {
      const x = c.getContext('2d')
      x.clearRect(0, 0, c.width, c.height)
      draw(x, c.width, c.height)
      t.needsUpdate = true
    }
    paint()
    font.load().then(paint, () => {})
    return t
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, px])
}

const text = (x, s, px, py, size, color, align = 'center') => {
  x.font = `600 ${size}px ${F}`
  x.fillStyle = color
  x.textAlign = align
  x.textBaseline = 'middle'
  x.fillText(s, px, py)
}

// ---- departure board: one lit square per day, 53 weeks x 7 days ----
// Real public data of the last 12 months: src/contributions.json holds [date, count, level 0-4]
// from a Sunday on. The GitHub section draws the same days as a city.
const DAYS = new Map(contributions.map(([, , level], i) => [`${Math.floor(i / 7)},${i % 7}`, level]))
const LEVELS = ['#1b2036', '#8a6426', '#b98a34', '#e6b257', '#ffe0a0']

export function CommitBoard({ width, height, ...props }) {
  const map = useFace(width, height, 2048, (x, w, h) => {
    x.fillStyle = '#0c0f1b'
    x.fillRect(0, 0, w, h)
    x.strokeStyle = '#7d5d28'
    x.lineWidth = 5
    x.strokeRect(12, 12, w - 24, h - 24)
    const cell = (w - 100) / 53
    const top = h - 44 - cell * 7
    text(x, '発車  Departures', w / 2, top * 0.56, top * 0.52, palette.lampGlow)
    text(x, 'commits, last 12 months', w - 52, top * 0.62, top * 0.24, palette.mist, 'right')
    for (let week = 0; week < 53; week++) {
      for (let day = 0; day < 7; day++) {
        if (!DAYS.has(`${week},${day}`)) continue
        x.fillStyle = LEVELS[DAYS.get(`${week},${day}`)]
        x.fillRect(50 + week * cell, top + day * cell, cell * 0.8, cell * 0.8)
      }
    }
  })
  return (
    <mesh {...props}>
      <planeGeometry args={[width, height]} />
      {/* unlit = shines by itself; the bright squares are what bloom picks up */}
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  )
}

// ---- station name sign, laid out like a real one: name, reading, and a colour
// band with the (made-up) stations before and after ----
export function NameSign({ width, height, ...props }) {
  const map = useFace(width, height, 1024, (x, w, h) => {
    x.fillStyle = palette.boardCream
    x.fillRect(0, 0, w, h)
    text(x, '月見台', w / 2, h * 0.31, h * 0.4, palette.ink)
    text(x, 'つきみだい', w / 2, h * 0.6, h * 0.12, palette.ink)
    x.fillStyle = '#2b4a78'
    x.fillRect(0, h * 0.7, w, h * 0.1)
    x.fillStyle = palette.accent
    x.fillRect(w / 2 - h * 0.05, h * 0.7, h * 0.1, h * 0.1)
    text(x, '◀ 川明かり', w * 0.05, h * 0.9, h * 0.095, palette.ink, 'left')
    text(x, 'Tsukimidai', w / 2, h * 0.9, h * 0.12, palette.ink)
    text(x, '夜桜町 ▶', w * 0.95, h * 0.9, h * 0.095, palette.ink, 'right')
  })
  return (
    <mesh {...props}>
      <planeGeometry args={[width, height]} />
      <meshToonMaterial map={map} gradientMap={gradientMap} />
    </mesh>
  )
}

// ---- vertical pillar plate ----
export function PillarPlate(props) {
  const map = useFace(0.13, 0.56, 128, (x, w, h) => {
    x.fillStyle = '#24406b'
    x.fillRect(0, 0, w, h)
    ;[...'つきみだい'].forEach((s, i) => text(x, s, w / 2, h * (0.12 + i * 0.19), w * 0.68, '#e8ecf6'))
  })
  return (
    <mesh {...props}>
      <planeGeometry args={[0.13, 0.56]} />
      <meshToonMaterial map={map} gradientMap={gradientMap} />
    </mesh>
  )
}

// ---- yellow warning tiles along the platform edge: raised dots, 30 cm squares ----
export function EdgeTiles({ length, ...props }) {
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const x = c.getContext('2d')
    x.fillStyle = '#b8892f'
    x.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 25; i++) {
      const [a, b] = [14 + (i % 5) * 25, 14 + Math.floor(i / 5) * 25]
      x.fillStyle = '#7d5a18'
      x.beginPath(); x.arc(a + 1.5, b + 2, 8, 0, 7); x.fill()
      x.fillStyle = '#dcae52'
      x.beginPath(); x.arc(a, b, 6.5, 0, 7); x.fill()
    }
    x.strokeStyle = '#5f4512'
    x.lineWidth = 3
    x.strokeRect(0, 0, 128, 128)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = THREE.RepeatWrapping
    t.repeat.x = Math.round(length / 0.3)
    t.anisotropy = 8
    return t
  }, [length])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} {...props}>
      <planeGeometry args={[length, 0.3]} />
      <meshToonMaterial map={map} gradientMap={gradientMap} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.12} />
    </mesh>
  )
}
