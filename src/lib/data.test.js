import { afterEach, expect, test, vi } from 'vitest'
import { selectedWeek, websiteData } from './data'
import { gameLines } from './lines'

afterEach(() => vi.unstubAllGlobals())

test('shares runtime weekly files and overlays only current presentation observations', async () => {
  const base = 'https://fixture.test/data/website'
  const old = { id: 'old', status: 'final', score: { away: 20, home: 21 }, spread_home: 3, home: { own_points: 22 } }
  const game = { id: 'new', status: 'upcoming', spread_home: 5, total: 43, home: { code: 'BUF', own_points: 22, own_win: 0.55 }, away: { code: 'KC', own_points: 21 } }
  const files = {
    '/index.json': { season: 2026, week: 17, weeks: [{ season: 2026, week: 16 }, { season: 2026, week: 17 }] },
    '/games/2026/17.json': { season: 2026, week: 17, games: [old, game] },
    '/teams/2026/17.json': { teams: { BUF: { injuries: [{ id: 'a', status: 'Out' }, { id: 'b', status: 'Questionable' }], practice: { a: 'DNP' } }, KC: {} } },
    '/edge/2026/17.json': { props: { games: {} }, bets: { bets: [] }, season: { season: 2026 } },
    '/live/2026/17.json': { season: 2026, week: 17, made: '2026-12-29T00:00:00Z', games: {
      old: { market: { spread_home: 9 } },
      new: { market: { spread_home: 2, home_moneyline: -120, away_moneyline: 110 }, weather: { wind: 9 } },
    }, teams: { BUF: { practice: { b: 'LP' }, injuries: [{ id: 'b', status: 'Out' }] } } },
    '/games/2026/16.json': { season: 2026, week: 16, games: [old] },
    '/reviews/2026/16.json': { games: [old] },
  }
  const fetch = vi.fn(async (url) => {
    const data = files[url.slice(base.length)]
    return { ok: data != null, status: data ? 200 : 404, json: async () => data }
  })
  vi.stubGlobal('fetch', fetch)
  const [week, buf, , props, bets] = await Promise.all([
    'week.json', 'teams/BUF.json', 'teams/KC.json', 'props.json', 'bets.json',
  ].map((path) => websiteData(base, path)))
  expect(fetch.mock.calls.map(([url]) => url).sort()).toEqual(Object.keys(files).slice(0, 5).map((path) => base + path).sort())
  expect(week.games[0]).toEqual(old)
  expect(week.games[1]).toMatchObject({ spread_home: 5, total: 43, market: { spread_home: 2 }, live_weather: { wind: 9 } })
  expect(gameLines(week.games[1]).map((row) => row.line)).toEqual(['BUF -2', '43', 'BUF 53%'])
  expect(buf).toMatchObject({ injuries: [{ id: 'a', status: 'Out' }, { id: 'b', status: 'Out' }], practice: { a: 'DNP', b: 'LP' } })
  expect(props).toEqual({ games: {} })
  expect(bets).toEqual({ bets: [] })
  expect(await websiteData(base, 'week.json', selectedWeek('?season=2026&week=16'))).toEqual(files['/games/2026/16.json'])
  expect(await websiteData(base, 'game_reviews/2026_16.json')).toEqual(files['/reviews/2026/16.json'])
  await expect(websiteData(base, 'week.json', { season: 2026, week: 3 })).rejects.toThrow('Website week is unavailable')
})

test('keeps the last live observations during an outage without reloading the weekly payload', async () => {
  const base = 'https://outage.fixture.test/data/website'
  const since = vi.spyOn(Date, 'now').mockReturnValue(0)
  const index = { season: 2026, week: 17, weeks: [{ season: 2026, week: 17, revision: 'initial' }] }
  const game = { id: 'one', status: 'upcoming', spread_home: 5, home: { own_points: 22 } }
  const files = {
    '/index.json': index,
    '/games/2026/17.json?v=initial': { season: 2026, week: 17, games: [game] },
    '/live/2026/17.json': { season: 2026, week: 17, made: '2026-12-30T00:00:00Z',
      games: { one: { market: { spread_home: 2, observed_at: '2026-12-30T00:00:00Z' } } } },
  }
  const fetch = vi.fn(async (url) => {
    const data = files[url.slice(base.length)]
    return { ok: data != null, status: data ? 200 : 503, json: async () => data }
  })
  vi.stubGlobal('fetch', fetch)
  try {
    const saved = await websiteData(base, 'week.json')
    expect(saved.games[0].market.spread_home).toBe(2)
    since.mockReturnValue(5 * 60 * 1000 + 1)
    files['/live/2026/17.json'] = null
    expect(await websiteData(base, 'week.json')).toEqual(saved)

    since.mockReturnValue(10 * 60 * 1000 + 2)
    files['/live/2026/17.json'] = { season: 2026, week: 17, made: '2026-12-30T01:00:00Z',
      games: { one: { market: { spread_home: 3, observed_at: '2026-12-30T01:00:00Z' } } } }
    expect((await websiteData(base, 'week.json')).games[0].market.spread_home).toBe(3)
    expect(fetch.mock.calls.filter(([url]) => url.includes('/games/'))).toHaveLength(1)
  } finally {
    since.mockRestore()
  }
})
