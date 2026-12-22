---
name: vn-textbox
description: Behaviour and structure of the visual-novel style dialogue box that shows each resume section. Read before working on the text box or section content display.
---

> **RETIRED 2026-12-22.** The text box was replaced by section objects (`mockups/panels-b.html`). Don't build from this file.


# VN text box

## Structure
```
┌─[ name tag ]─────────────────────────────────────────┐
│ Line of text typing itself out…                      │
│                                                      │
│ [link / project card row when relevant]            ▼ │
└──────────────────────────────────────── [Skip][Close]┘
```
- Fixed to the bottom of the screen and full width with margins. Slides in and out with `motion` (`AnimatePresence`).
- Name tag: the speaker/section label (e.g. "About", or a narrator name from `content.json`).

## Content
- All text comes from `src/content.json`. Each section is an array of "pages" (lines). A page can hold
  plain text and optional `links` or `items` (project cards: title, one-line description, tech, links).
- No copy hardcoded in components.

## Behaviour
- Typewriter: about 30–40 chars/sec. Click, tap, Space or Enter while typing shows the full page instantly;
  pressing again goes to the next page. On the last page, ▼ becomes ✕ (close).
- ▼ blinks only when the page is fully shown.
- Esc closes. "Skip" shows all pages at once as a scrollable list (good for recruiters).
- Open it by clicking a hotspot in the scene. Opening another section replaces the content.
- Respect `prefers-reduced-motion`: no typewriter (show text instantly) and no slide animation.

## Don't
- Don't block the whole screen. The scene stays visible above the box.
- No autoplaying sound.
