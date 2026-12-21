# AGENTS.md: Moonlit Diorama Resume Site

## Project
A resume/portfolio website for a 3rd-year BSCS student applying for OJT (on-the-job training).
The visitor sees a small **3D moonlit night-street diorama** they can rotate and zoom. Clicking an
object opens a **visual-novel (VN) style text box** that types out that section.

The mood is *inspired by* classic moonlit visual novels: huge pale moon, quiet night town, gothic
calm, VN text box with a name tag and ▼ advance indicator.
**Do not use any existing game's characters, art, logos, music or text.** Everything must be original
or CC0.

## Roles

```
USER ─ checks the live site, approves phases
  ▲
ORCHESTRATOR (Claude) ─ writes task specs, runs the loop, opens the live site for the user
  │ spec                         ▲ PASS / FAIL report
  ▼                              │
BUILDER (Mistral Vibe) ──build──► EVALUATOR (Antigravity, Gemini Hydrogen)
        ◄──── FAIL + fix list ───
```

- **Builder**: implements the task spec. Writes code only inside this repo. Doesn't commit or push.
  When done, reports: what changed, how to run it, and any known gaps.
- **Evaluator**: doesn't write feature code. Runs `npm install` (if needed), `npm run build`,
  and `npm run dev`. Opens the site, screenshots desktop (1440×900) and mobile (390×844), checks the
  browser console, and checks every item in the spec's acceptance list.
  Reports `PASS` or `FAIL` with a numbered fix list. Saves screenshots to `.eval/` (gitignored).
- **Orchestrator**: max 3 builder↔evaluator rounds per phase, then steps in itself.

## Stack (use existing libraries, don't hand-roll)
- Vite + React (JavaScript), npm
- `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`
- `motion` (framer-motion) for UI animation
- Assets: CC0 models from Quaternius / Poly Haven (no blocky Kenney-style packs), the VRoid character in `public/models/`, Mixamo/VRoid animations in `public/animations/`. Record every source in `public/CREDITS.md`.
- All site text lives in `src/content.json`. Components read from it; no copy hardcoded in components.

## Site map
Setting: Tsukimidai station by a river (see `docs/specs/2026-12-21-station-setting-design.md`).
Scene object → section: name board = About, shelter = Projects, timetable = Education,
vending machine = GitHub, phone = Contact, lamp post = Skills.
These are always visible: **[Resume PDF]** (`public/resume.pdf`) and **[Plain view]** (simple readable HTML
page of the same content, for slow devices and recruiters).

## Rules
- No `git commit` / `git push`. The orchestrator commits after the user approves.
- Keep it simple: no extra frameworks, state libraries or backends unless the spec asks.
- Performance: keep the scene smooth on a mid-range laptop. Cap DPR at 2 and keep the poly count low.
- Must work on mobile (touch to rotate, tap to open, text box readable).
- No console errors. `npm run build` must succeed.
- Project skills live in `skills/` (index: `skills/README.md`). Read the relevant `SKILL.md` before
  working on that area. The evaluator always reads `visual-eval`, `moonlit-style-guide` and `accessibility`.

## Commands
- `npm run dev`: local dev server (Vite, default http://localhost:5173)
- `npm run build`: production build into `dist/`
