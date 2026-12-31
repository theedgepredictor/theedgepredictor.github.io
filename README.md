# edge-predictor-web

Next.js (App Router), Tailwind CSS and shadcn/ui. Pages live under `/{sport}/{league}` and read plain JSON from the NFL feature store ([data contract](docs/data-shape.md)).

`npm run dev`, or `npm run build` then `npm start`. `npm test` and `npm run lint` check it.

## Static export

`STATIC_EXPORT=1 npm run build` writes the whole site to `out/`, for any static host. Set `BASE_PATH=/folder` when the site lives under a folder. The static export contains page routes and retained legacy addresses. NFL JSON loads in the browser after the page opens.

`.github/workflows/publish.yml` publishes the site on changes to `main` or on a manual run from `main`. The NFL feature store publishes the data separately.
