---
name: r3f-diorama
description: How to build, light and interact with the 3D night-street diorama using React Three Fiber and drei. Read before touching anything in the 3D scene.
---

# 3D diorama (React Three Fiber + drei)

## Principle: use existing parts
Prefer drei and postprocessing helpers over hand-written Three.js:
`OrbitControls`, `Stars`, `Sparkles`, `Float`, `Html`, `Text`, `useGLTF`, `useCursor`,
`ContactShadows`, `Environment`, `AdaptiveDpr`, `PerformanceMonitor`, `Bounds`, `CameraControls`;
`EffectComposer` + `Bloom` + `Vignette` from `@react-three/postprocessing`.
Pinned: `three@0.187.x` (newer breaks the `postprocessing` peer dependency).

## Scene layout: Tsukimidai station (approved; see `docs/specs/2026-12-21-station-setting-design.md`)
- One floating diorama "slab" holds the scene; its edges fade into fog. Reference: `mockups/station.html`.
- Big moon low over the station, the brightest thing on screen. The city skyline and radio tower glow far off.
- Small local station: short canopy, wooden shelter + bench, name board 月見台 Tsukimidai, timetable, phone,
  vending machine, one lamp post, back fence, two lit houses, a tree, telephone poles and wires.
- The platform ends at a steel truss railway bridge over a river that runs under the tracks between grassy
  embankments with a lamp-lit path. Every 2–4 min (random) a train passes through without stopping, along the platform
  and over the bridge, alternating direction; lit windows sweep the platform and reflect in the river, her hair sways
  (spring bones) and she turns to watch it. Tracks are empty between passes.
- Fireflies over the bank; reflections of moon and lamps in the river.
- Clickable objects: name board → About, shelter → Projects, timetable → Education, vending machine → GitHub,
  phone → Contact, lamp post → Skills.
- Models: better-quality CC0 GLB files from **Quaternius** (smooth stylized) and **Poly Haven** in
  `public/models/`, loaded with `useGLTF`. **No blocky voxel / Kenney-style packs.** Primitives are only for small filler
  props. Credit sources in `public/CREDITS.md`.

## Look: anime / painted (cel-shaded)
- Replace every loaded material with `MeshToonMaterial` and a shared 3–4 step `gradientMap`
  (a tiny `DataTexture` with `NearestFilter`) so shading falls into flat painted bands.
- Ink outlines: drei `<Outlines thickness={…} color={ink} />` on each mesh (thin, dark, not pure black).
- Painted shadows: flat darker shapes or a `ContactShadows` with low blur, not soft realistic shadows.
- Moon, lamps and windows: emissive and `toneMapped={false}` so `Bloom` makes them glow. Add a light `Vignette`.
- Sky: stepped bands (a big back-sphere with a toon or gradient shader from drei/`Sky` is fine) plus `Stars`.

## Character
- Model: `public/models/character.vrm` (silver-haired, red-eyed VRoid girl; credit not required, see `public/CREDITS.md`).
  Backup: `character-elizabeth.vrm` (credit to soraa required if it is ever used). Keep a small "Credits" link anyway.
- Load with `@pixiv/three-vrm` (`VRMLoaderPlugin` on drei's `useLoader(GLTFLoader)`); call `vrm.update(delta)` each frame.
- **She moves around (required).** Each scene defines 4–6 spawn spots in one list (position, facing, animation),
  e.g. sits on a bench, leans on a wall, stands on a ledge, looks around. She moves to a new random spot
  (never the same one twice in a row) every 40–60 s, when a section opens, and on each page load.
  Transition: a quick fade/"blink away" with a few sparkles, then she reappears. Cat-like and mischievous, no walking paths.
- **Animations are ready-made, never hand-posed. Mixamo only** (no VRoid VRMA pack: its license forbids
  extractable distribution, which a public website is). Convert each FBX with `scripts/convert-animation.mjs` (it uses
  three-vrm's Mixamo example loader) into `public/animations/*.anim`. Raw FBX files stay in ~/Downloads/animations, never in the repo:
  idle: `happy-idle`, `looking-around`; spots: `sitting-idle` (bench), `sitting-fidget-feet` (edge of name board),
  `sitting-reclined-ground` (riverbank), `leaning-wall` (vending machine), `female-walk` (in place, river path);
  reactions: `waving` (train / greeting), `blow-kiss`, `bashful` (standing click), `sitting-cheer` (seated click).
- **She watches you.** Use `vrm.lookAt` so her eyes and head follow the cursor (or the camera when there's no cursor).
- **Expressions** (built into the model: joy, fun, surprised, sorrow, angry, blink, mouth a/i/u/e/o): a playful
  `fun` smile by default, `surprised` on hover, `joy` when clicked, natural random blinks, and mouth shapes while the
  text box is typing.
- Shrink the ~19 MB file before shipping: `npx @gltf-transform/cli` to resize textures to 1024px and WebP. Target under 6 MB.
- Keep her MToon materials (already anime-shaded). Add ink outlines only if they match.

## Interaction
- Each clickable object is a component `<Hotspot section="about">…</Hotspot>`. It handles
  `onPointerOver/Out` (use `useCursor` for the pointer cursor), a hover glow (raise emissive or show an outline), and
  `onClick` → set the active section in app state (simple React state or context; no state library).
- A small floating label (`Html` or `Text`) on hover names the object.
- When a section opens, ease the camera toward the object (`CameraControls.setLookAt` with transition), then back on close.
- OrbitControls: damping on, limited polar angle (never under the slab), zoom min/max, pan off.
- Touch: tap = click; one-finger drag rotates.

## Performance budget
- `<Canvas dpr={[1, 2]}>`, `AdaptiveDpr`, and `PerformanceMonitor` to drop bloom on weak devices.
- Under about 50k triangles in total, at most 4 dynamic lights (fake the rest with emissive materials), and shadows off or baked.
- Show a `Suspense` fallback (a loading screen) while models load.

## Don't
- No physics engines, no custom shaders unless asked, no huge textures (keep each under 1024px).
