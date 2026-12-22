# STATUS: where we are (read by `/catchup`)

Updated: 2026-12-22. Keep this file short (under ~80 lines). Overwrite outdated lines; don't append history.

## The user
- 3rd-year BSCS student; this is a resume site for OJT next semester.
- Checks the RUNNING site (Orca browser), never code. Likes 1–2 sentence explanations with diagrams.
- Can't picture ideas: show mockups (`skills/mockups`). Don't commit/push/delete without asking.
- Never send their email or personal details to outside services.

## Roles (Orca workers, `--worktree current`, one after the other, max 3 rounds/phase)
- Orchestrator: Claude. Builder: `--agent mistral-vibe` (no --model flag; it uses its own config).
- Evaluator: `--agent antigravity --model gemini-4-hydrogen`.
- Orca CLI: `$ORCA_CLI_COMMAND` (never bare `orca`). Vibe trust already set for this folder.

## Decisions made (don't re-ask)
- Who does what (user, 2026-12-22): Claude builds small AND medium work itself (user finds the worker loop too slow); only long, clear
  jobs with an approved design go to Vibe. Antigravity checks features once at the end; fixes until PASS -> user. Claude's own
  changes get screenshots + `npm run check`. Log mistakes in AGENTS.md "Lessons"; keep both files current.
- Eval size (user: "whatever is most efficient and gets the job done well"): small fix rounds = lean checklist (what
  changed in detail + quick regression spot-check); big steps (full girl, train, phases) = full evaluation.
  Batch user feedback into fewer builder rounds.
- Layout: 3D diorama; clicked objects open up close (no text box). Stack: see AGENTS.md (three pinned 0.187.0).
- Palette: "Twilight fade" (`skills/moonlit-style-guide`). NO crimson/red anywhere.
- Look: anime cel-shaded (toon + outlines), CC0 Quaternius/Poly Haven, no blocky Kenney.
- Name: horizontal and readable. No "seeking OJT" text.
- The user's program is 3 years, so "3rd year" + graduating Jun 2027 is correct.
- Setting: Tsukimidai station by a river with a railway bridge. Spec: `docs/specs/2026-12-21-station-setting-design.md`.
  Final mockup: `mockups/station.html` (http://localhost:5173/mockups/station.html).
- Scene: OPTION A chosen (polished stage, ±45°, fuller dressing, far city real) + much softer glow. Spec .eval/specs/phase2a-stepC.md.
- Night stays DARK: never brighten the whole scene, add a small matching lamp instead. Her look is approved: soft WHITE hair
  (not grey, no glare), face brighter than her hair (levels in Character.jsx).
- Passing train every 2–4 min (random), she watches it; optional sound, off by default.
- Character: `public/models/character.vrm` (cute, playful, cat-like vampire girl; original, NOT Arcueid).
  Moves between 4–6 spots, expressions, eyes follow cursor. Poses ONLY from ready-made animations
  (Mixamo ONLY; no VRoid pack). Hand-made poses were rejected as creepy: only small corrections on top of a clip.
- She starts on the departure board (user, 2026-12-22); clicking takes her to the lamp post, name board, bench, and back.
- Her face (user, 2026-12-22): calm by default, NOT always smiling; mischievous personality = a brief smirk now and then.
- GitHub contribution graph for user `Iwanttohavegoodsleep` (gold shades), shown on the station's departure board.
- Loop: Claude relays Vibe → Antigravity → Vibe fixes AUTOMATICALLY (no asking between rounds). Only stop for the user
  with a live site to check or a real decision. Workers can't message each other; everything goes through Claude.
- Checks: `npm run check` (scripts/check.mjs, Playwright, real RTX 3050 GPU headless). Limits ≤150 draw calls,
  ≤100k tris, ≥50 fps desktop, ≥30 slow-phone. Evaluator also looks in the Orca browser (needs pane visible).
  After step B: 140 draw calls, 36.5k tris, 60 fps (verified).
- Midnight, not dusk: background (sky, fog, far city, hills, halo) blue/silver only, NO gold/brown. Lamps,
  windows and the safety line stay warm. Replaces the warm horizon of "Twilight fade".
- Repo: github.com/Iwanttohavegoodsleep/portfolio-site (public, branch master). Push after each approved phase.

- Resume details (user, 2026-12-22): in `src/content.json`, from ~/Music/Bibera_Resume.pdf. NEVER include the thesis. Phone left out because the repo is public; their resume email is OK'd. Don't publish that PDF: it has the thesis.

## Phases
- [x] 0 Mockups (palettes, settings, station). [x] 1 Colour test (evaluator PASS).
- [x] 2 Diorama v1. Left over: train, real GitHub data.
- [x] 3 Clickable objects + sections (built and checked). [ ] 4 Plain view + resume PDF + mobile. [ ] 5 Polish (deploy only if asked).

## Waiting on the user
- bibera.dev: add the GitHub Pages DNS records at name.com, then Claude sets the custom domain (not before: it would redirect to a parked page).
- Better projects are still being made: keep Hubas and Manga Shelf in content.json as stand-ins, don't ask again; the user will say.

## Running things
- If :5173 shows a blank page after a worker edit, `touch` the file: Vite can miss a worker's last save.
- Dev server: `npm run dev -- --port 5173 --strictPort --bypass-lock` in Orca terminal "site dev server" (bypass needed
  while a worker runs its own :5174). Check it's alive before linking.
- Screenshot scripts (run from the project root, need :5173): `.eval/tools/`: face (4 views of her), mob (laptop vs phone
  girl), hair (slow-CPU loading), skirt (low angles), prev (preview Mixamo clips on her). Output: `.eval/*.png`.
- User's screenshot looks different from a fresh browser? Their tab may be old: ask for Ctrl+Shift+R before re-tuning.
- Evaluator/builder reports: `.eval/` (gitignored).

## Domain and hosting
- User owns **bibera.dev** (name.com, free until 2027-12-22, auto-renew OFF, renewal $22.99). Remind them around 2027-10-22
  to renew or move it (~$12/yr elsewhere). DNS is at name.com. Hosting: GitHub Pages,
  `.github/workflows/deploy.yml` publishes every push to master. Asset paths are relative (no leading `/`) so github.io/portfolio-site/ works too.
- Resume PDF / Plain view buttons are hidden: they appear when their href in content.json is filled in.

## Next step: build the TRAIN INTRO (user approved the idea 2026-12-22; no code written yet)
**What the user agreed to:** on first load: dark empty platform -> a train rushes past between the camera and the platform like a stage
curtain -> when the last car clears, she's already sitting on the departure board -> the camera glides to the normal view, then name + welcome
line fade in. About 6 s. She does NOT step off the train. Any click/tap/key skips it; once per visit; not with reduced motion. If she
isn't loaded after ~4 s the train goes anyway and she fades in later.
**Two parts:** (1) train + camera + her appearing, show the user; (2) wind in her hair/skirt, she looks after the train. The same train
later passes every 2-4 min. Claude builds it. Launch came first (2026-12-22).
**Found while reading the code (ideas, untested):**
- Track centre z 2.6, bridge sides leave z 1.76-3.44, so the train is ~1.5 wide. Tracks run x -9.2..22. Overhead wire at y 2.5 will be inside the
  cars. To hide her on the board the train must be ~3.5 tall with the camera close (about z 6); test it by comparing with her on/off.
- Modesty: once she's visible near the board, camera y >= 3.3 and only rising from there (`VIEWS` note in CameraRig.jsx).
- `girlFade` in Character.jsx = 0 hides her but keeps her loaded, so no stutter at the reveal. Switch her on behind the LAST car.
- One merged mesh with a painted texture keeps it to a few hundred triangles (now 98,229 of 100k, 129 draw calls). Window light: one
  pointLight that is always mounted (adding lights later causes a stutter). Avoid fast full-screen flashing: long window strips, soft contrast.
- OrbitControls off during the intro, as CameraRig does. Tests open fresh pages, so `check.mjs` and `.eval/tools` need a way to skip it.

## Built in phase 3
- Sections as objects: `SectionObjects.jsx`, `CameraRig.jsx`; test `node .eval/tools/objects.mjs desk|phone|keys <outdir>`. Approved mockup:
  `mockups/panels-b.html`. Hubas is the only real project; Manga Shelf is a placeholder; two more come later through content.json + images.
- Skills: sticker lockers, skill names only, "?" locker with the cat, Open all (`SkillsLockers`); test `.eval/tools/lockers.mjs <outdir>`.
  Open doors get opacity 0 on purpose: Chrome sometimes draws the wrong thing for an edge-on door.
- She starts on the departure board. Clicking her: reaction -> next spot. Alone she yawns or dozes (`REACTIONS`, `SLEEPY` in Character.jsx).
  Her reactions: wink, wave, kiss, bashful, giggle, yawn, doze. User had surprised, pout and moon removed: don't bring them back.
  Tests: `.eval/tools/move.mjs`, `react.mjs`, `random.mjs` (max ~4 pages at once).
- Last checks (2026-12-22): lockers at 1440/1280/390/320, objects desk/phone/keys, test build, `npm run check` PASS (60/59 fps). The lockers
  haven't been to Antigravity.

## After that
- A small Credits link on the site (the cat is CC BY; CREDITS.md is published but not linked).
- Plain view + resume PDF (no thesis, no phone number), phone framing (station small), real GitHub data (squares in `signs.jsx` are
  copied by eye), link preview, petals, a track pole crosses the name sign from the front, her `Surprised` face (spelling).
- Never commit raw .fbx; old sitting-idle.fbx is in git history: ask before rewriting it.
