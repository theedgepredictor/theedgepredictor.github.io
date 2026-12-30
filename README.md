# edge-predictor-web

Next.js (App Router), Tailwind CSS and shadcn/ui. Pages live under `/{sport}/{league}`.
See [Data files](docs/data-shape.md) for the JSON format and local data setup.

`npm ci`, then `npm run dev`. Use `npm test` and `npm run lint` to check the app.

## Static export

`STATIC_EXPORT=1 npm run build` writes the site to `out/`. Set `BASE_PATH=/folder` when
hosting under a folder. Configure the host to serve the exported `404.html` for missing
paths so new game, player and lesson links render at their original addresses. For these
links GitHub Pages serves that file with HTTP 404, and the browser renders the detail.

## GitHub Pages

| Workflow | When | What it updates |
| --- | --- | --- |
| [Refresh NFL data](.github/workflows/refresh-data.yml) | Hourly from September 1 to February 16, or manually | The `data` branch, one commit per NFL week |
| [Publish site](.github/workflows/publish.yml) | Manually from `main` | The GitHub Pages site build |

On the first rollout, run **Refresh NFL data** and wait for it to succeed. Then run
**Publish site**. Subsequent data refreshes reach the live site through the feed.
Run **Publish site** when deploying site code changes.