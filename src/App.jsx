import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { Vector3 } from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { palette, MOON_LIGHT_POSITION } from './theme'
import content from './content.json'
import Sky from './components/scene/Sky'
import Scenery from './components/scene/Scenery'
import Station from './components/scene/Station'
import { TownFx } from './components/scene/Town'
import { RiverFx } from './components/scene/River'
import Atmosphere from './components/scene/Atmosphere'
import Cat from './components/scene/Cat'
import Character from './components/scene/Character'
import Intro, { wantsIntro } from './components/scene/Intro'
import Train from './components/scene/Train'
import CameraRig, { VIEWS } from './components/scene/CameraRig'
import SectionOverlay, { SECTION_IDS } from './components/SectionObjects'

// a link shows up once its href in content.json is filled in
const siteLinks = ['resume', 'plain', 'credits']
  .map((k) => ({ label: content.links[`${k}Label`], href: content.links[`${k}Href`] }))
  .filter((l) => l.href)

// Camera framing: pull back on narrow/portrait screens so the station and
// the bridge both stay in frame (horizontal FOV shrinks with aspect).
const TARGET = [-1.2, 1.2, 0]
const OFFSET = [6.0, 3.8, 12.5] // direction from target; low angle like the reference
const OFFSET_LEN = Math.hypot(...OFFSET)
const AZIMUTH0 = Math.atan2(OFFSET[0], OFFSET[2])

// Dev-only: exposes per-frame draw calls/triangles for `npm run check`.
// Runs at useFrame priority 0, before the EffectComposer's render, so it reads
// the totals of the previous frame (all passes) and then resets them.
function PerfProbe() {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    gl.info.autoReset = false
    return () => { gl.info.autoReset = true }
  }, [gl])
  useFrame((state) => {
    window.__r3f = state // dev-only: lets check scripts drive the camera
    const { calls, triangles } = gl.info.render
    window.__perf = { calls, triangles, t: performance.now() }
    gl.info.reset()
  })
  return null
}

// The GitHub city is a second 3D scene that covers this one: once the camera has arrived, this one
// stops drawing until the section closes. R3F sets the clock to 0 when it stops or starts, and the
// girl's timing hangs on it, so it is put back.
function SleepWhile({ covered }) {
  const setFrameloop = useThree((s) => s.setFrameloop)
  const clock = useThree((s) => s.clock)
  const size = useThree((s) => s.size) // a resize clears the canvas: wake up to redraw it
  useEffect(() => {
    if (!covered) return
    let at = null
    const timer = setTimeout(() => {
      at = clock.elapsedTime
      setFrameloop('never')
    }, 1600)
    return () => {
      clearTimeout(timer)
      if (at == null) return
      setFrameloop('always')
      clock.elapsedTime = at
    }
  }, [covered, size, clock, setFrameloop])
  return null
}

function useViewport() {
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return vp
}

export default function App() {
  const { w, h } = useViewport()
  const reduceMotion = useReducedMotion()
  const aspect = w / h
  const fov = aspect < 0.75 ? 50 : 42
  // world units of half-width to keep in frame. Portrait: just the station,
  // from the name board to the start of the bridge, so it isn't tiny
  const halfWidth = aspect < 0.75 ? 7.2 : 9.6
  const dist = Math.max(13, halfWidth / (Math.tan((fov / 2) * (Math.PI / 180)) * aspect))
  const scale = dist / OFFSET_LEN
  const camPosition = TARGET.map((t, i) => t + OFFSET[i] * scale)

  // fog scales with camera distance so the diorama edges always fade into
  // the horizon blue without swallowing the scene on mobile
  const fogNear = dist * 1.15
  const fogFar = dist * 3.0

  // dev-only ?nogirl URL param: hides the girl so her cost can be measured
  const showGirl = !(import.meta.env.DEV && new URLSearchParams(window.location.search).has('nogirl'))

  // ---- section opening state ----
  const [openSection, setOpenSection] = useState(null)
  const [welcomeGone, setWelcomeGone] = useState(false)
  // pointing at an object or at its name lights up both
  const [objectHover, setHighlight] = useState(null)
  const [labelHover, setLabelHover] = useState(null)
  const highlight = labelHover ?? objectHover
  // touch screens have no hover: they get diamond markers instead
  const [isTouch] = useState(
    () => window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0,
  )

  // ---- first load: the night train passes (Intro.jsx). The Skip button or Esc skips it. ----
  const [intro, setIntro] = useState(() => (wantsIntro() ? 'wait' : 'off'))
  const [hadIntro] = useState(intro !== 'off')
  const introOn = intro === 'wait' || intro === 'play' || intro === 'title'
  const skipIntro = useCallback(() => setIntro((p) => (p === 'off' ? p : 'skip')), [])
  useEffect(() => {
    if (!introOn) return
    const onKey = (e) => e.key === 'Escape' && skipIntro()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [introOn, skipIntro])
  useEffect(() => {
    if (intro !== 'wait') return
    const t = setTimeout(skipIntro, 10000) // the scene never came up: don't leave the page black
    return () => clearTimeout(t)
  }, [intro, skipIntro])

  // phones: the menu under the picture (0 on wide screens, where it is hidden)
  const menu = useRef(null)
  const [menuHeight, setMenuHeight] = useState(0)
  useEffect(() => setMenuHeight(menu.current?.offsetHeight ?? 0), [w, h])

  // where the object stands on screen (px from the centre), so it can fly up from there
  const three = useRef(null)
  const [from, setFrom] = useState({ x: 0, y: 0 })
  const openSectionFn = useCallback((id) => {
    const v = new Vector3(...VIEWS[id].at).project(three.current.camera)
    const { width, height } = three.current.size
    const px = (n, size) => Math.round((Math.max(-1.2, Math.min(1.2, n)) * size) / 2)
    setFrom({ x: px(v.x, width), y: px(-v.y, height) })
    skipIntro()
    setHighlight(null)
    setLabelHover(null)
    setOpenSection(id)
    setWelcomeGone(true) // the welcome line goes away for good once a section opens
  }, [skipIntro])
  const closeSection = useCallback(() => setOpenSection(null), [])
  const handleHover = useCallback((id) => setHighlight(id), [])
  const handleHoverOut = useCallback((id) => setHighlight((cur) => (cur === id ? null : cur)), [])

  // pointer cursor while something clickable is highlighted
  useEffect(() => {
    document.body.style.cursor = highlight ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [highlight])

  return (
    <div className={`app${openSection ? ' section-open' : ''}${intro === 'wait' || intro === 'play' ? ' intro' : ''}`} style={palette.cssVars}>
      <Canvas
        aria-hidden="true"
        dpr={[1, 2]}
        camera={{ position: camPosition, fov, near: 0.1, far: 300 }}
        gl={{ antialias: true }}
        onCreated={(state) => (three.current = state.get())}
        style={{ touchAction: 'none' }}
      >
        <fog attach="fog" args={[palette.fog, fogNear, fogFar]} />

        <ambientLight color={palette.ambient} intensity={palette.ambientIntensity} />
        <directionalLight
          position={MOON_LIGHT_POSITION}
          color={palette.moonLight}
          intensity={palette.moonLightIntensity}
        />

        <Suspense fallback={null}>
          <Sky />
          <Scenery />
          <Station
            highlight={highlight}
            isTouch={isTouch && !introOn}
            onHover={handleHover}
            onHoverOut={handleHoverOut}
            onLabel={setLabelHover}
            onOpen={openSectionFn}
          />
          <TownFx />
          <RiverFx />
          <Atmosphere />
          <Cat />
          <Train hold={!!openSection || introOn || reduceMotion} />
          {/* in here so it starts only once the scenery is loaded */}
          {hadIntro && <Intro phase={intro} home={camPosition} target={TARGET} setPhase={setIntro} />}
        </Suspense>

        {/* her own Suspense boundary: the scene stays visible while the
            19 MB VRM + clip load (a shared boundary would blank the scene) */}
        {showGirl && (
          <Suspense fallback={null}>
            <Character />
          </Suspense>
        )}

        <EffectComposer>
          <Bloom
            intensity={palette.bloomIntensity}
            luminanceThreshold={0.55}
            luminanceSmoothing={0.2}
            mipmapBlur
            radius={0.4}
          />
          <Vignette offset={0.22} darkness={0.55} />
        </EffectComposer>

        {import.meta.env.DEV && <PerfProbe />}

        <OrbitControls
          makeDefault
          enabled={!introOn}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          target={TARGET}
          // 7.8 floor: on wide viewports dist*0.5 would drop to 6.5, putting
          // the lowest allowed camera below the seated girl's lap height
          // (phase 2b fix 3 modesty). With the floor, every viewport keeps
          // the camera at y >= ~2.7 at maxPolarAngle.
          minDistance={Math.max(dist * 0.5, 7.8)}
          maxDistance={dist * 1.7}
          minPolarAngle={0.8}
          // 1.38 (not 1.45): keeps the camera above the seated girl's lap
          // height (y >= ~2.4 at every viewport, worst case the dist=13 floor
          // on wide windows) so no allowed angle can look up under her dress
          // hem (phase 2b fix 3 modesty requirement). The moon stays on
          // screen at this tilt (it is camera-relative, ~12 deg above centre).
          maxPolarAngle={1.38}
          minAzimuthAngle={AZIMUTH0 - Math.PI / 4}
          maxAzimuthAngle={AZIMUTH0 + Math.PI / 4}
        />
        <CameraRig section={openSection} instant={reduceMotion} lift={introOn ? 0 : menuHeight * 0.34} />
        <SleepWhile covered={openSection === 'github'} />
      </Canvas>

      {/* black until the scene is drawn, then a clear cover: stray clicks do nothing */}
      {intro !== 'off' && (
        <div
          key={intro === 'skip' ? 'skip' : 'intro'}
          className={`intro-veil ${intro}`}
          aria-hidden="true"
          onAnimationEnd={() => intro === 'skip' && setIntro('off')}
        />
      )}

      {/* film bars, caption and Skip button, so it reads as a cutscene and not as loading */}
      {intro !== 'off' && (
        <div className={introOn && intro !== 'title' ? 'intro-bars' : 'intro-bars out'}>
          <div className="intro-bar" />
          <div className="intro-bar">
            <p>{content.ui.introCaption}</p>
            <button type="button" onClick={skipIntro}>
              {content.ui.introSkip}
            </button>
          </div>
        </div>
      )}

      {/* blurs and dims the station; a blur on the canvas itself breaks the effects pass */}
      {openSection && <div className="scene-dim" aria-hidden="true" />}

      <header className="hud-title">
        <h1>{content.meta.title}</h1>
        <p className="hud-subtitle">{content.meta.subtitle}</p>
      </header>

      <nav className="hud-links" aria-label="Site links">
        {siteLinks.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noreferrer">
            {l.label}
          </a>
        ))}
      </nav>

      {/* keyboard path to every section: hidden until it receives focus */}
      <nav className="section-nav" aria-label={content.ui.navLabel}>
        {SECTION_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => openSectionFn(id)}
            onFocus={() => setLabelHover(id)}
            onBlur={() => setLabelHover(null)}
          >
            {content.sections[id].name}
          </button>
        ))}
      </nav>

      {/* phones: every section as a list, because the objects are small there */}
      <nav className="phone-menu" ref={menu} aria-label={content.ui.navLabel}>
        <p>{content.ui.menuLine}</p>
        {SECTION_IDS.map((id) => (
          <button key={id} type="button" onClick={() => openSectionFn(id)}>
            {content.sections[id].name}
          </button>
        ))}
        {siteLinks.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noreferrer">
            {l.label}
          </a>
        ))}
      </nav>

      {!welcomeGone && <p className="welcome-line">{content.ui.welcome}</p>}

      <SectionOverlay section={openSection} from={from} onClose={closeSection} onOpen={openSectionFn} />
    </div>
  )
}
