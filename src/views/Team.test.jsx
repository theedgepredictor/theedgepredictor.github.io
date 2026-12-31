import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../test/App'

// shortcut: plain DOM queries, since @testing-library/react cannot load without @testing-library/dom installed
globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root

afterEach(async () => {
  await act(async () => root.unmount())
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

const player = (over) => ({
  id: 'p1', name: 'Pat Passer', pos: 'QB', rating: 87, path: [85, 87], madden: null, snap: 0.9, status: '', starter: null,
  projection: {}, season: { games: 10, averages: {} }, last3: [], form: {}, ...over,
})
const makeTeam = (over) => ({
  code: 'PHI', name: 'Philadelphia Eagles', nick: 'Eagles', color: '#004C54', coach: 'A Coach', season: 2026, week: 16,
  made: '2026-12-25T04:00:00Z', record: { w: 9, l: 4, t: 1 }, units: { QB: 3 }, form: {},
  results: [{ week: 1, opp: 'DAL', home: true, points_for: 20, points_against: 20, result: 'T' }],
  next: { game_id: 'g1', week: 16, opp: 'HOU', home: true, kickoff: '2026-12-27T13:00:00' },
  players: [], injuries: [], reserve: [], ...over,
})
const week = {
  games: [{
    id: 'g1', status: 'upcoming', score: null, made: '2026-12-25T03:00:00Z', spread_home: -6.5, total: 35.5,
    home: { code: 'PHI', nick: 'Eagles', own_points: 17.6, points: 99.9, own_win: 0.38, win: 0.99 },
    away: { code: 'HOU', nick: 'Texans', own_points: 21.6, points: 88.8, own_win: 0.62, win: 0.98 },
  }],
}
const metric = (key, name, positions, better = 'higher', kind = 'projected', source = 'model') => ({ key, name, unit: '', kind, source, better, positions })
const metrics = [
  metric('passing_yards', 'Passing yards', ['QB']),
  metric('passing_interceptions', 'Interceptions thrown', ['QB'], 'lower'),
  metric('passing_tds', 'Passing touchdowns', ['QB']),
  metric('rushing_yards', 'Rushing yards', ['QB']),
  metric('tackles', 'Tackles', ['LB']),
  metric('fg_made', 'Field goals', ['K']),
  metric('time_to_throw', 'Time to throw', ['QB'], 'lower', 'form', 'FTN'),
]

async function open(team, path = '/football/nfl/team/PHI', slate = week) {
  const files = { '/data/football/nfl/teams/PHI.json': team, '/data/football/nfl/week.json': slate, '/data/football/nfl/metrics.json': metrics }
  vi.stubGlobal('fetch', async (url) => ({ ok: url in files, status: url in files ? 200 : 404, json: async () => files[url] }))
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<App path={path} />))
  await act(() => new Promise((r) => setTimeout(r)))
}
const all = (selector, within = document) => [...within.querySelectorAll(selector)]
const card = () => document.querySelector('article')
const row = (name) => all('tbody tr', card()).find((tr) => tr.cells[0].textContent.startsWith(name))
const link = (name) => all('a').find((a) => a.textContent.includes(name))
const page = () => document.querySelector('main').textContent
const ourRating = () => card().querySelector('[aria-label="Our rating"]').textContent
const click = (el) => act(async () => el.click())

test('next game shows our score, linked to the matchup, with the line', async () => {
  await open(makeTeam())
  expect(link('Week 16 vs HOU').getAttribute('href')).toBe('/football/nfl/game/?id=g1')
  expect(page()).toContain('Eagles 17.6')
  expect(page()).toContain('Texans 21.6')
  expect(page()).toContain('38%')
  expect(page()).toContain('Line: HOU -6.5')
  expect(page()).not.toContain('score not available')
  expect(page()).not.toMatch(/99\.9|88\.8|99%/)
})

test.each([
  ['in_progress', 'In progress'],
  ['final', 'Final'],
])('a %s game with no score says so', async (status, label) => {
  await open(makeTeam(), undefined, { games: [{ ...week.games[0], status }] })
  expect(page()).toContain(`${label}, score not available`)
})

test('a tie is drawn as a tie', async () => {
  await open(makeTeam())
  expect(page()).toContain('9 wins, 4 losses, 1 tie')
  expect(page()).toContain('T 20-20 vs DAL')
})

test('a bye', async () => {
  await open(makeTeam({ next: null, week: 7 }))
  expect(page()).toContain('Bye week')
  expect(page()).not.toContain('season is over')
})

test('week 18 with no next game does not say bye', async () => {
  await open(makeTeam({ next: null, week: 18 }))
  expect(page()).toContain('Next game not known.')
  expect(page()).not.toContain('Bye week')
})

test('a season that is over', async () => {
  await open(makeTeam({ next: null, week: 23 }))
  expect(page()).toContain('season is over')
  expect(page()).not.toContain('Bye week')
})

test('no expected players, no results, no record', async () => {
  await open(makeTeam({ results: [], record: null }))
  expect(page()).toContain('No expected players')
  expect(page()).toContain('No results')
  expect(page()).toContain('Record: not available')
  expect(card()).toBeNull()
})

const stats = (season, lasts, games = 10) => ({
  season: { games, averages: season },
  last3: lasts.map((s, i) => ({ week: 13 + i, opp: 'DAL', stats: s })),
})
const three = (s) => [s, s, s]

async function openCard(p) {
  await open(makeTeam({ players: [p] }), `/football/nfl/team/PHI/player/${p.id}`)
}

test.each([
  ['better', 'passing_yards', 'Passing yards', 200, 230, 10, '▲'],
  ['worse', 'passing_yards', 'Passing yards', 200, 170, 10, '▼'],
  ['exactly 10% up', 'passing_yards', 'Passing yards', 70, 77, 10, ''],
  ['exactly 10% down', 'passing_yards', 'Passing yards', 70, 63, 10, ''],
  ['fewer interceptions', 'passing_interceptions', 'Interceptions thrown', 1.5, 1, 10, '▲'],
  ['more interceptions', 'passing_interceptions', 'Interceptions thrown', 1.5, 2, 10, '▼'],
  ['a small yards average', 'rushing_yards', 'Rushing yards', 9, 30, 10, ''],
  ['a small count average', 'passing_tds', 'Passing touchdowns', 0.9, 3, 10, ''],
  ['4 games', 'passing_yards', 'Passing yards', 200, 300, 4, ''],
  ['5 games', 'passing_yards', 'Passing yards', 200, 300, 5, '▲'],
])('last three: %s', async (_, key, name, avg, last, games, arrow) => {
  await openCard(player(stats({ [key]: avg }, three({ [key]: last }), games)))
  const cell = row(name).cells[2]
  expect(cell.textContent).toContain(last.toFixed(1))
  expect(cell.textContent.match(/[▲▼]/)?.[0] ?? '').toBe(arrow)
  expect(cell.className.match(/text-\w+-700/)?.[0] ?? '').toBe({ '▲': 'text-green-700', '▼': 'text-red-700', '': '' }[arrow])
})

test('missing history reads not available, and form is named', async () => {
  await openCard(player({ projection: { passing_yards: 210 }, form: { time_to_throw: 2.7 } }))
  expect([...row('Passing yards').cells].slice(1).map((c) => c.textContent)).toEqual(['not available', 'not available', '210.0'])
  expect(card().textContent).toMatch(/Time to throw.*form/i)
  expect(card().textContent).toContain('2.7')
  expect(card().textContent).toContain('Madden: not available')
})

test('a kicker: dash for our rating, kicking projection, estimated Madden', async () => {
  await openCard(player({ pos: 'K', rating: null, path: [], projection: { fg_made: 1.5 }, madden: { rating: 76, estimated: true, skills: { 'Kick power': 96 } } }))
  expect(ourRating()).toBe('–')
  expect(row('Field goals').cells[3].textContent).toBe('1.5')
  expect(card().textContent).toContain('Madden: 76 (estimated)')
  expect(card().textContent).toContain('Kick power96')
})

test('a lineman: rating, path, snaps and skills, no stat table', async () => {
  await openCard(player({ pos: 'OL', madden: { rating: 90, estimated: false, skills: { Strength: 92 } } }))
  expect(ourRating()).toBe('87')
  expect(card().textContent).toContain('Up 2.0')
  expect(card().textContent).toContain('90% of snaps')
  expect(card().textContent).toContain('Strength92')
  expect(card().textContent).not.toContain('estimated')
  expect(card().querySelector('table')).toBeNull()
})

test.each([[null, 87], [85, null]])('a missing rating endpoint hides the change (case %#)', async (first, last) => {
  await openCard(player({ path: [first, last] }))
  expect(card().textContent).not.toContain('over the last 2 ratings')
})

test('a defender compares total tackles', async () => {
  await openCard(player({ pos: 'LB', projection: { tackles: 6.5 }, ...stats({ tackles: 7 }, three({ tackles: 9 })) }))
  expect([...row('Tackles').cells].slice(1).map((c) => c.textContent)).toEqual(['7.0', '▲ better: 9.0', '6.5'])
})

// cards are plain links, so the keyboard comes with them
test('cards are links to their own address and open when followed', async () => {
  await open(makeTeam({ players: [player(), player({ id: 'p2', name: 'Lee Backer', pos: 'LB' })] }))
  expect(card().querySelector('h3').textContent).toBe('Pat Passer')
  expect(link('Lee Backer').getAttribute('href')).toBe('/football/nfl/team/PHI/player/p2')
  await click(link('Lee Backer'))
  expect(card().querySelector('h3').textContent).toBe('Lee Backer')
  expect(link('Lee Backer').getAttribute('aria-current')).toBe('page')
})

test('players with no id still get their own card', async () => {
  await open(makeTeam({ players: [player({ id: null }), player({ id: null, name: 'Lee Backer', pos: 'LB' })] }))
  await click(link('Lee Backer'))
  expect(card().querySelector('h3').textContent).toBe('Lee Backer')
  expect(all('main a[aria-current]')).toHaveLength(1)
})

test('an address naming a player who is not expected says so', async () => {
  await open(makeTeam({ players: [player()] }), '/football/nfl/team/PHI/player/nobody')
  expect(card().textContent).toContain('not on the expected list')
})

test('injury report and injured reserve', async () => {
  await open(makeTeam({
    injuries: [{ id: 'i', name: 'Hurt Man', pos: 'CB', status: 'Doubtful', why: 'Ankle', rating: 82 }],
    reserve: [{ id: 'r', name: 'Gone Man', pos: 'WR', status: 'Injured reserve', rating: 90 }],
  }))
  expect(page()).toContain('Hurt Man (CB), Doubtful, Ankle')
  expect(page()).toContain('Gone Man (WR), Injured reserve')
})
