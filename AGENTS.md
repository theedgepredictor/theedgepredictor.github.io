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

- The NFL feature store publishes runtime data. See [docs/data-shape.md](docs/data-shape.md) for the JSON files and local example command.
- Change `docs/data-shape.md` when the site starts reading a different shape. Everything in `public/` is published, so put nothing there that readers should not see.

## Conventions

- A missing value is `null` in the data, never 0, and is shown as missing (`NA` in `src/lib/format.js`).
- Show `own_points` and `own_win`; never `points` or `win`, which mix in the betting line.
- The metrics, matchup and team pages draw stats from `metrics.json` in list order, so a new metric needs no page change.
- Say "clinched" or "out" only when the file says so.
- Function components, Tailwind utility classes, single quotes, no semicolons.

## Domain docs

Single-context. Read GLOSSARY.md before naming things and use its words; read docs/adr/ if present.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
