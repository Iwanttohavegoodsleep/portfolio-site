# Skills

A *skill* is a short rulebook (`skills/<name>/SKILL.md`) an agent reads before working on one area.
Agreed with the user on 2026-12-21.

| Skill | Read by | Covers |
|-------|---------|--------|
| [`moonlit-style-guide`](moonlit-style-guide/SKILL.md) | builder, evaluator | Palette (after the Phase 1 pick), fonts, lighting, mood do's and don'ts |
| [`r3f-diorama`](r3f-diorama/SKILL.md) | builder | 3D scene with React Three Fiber + drei, clickable hotspots, performance budget |
| [`vn-textbox`](vn-textbox/SKILL.md) | builder | Text box structure, typewriter, advance, skip, keyboard |
| [`visual-eval`](visual-eval/SKILL.md) | evaluator, builder | Test procedure, builder↔evaluator loop, PASS/FAIL report format |
| [`accessibility`](accessibility/SKILL.md) | builder, evaluator | Keyboard, screen reader, contrast, reduced motion, no-WebGL fallback |
| [`seo-sharing`](seo-sharing/SKILL.md) | builder | Title, meta description, link-preview image, favicon |
| [`frontend-design`](frontend-design/SKILL.md) | orchestrator, builder | Anthropic's official design skill (Apache-2.0, from github.com/anthropics/skills): design plan, palette, type, avoiding generic AI looks |
| [`mockups`](mockups/SKILL.md) | orchestrator | Making mockup pages per palette/variant, shown inline in chat, kept in `mockups/` |
| [`brainstorming`](brainstorming/SKILL.md) | orchestrator | Brainstorming skill copied from the MIT-licensed Superpowers plugin (Jesse Vincent), without the rest of the plugin; hands back to plan mode when done |
| [`catchup`](catchup/SKILL.md) | orchestrator | Resume after /clear from `STATUS.md` (cheap), and keep `STATUS.md` up to date |
| [`deploy`](deploy/SKILL.md) | orchestrator | GitHub Pages via GitHub Actions (only after user approval) |

Not chosen for now: `resume-content` (the user provides their own details).
