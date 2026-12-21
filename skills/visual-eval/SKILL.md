---
name: visual-eval
description: The evaluator's procedure and the builder↔evaluator loop. How to test a phase, what to check, and the exact PASS/FAIL report format. Read this if you are the evaluator, or before handing off as the builder.
---

# Visual evaluation + build/eval loop

## Loop
```
orchestrator spec ─► builder ─► evaluator ─► PASS → orchestrator opens live site for the user
                        ▲            │
                        └─ FAIL list ┘   (max 3 rounds, then orchestrator steps in)
```
- The builder ends its turn with: what changed (short), how to run it, known gaps.
- The evaluator doesn't fix feature code. It may only run commands and write files in `.eval/`.

## Evaluator procedure
1. `npm install` (if needed), then `npm run build`. Any error → FAIL.
2. Start your own dev server on a free port: `npm run dev -- --port 5174 --strictPort` (background).
   Never use or kill the user's server on :5173. Stop yours when done.
3. Run **`npm run check -- --url http://localhost:5174 --name <phase>`**. Don't write your own
   screenshot/perf scripts. It uses the user's real GPU (RTX 3050, headless, no windows) and:
   - saves `.eval/<phase>-desktop.png` (1440×900) and `.eval/<phase>-mobile.png` (390×844)
   - collects console errors/warnings
   - measures FPS while rotating, draw calls and triangles; plus a "slow phone" pass (mobile, CPU 4× slower)
   - prints PASS/FAIL per limit and writes `.eval/<phase>-check.json`
   Limits: desktop ≥ 50 fps, slow phone ≥ 30 fps, **≤ 150 draw calls**, ≤ 100k triangles. Any FAIL → FAIL.
   Note: the GPU is far stronger than a phone's, so draw calls are the real phone-lag signal, not the fps.
4. For extra states the spec lists (rotation limits, zoom, text box open…), screenshot with your own
   Playwright code in `.eval/`, launched like `scripts/check.mjs` (same `--use-angle=gl` args).
5. **Orca browser check** (the user's own browser): open the site with the Orca CLI
   (`$ORCA_CLI_COMMAND tab create --url http://localhost:5174`, then `$ORCA_CLI_COMMAND screenshot`,
   `$ORCA_CLI_COMMAND eval --expression '...'`). Close the tab you created when done. Screenshots only work
   while the Orca browser pane is visible; if it times out, say so in the report (not a FAIL).
6. Check every acceptance item in the spec. Also check `moonlit-style-guide` and `accessibility`.

## Builder before saying "done"
Run `npm run build` and `npm run check -- --url http://localhost:5174 --name <phase>-builder` on your own
dev server (port 5174). Put its PASS/FAIL table in your report.

## Report format (exactly this)
```
RESULT: PASS | FAIL
BUILD: ok | <error summary>
CONSOLE: clean | <errors>
PERF: <the npm run check table: fps desktop / slow phone, draw calls, triangles>
ORCA: <screenshot path, or "pane not visible">
ACCEPTANCE:
  1. <item> — ok | FAIL: <what's wrong, where>
  ...
STYLE/A11Y NOTES: <short>
FIXES (if FAIL), most important first:
  1. <concrete fix>
SCREENSHOTS: .eval/...
```
Be specific and visual ("moon is hidden behind house at default camera angle"), not vague ("looks off").
