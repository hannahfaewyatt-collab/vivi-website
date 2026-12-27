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

Canonical, Open Graph, sitemap, and robots URLs currently use:

`https://hannahfaewyatt-collab.github.io/vivi-website/`

After `vivi-online.com` is registered and the CNAME is set, switch those absolute URLs to `https://vivi-online.com/`.
