export const league = 'football/nfl'
export const savedId = '2026_16_HOU_PHI'
export const rebuiltId = '2026_02_BUF_MIA'
export const upcomingId = '2026_16_BUF_MIA'

const side = (code) => ({ code, nick: code, name: code, players: {}, stats: {}, own_points: 20, own_win: 0.5 })

export const upcoming = {
  id: upcomingId,
  status: 'upcoming',
  range: { margin: [-8, 12] },
  away: {
    ...side('BUF'),
    range: { points: [14, 30], missing: null },
    players: {
      WR: [
        { id: 'receiver-1', name: 'Receiver 1', pos: 'WR', range: { receiving_yards: [40, 70] }, any: { touchdowns: 0.35, fumbles: null, interceptions: 0 }, swing: { level: 'volatile', boom: 0.16 } },
        { id: 'receiver-2', name: 'Receiver 2', pos: 'WR', range: { receiving_yards: [20, 80] }, swing: { level: 'steady', bust: 0 } },
        { id: 'receiver-3', name: 'Receiver 3', pos: 'WR', range: { receiving_yards: [null, 50] }, swing: { level: 'typical' } },
      ],
    },
  },
  home: { ...side('MIA'), range: { points: [12, 24] } },
}

const saved = {
  id: savedId,
  kickoff: '2026-12-24T20:15:00',
  home: 'PHI',
  away: 'HOU',
  source: 'saved',
  publication_verified: true,
  projected: { home: 24.4, away: 17.4, margin: 7, total: 41.8 },
  actual: { home: 14, away: 24, margin: -10, total: 38 },
  miss: { winner_right: false },
  verdict: { cause: 'scoring', label: 'Scoring rate', group: 'unexplained', sure: 'medium', headline: 'The away team finished its drives' },
  causes: [
    { cause: 'scoring', label: 'Scoring rate', group: 'unexplained', points: 11, helped: 'HOU', sure: 'medium', evidence: 'The away team converted both short fields.' },
    { cause: 'turnovers', label: 'Turnovers', group: 'variance', points: 8, helped: 'HOU', sure: 'low', evidence: 'Two possessions ended early.' },
  ],
  points_from: [
    { part: 'passing', label: 'Passing', points: -6, expected: 4 },
    { part: 'kicks', label: 'Kicks', points: -4, expected: 3 },
  ],
  team_stats: {
    home: { passing_yards: { p: 221.5, a: 156 }, turnovers: { p: null, a: 0 } },
    away: { passing_yards: { p: 205, a: 231 } },
  },
  players: [
    { id: 'receiver-1', name: 'Receiver 1', team: 'PHI', pos: 'WR', main: 'receiving_yards',
      stats: { receiving_yards: { p: 54, a: 14, low: 33, high: 75, in_range: false }, touchdowns: { p: null, a: 0, low: null, high: null, in_range: null } },
      note: 'Fewer targets than projected.' },
    { id: 'receiver-2', name: 'Receiver 2', team: 'HOU', pos: 'WR', main: 'receiving_yards',
      stats: { receiving_yards: { p: 50, a: 52, low: 30, high: 63, in_range: true } } },
  ],
  writeup: ['Short fields changed the margin.', 'Early passing also swung the result.'],
}

const rebuilt = {
  ...saved,
  id: rebuiltId,
  kickoff: '2026-09-13T13:00:00',
  home: 'MIA',
  away: 'BUF',
  source: 'rebuilt',
  miss: { winner_right: true },
  verdict: { cause: 'variance', label: 'Ordinary variance', group: 'variance', sure: 'high', headline: 'The margin landed in range' },
}
const tied = { ...saved, id: '2026_16_LA_SF', home: 'SF', away: 'LA', miss: { winner_right: null } }
const early = { ...rebuilt, id: '2025_01_LA_SF', home: 'SF', away: 'LA' }

export const files = {
  'week.json': {
    games: [upcoming, { id: savedId, status: 'final', score: { home: 14, away: 24 }, home: side('PHI'), away: side('HOU') }],
  },
  'metrics.json': [
    { key: 'passing_yards', name: 'Passing yards', unit: '', kind: 'projected', positions: ['TEAM'] },
    { key: 'receiving_yards', name: 'Receiving yards', unit: '', kind: 'projected', positions: ['WR'] },
  ],
  'game_reviews/index.json': {
    seasons: [
      { season: 2026, games: 3, saved_games: 2, winner_right: 0.5, margin_miss: 8.5, in_range: 0.33, causes: { scoring: 2, variance: 1 }, weeks: [2, 16] },
      { season: 2025, games: 1, saved_games: 0, causes: { variance: 1 }, weeks: [1] },
    ],
    causes: { scoring: { label: 'Scoring rate', group: 'unexplained' }, variance: { label: 'Ordinary variance', group: 'variance' } },
  },
  'game_reviews/2026_16.json': { games: [saved, tied] },
  'game_reviews/2026_2.json': { games: [rebuilt] },
  'game_reviews/2025_1.json': { games: [early] },
}

export function fixtureFetch(overrides = {}) {
  const data = { ...files, ...overrides }
  return async (url) => {
    const file = data[url.slice(`/data/${league}/`.length)]
    return file ? { ok: true, json: async () => file } : { ok: false, status: 404 }
  }
}

