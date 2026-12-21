---
name: accessibility
description: Accessibility rules for the 3D scene, the VN text box and the plain view. Read before UI work; the evaluator checks these every phase.
---

# Accessibility

- **Keyboard path to everything.** A visually hidden but focusable nav (or a visible section list) lets keyboard users
  open every section without the 3D scene. Tab order is logical and focus is visible (accent outline).
- **Text box:** `role="dialog"` with `aria-label` set to the section name. Focus moves into it on open and returns on close.
  Esc closes it. Text sits in a live region only after typing finishes, so screen readers don't hear one letter at a time.
- **Canvas:** `aria-hidden` on the `<canvas>`, plus a text alternative (the nav or plain view) for its content.
- **Contrast:** text vs panel at least 4.5:1, so check it per palette. Body text at least 16px. Don't rely on colour alone
  for hover or active states.
- **Motion:** respect `prefers-reduced-motion`. No typewriter, no camera fly-to, slow or no auto-rotate.
- **Plain view** is real semantic HTML (`h1`/`h2`, lists, links), works with no WebGL, and is reachable by the always-visible
  [Plain view] button. If WebGL isn't available, show the plain view automatically.
- Links to GitHub and the resume have meaningful text, not "click here".
