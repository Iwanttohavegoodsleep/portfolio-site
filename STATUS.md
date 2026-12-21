# STATUS: where we are (read by `/catchup`)

Updated: 2026-12-21. Keep this file short (under ~80 lines). Overwrite outdated lines; don't append history.

## The user
- 3rd-year BSCS student; this is a resume site for OJT next semester.
- Checks the RUNNING site (Orca browser), never code. Likes 1–2 sentence explanations with diagrams.
- Can't picture ideas: show mockups (`skills/mockups`). Don't commit/push/delete without asking.
- Never send their email or personal details to outside services.

## Roles (Orca workers, `--worktree current`, one after the other, max 3 rounds/phase)
- Orchestrator: Claude. Builder: `--agent mistral-vibe` (model mistral-5-0-flash).
- Evaluator: `--agent antigravity --model gemini-4-hydrogen`.
- Orca CLI: `$ORCA_CLI_COMMAND` (never bare `orca`). Vibe trust already set for this folder.

## Decisions made (don't re-ask)
- Layout: 3D diorama + visual-novel text box. Stack: see AGENTS.md (three pinned 0.187.0).
- Palette: "Twilight fade" (`skills/moonlit-style-guide`). NO crimson/red anywhere.
- Look: anime cel-shaded (toon + outlines), CC0 Quaternius/Poly Haven, no blocky Kenney.
- Name: horizontal and readable. No "seeking OJT" text.
- Setting: Tsukimidai station by a river with a railway bridge. Spec: `docs/specs/2026-12-21-station-setting-design.md`.
  Final mockup: `mockups/station.html` (http://localhost:5173/mockups/station.html).
- Passing train every 2–4 min (random), she watches it; optional sound, off by default.
- Character: `public/models/character.vrm` (cute, playful, cat-like vampire girl; original, NOT Arcueid).
  Moves between 4–6 spots, expressions, eyes follow cursor. Poses ONLY from ready-made animations
  (Mixamo + VRoid VRMA). Hand-made poses were rejected as creepy; don't hand-pose.
- GitHub contribution graph for user `Iwanttohavegoodsleep` (gold shades).
- Repo: github.com/Iwanttohavegoodsleep/portfolio-site (public, branch master). Push after each approved phase.

## Phases
- [x] 0 Mockups (palettes, settings, station). [x] 1 Colour test (evaluator PASS).
- [ ] 2 Diorama v1: real 3D station + character + animations + train + hotspots + GitHub graph. PLAN IN PLAN MODE FIRST.
- [ ] 3 VN text box + sections. [ ] 4 Plain view + resume PDF + mobile. [ ] 5 Polish (deploy only if asked).

## Waiting on the user
- OK to commit + push everything since fc2687f (skills, mockups, src, models, docs, STATUS, AGENTS changes).
- Animation downloads into `~/Downloads/animations/`: Mixamo (FBX Binary, Without Skin, 30fps, In Place):
  Sitting Idle, Sitting (legs off edge), Leaning, Happy Idle, Waving, Looking Around; plus the free VRoid VRMA pack (BOOTH).

## Known loose ends
- `skills/moonlit-style-guide` still says the name is vertical; it should be horizontal.
- Shrink `character.vrm` (19.8 MB) to under 6 MB with `npx @gltf-transform/cli`.
- Delete `public/preview/character.html` before deploy (dev-only).

## Running things
- Dev server: `npm run dev -- --port 5173 --strictPort` in Orca terminal "site dev server". Check it's alive before linking.
- Screenshots: puppeteer-core in /tmp/pwcheck (may be gone after reboot), Chromium in ~/.cache/ms-playwright, `--no-sandbox`.
- Evaluator/builder reports: `.eval/` (gitignored).

## Next step
Get the user's OK to commit/push, then enter plan mode for Phase 2.
