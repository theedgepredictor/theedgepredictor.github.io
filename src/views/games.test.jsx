import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'
import { NA } from '../lib/format'
import App from '../test/App'

// own_points/own_win differ from points/win so a page showing the wrong pair fails
const side = (code, nick, own, ownWin, extra) => ({
  code, name: `City ${nick}`, nick, color: '#004C54', color2: '#A5ACAF', coach: `${nick} Coach`,
  own_points: own, points: own + 10, own_win: ownWin, win: 0.01,
  stats: { passing_yards: 240.04 }, why: { 'team form': 1.5 }, units: { WR: 3, CB: 22, OL: 1, ED: 11 },
  situation: { miles: 0, rest: 7, playoff_odds: 0.5 },
  out: [
    { id: `${code}-hurt`, name: `${nick} Hurt`, pos: 'LB', status: 'Out', why: 'Knee', rating: 70 },
    { id: `${code}-reserve`, name: `${nick} Reserve`, pos: 'OL', status: 'Injured reserve' },
  ],
  in_doubt: [
    { id: `${code}-wr`, name: `${nick} Catcher`, pos: 'WR', status: 'Questionable' },
    { id: null, name: `${nick} Safety`, pos: 'S', status: 'Questionable' },
  ],
  players: {
    WR: [{ id: `${code}-wr`, name: `${nick} Catcher`, pos: 'WR', rating: 88, path: [80, 81, 82, 88], snap: 0.9, status: '', receiving_yards: 61.2 }],
    CB: [{ id: `${code}-cb`, name: `${nick} Corner`, pos: 'CB', rating: null, path: [], snap: null, status: '' }],
    S: [{ id: null, name: `${nick} Safety`, pos: 'S', rating: null, snap: null }],
  },
  ...extra,
})

const game = (id, extra) => ({
  id, status: 'upcoming', score: null, made: '2026-12-25T03:00:00Z', kickoff: '2026-12-25T13:00:00',
  stadium: 'Big Field', weather: { indoor: 0, temp: 31, wind: 12, rain: 0, snow: 0 }, spread_home: -6.5, total: 41,
  home: side('PHI', 'Eagles', 24.4, 0.62), away: side('HOU', 'Texans', 17.4, 0.38),
  faces: [{ off: 'away', o: ['WR', 0], d: ['CB', 0] }],
  ...extra,
})

const bare = (code, nick) => ({
  ...side(code, nick), own_points: null, points: null, own_win: null, win: null, stats: {}, why: {}, players: {},
})

const games = [
  game('up'),
  game('live', {
    status: 'in_progress', score: { home: 10, away: 3 },
    away: side('HOU', 'Texans', 17.4, 0.38, {
      players: { WR: [{ id: 'HOU-wr', name: 'Texans Catcher', pos: 'WR', rating: 88, path: [null, 81, 82, 88] }] },
    }),
  }),
  game('done', { status: 'final', score: { home: 31, away: 13 } }),
  game('unsaved', { status: 'final', score: null, made: null, faces: [], home: bare('PHI', 'Eagles'), away: bare('HOU', 'Texans') }),
  game('dome', { weather: { indoor: 1 }, kickoff: '2026-12-27T13:00:00' }),
]
const metrics = [
  { key: 'passing_yards', name: 'Passing yards', unit: '', kind: 'projected', source: 'model', better: 'higher', positions: ['TEAM'] },
  { key: 'first_downs', name: 'First downs', unit: '', kind: 'projected', source: 'model', better: 'higher', positions: ['TEAM'] },
  { key: 'receiving_yards', name: 'Receiving yards', unit: '', kind: 'projected', source: 'model', better: 'higher', positions: ['WR'] },
]

// plain react-dom: @testing-library/react cannot load without its uninstalled peer
globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root

afterEach(() => {
  act(() => root.unmount())
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

async function open(url) {
  const files = { '/data/football/nfl/week.json': { season: 2026, week: 16, made: null, games }, '/data/football/nfl/metrics.json': metrics }
  vi.stubGlobal('fetch', async (path) => ({ ok: true, json: async () => files[path] }))
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<App path={url} />))
  await vi.waitFor(() => expect(text()).not.toContain('Loading'))
}
const text = (el = document.querySelector('main')) => el.textContent
const hrefs = (name, el = document.querySelector('main')) =>
  [...el.querySelectorAll('a')].filter((a) => a.textContent === name).map((a) => a.getAttribute('href'))

test('week lists every game with our score, its status and links', async () => {
  await open('/football/nfl')
  const cards = [...document.querySelectorAll('article')]
  expect(cards).toHaveLength(5)
  const [up, live, done, unsaved] = cards.map((c) => text(c))
  expect(up).toContain('Upcoming')
  expect(up).toContain('Projected points24.4')
  expect(up).toContain('Projected win chance: 62%')
  expect(up).not.toContain('34')
  expect(up).toContain('HOU -6.5')
  expect(live).toContain('In progress: HOU 3, PHI 10')
  expect(done).toContain('Final: HOU 13, PHI 31')
  for (const played of [live, done]) {
    expect(played).toContain('Projected points24.4')
    expect(played).toContain('Projected win chance: 62%')
  }
  expect(unsaved).toContain('No prediction was saved before kickoff')
  expect(unsaved).toContain('Final: score not available')
  expect(unsaved).toContain(NA)
  expect(hrefs('City Eagles', cards[0])).toEqual(['/football/nfl/team/PHI'])
  expect(hrefs('Matchup details', cards[0])).toEqual(['/football/nfl/game/?id=up'])
})

test('an upcoming game shows the same score as the week, and links players and teams', async () => {
  await open('/football/nfl/game/up')
  expect(text()).toContain('Upcoming')
  expect(text()).not.toContain('Projection uncertainty')
  expect(text()).toContain('Projected points24.4')
  expect(text()).toContain('Projected win chance: 62%')
  expect(text()).not.toContain('34')
  expect(text()).toContain('31°F, wind 12 mph')
  expect(text()).toContain('240.0')
  expect(text()).toContain(NA) // first downs, the corner's rating and snaps
  expect(hrefs('City Eagles')).toContain('/football/nfl/team/PHI')
  expect(hrefs('Texans Catcher')).toContain('/football/nfl/team/HOU/player/HOU-wr')
  expect(hrefs('Eagles Corner')).toContain('/football/nfl/team/PHI/player/PHI-cb')
  expect(text()).toContain('▲ 8')
})

test('injury and reserve names link only to expected players', async () => {
  await open('/football/nfl/game/up')
  const heading = [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Injuries and reserve lists')
  const report = heading.closest('section')
  expect(hrefs('Eagles Catcher', report)).toEqual(['/football/nfl/team/PHI/player/PHI-wr'])
  expect(hrefs('Eagles Safety', report)).toEqual(['/football/nfl/team/PHI/player/Eagles%20Safety'])
  for (const name of ['Eagles Hurt', 'Eagles Reserve']) {
    expect(text(report)).toContain(name)
    expect(hrefs(name, report)).toEqual([])
  }
})

test.each([
  ['live', 'In progress: HOU 3, PHI 10'],
  ['done', 'Final: HOU 13, PHI 31'],
])('game %s shows the real score beside the saved prediction', async (id, label) => {
  await open(`/football/nfl/game/${id}`)
  expect(text()).toContain(label)
  expect(text()).toContain('Projected points24.4')
  expect(text()).toContain('Projected win chance: 62%')
})

test('a missing rating endpoint does not show a change', async () => {
  await open('/football/nfl/game/live')
  expect(text()).not.toMatch(/[▲▼]/)
})

test('a game with no saved prediction says so and shows no numbers in its place', async () => {
  await open('/football/nfl/game/unsaved')
  expect(text()).toContain('No prediction was saved before kickoff')
  expect(text()).toContain(NA)
  expect(text()).not.toMatch(/\b0%|\b0\.0\b|Projected points0/)
  expect(text()).toContain('Projected pointsnot available')
})

test('an indoor game says indoors', async () => {
  await open('/football/nfl/game/dome')
  expect(text()).toContain('Indoors')
  expect(text()).not.toContain('°F')
})

test('an unknown game address says so', async () => {
  await open('/football/nfl/game/nope')
  expect(text()).toContain('Game not found.')
})

test('the slate is grouped by date, earliest first, with the week beside it', async () => {
  await open('/football/nfl')
  expect([...document.querySelectorAll('main h2')].map((h) => h.textContent)).toEqual(['Friday, December 25', 'Sunday, December 27'])
  expect(text()).toContain('Week 16')
})

test('card view shows one offense against the other defense, and flips', async () => {
  await open('/football/nfl/game/up')
  const press = async (label) => act(async () => [...document.querySelectorAll('main button')].find((b) => b.textContent === label).click())
  const units = () => [...document.querySelectorAll('main h3')].map((h) => h.textContent)
  await press('Card view')
  expect(text()).not.toContain('given up lately') // no opp_allows in this week file
  expect(units()).toEqual(['Texans offense', 'Eagles defense'])
  await press('Eagles offense vs Texans defense')
  expect(units()).toEqual(['Eagles offense', 'Texans defense'])
})

test('card view shows what the defense gave up when the week file has it', async () => {
  const [up] = games
  up.away.opp_allows = { WR: { receiving_yards: 12.3 } }
  await open('/football/nfl/game/up')
  await act(async () => [...document.querySelectorAll('main button')].find((b) => b.textContent === 'Card view').click())
  expect(text()).toContain('What the Eagles have given up lately')
  expect(text()).toContain('Receiving yards+12.3')
  delete up.away.opp_allows
})
