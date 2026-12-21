# Skills: proposed (for discussion)

A *skill* is a short instruction file (`skills/<name>/SKILL.md`) that an agent reads before it works on
one area. It keeps the builder and evaluator consistent across rounds.
Nothing below is written yet. We agree on the list first.

| # | Skill | Used by | What it covers | Status |
|---|-------|---------|----------------|--------|
| 1 | `moonlit-style-guide` | builder, evaluator | Palette, fonts, lighting, mood do's and don'ts | waits on colour pick (phase 1) |
| 2 | `r3f-diorama` | builder | Building and lighting the scene with React Three Fiber + drei, clickable objects, performance limits | proposed |
| 3 | `vn-textbox` | builder | Text box behaviour: typewriter, click/tap to advance, ▼ indicator, name tag, skip, keyboard | proposed |
| 4 | `resume-content` | builder, orchestrator | What OJT recruiters look for, section order, `content.json` shape, PDF | proposed |
| 5 | `visual-eval` | evaluator | Run build/dev, desktop + mobile screenshots, console check, PASS/FAIL report format | proposed |
| 6 | `build-eval-loop` | all | Spec format, handoff, max 3 rounds, what gets reported back | proposed |

## Questions to discuss
- Is anything missing (e.g. accessibility, SEO/meta tags, deployment)?
- Should 5 and 6 merge into one?
