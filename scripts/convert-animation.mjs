// convert-animation.mjs: turn a Mixamo .fbx into this site's own .anim file, so the
// original Mixamo file never has to be in the public repo.
//
// It runs the same retargeting as before (src/lib/loadMixamoAnimation.js) on the
// girl's own skeleton in the running dev site and stores the resulting keyframes
// as they are (32-bit floats, no rounding). Layout: see src/lib/loadAnimation.js.
//
// Usage (dev server running): node scripts/convert-animation.mjs in.fbx public/animations/out.anim [site url]
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'

const [input, output, site = 'http://localhost:5173'] = process.argv.slice(2)
if (!input || !output) throw new Error('usage: convert-animation.mjs in.fbx out.anim [site url]')

const root = join(homedir(), '.cache/ms-playwright')
const executablePath = (existsSync(root) ? readdirSync(root) : [])
  .filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()
  .map((d) => join(root, d, 'chrome-linux64/chrome')).find(existsSync)
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--use-angle=gl', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage()
  await page.goto(site)
  await page.waitForFunction(() => window.__vrm, null, { timeout: 30000 })
  const clip = await page.evaluate(async (b64) => {
    const { loadMixamoAnimation } = await import('/src/lib/loadMixamoAnimation.js')
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    const url = URL.createObjectURL(new Blob([bytes]))
    const c = await loadMixamoAnimation(url, window.__vrm)
    return {
      duration: c.duration,
      tracks: c.tracks.map((t) => ({ name: t.name, times: Array.from(t.times), values: Array.from(t.values) })),
    }
  }, readFileSync(input).toString('base64'))

  const floats = []
  const header = { duration: clip.duration, tracks: [] }
  for (const t of clip.tracks) {
    header.tracks.push([t.name, t.times.length, t.values.length])
    floats.push(...t.times, ...t.values)
  }
  let json = JSON.stringify(header)
  json = json.padEnd(Math.ceil(json.length / 4) * 4) // keep the floats 4-byte aligned
  const size = Buffer.alloc(4)
  size.writeUInt32LE(json.length)
  writeFileSync(output, Buffer.concat([size, Buffer.from(json, 'latin1'), Buffer.from(new Float32Array(floats).buffer)]))
  console.log(`${output}: ${clip.tracks.length} tracks, ${clip.duration.toFixed(2)} s`)
} finally {
  await browser.close()
}
