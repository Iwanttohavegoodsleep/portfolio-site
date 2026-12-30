# AGENTS.md: Moonlit Diorama Resume Site

## Project
A resume/portfolio website for a 3rd-year BSCS student applying for OJT (on-the-job training).
The visitor sees a small **3D midnight riverside-station diorama** they can rotate and zoom. Clicking
an object glides the camera to it and **brings that object up close**: a ticket, posters, lockers, a stamp card. Each shows one section.

The mood is *inspired by* classic moonlit visual novels: huge pale moon, quiet night town, gothic
calm. There is no text box (removed 2026-12-22): sections open as objects, see `mockups/panels-b.html`.
**Do not use any existing game's characters, art, logos, music or text.** Everything must be original, CC0,
or licensed for this use (for example CC BY). Record source, licence and required credit in `public/CREDITS.md`.

## Roles

```
USER ─ checks the live site, approves phases
  ▲
ORCHESTRATOR (Claude) ─ writes specs, does small fixes, relays messages, opens the live site for the user
  │ spec / fix list        ▲ report            │ "evaluate"        ▲ PASS / FAIL
  ▼                        │                   ▼                   │
BUILDER (Mistral Vibe) ────┘           EVALUATOR (Antigravity) ────┘
```
Workers don't message each other: the orchestrator relays builder → evaluator → builder (fixes)
automatically, without stopping for the user between rounds.

- **Builder**: implements the task spec. Writes code only inside this repo. Doesn't commit or push.
  When done, reports: what changed, how to run it, and any known gaps.
- **Evaluator**: doesn't write feature code. Runs `npm run build`, its own dev server on :5174,
  `npm run check` (screenshots, console, real-GPU FPS/draw calls/triangles) and a look in the user's
  Orca browser, then checks every item in the spec's acceptance list (procedure: `skills/visual-eval`).
  Reports `PASS` or `FAIL` with a numbered fix list. Saves screenshots to `.eval/` (gitignored).
- **Who builds:** small and medium work (fixes, mockups, the girl's animations, features in a few files) = orchestrator. Long, clear
  jobs with an approved design to copy = builder. Either way the evaluator checks features once at the end.
- **Orchestrator**: builds small and medium work itself and sends long, clear jobs to the builder. Checks its own fixes with fresh screenshots and `npm run check`; the next evaluation
  covers them too. Max 3 builder↔evaluator rounds per phase, then steps in itself.
- Only one agent edits a file at a time. Before a small fix, make sure the builder has stopped.

## Stack (use existing libraries, don't hand-roll)
- Vite + React (JavaScript), npm
- `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `@pixiv/three-vrm` (the girl)
- `motion` (framer-motion) for UI animation
- Assets: CC0 models from Quaternius / Poly Haven (no blocky Kenney-style packs), the CC BY "Sleeping Cat" (credit Psu), the VRoid character in `public/models/`, Mixamo animations in `public/animations/` as converted `.anim` files (`scripts/convert-animation.mjs`; never commit the raw `.fbx`) (no VRoid VRMA pack). Record every source in `public/CREDITS.md`.
- All site text lives in `src/content.json`. Components read from it; no copy hardcoded in components.

## Site map
Setting: Tsukimidai station by a river (see `docs/specs/2026-12-21-station-setting-design.md`).
Scene object → section, left to right: name board = About, phone = Contact, timetable = Education, shelter = Projects,
departure board = GitHub (commit graph), lockers = Skills, stamp stand = Certificates. Nothing may stand in front of these.
These are always visible: **[Resume PDF]** (`public/resume.pdf`) and **[Plain view]** (simple readable HTML
page of the same content, for slow devices and recruiters).

## Rules
- No `git commit` / `git push`. The orchestrator commits after the user approves.
- Keep it simple: no extra frameworks, state libraries or backends unless the spec asks.
- Performance: must run smoothly on phones. Limits checked by `npm run check`: ≤ 150 draw calls, ≤ 100k
  triangles, desktop ≥ 50 fps, slow-phone pass ≥ 30 fps. Use instancing/merging for repeated objects. Cap DPR at 2.
- Must work on mobile (touch to rotate, tap to open, text box readable).
- No console errors. `npm run build` must succeed.
- Project skills live in `skills/` (index: `skills/README.md`). Read the relevant `SKILL.md` before
  working on that area. The evaluator always reads `visual-eval`, `moonlit-style-guide` and `accessibility`.

## Commands
- `npm run dev`: local dev server (Vite, default http://localhost:5173)
- `npm run build`: production build into `dist/`
- `npm run check -- --url <url> --name <phase>`: screenshots + console + performance (needs a dev server)

## Lessons (mistakes made here; don't repeat them)
When something goes wrong, the orchestrator adds one line: what happened → what to do instead. Merge similar lines.
- **Conflicting spec:** the fix 3 spec offered "hands on her lap" in one section and dropped it in a later one; the
  builder used the dropped option. → When a decision changes, delete the old text. A spec holds one answer.
- **Handoffs cost more than the coding:** small features went through spec, builder, report and fix rounds, while the sleepy yawn
  took one short edit by the orchestrator. → Pick who builds by "Who builds" above; don't hand over what is quicker to do.
- **Builder judged looks alone:** Vibe is good at clear jobs, weaker at deciding whether something looks right or when to stop. →
  Give it an approved mockup to copy, and look at its first piece before it builds the rest. If that is poor, take over.
- **Test copy broke into the real cache:** a second copy of the site linked to the real `node_modules`, so its Vite rebuilt the cache
  the live servers use. → Give a test copy its own `node_modules` folder (links to each package inside), and check :5173 after.
- **Worked only on the dev server:** the builder's camera return used `window.__r3f`, a dev-only test helper, so the published site would
  have stayed stuck at the object. → Site code never uses `window.__*`. Test new features in the built site (`vite preview`) too.
- **Useful comments deleted:** rewriting App.jsx wiped the notes that explain the dress-safety camera limits. → Keep comments that say why.
- **Test tripped over itself:** a forced second yawn started before the first had ended, and slow screenshots missed the moment. →
  Wait until she is fully at rest, and hold the pose while taking a still. Check the test before blaming the code.
- **Runaway polishing:** the builder spent over 2 hours on fix 3, much of it chasing the last few dim pixels under
  the skirt. → Every spec states "good enough" and a time limit. At the limit, stop and report what's left.
- **Late check-in:** nobody looked at that run until the user asked, and a busy Vibe can't be interrupted (mail waits
  for its turn to end). → Ask for a screenshot of the basic pose or layout before any fine-tuning.
- **Blind measurement:** the skirt checker reported "clean" while skin was visible, because it masked out that area. →
  First show that a checker catches a known bad case, and look at the screenshot too. (Again 2026-12-22: the overflow check
  skipped the lockers, and they were squashed on phones.)
- **"Fixed" without looking:** the cat animation was reported fixed and was still broken. → For motion, check several
  frames from the running site before saying it works.
- **Skipped evaluation:** fixes 1 and 2 went ahead without the evaluator. → Builder work always gets evaluated.
- **Stale notes:** STATUS.md said "building" long after things changed. → Update it when work starts, finishes or
  changes direction, not only before `/clear`.
- **Checked a moment, not a while:** her legs alternated at first, but unequal swing speeds (1.75 s and 1.9 s) made them
  drift into swinging together. → Measure repeating motion for 20+ seconds.
- **Worker cleanup hit the wrong process:** the user's :5173 server was down right after a worker used `pkill`. → Stop
  only your own server, by its port or PID, and check that :5173 still answers.
- **Hid a problem by bending something else:** skin showed, so the skirt was stretched 1.5x and her knees pressed
  together; the user saw a clipped cape and "one leg". → Fix the cause (dark shorts on the body), keep natural shapes.
- **Only one part moved:** only her legs were animated, so she looked animatronic. → A living character needs
  breathing, weight shifts and a torso and head that answer the limbs (`BODY` in Character.jsx).
- **Contact by fixed angles:** her hands were posed near the sign, not on it. → Anything that touches something is
  pinned with IK every frame, and the surface must be big enough and within reach. Measure the gap in mm.
- **Judged only from close-ups:** the hands and legs passed close-up checks but looked wrong at the size the user sees.
  → Always check the default view, straight from the front, and both sides, at normal zoom.
- **Dark spot, wrong fix:** the platform was dim, so the whole scene was brightened; the user lost the night mood and her
  white hair glared. → Keep the overall light low and add a small visible lamp where it's dark, 1.5 m or more from her.
  After any light change, check face, hair, hands and platform together in the default view.
- **Uneven lanterns:** a light was hung where it helped the numbers, so it looked random to the user. → A new light must be
  an object that belongs in the scene, matches its neighbours and is placed evenly. Agree on it with the user first.
- **Flipped hair on slow loads:** physics looked fine on this fast computer only. → Also test loading with a slowed CPU.
- **Borrowed pose, wrong prop:** the lean clip was made for a wall, so against a thin post she looked like she was falling. →
  Match the clip to the object, and look at it from the default view before showing it.
- **Old version in an open tab:** her colours are set once per page load, so the user judged the old face while the new lamp
  had already appeared. → If the user's screenshot doesn't match a fresh browser, check for a stale tab before re-tuning.
- **Shrunk file bent her face:** rounded bone weights no longer added up to 100%, so her mouth crumpled, and it was only checked from far away. →
  After re-baking her, compare a close-up of her face with the approved clips (`.eval/eyes/crop.mjs`), not just the full view.
