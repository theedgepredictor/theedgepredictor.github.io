# edge-predictor-web

Next.js (App Router), Tailwind CSS and shadcn/ui. Pages live under `/{sport}/{league}` and the data in `public/data/{sport}/{league}` is served as plain files ([docs/data-shape.md](docs/data-shape.md)).

`npm run dev`, or `npm run build` then `npm start`. `npm test` and `npm run lint` check it.

## Static export

`STATIC_EXPORT=1 npm run build` writes the whole site to `out/`, for any static host. Set `BASE_PATH=/folder` when the site lives under a folder. Every address is listed at build time from `public/data`, so new data means a new build. Everything in `public/` ends up in `out/`.

`.github/workflows/publish.yml` runs hourly from September to February 16. It rebuilds the data from the public `nfl-model-store` (`scripts/update_data.py`), prop lines from `odds-data` and the paper bets on them included, publishes to GitHub Pages only when something changed, and keeps the data on the `data` branch, one commit per week. Running it by hand publishes either way.
