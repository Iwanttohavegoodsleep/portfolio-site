// npm run check [-- --url http://localhost:5174 --name phase2a]
// Screenshots, console errors and real-GPU performance for the diorama.
// Needs a running dev server (the dev-only PerfProbe in App.jsx exposes window.__perf).
// Writes .eval/<name>-*.png and .eval/<name>-check.json. Exit code 1 if any limit fails.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`)
  return i > -1 ? process.argv[i + 1] : d
}
const URL = arg('url', 'http://localhost:5173')
const NAME = arg('name', 'check')
const OUT = '.eval'
mkdirSync(OUT, { recursive: true })

const LIMITS = { desktopFps: 50, slowPhoneFps: 30, drawCalls: 150, triangles: 100_000 }

// Use the Chromium already in ~/.cache/ms-playwright (newest) so nothing is downloaded.
function findChromium() {
  const root = join(homedir(), '.cache/ms-playwright')
  const dirs = existsSync(root) ? readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort() : []
  for (const d of dirs.reverse()) {
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = join(root, d, sub)
      if (existsSync(p)) return p
    }
  }
  return undefined // fall back to Playwright's own
}

const browser = await chromium.launch({
  executablePath: findChromium(),
  headless: true,
  // real GPU (the RTX 3050) instead of the SwiftShader software renderer
  args: ['--no-sandbox', '--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
})

const consoleProblems = []

async function openPage({ width, height, mobile }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: !!mobile,
    hasTouch: !!mobile,
  })
  const page = await ctx.newPage()
  const tag = mobile ? 'mobile' : 'desktop'
  page.on('console', (m) => {
    const type = m.type()
    const text = m.text()
    if (type === 'error' || (type === 'warning' && !/THREE\.Clock|GPU stall|GL Driver/.test(text)))
      consoleProblems.push(`[${tag} ${type}] ${text}`)
  })
  page.on('pageerror', (e) => consoleProblems.push(`[${tag} pageerror] ${e.message}`))
  await page.goto(URL + (URL.includes('?') ? '' : '/?nointro'), { // without the train intro
    waitUntil: 'load' })
  await page.waitForFunction(() => window.__perf && window.__perf.calls > 0, null, { timeout: 30_000 })
  await page.waitForTimeout(1500) // fonts, first bloom frames
  return { ctx, page }
}

// Count frames for `ms` while dragging the camera side to side; also sample draw calls/triangles.
async function measure(page, { width, height }, ms = 5000) {
  await page.evaluate(() => {
    window.__frames = []
    window.__peak = { calls: 0, triangles: 0 }
    const loop = (t) => {
      window.__frames.push(t)
      const p = window.__perf
      if (p) {
        window.__peak.calls = Math.max(window.__peak.calls, p.calls)
        window.__peak.triangles = Math.max(window.__peak.triangles, p.triangles)
      }
      if (!window.__stopMeasure) requestAnimationFrame(loop)
    }
    window.__stopMeasure = false
    requestAnimationFrame(loop)
  })
  const cx = width / 2
  const cy = height / 2.5
  const start = Date.now()
  let dir = 1
  while (Date.now() - start < ms) {
    await page.mouse.move(cx - dir * 150, cy)
    await page.mouse.down()
    for (let i = 0; i <= 20; i++) await page.mouse.move(cx - dir * 150 + dir * 15 * i, cy, { steps: 1 })
    await page.mouse.up()
    dir = -dir
  }
  return page.evaluate(() => {
    window.__stopMeasure = true
    const f = window.__frames
    const gaps = f.slice(1).map((t, i) => t - f[i]).sort((a, b) => a - b)
    const secs = (f[f.length - 1] - f[0]) / 1000
    const p95 = gaps[Math.floor(gaps.length * 0.95)] || 0
    return {
      fps: Math.round((f.length - 1) / secs),
      worstFrameMs: Math.round(p95),
      drawCalls: window.__peak.calls,
      triangles: window.__peak.triangles,
    }
  })
}

const results = {}

// 1. Desktop 1440x900: screenshot + performance
{
  const vp = { width: 1440, height: 900 }
  const { ctx, page } = await openPage(vp)
  await page.screenshot({ path: `${OUT}/${NAME}-desktop.png` })
  results.gpu = await page.evaluate(() => {
    const c = document.createElement('canvas').getContext('webgl2')
    const e = c && c.getExtension('WEBGL_debug_renderer_info')
    return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'
  })
  results.desktop = await measure(page, vp)
  await ctx.close()
}

// 2. Mobile 390x844 at full speed: screenshot only
{
  const vp = { width: 390, height: 844, mobile: true }
  const { ctx, page } = await openPage(vp)
  await page.screenshot({ path: `${OUT}/${NAME}-mobile.png` })
  await ctx.close()
}

// 3. "Slow phone": mobile size, 2x pixels, CPU slowed 4x (rough mid-range phone)
{
  const vp = { width: 390, height: 844, mobile: true }
  const { ctx, page } = await openPage(vp)
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.waitForTimeout(1000)
  results.slowPhone = await measure(page, vp)
  await ctx.close()
}

await browser.close()

const checks = [
  ['GPU is real (not SwiftShader)', !/swiftshader/i.test(results.gpu), results.gpu],
  ['Console clean', consoleProblems.length === 0, `${consoleProblems.length} problem(s)`],
  [`Desktop FPS >= ${LIMITS.desktopFps}`, results.desktop.fps >= LIMITS.desktopFps, `${results.desktop.fps} fps (p95 frame ${results.desktop.worstFrameMs} ms)`],
  [`Slow-phone FPS >= ${LIMITS.slowPhoneFps}`, results.slowPhone.fps >= LIMITS.slowPhoneFps, `${results.slowPhone.fps} fps (p95 frame ${results.slowPhone.worstFrameMs} ms)`],
  [`Draw calls <= ${LIMITS.drawCalls}`, results.desktop.drawCalls <= LIMITS.drawCalls, `${results.desktop.drawCalls}`],
  [`Triangles <= ${LIMITS.triangles}`, results.desktop.triangles <= LIMITS.triangles, `${results.desktop.triangles}`],
]

console.log(`\nnpm run check: ${URL}\n`)
for (const [label, ok, detail] of checks) console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(30)} ${detail}`)
if (consoleProblems.length) console.log('\nConsole:\n  ' + consoleProblems.join('\n  '))
console.log(`\nScreenshots: ${OUT}/${NAME}-desktop.png, ${OUT}/${NAME}-mobile.png`)

const allOk = checks.every((c) => c[1])
writeFileSync(`${OUT}/${NAME}-check.json`, JSON.stringify({ url: URL, ok: allOk, ...results, consoleProblems }, null, 2))
console.log(allOk ? '\nRESULT: PASS' : '\nRESULT: FAIL')
process.exit(allOk ? 0 : 1)
