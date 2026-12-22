# STATUS: where we are (read by `/catchup`)

Updated: 2026-12-23. Keep this file short (under ~80 lines). Overwrite outdated lines; don't append history.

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
- Passing train 15 s in, then every 1–2 min (random), she watches it; optional sound, off by default.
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
  to renew or move it (~$12/yr elsewhere). DNS is at name.com and points to GitHub Pages; the site is LIVE at https://bibera.dev (custom domain set 2026-12-22). Hosting: GitHub Pages,
  `.github/workflows/deploy.yml` publishes every push to master. Asset paths are relative (no leading `/`) so github.io/portfolio-site/ works too.
- Resume PDF / Plain view buttons are hidden: they appear when their href in content.json is filled in.

## Next step: resume PDF button + Plain view (before the user sends the link to companies)
**Built and published 2026-12-23.** Approved mockup: `mockups/polish-screen.html`.
- Files: `SectionObjects.jsx` (overlay, ticket, payphone, flap board, projects), `Locker.jsx`, `Certificates.jsx`, `GithubCity.jsx` + `city.js`,
  `sections.css`; text in `content.json`; GitHub days in `src/contributions.json` (also feeds the 3D departure board).
- Home: names always shown; object and name light up together and both open the section (`Hotspot.jsx`). Phones: menu under the picture
  (`.phone-menu`), camera lifted (`lift` in CameraRig). Line map with seven stops replaces the ◀ ▶ bar.
- The station stops drawing while the GitHub city covers it (`SleepWhile` in App.jsx).
- User 2026-12-23: cat removed from the Skills locker; Tools redone as a steel toolbox (hanging tags rejected); AWS certificate added
  (LinkedIn has no picture or link for it: drawn stamp only).
- Rejected for Skills: vending machine, route map, sticker lockers. Constellations not picked.
- Tests: `node .eval/tools/sections.mjs desk|phone|keys` (W=320 for narrow). `objects.mjs` and `lockers.mjs` are for the OLD sections.
Checks 2026-12-23: sections.mjs all PASS, `npm run check` PASS (60/60 fps, 129 calls, 98.2k of 100k triangles: almost full), built site ok.
User 2026-12-23: "everything is good so far"; Projects had visual bugs + asked for polish. Done: Projects showcase rebuilt to fit any width, PhilNITS
certificate with logo (9 stamps), link preview (`public/preview.jpg`), layouts for in-between widths.
**Check full screen (1920x1080, 1440x900) and phone (390), not the Orca pane** (user: it's only small because they split the screen).
Phone layout goes up to 760 px, lockers use two columns 600-1040.
**Only Hubas and Manga Shelf appear anywhere** (user, 2026-12-23): the other repos are unfinished, don't list them in GitHub cards or Skills notes. More projects come later.
Round 7 approved, checked by Antigravity (its one finding is fixed) and published 2026-12-23. The round's mockups stay local (not committed): they name unfinished projects.
**Waiting on the user:** do the two DataCamp links open (they block automated checks)?
**Never list the thesis repos** (the user knows which ones they are). Don't write their names in this public repo.
Later: resume PDF + Plain view, speed on weak laptops, GitHub data that updates by itself.

## Train intro and passing trains
**Part 1 is built and live:** `Intro.jsx` (timing, camera, reveal; numbers at the top), `Train.jsx` (one mesh, painted texture, no red).
Plays once per visit; film bars + caption, only the Skip button or Esc skips it (user: no accidental skips); off with reduced motion. Replay: http://localhost:5173/?intro. Skip: `?nointro` (`npm run check`
uses it); on the dev server any other `?param` skips it too. Also added: Credits link, top right (`links.credits*` in content.json).
Keep the light band unbroken and about 2 cars a second: separate bright windows would flash too fast (photosensitive epilepsy).
Modesty: she is only visible with the camera at y >= 3.3 and rising.
Train is true to the track (2.2 tall, wire at 2.5; the user laughed at the first, oversized one). It can't hide her, so the camera dips to the
train and she is switched on while the board is out of frame. One black frame was seen once in a phone recording, never reproduced.
**Part 2 is built and live:** first train after 15 s, then one every 1-2 min (user, 2026-12-23; `FIRST`, `EVERY` in Train.jsx; none while a section is open or with
reduced motion), wind in her hair and skirt (`WIND` in Character.jsx), she watches it arrive and leave. `?train` = one after 5 s.
Train sound (optional, off by default) still to do: needs a CC0 recording.
**Performance (measured 2026-12-22, RTX 3050):** 3.7 ms a frame at 1440x900 (22% of the 60 fps budget); download 14.4 MB desktop (she is 13.2),
5.5 MB phone. Weak office laptops may struggle. Offered: automatic lower quality on slow devices + smaller textures for her. No answer yet.

## Built in phase 3
- Sections open as objects (`CameraRig.jsx` glides there); looks replaced by round 7, see Next step.
- She starts on the departure board. Clicking her: reaction -> next spot. Alone she yawns or dozes (`REACTIONS`, `SLEEPY` in Character.jsx).
  Her reactions: wink, wave, kiss, bashful, giggle, yawn, doze. User had surprised, pout and moon removed: don't bring them back.
  Tests: `.eval/tools/move.mjs`, `react.mjs`, `random.mjs` (max ~4 pages at once).
- Last checks (2026-12-22): lockers at 1440/1280/390/320, objects desk/phone/keys, test build, `npm run check` PASS (60/59 fps). The lockers
  haven't been to Antigravity.

## After that
- Plain view + resume PDF (no thesis, no phone number), phone framing (station small), real GitHub data (squares in `signs.jsx` are
  copied by eye), link preview, petals, a track pole crosses the name sign from the front, her `Surprised` face (spelling).
- Never commit raw .fbx; old sitting-idle.fbx is in git history: ask before rewriting it.
