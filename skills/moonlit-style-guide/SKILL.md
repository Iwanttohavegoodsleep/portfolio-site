---
name: moonlit-style-guide
description: Visual identity for the site. Palette, fonts, lighting and mood rules. Read before any visual or UI work; the evaluator checks builds against it.
---

# Moonlit style guide

> **Chosen palette: "Twilight fade" (Blend F)**, picked by the user on 2026-12-21.
> Reference mockup: `mockups/palette-blend-twilight.html`.

## Mood
- Quiet, late night, a little lonely, beautiful. A huge pale moon is the main light and focal point.
- Restraint: mostly dark tones, one accent colour used sparingly (selected item, ▼ indicator, links).
- Original work only. No characters, logos, art, music or text from any existing visual novel.

## Palette: Twilight fade
Deep blue night at the top fading into a warm sepia horizon. Warm amber light, silver moon, gold accent.
**No crimson or red anywhere** (the user dislikes it).

| Role | Name | Hex |
|------|------|-----|
| Sky top | Night indigo | `#0E1430` |
| Sky band 2 | Deep dusk | `#1C2147` |
| Sky band 3 | Violet dusk | `#3A3043` |
| Sky horizon / fog | Sepia horizon | `#5A4230` |
| Distant silhouettes | Burnt umber | `#20180F` |
| Ink (outlines) | Ink | `#0C0A10` |
| Moon | Moon silver | `#F1F3FA` |
| Moon halo | Old parchment glow | `#D9C49A` |
| Stars | Star white | `#E8E4F2` |
| Walls / wall shade | Warm stone | `#4A3C3A` / `#372C2B` |
| Roofs | Night roof | `#1F1C2C` |
| Ground slab / front | Dusk ground | `#3B3242` / `#221C26` |
| Windows | Lamp amber | `#FFC266` |
| Lamp light | Soft amber | `#FFD08A` |
| UI accent (only accent) | Old gold | `#C79A3E` |
| UI panel | Night plum glass | `rgba(22,18,30,0.90)` |
| UI text | Parchment | `#EFE3C8` |
| UI muted | Faded ink | `#B9A98E` |
| Page background (plain view) | Dusk | `#161220` |

Define every colour once in `src/theme.js` and import it everywhere. Nothing hardcoded in components.
The sky is stepped (cel-style bands, top to horizon), not a smooth gradient.

## Typography
- Text box, headings, name: **Shippori Mincho** (400/600/800). Small UI labels and the plain view body:
  **Zen Kaku Gothic New** (400/500). No other families.
- Name is set vertically (`writing-mode: vertical-rl`) at the top-left, as in the mockups.
- Body text in the box: at least 18px on desktop and 16px on mobile, line-height 1.6 or more.

## Render style
Anime / painted, like a visual-novel background you can rotate: cel-shaded toon materials, thin ink
outlines, flat painted shadows, glowing moon and windows. Never blocky voxel or plain low-poly. See `r3f-diorama`.

## Lighting (3D)
- Moonlight: a cool directional light from the moon's direction, plus a soft low ambient light.
- Warm point lights in lamps and windows for contrast. Bloom only on emissive things (moon, lamps, windows).
- Fog fades the diorama edges into the sepia horizon colour `#5A4230`.

## UI
- Text box: semi-transparent dark panel, thin 1px accent border or inner line, small name-tag tab,
  blinking ▼ bottom-right.
- Buttons ([Resume PDF], [Plain view]): small, text-like, low-key. No bright, rounded SaaS buttons.

## Don't
- No neon gradients, glassmorphism cards, emoji, or stock "hero section" layouts.
- No more than one accent colour on screen at once.
