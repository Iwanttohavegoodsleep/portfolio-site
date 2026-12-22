# Credits

## Fonts
- **Shippori Mincho** (weights 400/600/800) — UI name, headings, VN text box, and the 3D station
  name board. SIL Open Font License 1.1. https://fonts.google.com/specimen/Shippori+Mincho
  - `fonts/shippori-mincho-600-subset.ttf`: subset (glyphs 月見台 + "Tsukimidai" only) generated
    from the Google Fonts API for the drei `Text` name board; troika-three-text does not support
    woff2, so the subset is served as TTF.
- **Zen Kaku Gothic New** (weights 400/500/700) — small UI labels, subtitle, links, plain view body.
  SIL Open Font License 1.1. https://fonts.google.com/specimen/Zen+Kaku+Gothic+New
  Both are loaded from Google Fonts in `index.html`.

## 3D scene
- All station/scene geometry — including the phase 2a step B props (bicycle, potted
  plants, bins, notice board, boxes, cat, reeds, stepping stones) — is built from
  three.js primitives in `src/components/scene/`; no external models are used
  except the ones listed below.
  Palette: "Midnight blue" (see `src/theme.js` and `skills/moonlit-style-guide/SKILL.md`).

## Main character model
- `models/character.vrm`: VRoid Hub model (author not listed in the file).
  License: use allowed for everyone; personal and corporate commercial use allowed; modification and
  redistribution allowed; **credit not required**; sexual expression not allowed.
  https://hub.vroid.com/license?allowed_to_use_user=everyone&characterization_allowed_user=everyone&corporate_commercial_use=allow&credit=unnecessary&modification=allow&personal_commercial_use=profit&redistribution=allow&sexual_expression=disallow&version=1&violent_expression=allow
- Loaded with **@pixiv/three-vrm** (MIT licence, (c) pixiv). https://github.com/pixiv/three-vrm

## Cat model
- `models/props/sleeping-cat.glb`: **"Sleeping Cat"** by **Psu** (Sketchfab), licensed under
  **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). **Credit required.**
  https://sketchfab.com/3d-models/sleeping-cat-3f7608e2b6b248bf83db09fb21125c2b

## Character animation
- `animations/`: `sitting-idle` (Sitting Idle), `standing-idle` (Female Idle), `happy-idle` (Happy Idle), `waving` (Waving),
  `blow-kiss` (Blow A Kiss), `bashful` (Bashful), all `.anim`: **Mixamo**
  animations (Adobe Mixamo), converted for this site's character by `scripts/convert-animation.mjs`. The original
  .fbx files are not included. https://www.mixamo.com
  Sitting Idle is used as the sitting base pose on the station name board; the leg swing, body
  motion and hand placement on top of it are procedural (src/components/scene/Character.jsx).
- Mixamo → VRM retargeting: `src/lib/loadMixamoAnimation.js` + `src/lib/mixamoVRMRigMap.js`,
  copied from the official three-vrm examples (`packages/three-vrm/examples/humanoidAnimation/`,
  **MIT licence**, (c) pixiv). https://github.com/pixiv/three-vrm

- `public/fonts/station-signs.ttf`: Shippori Mincho (subset with only the sign letters), from Google Fonts, SIL Open Font License 1.1.

## Certificates
- `certificates/*.jpg`: the user's own certificates, from their LinkedIn profile and DataCamp. The names and logos on them belong to the issuers.
- `certificates/philnits.png`: logo of PhilNITS, from https://www.philnits.org, shown only to name the issuer of the exam the user passed.

## Project photos
- `projects/manga-home.jpg`: screenshot of the user's own project (Manga Shelf).
- `projects/hubas-*.jpg`: screenshots of the user's own project (Hubas, NASA Space Apps Challenge 2026).
  The map photo shows data from **OpenStreetMap contributors** via **OpenMapTiles / OpenFreeMap**;
  the credit is visible in the image itself. https://www.openstreetmap.org/copyright
