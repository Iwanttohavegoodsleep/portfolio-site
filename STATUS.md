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
- Who does what (user, 2026-12-22): Claude does SMALL fixes itself when that's cheaper than a spec; bigger work goes
  Vibe builds → Antigravity evaluates → Vibe fixes until PASS → user. Claude's fixes get screenshots + `npm run check`,
  and the next evaluation covers them. Log mistakes in AGENTS.md "Lessons"; keep both files current.
- Eval size (user: "whatever is most efficient and gets the job done well"): small fix rounds = lean checklist (what
  changed in detail + quick regression spot-check); big steps (full girl, train, phases) = full evaluation.
  Batch user feedback into fewer builder rounds.
- Layout: 3D diorama + visual-novel text box. Stack: see AGENTS.md (three pinned 0.187.0).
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

- Resume details (user, 2026-12-22): in `src/content.json`, from ~/Music/Bibera_Resume.pdf. NEVER include the thesis
  (complaint detection). Phone left out because the repo is public; their resume email is OK'd. Don't publish that PDF: it has the thesis.

## Phases
- [x] 0 Mockups (palettes, settings, station). [x] 1 Colour test (evaluator PASS).
- [~] 2 Diorama v1: station, girl on the sign, phone girl, sleeping cat, second lamp post done and pushed.
  Left: click-her spots, then 2c (train + GitHub + hotspots).
- [ ] 3 VN text box + sections. [ ] 4 Plain view + resume PDF + mobile. [ ] 5 Polish (deploy only if asked).

## Waiting on the user
- OK on the station look, and whether to commit it. (Better projects are still being made: keep Hubas and Manga Shelf in content.json as stand-ins, don't ask again;
  the user will say when new ones are ready.)

## Known loose ends
- Delete `public/preview/character.html` before deploy (dev-only).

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
  to renew or move it (~$12/yr elsewhere). Plan: free Cloudflare Pages (25 MiB per file; our biggest is ~19 MB), not set up.
- Before deploy, ask to remove unused `character-elizabeth.vrm`.

## Next step: WAITING for the user's OK on the station look (in the real scene, NOT committed)
User chose (2026-12-22) mockup C's open layout with B's wood, tiles and paper, then asked for a lit commit board and a more real
Japanese station. Done: station house (`StationHouse.jsx`), signs and lit board (`signs.jsx`), edge tiles, blossom tree, shelter
ends fixed, plain colours merged into one material (`batch.jsx`). Check PASS: 125 draw calls, 97k triangles (limit 100k!), 60 fps.
1. Dev switches: `?names` shows section labels, `?spot=bench|board|lamppost` moves her. Shots: `.eval/tools/` spots, draft, quick, close.
2. Left on the look: real GitHub data (squares in `signs.jsx` are copied by eye), phone framing (station small), one track pole
   crosses the name sign from straight in front.
3. Then build: hover glow + names, click an object -> text box, click her -> smirk/wink -> fade -> next spot (`dim` is per spot and
   set once at load, so it must become switchable). Full evaluator round before the phase is called done.
4. Never commit raw .fbx; old sitting-idle.fbx is in git history: ask before rewriting it.
