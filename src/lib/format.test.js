import { expect, test } from 'vitest'
import { NA, line, num, pct, winPct } from './format'

test('missing is never 0', () => {
  expect(num(null)).toBe(NA)
  expect(pct(undefined)).toBe(NA)
  expect(num(0)).toBe('0.0')
})

test('the line names the favourite', () => {
  const game = { home: { code: 'PHI' }, away: { code: 'HOU' }, total: 35.5 }
  expect(line({ ...game, spread_home: -6.5 })).toContain('HOU -6.5')
  expect(line({ ...game, spread_home: 3 })).toContain('PHI -3')
})

test('the two win chances add to 100', () => {
  const game = { home: { own_win: 0.625 }, away: { own_win: 0.375 } }
  expect([winPct(game, 'away'), winPct(game, 'home')]).toEqual(['37%', '63%'])
  expect(winPct({ home: { own_win: null }, away: { own_win: null } }, 'away')).toBe(NA)
})
