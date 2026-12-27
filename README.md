# ViVi Online

Official site for **ViVi Online** (Hannah Fae Wyatt) — electroclash, dark pop, and indie sleaze from Los Angeles.

## Live pages

- `/` — current site: aqua handheld boot sequence, then the Frutiger Aero channel hub
- `/links/` — redirects to `/` so existing Instagram bio links keep working
- `/archive/` — the previous MySpace-style site, preserved intact

## Edit links

Streaming and social URLs live as static anchors in `index.html`, so crawlers and instant loads can see them without JavaScript.

## Hosting

GitHub Pages deploys from `main` via `.github/workflows/pages.yml`.

The custom domain is `vivi-online.com`. The deployed root includes a `CNAME` file with that hostname, and canonical, Open Graph, sitemap, and robots URLs use `https://vivi-online.com/`.
