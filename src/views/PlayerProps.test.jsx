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
    home: side('PHI', 'Eagles', { WR: [{ id: 'p1', name: 'Sam Catcher', pos: 'WR', receiving_yards: 72.3 }, { id: 'p2', name: 'No Line', pos: 'WR', receiving_yards: 27.7 }], RB: [{ id: 'p3', name: 'Ray Back', pos: 'RB', receiving_yards: 20 }] }),
    away: side('HOU', 'Texans'),
  }],
}
const row = {
  id: 'p1', name: 'Sam Catcher', team: 'PHI', pos: 'WR', stat: 'receiving_yards', line: 60.5, over: -110, under: 105,
  ours: 72.3, gap: 0.6, updated: '2026-12-26T20:00:00+00:00', pick: null,
}
const stat = { lines: 4463, picks: 722, won: 0.573, profit: 0.086, profit_range: [0.028, 0.145], luck: 0.006, check: null, edge: false }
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
  expect(headings()).not.toContain('Line vs. our projection')
  expect(document.querySelector('[role="alert"]')).toBeNull()
})

test('lists every line beside our number, and says when a game has no edge', async () => {
  await open(props())
  expect(headings()).toContain('Receiving yards')
  expect(text()).toContain('No edge in this game')
  expect(text()).toContain('Past test: +8.6% on 722 picks, <1% chance of luck. Short of the bar.')
  expect(document.querySelector('table[aria-label="Receiving yards"] tbody').textContent).toBe('Sam Catcher PHI60.572.3+11.8')
  expect(document.querySelector('table[aria-label="Receiving yards"] a').getAttribute('href')).toBe('/football/nfl/team/PHI/player/p1')
})

test('a pick shows its side and price without a promise', async () => {
  await open(props({ pick: 'under' }, { ...stat, edge: true }))
  expect(text()).toContain('1 edge pick in this game')
  expect(text()).toContain('Sam Catcher Under 60.5 receiving yards (+105)')
  expect(text()).toContain('Past results do not promise future ones.')
})

test('team totals add up the same players on both sides, whole team first and then by position', async () => {
  const file = props()
  const game = (stat, line, ours) => ({ stat, line, ours, over: -110, under: -110, updated: row.updated, rule: null, pick: null })
  file.games.up.push({ ...row, id: 'p3', name: 'Ray Back', pos: 'RB', line: 15.5, ours: 20 }, game('spread', -2, 4), game('total', 44, 46))
  await open(file)
  const totals = (team) => [...document.querySelectorAll(`table[aria-label="City ${team} totals"] tbody tr`)].map((tr) => tr.textContent)
  const pick = (label) => act(async () => [...document.querySelectorAll('[aria-label="Position group"] button')].find((b) => b.textContent === label).click())
  expect(totals('Eagles')).toEqual(['Pointsfrom the game line21.025.0+4.025.0', 'Receiving yards2 players, 77% of ours76.092.3+16.3120.0'])
  expect(totals('Texans')).toEqual(['Pointsfrom the game line23.021.0-2.021.0'])
  await pick('WR')
  expect(totals('Eagles')).toEqual(['Receiving yards1 player, 72% of ours60.572.3+11.8100.0'])
  await pick('QB')
  expect(totals('Eagles')).toEqual([])
  expect(text()).toContain('No lines for this group.')
})
