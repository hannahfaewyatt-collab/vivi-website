# ViVi Online

Official site for ViVi Online, served at [https://vivi-online.com/](https://vivi-online.com/).

The OG MySpace profile lives at the site root. Old Instagram bio links to `/links/` redirect to `/`.

## Local preview

```
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/`.

## Links

Edit the `LINKS` list near the bottom of `index.html`. Buttons with an empty `url` stay hidden.

## Custom domain

GitHub Pages uses the root `CNAME` file (`vivi-online.com`). `.github/workflows/pages.yml` deploys the repository root.
