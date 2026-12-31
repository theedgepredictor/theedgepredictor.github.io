import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'
import { call, numbers } from '../lib/props'
import App from '../test/App'

const game = (id, away, home, kickoff) => ({ id, kickoff, status: 'upcoming', made: 'x', away: { code: away }, home: { code: home } })
const week = {
  season: 2026,
  week: 16,
  games: [game('old', 'HOU', 'PHI', '2026-12-24T20:15:00'), game('a', 'CIN', 'IND', '2026-12-27T13:00:00'), game('b', 'NE', 'NYJ', '2026-12-27T16:25:00')],
}
const bet = { game: 'a', id: 'p1', name: 'Sam Tackler', team: 'IND', stat: 'tackles', side: 'under', line: 6.5, over: -110, under: 105, result: null, profit: null, edge: true }
const tally = { open: 0, bets: 25, won: 15, lost: 10, profit: 363.64, back: 0.1455, luck: 0.21 }
const past = { lines: 3636, picks: 1000, won: 0.62, profit: 0.122, luck: 0, edge: true }
const files = {
  props: { record: { tackles: past, passing_yards: { picks: 97, profit: -0.004, luck: 0.533, edge: false }, attempts: { picks: 10, profit: null, edge: false } }, games: { a: [{}], b: [{}] } },
  bets: { edge: tally, all: { ...tally, bets: 60, profit: -120, back: -0.02, luck: 0.6 }, stats: { tackles: tally }, bets: [bet, { ...bet, game: 'b', stat: 'receptions', edge: false }] },
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root

afterEach(() => {
  act(() => root?.unmount())
  root = null
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

async function select(label) {
  await act(async () => [...document.querySelectorAll('main button')].find((button) => button.textContent === label).click())
}

async function open(extra) {
  vi.useFakeTimers({ now: new Date('2026-12-26T20:00:00Z'), toFake: ['Date'] })
  const served = { week, metrics: [], ...extra }
  vi.stubGlobal('fetch', vi.fn(async (path) => {
    const file = served[path.replace('/data/football/nfl/', '').replace('.json', '')]
    return { ok: file !== undefined, status: 404, json: async () => file }
  }))
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<App path="/football/nfl/edge" />))
  await vi.waitFor(() => expect(document.querySelector('main').textContent).toContain('Games against Vegas'))
}
const text = (at = 'main') => document.querySelector(at).textContent

test('shows the weekly test bets and identifies the games without an edge', async () => {
  await open(files)
  await select('Test bets')
  expect(text()).toContain('No lines for this game yet')
  const cards = [...document.querySelectorAll('article')].map((c) => c.textContent)
  expect(cards).toHaveLength(3)
  expect(cards[1]).toContain('Sam Tackler Under 6.5 tackles (+105)')
  expect(cards[2]).toContain('No edge in this game')
  expect(cards[2]).toContain('1 test bet, not proven')
})

test('adds up the money and tells signal from luck by stat', async () => {
  await open(files)
  expect(text()).toContain('+$36415 won, 10 lost. Return +14.5%. Chance it is luck: 21%.')
  expect(text()).toContain('-$120')
  await select('Return by stat')
  const rows = [...document.querySelectorAll('table[aria-label="Return by stat"] tbody tr')].map((r) => r.textContent)
  expect(rows).toEqual(['Tackles1,000+12.2%<1%15-10+$364+14.5%21%Edge', 'Passing yards97-0.4%53%––––No edge', 'Attempts10––––––Too few picks'])
})

test('opens without the line files', async () => {
  await open({})
  expect(document.querySelector('[role="alert"]')).toBeNull()
  expect(text()).toContain('No stat has proven it can beat the line')
  expect(text()).toContain('No Vegas line available.')
})

test('writes game lines the way a bookmaker does', () => {
  const row = { over: -110, under: -110, line: 3.5, ours: 1.24 }
  expect(numbers({ ...row, stat: 'spread' }, 'PHI')).toEqual({ line: 'PHI -3.5', ours: 'PHI -1.2', gap: '-2.3' })
  expect(numbers({ ...row, stat: 'winner', line: 0.5, ours: 0.554 }, 'PHI')).toEqual({ line: 'PHI 50%', ours: 'PHI 55%', gap: '+5 pts' })
  expect(['over', 'under'].map((side) => call({ ...row, stat: 'spread' }, side, 'PHI', 'HOU'))).toEqual(['PHI -3.5', 'HOU +3.5'])
  expect(call({ ...row, stat: 'winner' }, 'under', 'PHI', 'HOU')).toBe('HOU to win')
})
