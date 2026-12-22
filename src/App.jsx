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
import CameraRig, { VIEWS } from './components/scene/CameraRig'
import SectionOverlay, { SECTION_IDS } from './components/SectionObjects'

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
  // world units of half-width to keep in frame (wider on portrait so the
  // whole truss bridge and right bank stay inside a 390x844 frame)
  const halfWidth = aspect < 0.75 ? 8.4 : 9.6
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
  const [highlight, setHighlight] = useState(null)
  // touch screens have no hover: they get diamond markers instead
  const [isTouch] = useState(
    () => window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0,
  )

  // where the object stands on screen (px from the centre), so it can fly up from there
  const three = useRef(null)
  const [from, setFrom] = useState({ x: 0, y: 0 })
  const openSectionFn = useCallback((id) => {
    const v = new Vector3(...VIEWS[id].at).project(three.current.camera)
    const { width, height } = three.current.size
    const px = (n, size) => Math.round((Math.max(-1.2, Math.min(1.2, n)) * size) / 2)
    setFrom({ x: px(v.x, width), y: px(-v.y, height) })
    setHighlight(null)
    setOpenSection(id)
    setWelcomeGone(true) // the welcome line goes away for good once a section opens
  }, [])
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
    <div className={openSection ? 'app section-open' : 'app'} style={palette.cssVars}>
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
            openSection={openSection}
            isTouch={isTouch}
            onHover={handleHover}
            onHoverOut={handleHoverOut}
            onOpen={openSectionFn}
          />
          <TownFx />
          <RiverFx />
          <Atmosphere />
          <Cat />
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
        <CameraRig section={openSection} instant={reduceMotion} />
      </Canvas>

      {/* blurs and dims the station; a blur on the canvas itself breaks the effects pass */}
      {openSection && <div className="scene-dim" aria-hidden="true" />}

      <header className="hud-title">
        <h1>{content.meta.title}</h1>
        <p className="hud-subtitle">{content.meta.subtitle}</p>
      </header>

      {/* a link shows up once its href in content.json is filled in */}
      {(content.links.resumeHref || content.links.plainHref) && <nav className="hud-links" aria-label="Site links">
        {content.links.resumeHref && <a href={content.links.resumeHref}>{content.links.resumeLabel}</a>}
        {content.links.plainHref && <a href={content.links.plainHref}>{content.links.plainLabel}</a>}
      </nav>}

      {/* keyboard path to every section: hidden until it receives focus */}
      <nav className="section-nav" aria-label={content.ui.navLabel}>
        {SECTION_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => openSectionFn(id)}
            onFocus={() => setHighlight(id)}
            onBlur={() => setHighlight((cur) => (cur === id ? null : cur))}
            onMouseEnter={() => setHighlight(id)}
            onMouseLeave={() => setHighlight((cur) => (cur === id ? null : cur))}
          >
            {content.sections[id].name}
          </button>
        ))}
      </nav>

      {!welcomeGone && <p className="welcome-line">{content.ui.welcome}</p>}

      <SectionOverlay section={openSection} from={from} onClose={closeSection} onOpen={openSectionFn} />
    </div>
  )
}
