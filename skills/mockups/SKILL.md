---
name: mockups
description: How to make design mockups for this site before building. Static HTML/CSS screens with an SVG-drawn painted night street, one page per palette, shown inline in the Orca chat and kept in mockups/. Use whenever the user asks to see mockups, compare looks, or preview a design change.
---

# Mockups

Read `frontend-design` (design process and things to avoid) and `moonlit-style-guide` first.

## What a mockup set is
One self-contained HTML file per option (palette or layout variant) in `mockups/`, named
`mockups/<topic>-<variant>.html` (e.g. `mockups/palette-moonlit.html`). Each file shows these screens:
1. **Landing**: full scene, name, [Resume PDF] / [Plain view] links, one hover label on an object.
2. **Section open**: the VN text box open on a section with real-looking content (e.g. Projects cards).
3. **Plain view**: the recruiter page, semantic and readable.
4. **Phone**: 390×844 frame with the text box open.
Add a small palette strip (named hex swatches) at the top so the user sees the exact colours.

## How to draw the scene
- An inline SVG in the painted anime style: stepped (cel-style) sky bands rather than smooth gradients, flat colour layers,
  dark ink outlines (`stroke` = ink colour, 2–4px), flat painted shadow shapes, a glowing moon (concentric
  translucent halos), and lit windows and lamps with soft radial glow.
- The same SVG is reused across screens. The phone crops it with `preserveAspectRatio="xMidYMid slice"`.
- Generate variants from one template (a small node script that swaps palette tokens), not by hand-copying.

## Rules
- No external images; Google Fonts are allowed. No scripts are needed in the page.
- Don't size anything to `100vh`, and don't pad `body` (Orca fits the frame).
- Use real-looking placeholder copy, written in the site's voice, not lorem ipsum.
- Mark placeholders the user must replace (name, projects) clearly in the summary, not in the design.

## Showing them
1. Copy each file into `$ORCA_CHAT_SCRATCH_DIR` under a new unique name.
2. Show inline with `::orca-visual{file="<name>.html" title="<title>"}` (max 8 per reply).
3. Optional PNG: `npx playwright screenshot --full-page mockups/<file>.html mockups/<file>.png`.
4. Ask the user to pick or comment. The chosen tokens go into `moonlit-style-guide`.
