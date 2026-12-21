---
name: seo-sharing
description: Page metadata, social link previews and favicon, so the link looks good when pasted in Messenger, LinkedIn, Discord or email. Read when touching index.html or preparing a release.
---

# SEO + sharing

In `index.html` (static tags; the site is a single page):
- `<title>`: "<Full Name> | BSCS Student · Portfolio"
- `<meta name="description">`: one sentence (who, school, seeking OJT, main skills), under 160 chars.
- Open Graph: `og:title`, `og:description`, `og:type=website`, `og:url` (the GitHub Pages URL),
  `og:image` = `public/og-image.png` at **1200×630**, a nice still of the moonlit scene plus the name. Use an absolute URL.
- Twitter card: `twitter:card=summary_large_image` and the same title, description and image.
- Favicon: a small moon icon (`public/favicon.svg`) and `apple-touch-icon` (180×180 PNG).
- `<html lang="en">`, `<meta name="theme-color">` = sky colour.
- The plain view content should exist in the HTML (or be rendered quickly) so crawlers see your name and skills.

Check: paste the deployed URL into https://www.opengraph.xyz or the LinkedIn Post Inspector and confirm the preview.
