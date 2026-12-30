// @vitest-environment node
import { expect, test, vi } from 'vitest'
import { detailRoute } from './detail-path.js'
import { metricKeys, params, teamCodes } from './static-params.js'

test('exports fixed routes without a data directory', () => {
  vi.stubEnv('STATIC_EXPORT', '1')
  try {
    expect(teamCodes('football/nfl')).toHaveLength(32)
    expect(metricKeys('football/nfl')).toContain('own_win')
    expect(params('id')).toEqual([{ id: '_detail' }])
  } finally {
    vi.unstubAllEnvs()
  }
})

test('recognizes runtime detail addresses and preserves encoded player names', () => {
  expect(detailRoute('/site/football/nfl/game/2026_18_PHI_HOU/', '/site')).toEqual({
    page: 'game',
    params: { sport: 'football', league: 'nfl', id: '2026_18_PHI_HOU' },
  })
  expect(detailRoute('/football/nfl/team/PHI/player/No%20Id')).toEqual({
    page: 'team',
    params: { sport: 'football', league: 'nfl', code: 'PHI', playerId: 'No%20Id' },
  })
  expect(detailRoute('/football/nfl/learn/new_metric').page).toBe('learn')
  expect(detailRoute('/football/nfl/team/PHI/player/%')).toBeNull()
  expect(detailRoute('/football/nfl/game/nope/extra')).toBeNull()
  expect(detailRoute('/data/saved/2026_18.json')).toBeNull()
})