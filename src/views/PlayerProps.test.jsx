import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../test/App'

const side = (code, nick, players = {}) => ({
  code, name: `City ${nick}`, nick, color: '#004C54', color2: '#A5ACAF', own_points: 20, own_win: 0.5, stats: {}, why: {}, players,
})
const week = {
  season: 2026,
  week: 16,
  games: [{
    id: 'up', status: 'upcoming', made: null, kickoff: '2026-12-27T13:00:00',
    home: side('PHI', 'Eagles', { WR: [{ id: 'p1', name: 'Sam Catcher', pos: 'WR' }] }),
    away: side('HOU', 'Texans'),
  }],
}
const row = {
  id: 'p1', name: 'Sam Catcher', team: 'PHI', pos: 'WR', stat: 'receiving_yards', line: 60.5, over: -110, under: 105,
  ours: 72.3, gap: 0.6, updated: '2026-12-26T20:00:00+00:00', pick: null,
}
const stat = { lines: 4463, right: 0.5372, lean_profit: -0.039, picks: 1000, won: 0.62, profit: 0.12, profit_range: [0.08, 0.17], check: null, edge: false }
const props = (extra, record = stat) => ({ checked: null, record: { receiving_yards: record }, games: { up: [{ ...row, ...extra }] } })

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root

afterEach(() => {
  act(() => root.unmount())
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

async function open(file) {
  const files = { '/data/football/nfl/week.json': week, '/data/football/nfl/metrics.json': [], '/data/football/nfl/props.json': file }
  vi.stubGlobal('fetch', vi.fn(async (path) => ({ ok: files[path] !== undefined, status: 404, json: async () => files[path] })))
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<App path="/football/nfl/game/up" />))
  await vi.waitFor(() => expect(text()).toContain('Why it leans that way'))
}
const text = () => document.querySelector('main').textContent
const headings = () => [...document.querySelectorAll('main h2, main h3')].map((h) => h.textContent)

test('a missing file leaves the page intact with no section', async () => {
  await open(undefined)
  expect(fetch).toHaveBeenCalledWith('/data/football/nfl/props.json', expect.anything())
  expect(headings()).not.toContain('Player props')
  expect(document.querySelector('[role="alert"]')).toBeNull()
})

test('with no pick the lines are comparisons only', async () => {
  await open(props())
  expect(text()).toContain('No edge picks in this game.')
  expect(text()).toContain('comparisons only')
  expect(headings()).toContain('Biggest gaps')
  expect(headings()).not.toContain('Edge picks')
  expect(text()).toContain('60.572.3+11.8-110 / +10554% of 4,463, -4%')
  expect(document.querySelector('table[aria-label="Biggest gaps"] a').getAttribute('href')).toBe('/football/nfl/team/PHI/player/p1')
})

test('a pick shows its side, price and past record without a promise', async () => {
  await open(props({ pick: 'under' }, { ...stat, edge: true }))
  expect(headings()).toContain('Edge picks')
  expect(headings()).not.toContain('Biggest gaps')
  expect(text()).toContain('Under 60.5 (+105)')
  expect(text()).toContain('Past picks on this stat: 1,000 picks, 62% won, average result +12% (range +8% to +17%)')
  expect(text()).toContain('Past results do not promise future ones.')
})
