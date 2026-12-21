---
name: deploy
description: Publishing the site to GitHub Pages with GitHub Actions. Read only when the orchestrator says the user approved deployment.
---

# Deploy to GitHub Pages

Only when the user approves. Workers never push; the orchestrator does.

1. `vite.config.js`: `base: '/portfolio-site/'` (repo name). Use `import.meta.env.BASE_URL` for asset
   paths in code (models, resume.pdf), so they work under the sub-path.
2. Add `.github/workflows/deploy.yml` using the official actions:
   `actions/checkout` → `actions/setup-node` (node 22, npm cache) → `npm ci` → `npm run build` →
   `actions/configure-pages` → `actions/upload-pages-artifact` (path `dist`) → `actions/deploy-pages`.
   Trigger: push to `master`, plus `workflow_dispatch`. Permissions: `pages: write`, `id-token: write`.
3. Enable Pages with "GitHub Actions" as the source:
   `gh api -X POST repos/Iwanttohavegoodsleep/portfolio-site/pages -f build_type=workflow`.
4. After pushing: `gh run watch` until green, then open
   https://iwanttohavegoodsleep.github.io/portfolio-site/ and check that the scene, the text box, the [Resume PDF] link and the plain view all
   work (no 404s on assets).
5. Update `og:url` and `og:image` in `index.html` to the live URL.
