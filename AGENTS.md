# edge-predictor-web

A Next.js website that shows NFL projections, matchups, game reviews and season chances from plain JSON files. It does no projecting.

## Where things live

- `src/app/`: routes (App Router), under `/{sport}/{league}`
- `src/views/`: one component per page, with tests
- `src/components/`: shared pieces (`ui/` is shadcn/ui)
- `src/lib/`: data loading, formatting, team colours, season chances, metric lessons and sources
- `src/lib/sports.js`: every sport and league served; the header draws itself from it
- `src/themes/`: the site's look
- `src/test/`: test stand-ins and fixtures
- `docs/data-shape.md`: shape of the data files; `docs/overview.md`: what the site does
- `scripts/example_data.py`: makes example data from a saved week file

## Run and test

- `npm ci`
- `npm run dev` (dev server), `npm run build` then `npm start`
- `npm test` (Vitest, jsdom), `npm run lint` (oxlint)

## Data rules

- `public/data/{sport}/{league}/` is generated and not committed: by `python -m webdata` in `nfl-model-store`, or as example data by `python scripts/example_data.py <week.json> [outdir]`.
- Change `docs/data-shape.md` when the site starts reading a different shape. Everything in `public/` is published, so put nothing there that readers should not see.

## Conventions

- A missing value is `null` in the data, never 0, and is shown as missing (`NA` in `src/lib/format.js`).
- Show `own_points` and `own_win`; never `points` or `win`, which mix in the betting line.
- The metrics, matchup and team pages draw stats from `metrics.json` in list order, so a new metric needs no page change.
- Say "clinched" or "out" only when the file says so.
- Function components, Tailwind utility classes, single quotes, no semicolons.

## Domain docs

Single-context. Read GLOSSARY.md before naming things and use its words; read docs/adr/ if present.
