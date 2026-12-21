# STATUS: where we are (read by `/catchup`)

Updated: 2026-12-21. Keep this file short (under ~80 lines). Overwrite outdated lines; don't append history.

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
- Layout: 3D diorama + visual-novel text box. Stack: see AGENTS.md (three pinned 0.187.0).
- Palette: "Twilight fade" (`skills/moonlit-style-guide`). NO crimson/red anywhere.
- Look: anime cel-shaded (toon + outlines), CC0 Quaternius/Poly Haven, no blocky Kenney.
- Name: horizontal and readable. No "seeking OJT" text.
- Setting: Tsukimidai station by a river with a railway bridge. Spec: `docs/specs/2026-12-21-station-setting-design.md`.
  Final mockup: `mockups/station.html` (http://localhost:5173/mockups/station.html).
- Scene: OPTION A chosen (polished stage, ±45°, fuller dressing, far city real) + much softer glow. Spec .eval/specs/phase2a-stepC.md.
- User said the scene felt lacking; camera felt limited; far city looked fake when rotated.
- Passing train every 2–4 min (random), she watches it; optional sound, off by default.
- Character: `public/models/character.vrm` (cute, playful, cat-like vampire girl; original, NOT Arcueid).
  Moves between 4–6 spots, expressions, eyes follow cursor. Poses ONLY from ready-made animations
  (Mixamo ONLY; the user said no VRoid pack). Hand-made poses were rejected as creepy; don't hand-pose.
- GitHub contribution graph for user `Iwanttohavegoodsleep` (gold shades).
- Loop: Claude relays Vibe → Antigravity → Vibe fixes AUTOMATICALLY (no asking between rounds). Only stop for the user
  with a live site to check or a real decision. Workers can't message each other; everything goes through Claude.
- Checks: `npm run check` (scripts/check.mjs, Playwright, real RTX 3050 GPU headless). Limits ≤150 draw calls,
  ≤100k tris, ≥50 fps desktop, ≥30 slow-phone. Evaluator also looks in the Orca browser (needs pane visible).
  After step B: 140 draw calls, 36.5k tris, 60 fps (verified).
- Midnight, not dusk: background (sky, fog, far city, hills, halo) blue/silver only, NO gold/brown. Lamps,
  windows and the safety line stay warm. Replaces the warm horizon of "Twilight fade".
- User wants a fuller scene: all 4 → step A (midnight sky, clouds, river mist + reflection, fuller town)
  then step B (small props, CC0 models, draw-call reduction via instancing).
- Repo: github.com/Iwanttohavegoodsleep/portfolio-site (public, branch master). Push after each approved phase.

## Phases
- [x] 0 Mockups (palettes, settings, station). [x] 1 Colour test (evaluator PASS).
- [~] 2 Diorama v1 (2a + 2b test DONE, pushed) (plan approved, in the Claude plan file): 2a station scene (BUILT by Vibe ctx_cd73d66b2d1a; round 2 PASS (.eval/phase2a-eval2-report.md); WAITING for user to view live site;
  spec .eval/specs/phase2a.md; gaps: orbit ±26° not ±35°, payphone teal #3D5A4A off-palette, no GLB models) → 2b girl (needs animations) → 2c train + GitHub + hotspots. Push after user OKs.
- [ ] 3 VN text box + sections. [ ] 4 Plain view + resume PDF + mobile. [ ] 5 Polish (deploy only if asked).

## Waiting on the user
- Look at the cat + moved poles live. Then: go-ahead for full 2b (5 spots, teleport, reactions).
  (Mixamo FBX clips in `~/Downloads/animations/`, X Bot rig; ignore `vroid/`.)

## Known loose ends
- Shrink `character.vrm` (19.8 MB) to under 6 MB with `npx @gltf-transform/cli`.
- Delete `public/preview/character.html` before deploy (dev-only).

## Running things
- If :5173 shows a blank page after a worker edit, `touch` the file: Vite can miss a worker's last save.
- Dev server: `npm run dev -- --port 5173 --strictPort` in Orca terminal "site dev server". Check it's alive before linking.
- Screenshots: puppeteer-core in /tmp/pwcheck (may be gone after reboot), Chromium in ~/.cache/ms-playwright, `--no-sandbox`.
- Evaluator/builder reports: `.eval/` (gitignored).

## Next step
Phase 2a + 2b test + fix 1 COMMITTED + PUSHED (145 calls, 95.7k tris; checked by me on :5173, fix 1 not by Antigravity).
Next: full 2b (girl at 5 spots, blink-teleport, click reactions; uses remaining Mixamo clips) → 2c (train, GitHub, hotspots).
Before 2c: free triangle budget (girl = 55k of 95.7k; 5 draw calls headroom).
Leftover: moon can touch top HUD at combined camera extremes (user not asked yet; suggest a slightly smaller moon).
