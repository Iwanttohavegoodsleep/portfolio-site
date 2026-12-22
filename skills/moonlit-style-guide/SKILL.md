---
name: moonlit-style-guide
description: Visual identity for the site. Palette, fonts, lighting and mood rules. Read before any visual or UI work; the evaluator checks builds against it.
---

# Moonlit style guide

> **Chosen palette: "Midnight blue"**, picked by the user on 2026-12-21 as "Twilight fade"
> and revised to full midnight in phase 2a step A (the twilight version read as dusk).
> Reference mockup: `mockups/station.html`.

## Mood
- Quiet, midnight, a little lonely, beautiful. A huge pale moon is the main light and focal point.
- Restraint: mostly dark blue tones, one accent colour used sparingly (selected item, links).
- Original work only. No characters, logos, art, music or text from any existing visual novel.

## Palette: Midnight blue
Near-black navy at the top fading into a moonlit blue haze at the horizon, dark navy below.
Cool silver-blue moonlight; warm amber lamps, lit windows, the vending machine glow and the gold
safety line are small warm accents against the blue night.
**No crimson or red anywhere** (the user dislikes it). **No gold, amber, sepia or brown in the sky
or background** — blues and silvers only there.

| Role | Name | Hex |
|------|------|-----|
| Sky top | Near-black navy | `#070A1A` |
| Sky band 2 | Deep blue | `#121A3A` |
| Sky band 3 | Night blue | `#1B2A4E` |
| Sky horizon / fog | Moonlit haze | `#2A3A66` |
| Sky below horizon | Dark navy | `#0A0E1F` |
| Distant silhouettes | Dark navy | `#151C36` |
| Ink (outlines) | Ink | `#0A0C14` |
| Moon | Moon silver | `#F1F3FA` |
| Moon halo | Silver-blue glow | `#A9BEE8` |
| Stars | Star white | `#E8ECF6` |
| Cel clouds | Cloud blue | `#4A5D8C` |
| Walls / wall shade | Cool stone | `#3D4360` / `#2C3149` |
| Roofs | Night roof | `#1B2038` |
| Ground slab / front | Moonlit ground | `#2E3350` / `#171C30` |
| Windows (lit) | Lamp amber | `#FFC266` |
| Windows (dark) | Dark window | `#141A2E` |
| Lamp light | Soft amber | `#FFD08A` |
| River water / sheen | Deep water blue | `#1A2750` / `#2E4270` |
| River mist | Mist blue | `#8FA3C8` |
| UI accent (only accent) | Old gold | `#C79A3E` |
| UI panel | Night plum glass | `rgba(22,18,30,0.90)` |
| UI text | Parchment | `#EFE3C8` |
| UI muted | Faded ink | `#B9A98E` |
| Page background (plain view) | Dusk | `#161220` |

Define every colour once in `src/theme.js` and import it everywhere. Nothing hardcoded in components.
The sky is stepped (cel-style bands, top to horizon), not a smooth gradient.

## Typography
- Object headings, name: **Shippori Mincho** (400/600/800). Small UI labels and the plain view body:
  **Zen Kaku Gothic New** (400/500). No other families.
- Name is set horizontally at the top-left in readable text (Shippori Mincho), as in the reference.
- Body text in the section objects: at least 18px on desktop and 16px on mobile, line-height 1.6 or more.

## Render style
Anime / painted, like a visual-novel background you can rotate: cel-shaded toon materials, thin ink
outlines, flat painted shadows, glowing moon and windows. Never blocky voxel or plain low-poly. See `r3f-diorama`.

## Lighting (3D)
- Moonlight: a cool directional light from the moon's direction, plus a soft low ambient light. Keep the night dark:
  if a spot is hard to see, add a small visible lamp there instead of raising the overall light.
- Warm point lights in lamps and windows for contrast. Bloom only on emissive things (moon, lamps, windows).
- Fog fades the diorama edges into the moonlit horizon blue `#2A3A66`.

## UI
- Sections open as station objects, not panels. Reference: `mockups/panels-b.html` (user's pick, 2026-12-22).
  Paper objects (ticket, stamp card, Manga Shelf poster): parchment `#EFE3C8`, text `#141A2E`, muted text `#575462`, sign blue `#2B4A78`.
  Dark boards (timetable, departures): `#0C0F1B`, border `#7D5D28`, text `#FFD08A`. Phone card: `#3D5A4A`. Lockers: `#51495F`.
  Square corners, 3px ink outline, no rounded cards. The station stays visible behind, softly blurred and dimmed.
- Buttons ([Resume PDF], [Plain view]): small, text-like, low-key. No bright, rounded SaaS buttons.

## Don't
- No neon gradients, glassmorphism cards, emoji, or stock "hero section" layouts.
- No more than one accent colour on screen at once.
