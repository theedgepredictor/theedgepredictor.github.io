const SOURCES = {
  model: {
    name: 'Site model',
    origin: 'Derived on this site',
    credit: 'The Edge Predictor calculations.',
    use: 'Projections, team ratings and other derived metrics. See individual lessons for their inputs.',
  },
  nflverse: {
    name: 'nflverse',
    url: 'https://github.com/nflverse/nflverse-data',
    origin: 'Collected and published by nflverse',
    credit: 'Data: nflverse, CC BY 4.0. Changes: we calculate our own metrics from it.',
    use: 'Play-by-play, player stats, game schedules and inputs for the model and Python examples.',
    terms: 'CC BY 4.0. The original data owners’ terms (including the NFL and ESPN) still apply.',
    checked: '2026-12-25',
    note: 'Upstream data owners, including the NFL, have their own terms.',
    termsUrl: 'https://github.com/nflverse/nflverse-data/blob/main/LICENSE.md',
  },
  FTN: {
    name: 'FTN Data',
    url: 'https://github.com/nflverse/nflverse-data/releases/tag/ftn_charting',
    origin: 'Original charting by FTN Data, distributed via nflverse',
    credit: 'FTN Data via nflverse, CC BY-SA 4.0',
    terms: 'CC-BY-SA 4.0, with attribution to FTN Data via nflverse.',
    checked: '2026-12-25',
    termsUrl: 'https://nflreadr.nflverse.com/reference/load_ftn_charting.html',
    use: 'Play charting for metrics marked FTN in the metric list.',
  },
  'Pro Football Reference': {
    name: 'Pro Football Reference',
    url: 'https://www.pro-football-reference.com/',
    origin: 'Collected and published by Pro Football Reference',
    credit: 'Advanced statistics from Pro Football Reference.',
    terms: 'The data belongs to its owner.',
    use: 'Advanced rushing, pass pressure, tackling and coverage statistics.',
  },
  'Next Gen Stats': {
    name: 'Next Gen Stats',
    url: 'https://nextgenstats.nfl.com/',
    origin: 'Original player tracking from the NFL',
    credit: 'NFL Next Gen Stats.',
    terms: 'The data belongs to its owner.',
    use: 'Player tracking measures such as separation and rushing yards over expected.',
  },
  'EA Madden ratings': {
    name: 'EA Madden ratings',
    origin: 'Original ratings by EA Sports',
    credit: 'Madden ratings by EA Sports.',
    use: 'Launch ratings and skills on player cards, and an input to our ratings.',
    terms: 'The data belongs to its owner.',
  },
  NFL: {
    name: 'NFL',
    url: 'https://www.nfl.com/',
    origin: 'Original upstream source',
    credit: 'National Football League.',
    use: 'Upstream game records and tracking data.',
  },
  'Betting lines': {
    name: 'Betting lines',
    url: 'https://github.com/nflverse/nflverse-data/releases/tag/schedules',
    origin: 'Point spread and total from the nflverse schedules file. Player prop lines collected by Action Network in our odds-data repository (https://github.com/theedgepredictor/odds-data)',
    credit: 'Game lines: nflverse, CC BY 4.0. Player props: Action Network.',
    use: 'The line shown on games, and player prop lines, to compare with our projections.',
  },
  'Open-Meteo': {
    name: 'Open-Meteo',
    url: 'https://open-meteo.com/',
    origin: 'Weather forecasts and history from Open-Meteo',
    credit: 'Weather data by Open-Meteo.com',
    use: 'Temperature, wind, rain and snow for games.',
    terms: 'CC BY 4.0.',
    termsUrl: 'https://open-meteo.com/en/licence',
  },
}

export function sourceId(source) {
  return `source-${encodeURIComponent(source).replaceAll('%', ':')}`
}

export function sourceFor(source) {
  return Object.hasOwn(SOURCES, source) ? SOURCES[source] : undefined
}

export function sourcesFor(metrics) {
  const keys = new Set([...Object.keys(SOURCES), ...metrics.map((metric) => metric.source).filter(Boolean)])
  return [...keys].map((key) => ({ key, name: key, ...sourceFor(key) }))
}
