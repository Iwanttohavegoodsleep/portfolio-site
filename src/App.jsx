import { useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { palettes, MOON_POSITION } from './theme'
import content from './content.json'
import Diorama from './components/Diorama'
import PaletteSwitcher from './components/PaletteSwitcher'
import VNTextBox from './components/VNTextBox'

// Vertical gradient sky for palettes with `skyGradient` (e.g. Blend F
// twilight): painted into a small canvas texture and set as the scene
// background. sRGB textures render unlit, so the hex colours show exactly.
function GradientBackground({ stops }) {
  const scene = useThree((state) => state.scene)

  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 8
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
    for (const [offset, color] of stops) gradient.addColorStop(offset, color)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    scene.background = texture
    return () => {
      texture.dispose()
      if (scene.background === texture) scene.background = null
    }
  }, [scene, stops])

  return null
}

export default function App() {
  const [paletteId, setPaletteId] = useState(
    content.meta.defaultPalette ?? content.palettes[0].id,
  )
  const palette = palettes[paletteId]

  // Pull the camera back on narrow/portrait screens so the whole
  // diorama stays in frame (horizontal FOV shrinks with aspect).
  const aspect = window.innerWidth / window.innerHeight
  const camScale = aspect < 0.75 ? 1.7 : aspect < 1 ? 1.25 : 1
  const camFov = aspect < 0.75 ? 50 : 40
  const camPosition = [7.5 * camScale, 5.2 * camScale, 9.5 * camScale]

  return (
    <div className="app" style={palette.cssVars}>
      <Canvas
        aria-hidden="true"
        dpr={[1, 2]}
        camera={{ position: camPosition, fov: camFov }}
        gl={{ antialias: true }}
        style={{ touchAction: 'none' }}
      >
        {palette.skyGradient ? (
          <GradientBackground stops={palette.skyGradient} />
        ) : (
          <color attach="background" args={[palette.sky]} />
        )}
        <fog attach="fog" args={[palette.fog, 10, 26]} />

        <ambientLight color={palette.ambient} intensity={palette.ambientIntensity} />
        <directionalLight
          position={MOON_POSITION}
          color={palette.moonLight}
          intensity={palette.moonLightIntensity}
        />

        <Diorama palette={palette} />

        <Stars
          radius={45}
          depth={25}
          count={1400}
          factor={2.4}
          saturation={0}
          fade
          speed={0.5}
        />

        <EffectComposer>
          <Bloom
            intensity={palette.bloomIntensity}
            luminanceThreshold={0.22}
            luminanceSmoothing={0.2}
            mipmapBlur
            radius={0.72}
          />
          <Vignette offset={0.22} darkness={0.55} />
        </EffectComposer>

        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={6}
          maxDistance={30}
          minPolarAngle={0.55}
          maxPolarAngle={1.45}
          target={[0, 0.9, 0]}
        />
      </Canvas>

      <header className="hud-title">
        <h1>{content.meta.title}</h1>
        <p>{content.meta.subtitle}</p>
        <p className="hud-hint">{content.hint}</p>
      </header>

      <PaletteSwitcher
        palettes={content.palettes}
        activeId={paletteId}
        onSelect={setPaletteId}
      />

      <VNTextBox vn={content.vn} />
    </div>
  )
}
