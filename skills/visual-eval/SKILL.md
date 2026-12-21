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
2. `npm run dev` (background), then open http://localhost:5173 with a headless browser
   (Playwright: `npx playwright screenshot` or a small script in `.eval/`).
3. Screenshot desktop 1440×900 and mobile 390×844 → `.eval/<phase>-desktop.png`, `.eval/<phase>-mobile.png`.
   Also screenshot each interactive state the spec lists (e.g. text box open, each palette).
4. Collect the browser console. Any error, or a warning from our code → FAIL.
5. Check every acceptance item in the spec. Also check `moonlit-style-guide` and `accessibility`.
6. Stop the dev server.

## Report format (exactly this)
```
RESULT: PASS | FAIL
BUILD: ok | <error summary>
CONSOLE: clean | <errors>
ACCEPTANCE:
  1. <item> — ok | FAIL: <what's wrong, where>
  ...
STYLE/A11Y NOTES: <short>
FIXES (if FAIL), most important first:
  1. <concrete fix>
SCREENSHOTS: .eval/...
```
Be specific and visual ("moon is hidden behind house at default camera angle"), not vague ("looks off").
