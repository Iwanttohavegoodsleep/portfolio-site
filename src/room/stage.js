// Puts the room, the girl, the camera and the glitch together. The page only tells it where the scroll is.
import * as THREE from 'three'
import { loadGirl } from './girl.js'
import { PACE, Motion, loadMocap } from './motion.js'
import { makeActs } from './acts.js'
import { buildBedroom, cover, MONO, HEAD_FONT } from './bedroom.js'

const V = THREE.Vector3
const base = import.meta.env.BASE_URL

// Where the camera is in each part: [position, look at, lens, slide while scrolling]. `shift` moves the picture on
// the page (part of the width, part of the height), so there is room for the text.
const VIEWS = {
  opening: { wide: [[-0.02, 1.0, 2.35], [0.1, 0.76, -0.4], 37, [0.09, 0]], tall: [[0.36, 0.92, 2.35], [0.5, 0.62, -0.2], 34, [0, -0.13]] },
  about: { wide: [[0.02, 1.35, 1.92], [0.08, 1.23, 0.4], 34], tall: [[0.28, 1.35, 3.75], [0.35, 1.25, 0.5], 32, [0, 0.25]] },
  skills: { wide: [[0, 0, 0], [0, 0, 0], 44, [0.19, 0.03]], tall: [[0, 0, 0], [0, 0, 0], 44, [0, 0.13]] },
  projects: { wide: [[1.15, 1.1, 1.3], [-2, 0.88, 1.03], 36, [0.188, 0], 1.85], low: [[1.15, 1.1, 1.3], [-2, 0.8, 1.03], 36, [0.205, 0], 1.95], tablet: [[2.1, 1.2, 1.12], [-2, 0.85, 1.03], 48, [0.06, 0.14]], tall: [[2.1, 1.2, 1.12], [-2, 0.85, 1.03], 57, [0, 0.22]] },
  certificates: { wide: [[0.5, 1.47, -0.02], [-2.1, 1.47, -0.02], 38, [0, 0], 1.95], tall: [[1.95, 1.4, 0.09], [-2.1, 1.36, 0.09], 68, [0, 0.15]] },
  github: { wide: [[-0.3, 1.24, 0.62], [2.05, 1.19, -0.6], 46, [0.05, 0]], tall: [[-0.95, 1.25, 0.2], [2.05, 1.3, -0.17], 54, [0, 0.12]] },
  contact: { wide: [[-0.1, 1.35, 1.5], [-0.16, 1.27, 0.4], 34], tall: [[0.02, 1.36, 1.95], [0.05, 1.31, 0.4], 32, [0, 0.13]] },
}
// how far the camera slides from the top to the bottom of a part
const SLIDE = {
  opening: [0.1, -0.04, -0.3], about: [0.1, 0, -0.12], skills: [0, 0, 0],
  projects: [-0.2, 0, -0.06], certificates: [-0.12, 0, -0.06], github: [0.16, 0.02, -0.12], contact: [0.06, 0, -0.22],
}

const GLITCH = {
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    uniform sampler2D map; uniform float amount, time, off, lines, drift; varying vec2 vUv;
    float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      float beam = 0.;
      if (off > 0.) { // old TV switching off: squash to a line, then to a dot
        float a = smoothstep(0., .55, off), b = smoothstep(.55, .95, off);
        uv.y = (uv.y - .5) / max(1. - a * .994, .006) + .5;
        uv.x = (uv.x - .5) / max(1. - b, .004) + .5;
        beam = a * 1.6;
        if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1. || off > .985) { gl_FragColor = vec4(.012, .009, .02, 1.); return; }
      }
      float tick = floor(time * 22.);
      float n = 6. + floor(h(tick) * 22.);
      float row = floor(uv.y * n + h(tick + 3.) * 2.);
      float hit = step(1. - amount * .75, h(row * 1.7 + tick));
      uv.x += hit * (h(row + tick * 2.) - .5) * .42 * amount;
      uv.x += sin(uv.y * 90. + time * 40.) * .0016 * amount + drift * (h(floor(vUv.y * 240.) + tick) - .5) * .004;
      float s = .024 * amount * (.4 + h(tick + 9.));
      vec3 c = vec3(texture2D(map, uv + vec2(s, 0.)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(s, 0.)).b);
      if (amount > .05) {
        vec2 cell = vec2(floor(vUv.x * 9. + h(row) * 4.), floor(vUv.y * 46.));
        float bar = step(1. - amount * .055, h(cell.x * 3.1 + cell.y * 7.7 + tick));
        c = mix(c, h(cell.y + tick) > .5 ? vec3(.36, .1, 1.) : vec3(.88, .82, 1.), bar);
      }
      c = pow(max(c, 0.), vec3(1.1)) * 1.16; // the dark goes darker, what glows stays
      c += (h(dot(floor(gl_FragCoord.xy / 1.5), vec2(12.9, 78.2)) * .01 + tick) - .5) * .0045; // grain
      c *= 1. - .14 * step(.66, fract(gl_FragCoord.y / lines));
      vec2 q = vUv - .5; c *= 1. - dot(q, q) * .7;
      gl_FragColor = vec4(c + beam * vec3(.75, .62, 1.), 1.);
      #include <colorspace_fragment>
    }`,
}

export async function createStage(canvas, content, events) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const touch = matchMedia('(pointer: coarse)').matches
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.setClearColor('#0c0912')
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 20)

  const image = (src) => new THREE.ImageLoader().loadAsync(`${base}${src}`).catch(() => null)
  const parts = { girl: 0, rest: 0 }
  const tell = () => events.progress?.(parts.girl * 0.75 + parts.rest * 0.25)
  const [girl, mocap, ...photos] = await Promise.all([
    loadGirl(base, (p) => { parts.girl = p; tell() }),
    loadMocap(base).then((m) => { parts.rest = 0.6; tell(); return m }),
    ...content.room.photos.map(image), image(content.room.sleepyPhoto),
    document.fonts.load(`40px ${HEAD_FONT}`), document.fonts.load(`40px ${MONO}`), document.fonts.load(`bold 40px ${MONO}`),
  ])
  parts.rest = 1
  tell()
  const faces = photos.slice(0, content.room.photos.length).filter(Boolean)
  const bedroom = buildBedroom({
    skills: content.skills, certificates: content.certifications, projects: content.room.projects, days: content.days,
    posters: content.room.posters, sleepy: photos[content.room.photos.length], terminal: content.room.terminal, facts: content.room.facts,
  })
  scene.add(bedroom.room, girl.root)
  const prints = (from, to) => content.room.projects.forEach((p, i) => p.shots.slice(from, to).forEach(([src], j) => image(src).then((im) => bedroom.print(i, from + j, im))))
  prints(0, 1) // not waited for
  let printed = false
  content.certifications.forEach((c, i) => c.photo && image(c.photo).then((im) => bedroom.film(i, im)))
  scene.add(new THREE.AmbientLight('#d6d0ea', 0.62))
  const key = new THREE.DirectionalLight('#f4ecff', 1.25)
  scene.add(key, key.target)

  // the tablet she holds, with his photos open. Same size as a print, so her grip (GRIP in motion.js) fits it
  const print = document.createElement('canvas')
  print.width = 520
  print.height = 660
  const ink = print.getContext('2d')
  const printMap = new THREE.CanvasTexture(print)
  printMap.colorSpace = THREE.SRGBColorSpace
  printMap.anisotropy = 8
  const outline = new THREE.Shape()
  const [hw, hh, rr] = [0.1015, 0.129, 0.013]
  outline.moveTo(-hw + rr, -hh)
  outline.absarc(hw - rr, -hh + rr, rr, -Math.PI / 2, 0)
  outline.absarc(hw - rr, hh - rr, rr, 0, Math.PI / 2)
  outline.absarc(-hw + rr, hh - rr, rr, Math.PI / 2, Math.PI)
  outline.absarc(-hw + rr, -hh + rr, rr, Math.PI, Math.PI * 1.5)
  const slab = new THREE.ExtrudeGeometry(outline, { depth: 0.006, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 1, curveSegments: 6 })
  slab.translate(0, 0, -0.0055) // the front stays where the front of a print would be
  const photo = new THREE.Mesh(slab, [new THREE.MeshBasicMaterial({ color: '#0d0a14' }), new THREE.MeshBasicMaterial({ color: '#8672b8' })])
  const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(0.189, 0.24), new THREE.MeshBasicMaterial({ map: printMap, color: '#e9e0fa' }))
  glassPane.position.z = 0.0021
  glassPane.frustumCulled = false
  photo.add(glassPane)
  photo.matrixAutoUpdate = false
  photo.frustumCulled = false
  girl.root.add(photo)
  const shown = { now: 0, at: -9, dirty: true }
  const drawPhoto = (t) => {
    const g = calm ? 0 : Math.max(0, 1 - Math.abs(t - shown.at - 0.2) / 0.24)
    if (!shown.dirty && g <= 0) return
    shown.dirty = g > 0 || t - shown.at < 0.5
    ink.fillStyle = '#120d1c'
    ink.fillRect(0, 0, 520, 660)
    if (!faces.length) return
    const n = t - shown.at < 0.2 ? shown.before ?? shown.now : shown.now
    cover(ink, faces[n % faces.length], 0, 0, 520, 660)
    for (let i = 0; g > 0.05 && i < 9; i++) {
      const y = Math.random() * 640
      ink.save()
      ink.beginPath()
      ink.rect(0, y, 520, 14 + Math.random() * 60)
      ink.clip()
      cover(ink, faces[Math.floor(Math.random() * faces.length)], (Math.random() - 0.5) * 210 * g, 0, 520, 660)
      if (Math.random() < 0.35) {
        ink.fillStyle = 'rgba(150,80,255,.45)'
        ink.fillRect(0, 0, 520, 660)
      }
      ink.restore()
    }
    // her photo app: the album is called "nobody", every picture has a heart
    const top = ink.createLinearGradient(0, 0, 0, 130)
    top.addColorStop(0, 'rgba(13,8,24,.85)')
    top.addColorStop(1, 'rgba(13,8,24,0)')
    ink.fillStyle = top
    ink.fillRect(0, 0, 520, 130)
    ink.fillStyle = '#fff'
    ink.font = `42px ${HEAD_FONT}`
    ink.fillText(content.room.album, 26, 62)
    ink.fillStyle = '#ff6fb0'
    ink.beginPath()
    ink.moveTo(464, 72)
    ink.bezierCurveTo(412, 40, 436, 8, 464, 32)
    ink.bezierCurveTo(492, 8, 516, 40, 464, 72)
    ink.fill()
    printMap.needsUpdate = true
  }
  const glow = bedroom.lamps[4] // borrowed from the certificates wall, which About never shows
  const glowHome = glow.position.clone()
  const tvLight = bedroom.lamps[3]
  const tvLightHome = tvLight.position.clone()
  const holdPhoto = () => {
    photo.matrix.copy(girl.root.matrixWorld).invert().multiply(motion.card)
    photo.updateMatrixWorld(true)
    // the screen lights her up a little
    glow.position.set(0, 0.1, 0.24).applyMatrix4(motion.card)
    glow.intensity = 0.16
  }

  const acts = makeActs(girl.poses, content.room)
  const motion = new Motion(girl, mocap)
  motion.onBeat = (b) => {
    if (b.photo !== undefined && b.photo !== shown.now) Object.assign(shown, { before: shown.now, now: b.photo, at: clock, dirty: true })
    if (b.say) events.say?.(b.say)
  }

  // picture -> glitch -> screen
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: touch ? 2 : 4 })
  const glitch = new THREE.ShaderMaterial({
    ...GLITCH, depthTest: false, depthWrite: false,
    uniforms: { map: { value: target.texture }, amount: { value: 0 }, time: { value: 0 }, off: { value: 0 }, lines: { value: 3 }, drift: { value: 0 } },
  })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glitch)
  screen.frustumCulled = false
  const screenScene = new THREE.Scene().add(screen)
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

  // sharpness drops by itself on slow devices
  const sharp = Math.min(devicePixelRatio || 1, 2)
  const steps = [sharp, 1.5, 1.2, 1, 0.8, 0.65].filter((s, i) => !i || s < sharp)
  let step = touch && sharp > 1.5 ? 1 : 0
  let size = [1, 1]
  let seen = 1 // the height that is always visible: phones hide part of the canvas behind the address bar
  const resize = () => {
    const w = canvas.clientWidth || innerWidth
    const h = canvas.clientHeight || innerHeight
    size = [w, h]
    seen = Math.min(h, document.querySelector('.view')?.clientHeight || h)
    renderer.setPixelRatio(steps[step])
    renderer.setSize(w, h, false)
    target.setSize(Math.round(w * steps[step]), Math.round(h * steps[step]))
    glitch.uniforms.lines.value = 3 * steps[step]
    bedroom.arrange(w / seen < 0.85)
  }
  new ResizeObserver(resize).observe(canvas)
  resize()

  const state = { part: null, next: null, cutAt: -9, progress: 0, edge: 0, off: 0, skill: null, day: null, channel: 0, shot: 0, leaving: null, gone: false }
  const pointer = new THREE.Vector2()
  const pointerSlow = new THREE.Vector2()
  let clock = 0
  let partClock = 0
  const cam = { p: new V(), l: new V() }

  let caught = false // has the visitor seen her with the photo yet
  // she switches the screen off: contact goes on, no cut
  const PRESS = 1.95 * PACE
  const leave = () => {
    state.leaving = clock
    const from = girl.rigs.body.bones.rightUpperArm.getWorldPosition(new V())
    const to = camera.position.clone().add(new V(0.05, -0.05, 0))
    motion.play(acts.leave.beats)
    motion.reachAt = from.add(to.sub(from).setLength(0.47))
  }
  const enter = (to) => {
    const part = to === 'leave' ? 'contact' : to
    state.part = part
    state.leaving = null
    state.off = 0
    if (state.gone) events.off?.(state.gone = false)
    bedroom.show(part)
    if (part === 'projects' && !printed) prints(1, printed = 9)
    partClock = 0
    focus.ready = false
    closer = 0
    motion.start(part === 'certificates' && size[0] / seen < 0.85 ? { ...acts[part], at: [-1.6, -0.76] } : acts[part])
    photo.visible = !!acts[part].photo
    glow.position.copy(glowHome)
    glow.intensity = glow.userData.full
    // the TV lights the corner; borrowed from the bed, which Projects never shows
    if (part === 'projects') tvLight.position.set(-1.2, 0.95, 1.42)
    else tvLight.position.copy(tvLightHome)
    Object.assign(shown, { now: 0, before: 0, at: -9, dirty: true })
    events.part?.(part)
    if (part !== 'opening') bedroom.power(99)
    if (part === 'opening') caught = false
    if (part === 'about') caught = true
    bedroom.tv.material.color.setScalar(part === 'projects' ? 1 : 0.012) // off, so it doesn't shine behind the certificates
    bedroom.secret.forEach((p) => { p.visible = caught || part === 'contact' })
    if (part !== 'github') bedroom.commits(99, false)
    if (to === 'leave') leave()
  }

  // Skills: all screens at once; the camera moves in on the one that was clicked
  const focus = { p: new V(), l: new V(), ready: false }
  const focusSkill = (dt, tall) => {
    const c = state.skill === null ? new V(...(tall ? [0.04, 1.12, -1.2] : [0.12, 1.1, -1.2])) : bedroom.screens[state.skill].position
    const [x, y, z] = state.skill === null ? (tall ? [0.12, 0.28, 3.25] : [0.18, 0.24, 2.4]) : tall ? [0, 0.02, 1.85] : [0.12, 0.05, 1.5]
    const p = new V(c.x * 0.8 + x, c.y + y, c.z + z)
    const k = calm || !focus.ready ? 1 : 1 - Math.exp(-dt * 4.2)
    focus.p.lerp(p, k)
    focus.l.lerp(c, k)
    focus.ready = true
  }

  // Projects: a click brings the visitor right in front of the TV
  let closer = 0
  const front = { p: new V(), l: new V(), space: { top: 70, bottom: 150 } }
  const goCloser = (dt, w, h, shift) => {
    closer = calm ? +!!state.near : THREE.MathUtils.damp(closer, +!!state.near, 5, dt)
    if (closer < 0.001) return shift
    if (state.near) front.space = state.near
    const { top, bottom } = front.space
    const beside = w / h > 1.5 // wide pages: she sits next to it (.near .set in room.css moves the same). A long lens keeps her whole
    const fov = w < h ? 46 : beside ? 20 : 36
    const perMetre = Math.min((h - top - bottom) / (beside && h > 480 ? 0.82 : 0.76), w / (beside ? 2 : 0.98)) // the glass and a bit of its frame fill the free space
    front.l.copy(bedroom.tv.position)
    front.p.copy(front.l).x += h / perMetre / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2))
    camera.position.lerp(front.p, closer)
    cam.l.lerp(front.l, closer)
    camera.fov = THREE.MathUtils.lerp(camera.fov, fov, closer)
    const aside = beside ? -0.14 : 0
    return [THREE.MathUtils.lerp(shift[0], aside, closer), THREE.MathUtils.lerp(shift[1], (bottom - top) / 2 / h, closer)]
  }

  const frameCamera = (dt) => {
    const [w, full] = size
    const h = seen // framed for the visible part; the rest is extra picture below it
    const tall = w / h < 0.85
    const views = VIEWS[state.part]
    const view = tall ? (w >= 600 && views.tablet) || views.tall : (h < 480 && views.low) || views.wide // low: a phone held sideways
    const [p, l, fov, still = [0, 0], room = 1.45] = view // room: how wide the page must be before the lens has to widen
    const s = SLIDE[state.part]
    const u = state.progress - 0.5
    pointerSlow.lerp(pointer, 1 - Math.exp(-dt * 3))
    const sway = calm ? 0 : 1
    cam.p.set(p[0] + s[0] * u + (pointerSlow.x * 0.045 + Math.sin(clock * 0.31) * 0.008) * sway,
      p[1] + s[1] * u + (pointerSlow.y * 0.025 + Math.sin(clock * 0.43 + 1) * 0.006) * sway, p[2] + s[2] * u)
    if (state.leaving !== null && !calm) cam.p.z -= 0.16 * THREE.MathUtils.smoothstep(clock - state.leaving, 1.2 * PACE, PRESS)
    camera.position.copy(cam.p)
    camera.fov = tall ? fov : fov * (w / h < room ? room / (w / h) : 1)
    camera.aspect = w / h
    cam.l.set(...l)
    if (state.part === 'skills') {
      focusSkill(dt, tall)
      camera.position.copy(focus.p).add(cam.p.sub(cam.l.set(...p)))
      cam.l.copy(focus.l)
    }
    const shift = state.part === 'projects' ? goCloser(dt, w, h, still) : still
    camera.lookAt(cam.l)
    if (shift[0] || shift[1] || full !== h) camera.setViewOffset(w, h, -shift[0] * w, shift[1] * h, w, full)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    key.position.copy(camera.position).y += 1
    girl.rigs.body.bones.head.getWorldPosition(key.target.position)
    key.target.updateMatrixWorld()
  }

  const ray = new THREE.Raycaster()
  const pick = (x, y) => {
    const list = state.leaving !== null ? [] : state.part === 'projects' ? [bedroom.tv] : state.part === 'certificates' ? bedroom.papers : state.part === 'skills' ? bedroom.screens : state.part === 'github' ? [bedroom.commitWall] : []
    if (!list.length) return null
    ray.setFromCamera(new THREE.Vector2(x, y), camera)
    return ray.intersectObjects(list, false)[0] ?? null
  }
  let hovered = null
  const hoverPaper = (i) => { hovered = i }

  const tick = (dt) => {
    clock += dt
    partClock += dt
    const since = clock - state.cutAt
    if (state.next && since > (calm ? 0 : 0.13)) {
      enter(state.next)
      state.next = null
    }
    if (!state.part) return
    if (state.leaving !== null) { // the picture collapses when her finger reaches the glass
      const t = clock - state.leaving
      state.off = calm ? +(t > 0.4) : THREE.MathUtils.clamp((t - PRESS) / 0.75, 0, 1)
      if (state.off > 0.98 && !state.gone) events.off?.(state.gone = true)
    }
    const pressed = state.leaving === null || calm ? 0 : Math.max(0, 1 - Math.abs(clock - state.leaving - PRESS) / 0.16)
    const burst = calm ? 0 : Math.max(0, 1 - Math.abs(since - 0.15) / 0.3)
    motion.update(dt, pointer, calm)
    if (photo.visible) {
      holdPhoto()
      drawPhoto(clock)
    }
    if (state.part === 'opening' && partClock < 4) bedroom.power(calm ? 99 : partClock)
    if (state.part === 'github') bedroom.commits(calm ? 99 : partClock, !calm, state.day)
    // things you can click light up one after another, until you touch one
    const many = state.part === 'skills' ? 5 : bedroom.papers.length
    const wink = calm || hovered !== null || partClock < 1.2 || (partClock * 0.9) % 1 > 0.6 ? null : Math.floor(partClock * 0.9) % many
    if (state.part === 'skills') bedroom.screens.forEach((s, i) => {
      const k = i > 4 ? 0.5 : i === state.skill ? 1.25 : state.skill !== null ? 0.2 : hovered === i || i === wink ? 1.3 : 0.88
      s.material.color.lerp(new THREE.Color(k, k, k), Math.min(1, dt * 8))
    })
    else if (state.part !== 'opening') bedroom.screens.forEach((s) => s.material.color.setScalar(state.part === 'github' ? 0.003 : 1)) // dark behind the GitHub text
    if (state.part === 'projects') {
      bedroom.play(state.channel, state.shot, clock, calm, !!state.near)
    }
    if (!calm) bedroom.live(clock)
    bedroom.papers.forEach((p, i) => {
      p.userData.lift += ((state.part === 'certificates' && (hovered ?? wink) === i ? 1 : 0) - p.userData.lift) * Math.min(1, dt * 10)
      p.position.x = p.userData.home.x + p.userData.lift * 0.03
      p.scale.setScalar(p.userData.fit * (1 + p.userData.lift * 0.05))
      p.material.color.setScalar(1 + p.userData.lift * 0.4)
    })
    frameCamera(dt)
    const u = glitch.uniforms
    u.amount.value = Math.min(1, burst ** 0.7 + pressed * 0.5 + (calm ? 0 : state.edge * 0.16))
    u.time.value = clock % 60
    u.off.value = state.off
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    if (import.meta.env.DEV) stats.calls = renderer.info.render.calls, stats.triangles = renderer.info.render.triangles
    renderer.setRenderTarget(null)
    renderer.render(screenScene, flat)
  }
  const stats = {}

  let last = 0
  let slow = 0
  let frames = 0
  let raf = 0
  let paused = false
  let dark = false
  const loop = (now) => {
    raf = requestAnimationFrame(loop)
    const real = (now - last) / 1000
    last = now
    if (paused || document.hidden || (state.off >= 0.999 && dark && !state.next)) return
    dark = state.off >= 0.999 // draw the switched-off screen once, then rest
    tick(Math.min(real, 0.05))
    // watch the real frame time and lower the sharpness when it stays bad
    // (browsers slow a window down on purpose while you work in another one, that says nothing about the device)
    if (real < 0.25 && document.hasFocus() && ++frames > 60) {
      slow = slow * 0.96 + (real > 0.0245 ? 1 : 0) * 0.04
      if (slow > 0.6 && step < steps.length - 1) {
        step += 1
        slow = 0
        frames = 0
        resize()
      }
    }
  }

  enter('opening')
  tick(0.001)
  await renderer.compileAsync(scene, camera)
  bedroom.textures().forEach((t) => renderer.initTexture(t)) // so the first visit to a part doesn't stutter
  if (!import.meta.env.DEV || !new URLSearchParams(location.search).has('still')) raf = requestAnimationFrame((t) => { last = t; loop(t) })

  const api = {
    calm,
    go(part) {
      const heading = state.next ?? (state.leaving !== null ? 'leave' : state.part)
      if (part === heading) return
      if (part === 'leave' && state.part === 'contact' && !state.next) return leave()
      state.next = part
      if (clock - state.cutAt > 0.3) state.cutAt = clock
    },
    replay() { enter('opening') },
    scroll(progress, edge) { Object.assign(state, { progress, edge }) },
    // where her head is on the page: middle, top and half its width
    head() {
      const p = girl.rigs.body.bones.head.getWorldPosition(new V())
      const side = p.clone().add(new V(0.16, 0, 0).applyQuaternion(camera.quaternion)).project(camera)
      const top = p.clone().add(new V(0, 0.27, 0)).project(camera)
      const mid = p.clone().add(new V(0, 0.09, 0)).project(camera)
      return { x: ((mid.x + 1) / 2) * size[0], y: ((1 - mid.y) / 2) * size[1], top: ((1 - top.y) / 2) * size[1], r: Math.abs(side.x - mid.x) / 2 * size[0] }
    },
    point(x, y) { pointer.set(x, y) },
    skill(i) { state.skill = i },
    day(i) { state.day = i },
    tv(channel, shot, near) { Object.assign(state, { channel, shot, near }) }, // near: null, or the space the page needs above and below the TV
    // the visitor changed the channel: she looks at the TV, then at the visitor
    react() {
      if (state.part === 'projects' && !state.next) motion.play(acts.projects.channel, acts.projects.idle)
    },
    // takes a certificate off the wall (or puts it back) and says where on the page it was
    take(i, away) {
      const p = bedroom.papers[i]
      const [a, b] = p.userData.size
      p.visible = !away
      if (state.part) tick(0.0001)
      const c = [[-a, b], [a, b], [-a, -b], [a, -b]].map(([x, y]) => p.localToWorld(new V(x, y, 0)).project(camera))
      const xs = c.map((v) => ((v.x + 1) / 2) * size[0])
      const ys = c.map((v) => ((1 - v.y) / 2) * size[1])
      return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, width: Math.max(...xs) - Math.min(...xs), turn: p.rotation.z }
    },
    hoverPaper,
    pick(x, y) {
      const hit = pick(x, y)
      if (!hit) return null
      return state.part === 'github' ? { day: hit.instanceId } : { tv: hit.object === bedroom.tv, certificate: hit.object.userData.certificate, skill: hit.object.userData.skill }
    },
    // what her speech shouldn't cover, as boxes on the page
    keepClear() {
      const things = { skills: bedroom.screens, projects: [bedroom.tv], certificates: bedroom.papers, github: bedroom.signs, about: [glassPane] }[state.part] ?? []
      return things.map((o) => {
        o.geometry.boundingBox ?? o.geometry.computeBoundingBox()
        const { min, max } = o.geometry.boundingBox
        const c = [[min.x, min.y], [max.x, min.y], [min.x, max.y], [max.x, max.y]].map(([x, y]) => o.localToWorld(new V(x, y, 0)).project(camera))
        const xs = c.map((v) => ((v.x + 1) / 2) * size[0])
        const ys = c.map((v) => ((1 - v.y) / 2) * size[1])
        return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
      })
    },
    pause(p) { paused = p },
    dispose() {
      cancelAnimationFrame(raf)
      renderer.dispose()
    },
  }
  if (import.meta.env.DEV) window.__room = { clear: () => api.keepClear(), papers: bedroom.papers, secret: bedroom.secret, tick, enter, motion, state, stats, girl, camera, step: () => steps[step] }
  return api
}
