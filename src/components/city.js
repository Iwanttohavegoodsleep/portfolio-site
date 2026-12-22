// The year as a small 3D city: one building per day, seven rows deep (Sunday at the back), one column per week.
import * as THREE from 'three'
const hash = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
const VERT = `attribute float aLit; attribute float aSeed; attribute float aDay; attribute vec3 aSize;
uniform float uDay, uMirror; varying vec3 vP, vN, vS; varying float vLit, vSeed, vId, vFog;
void main(){ vP = position; vN = normal; vS = aSize; vSeed = aSeed; vId = aDay;
  float up = clamp((uDay - aDay) / 9.0, 0.0, 1.0); up = 1.0 - pow(1.0 - up, 3.0); vLit = aLit * smoothstep(.5, 1.0, up);
  vec4 w = instanceMatrix * vec4(position, 1.0);
  float full = aLit > 0.0 ? mix(.55 / aSize.y, 1.0, up) : 1.0; w.y *= min(full, 1.0); if (uMirror > .5) w.y = -w.y;
  vFog = clamp(-w.z / 9.0 + .5, 0.0, 1.0); gl_Position = projectionMatrix * viewMatrix * w; }`
const FRAG = `uniform float uHover, uMirror; varying vec3 vP, vN, vS; varying float vLit, vSeed, vId, vFog;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + vSeed * 91.7) * 43758.5453); }
void main(){ vec3 col; bool top = vN.y > .5; float y = (vP.y + .5) * vS.y;
  vec3 wall = vLit > 0.0 ? vec3(.085,.11,.23) : vec3(.05,.068,.15);
  if (top) { vec2 e = abs(vP.xz) * 2.0; col = mix(vec3(.16,.21,.40), vec3(.32,.41,.68), step(.8, max(e.x, e.y))); if (vLit > 0.0) col += vec3(.1,.07,.02); }
  else { float u = (abs(vN.x) > .5 ? vP.z * vS.z : vP.x * vS.x) + .39; col = wall * (abs(vN.x) > .5 ? 1.5 : 1.0);
    vec2 cell = vec2(u / .26, y / .34); vec2 f = fract(cell); vec2 id = floor(cell) + (abs(vN.x) > .5 ? 17.0 : 0.0);
    float win = step(.2, f.x) * step(f.x, .8) * step(.25, f.y) * step(f.y, .8) * step(.12, y) * step(y, vS.y - .1);
    float on = step(h(id), .45 + vLit * .13) * step(.01, vLit);
    vec3 warm = mix(vec3(.95,.60,.22), vec3(1.0,.88,.62), h(id + 3.0) * .5 + vLit * .12);
    col = mix(col, mix(vec3(.075,.10,.21), warm * min(vLit + .4, 1.0), on), win); if (vLit > 0.0) col += vec3(.16,.09,.02) * exp(-y * 1.1); }
  if (abs(uHover - vId) < .5) col = col * 1.35 + vec3(.13,.14,.2);
  col = mix(col, vec3(.13,.18,.36), vFog * .42);
  if (uMirror > .5) col = mix(vec3(.039,.055,.122), col * .6, exp(-y * .42));
  gl_FragColor = vec4(col, 1.0);
}`
const glowTex = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, s]) => r.addColorStop(o, s)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) }

const moonTex = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f1f3fa'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d9e0f1'; for (const [x, y, a, b] of [[92, 84, 34, 26], [132, 66, 20, 14], [80, 132, 22, 28], [168, 150, 30, 20], [140, 188, 18, 11], [186, 100, 13, 17]]) { g.beginPath(); g.ellipse(x, y, a, b, 0.4, 0, 7); g.fill() } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }

// words: { contribution, contributions, quietDay }. Returns { replay, dispose }.
export function mountCity(box, all, { small, onCount, words }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, days = small ? all.slice(-26 * 7) : all, n = days.length, weeks = Math.ceil(n / 7)
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); box.prepend(R.domElement)
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(small ? 34 : 21, 1, 1, 300)
  const geo = new THREE.BoxGeometry(1, 1, 1), lit = new Float32Array(n), seed = new Float32Array(n), id = new Float32Array(n), size = new Float32Array(n * 3), M = new THREE.Matrix4()
  const uni = { uDay: { value: still ? 999 : -5 }, uHover: { value: -1 }, uMirror: { value: 0 } }, mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uni })
  const mir = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...uni, uMirror: { value: 1 } }, side: THREE.BackSide })
  const mesh = new THREE.InstancedMesh(geo, mat, n), mesh2 = new THREE.InstancedMesh(geo, mir, n), pos = [], glow = []
  const warm = glowTex([[0, 'rgba(255,190,95,.75)'], [0.3, 'rgba(255,170,80,.24)'], [1, 'rgba(255,160,70,0)']])
  days.forEach(([, c, l], i) => {
    const x = Math.floor(i / 7) - (weeks - 1) / 2, z = ((i % 7) - 3) * 1.25, hgt = c ? 1.7 + Math.sqrt(c) * 0.95 : 0.45 + hash(i) * 0.75, w = c ? 0.8 : 0.62 + hash(i + 500) * 0.18
    M.makeScale(w, hgt, w); M.setPosition(x, hgt / 2, z); mesh.setMatrixAt(i, M); mesh2.setMatrixAt(i, M); lit[i] = l; seed[i] = hash(i + 90); id[i] = i; size.set([w, hgt, w], i * 3); pos.push([x, hgt, z])
    if (c) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: warm, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); s.position.set(x, hgt * 0.5, z + 0.5); s.scale.set(3.4 + l * 0.5, hgt * 1.5 + 2, 1); s.userData = { i, o: 0.2 + l * 0.09 }; scene.add(s); glow.push(s) }
  })
  geo.setAttribute('aLit', new THREE.InstancedBufferAttribute(lit, 1)); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1)); geo.setAttribute('aDay', new THREE.InstancedBufferAttribute(id, 1)); geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 3))
  mesh2.frustumCulled = mesh.frustumCulled = false; scene.add(mesh2, mesh)
  // ---- life around the city: roofs, rooftop masts, hills, viaduct and train, lamps, trees, boat, water, clouds ----
  const flat = (color, shade = 0.55) => new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color).convertLinearToSRGB() }, s: { value: shade } }, vertexShader: 'varying vec3 n; varying float z; void main(){ n = normal; vec4 w = modelMatrix * (\n#ifdef USE_INSTANCING\ninstanceMatrix *\n#endif\nvec4(position, 1.0)); z = w.z; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform vec3 c; uniform float s; varying vec3 n; varying float z; void main(){ float l = dot(normalize(n), normalize(vec3(-.45, .75, .3))) > .52 ? 1.0 : s; gl_FragColor = vec4(mix(c * l, vec3(.13,.18,.36), clamp(-z / 9.0 + .5, 0.0, 1.0) * .4), 1.0); }' })
  const many = (g, m, list) => { const I = new THREE.InstancedMesh(g, m, list.length); list.forEach(([x, y, z, sx, sy, sz], i) => { M.makeScale(sx, sy, sz); M.setPosition(x, y, z); I.setMatrixAt(i, M) }); I.frustumCulled = false; scene.add(I); return I }
  const roofG = new THREE.CylinderGeometry(0.16, 0.74, 1, 4, 1).toNonIndexed(); roofG.rotateY(Math.PI / 4); roofG.computeVertexNormals()
  const quiet = days.map((d, i) => [d, i]).filter(([d]) => !d[1]).map(([, i]) => i), busy = days.map((d, i) => i).filter((i) => days[i][1])
  many(roofG, flat('#5a71ad', 0.5), quiet.filter((i) => hash(i + 3) < 0.55).map((i) => { const w = size[i * 3], h = 0.3 + hash(i + 8) * 0.22; return [pos[i][0], pos[i][1] + h / 2, pos[i][2], w * 1.1, h, w * 1.1] }))
  many(roofG, flat('#3f6f7c', 0.5), quiet.filter((i) => hash(i + 3) >= 0.55 && hash(i + 3) < 0.85).map((i) => { const w = size[i * 3], h = 0.3 + hash(i + 8) * 0.22; return [pos[i][0], pos[i][1] + h / 2, pos[i][2], w * 1.1, h, w * 1.1] }))
  const tops = many(geo2(), flat('#43558c'), busy.flatMap((i) => [[pos[i][0], pos[i][1] + 0.14, pos[i][2], 0.5, 0.28, 0.5], ...(days[i][1] > 4 ? [[pos[i][0] + 0.1, pos[i][1] + 0.65, pos[i][2], 0.045, 0.9, 0.045]] : [])]))
  function geo2() { return new THREE.BoxGeometry(1, 1, 1) }
  const half = weeks / 2, wide = half + 26
  ;[[-15, 3.4, '#18234a', 0.13, 1.7], [-11.5, 2.1, '#131c3d', 0.21, 4.2]].forEach(([z, h, col, f, o]) => { const s = new THREE.Shape(); s.moveTo(-wide, -4); for (let x = -wide; x <= wide; x += 1) s.lineTo(x, h * (0.55 + 0.3 * Math.sin(x * f + o) + 0.22 * Math.sin(x * f * 2.3 + o * 2))); s.lineTo(wide, -4); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: col })); m.position.z = z; scene.add(m) })
  // viaduct behind the city, with a night train
  const Y = 2.15, deck = new THREE.Mesh(geo2(), flat('#3a4a7c')); deck.scale.set(wide * 2, 0.26, 0.9); deck.position.set(0, Y, -6.6); scene.add(deck)
  many(geo2(), flat('#2a3764'), Array.from({ length: Math.floor(wide / 2) }, (_, i) => [(i - wide / 4) * 4, Y / 2 - 0.1, -6.6, 0.42, Y, 0.6]))
  const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
  const trainT = paint(1024, 96, (g) => { for (let k = 0; k < 4; k++) { const x = k * 256 + 3; g.fillStyle = '#0a0c14'; g.fillRect(x, 6, 250, 84); g.fillStyle = '#d9dff0'; g.fillRect(x + 5, 11, 240, 74); g.fillStyle = '#2b4a78'; g.fillRect(x + 5, 64, 240, 12); g.fillStyle = '#ffd58c'; g.fillRect(x + 14, 24, 222, 30); g.fillStyle = '#8d98b8'; for (let j = 1; j < 6; j++) g.fillRect(x + 14 + j * 37, 24, 4, 30) } })
  const train = new THREE.Mesh(new THREE.PlaneGeometry(13, 1.22), new THREE.MeshBasicMaterial({ map: trainT, transparent: true })); train.position.set(-200, Y + 0.74, -6.2); scene.add(train)
  // waterfront: lamps and round trees, evenly spaced
  const lampX = []; for (let x = -half + 1 - 16; x <= half + 16; x += 4) lampX.push(x)
  many(geo2(), flat('#0f1530'), lampX.map((x) => [x, 0.45, 4.85, 0.06, 0.9, 0.06])); const lampM = many(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe2ae' }), lampX.map((x) => [x, 0.98, 4.85, 1, 1, 1]))
  const lampGlow = (y, o, h) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lampX.flatMap((x) => [x, y, 4.95]), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: warm, size: h, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o })); p.renderOrder = 3; scene.add(p) }
  lampGlow(0.98, 0.95, 3); lampGlow(-1, 0.42, 2.6)
  many(new THREE.IcosahedronGeometry(0.36, 1), flat('#2f5a62', 0.6), lampX.slice(0, -1).flatMap((x, i) => [[x + 1.35, 0.52, 4.8, 1, 1.15, 1], [x + 2.6, 0.46, 4.8, 0.85, 0.95, 0.85]]))
  // the town goes on past both ends of the year: dark trees, so the ground never just stops
  many(new THREE.IcosahedronGeometry(1, 1), flat('#1d3350', 0.62), Array.from({ length: 60 }, (_, i) => { const s = i % 2 ? 1 : -1, r = 0.5 + hash(i + 60) * 0.55; return [s * (half + 1.6 + hash(i + 20) * 19), r * 0.7, -4.4 + hash(i + 40) * 8.4, r, r * 1.1, r] }))
  // river: slow glints, brightest under the moon
  const water = new THREE.Mesh(new THREE.PlaneGeometry(wide * 2, 15), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, mx: { value: small ? -5 : -4 } }, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 p; uniform float t, mx; float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898,78.233))) * 43758.5453); } void main(){ float r = floor(p.y * 3.2); float x = p.x * .55 + r * 3.7 + sin(t * .35 + r) * .5; float c = floor(x), f = fract(x); float on = step(.62, h(vec2(c, r))) * smoothstep(.0, .25, f) * smoothstep(1.0, .75, f) * step(.72, fract(p.y * 3.2)); float moon = exp(-pow((p.x - mx) / 3.6, 2.0)); on = max(on, step(.8 - moon * .5, h(vec2(c, r + 9.0))) * moon * step(.5, fract(p.y * 3.2)) * smoothstep(.0, .3, f) * smoothstep(1.0, .7, f)); gl_FragColor = vec4(.66, .75, .95, on * (.13 + moon * .5)); }' }))
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0, 12.6); water.renderOrder = 1; scene.add(water)
  const boatT = paint(256, 160, (g) => { g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = '#0a0c14'; g.fillStyle = '#7a5a3a'; g.beginPath(); g.moveTo(10, 104); g.quadraticCurveTo(128, 128, 246, 92); g.quadraticCurveTo(222, 150, 190, 152); g.lineTo(62, 152); g.quadraticCurveTo(26, 146, 10, 104); g.fill(); g.stroke(); g.fillStyle = '#ffd58c'; g.fillRect(76, 62, 104, 50); g.strokeRect(76, 62, 104, 50); g.beginPath(); g.moveTo(111, 62); g.lineTo(111, 112); g.moveTo(146, 62); g.lineTo(146, 112); g.stroke(); g.fillStyle = '#2b4a78'; g.beginPath(); g.moveTo(58, 64); g.quadraticCurveTo(128, 22, 198, 64); g.closePath(); g.fill(); g.stroke() })
  const boat = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.7), new THREE.MeshBasicMaterial({ map: boatT, transparent: true })), boatG = new THREE.Sprite(new THREE.SpriteMaterial({ map: warm, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55 })); boat.renderOrder = 4; boatG.renderOrder = 5; boatG.scale.set(5, 3.4, 1); scene.add(boat, boatG)
  // stars and thin flat clouds
  const star = new THREE.BufferGeometry(); star.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 130 }, (_, i) => [(hash(i) - 0.5) * 120, 1 + hash(i + 200) * 22, -34]).flat(), 3)); const stars = new THREE.Points(star, new THREE.PointsMaterial({ color: '#dfe7fb', size: 0.17, transparent: true, opacity: 0.75, depthWrite: false })); stars.renderOrder = -1; scene.add(stars)
  const cloudT = paint(512, 96, (g) => { g.fillStyle = '#3c4d7e'; for (const [x, y, w] of [[250, 66, 235], [180, 46, 110], [310, 38, 130], [400, 58, 80]]) { g.beginPath(); g.ellipse(x, y, w, 17, 0, 0, 7); g.fill() } g.fillStyle = '#5a6da0'; g.beginPath(); g.ellipse(305, 31, 96, 7, 0, 0, 7); g.fill() })
  const clouds = [[-14, 3.2, 15, 0.16], [9, 5.6, 19, 0.1], [27, 2.4, 13, 0.13]].map(([x, y, w, v]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.16), new THREE.MeshBasicMaterial({ map: cloudT, transparent: true, opacity: 0.8, depthWrite: false })); m.position.set(x, y, -29); m.renderOrder = 1.5; m.userData = { x, v }; scene.add(m); return m })
  const life = (t) => { water.material.uniforms.t.value = t; const bx = ((t * 0.55 + half * 1.25) % (weeks + 14)) - half - 7; boat.position.set(bx, 0.5 + Math.sin(t * 1.1) * 0.05, small ? 13 : 12.6); boatG.position.set(bx, 0.6, small ? 13.1 : 12.7); const tt = ((t + 3) % 17) * 6.2; train.position.x = still ? 8 : wide + 8 - tt; clouds.forEach((m) => { m.position.x = ((m.userData.x + t * m.userData.v + 48) % 96) - 48 }) }
  // the quay the city stands on; in front of it is water
  const quay = new THREE.Mesh(new THREE.BoxGeometry(weeks + 90, 0.3, 10), new THREE.MeshBasicMaterial({ color: '#10172f' })); quay.position.set(0, -0.151, 0); scene.add(quay)
  const edge = new THREE.Mesh(new THREE.BoxGeometry(weeks + 90, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: '#5b6fa6' })); edge.position.set(0, 0, 5); scene.add(edge)
  const moon = new THREE.Mesh(new THREE.CircleGeometry(small ? 3.6 : 4.3, 64), new THREE.MeshBasicMaterial({ map: moonTex(), transparent: true, depthWrite: false })), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, 'rgba(169,190,232,.7)'], [0.35, 'rgba(169,190,232,.32)'], [1, 'rgba(169,190,232,0)']]), transparent: true, depthWrite: false }))
  moon.position.set(small ? -7 : -5, small ? 5 : 1.5, -30); halo.position.copy(moon.position).setZ(-31); halo.scale.setScalar(small ? 19 : 24); moon.renderOrder = 1; scene.add(halo, moon); glow.forEach((s) => (s.renderOrder = 2))
  // month names along the water
  const labels = []; days.forEach(([d], i) => { const m = d.slice(0, 7); if (i % 7 === 0 && i && m !== days[i - 7][0].slice(0, 7) && i < n - 14) { const e = document.createElement('span'); e.className = 'mo'; e.textContent = new Date(d + 'T00:00').toLocaleDateString('en-US', { month: 'short' }); box.append(e); labels.push([e, new THREE.Vector3(pos[i][0], -0.2, 6.3)]) } })
  const tag = document.createElement('div'); tag.className = 'ct-tag'; box.append(tag)
  const nice = (d) => new Date(d + 'T00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' }), best = days.reduce((a, d, i) => (d[1] > days[a][1] ? i : a), 0)
  let W = 1, H = 1, tx = 0, ty = 0, yaw = 0, pitch = 0, hover = -1, start = performance.now()
  const V = new THREE.Vector3(), put = (e, v) => { V.copy(v).project(cam); e.style.transform = `translate(-50%, 0) translate(${((V.x + 1) / 2) * W}px, ${((1 - V.y) / 2) * H}px)` }
  const size2 = () => { W = box.clientWidth; H = box.clientHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix() }
  const ray = new THREE.Raycaster(), P = new THREE.Vector2()
  const point = (e) => { const r = R.domElement.getBoundingClientRect(); P.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); tx = P.x; ty = P.y; ray.setFromCamera(P, cam); hover = ray.intersectObject(mesh)[0]?.instanceId ?? -1 }
  const leave = () => { tx = ty = 0; hover = -1 }
  box.addEventListener('pointermove', point); box.addEventListener('pointerdown', point); box.addEventListener('pointerleave', leave)
  const total = all.reduce((a, d) => a + d[1], 0), before = total - days.reduce((a, d) => a + d[1], 0)
  let raf = 0
  const frame = () => {
    raf = requestAnimationFrame(frame); if (box.clientWidth !== W || box.clientHeight !== H) size2()
    const t = (performance.now() - start) / 1000
    if (!still) { const day = -5 + (Math.max(0, t - 0.3) / 4.2) * (n + 14); uni.uDay.value = Math.min(day, n + 20); let c = before; for (let i = 0; i < Math.min(n, day); i++) c += days[i][1]; onCount(c) }
    yaw += (tx * 0.2 + (still ? 0 : Math.sin(t * 0.22) * 0.05) - yaw) * 0.05; pitch += (ty * 0.05 - pitch) * 0.05
    const D = small ? 46 : 72, el = 0.31 + pitch; cam.position.set(Math.sin(yaw) * Math.cos(el) * D, Math.sin(el) * D + 2, Math.cos(yaw) * Math.cos(el) * D); cam.lookAt(0, small ? 2.6 : 5.4, 0)
    glow.forEach((s) => { const k = Math.min(1, Math.max(0, (uni.uDay.value - s.userData.i) / 9)); s.material.opacity = s.userData.o * k })
    const done = uni.uDay.value > n, h = hover >= 0 ? hover : done ? best : -1; uni.uHover.value = hover
    life(still ? 0 : t); moon.quaternion.copy(cam.quaternion); R.render(scene, cam); labels.forEach(([e, v]) => put(e, v))
    tag.style.opacity = h < 0 ? 0 : 1
    if (h >= 0) { const [d, c] = days[h], s = `${nice(d)}<b>${c ? `${c} ${c > 1 ? words.contributions : words.contribution}` : words.quietDay}</b>`; if (tag.dataset.h !== String(h)) { tag.innerHTML = s; tag.dataset.h = h } V.set(pos[h][0], pos[h][1] + 0.3, pos[h][2]).project(cam); tag.style.transform = `translate(-50%, -100%) translate(${Math.min(W - 82, Math.max(82, ((V.x + 1) / 2) * W))}px, ${((1 - V.y) / 2) * H}px)` }
  }
  // no stars behind the heading, where they would look like full stops
  const clearText = () => { cam.position.set(0, Math.sin(0.31) * 72 + 2, Math.cos(0.31) * 72); cam.lookAt(0, 5.4, 0); cam.updateMatrixWorld(); const a = star.attributes.position; for (let i = 0; i < a.count; i++) { V.fromBufferAttribute(a, i).project(cam); const x = ((V.x + 1) / 2) * W, y = ((1 - V.y) / 2) * H; if (x < 860 && y < 128) a.setY(i, -60) } a.needsUpdate = true }
  size2(); if (!small) clearText(); if (still) onCount(total); frame()
  const dispose = () => {
    cancelAnimationFrame(raf)
    box.removeEventListener('pointermove', point); box.removeEventListener('pointerdown', point); box.removeEventListener('pointerleave', leave)
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose() })
    R.dispose(); R.forceContextLoss() // browsers allow only a few 3D canvases at once
    box.replaceChildren()
  }
  return { replay: () => { start = performance.now() }, dispose }
}
