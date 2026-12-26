import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../test/App'
import { go } from '../test/navigation'
import SeasonChances from '../components/SeasonChances'

const CODES = 'ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LA LAC LV MIA MIN NE NO NYG NYJ PHI PIT SEA SF TB TEN WAS'.split(' ')
const OUTCOMES = ['playoffs', 'division', 'first_seed', 'conference', 'super_bowl']

const all = (v) => Object.fromEntries(OUTCOMES.map((k) => [k, v]))
const team = (code, i, over = {}) => ({
  code,
  conference: i < 16 ? 'AFC' : 'NFC',
  wins: 7,
  losses: 7,
  ties: 0,
  chances: all(0.25),
  status: all('open'),
  seed_chances: [0, 0.1, 0.15, 0, 0, 0, 0],
  ...over,
})
const season = (teams = {}, over = {}) => ({
  made: '2026-12-25T11:37:47+00:00',
  season: 2026,
  week: 16,
  runs: 20000,
  model: 'matchup d0aa60a',
  champion: 'BUF',
  teams: CODES.map((c, i) => team(c, i, teams[c])),
  games: [],
  ...over,
})
const backtest = (beatsElo, beatsEqual) => ({
  seasons: [2018, 2019, 2020],
  weeks: [
    { week: 8, beats_elo: beatsElo, beats_equal: true },
    { week: 12, beats_elo: true, beats_equal: beatsEqual },
  ],
})

// shortcut: plain DOM queries, since @testing-library/react cannot load without @testing-library/dom installed
globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root

function serve(file) {
  vi.stubGlobal('fetch', async (url) => {
    const code = url.match(/teams\/(\w+)\.json/)?.[1]
    const data = code ? { code, name: `${code} Full Name`, color: '#123456' } : file
    return data ? { ok: true, json: async () => data } : { ok: false, status: 404 }
  })
}
async function mountIn(node) {
  go('/football/nfl/season')
  await mount(node)
}
async function mount(node) {
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(node))
  await act(() => new Promise((r) => setTimeout(r)))
}
async function open(file) {
  serve(file)
  await mount(
    <App path="/football/nfl/season" />,
  )
}
function close() {
  act(() => root.unmount())
  document.body.replaceChildren()
}
const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]
const body = () => document.body.textContent
const champion = () => $('[data-testid=champion]').textContent
const tested = () => $('[data-testid=backtest]').textContent
const link = (code) => $(`tbody a[href="/football/nfl/team/${code}"]`)
const row = (code) => link(code).closest('tr')
const cells = (code) => [...row(code).querySelectorAll('td')].map((c) => c.textContent)

afterEach(() => {
  close()
  vi.unstubAllGlobals()
})

test('all 32 teams show with name, color and a link to the team page', async () => {
  await open(season())
  expect($$('tbody tr')).toHaveLength(32)
  for (const code of CODES) expect(link(code).textContent).toBe(`${code}${code} Full Name`)
  expect(link('PHI').querySelector('[aria-hidden]').style.backgroundColor).toBe('rgb(18, 52, 86)')
  expect($('header a[href="/football/nfl/season"]')).toBeTruthy()
})

test('says when it was made, the runs and the winner model', async () => {
  await open(season())
  expect(body()).toMatch(/Numbers made .*20,000 times with winner model matchup d0aa60a/)
})

test('clinched, out and under 1% come from the file, never from the runs', async () => {
  await open(
    season({
      BUF: { chances: { ...all(0.3), playoffs: 1, division: 1 }, status: { ...all('open'), playoffs: 'clinched' } },
      // out of the division race, still in the playoff race
      MIA: { chances: { ...all(0.3), division: 0 }, status: { ...all('open'), division: 'out' } },
      NYJ: { chances: all(0), status: all('out') },
      NE: { chances: { playoffs: 0.004, division: 0, first_seed: 0.996, conference: 0.01, super_bowl: 0.25 } },
    }),
  )
  expect(cells('BUF').slice(0, 2)).toEqual(['clinched', '>99%'])
  expect(cells('MIA').slice(0, 2)).toEqual(['30%', 'out'])
  expect(cells('NYJ')).toEqual(['out', 'out', 'out', 'out', 'out'])
  expect(cells('NE')).toEqual(['<1%', '<1%', '>99%', '1%', '25%'])
})

test('each team shows its likeliest seed', async () => {
  await open(season({ NYJ: { seed_chances: [0, 0, 0, 0, 0, 0, 0] }, MIA: { seed_chances: undefined }, NE: { seed_chances: null } }))
  expect(row('BUF').textContent).toContain('likeliest seed 3')
  for (const code of ['NYJ', 'MIA', 'NE']) expect(row(code).textContent).not.toContain('likeliest seed')
})

test('before the playoffs: the likely champion and how sure', async () => {
  await open(season({ BUF: { chances: { ...all(0.5), super_bowl: 0.3 } } }))
  expect(champion()).toMatch(/BUF.*most likely champion.*30%.*another team.*70%/)
  expect(body()).not.toContain('pregame')
})

test.each([
  season({ BUF: { chances: { ...all(0.5), super_bowl: null } } }),
  season({}, { champion: 'XXX' }),
])('missing favorite odds show no percentage (case %#)', async (file) => {
  await open(file)
  expect(champion()).toBe('Super Bowl chances are not available.')
})

test('partway through the playoffs', async () => {
  const done = { playoffs: 'clinched', division: 'clinched', first_seed: 'clinched' }
  await open(
    season(
      {
        BUF: { chances: { ...all(1), conference: 0.6, super_bowl: 0.35 }, status: { ...done, conference: 'open', super_bowl: 'open' } },
        KC: { chances: { ...all(0), playoffs: 1 }, status: { ...all('out'), playoffs: 'clinched' } },
      },
      { week: 20 },
    ),
  )
  expect(cells('BUF')).toEqual(['clinched', 'clinched', 'clinched', '60%', '35%'])
  expect(cells('KC')).toEqual(['clinched', 'out', 'out', 'out', 'out'])
  expect(champion()).toContain('most likely champion')
})

test('after the Super Bowl the champion is stated', async () => {
  await open(season({ BUF: { chances: all(1), status: all('clinched') } }, { week: 22 }))
  expect(champion()).toContain('won the Super Bowl')
  expect(champion()).not.toContain('likely')
})

test('a game being played is said to use its pregame number', async () => {
  await open(season({}, { games: [{ id: '2026_16_HOU_PHI', home: 'PHI', away: 'HOU', under_way: true }] }))
  expect(body()).toContain('Being played now: HOU at PHI. Chances still use the pregame number')
})

test('a backtest that won', async () => {
  await open(season({}, { backtest: backtest(true, true) }))
  expect(tested()).toMatch(/2018–2020.*better than Elo ratings alone and equal chances/)
})

test('a backtest with gaps lists the individual seasons', async () => {
  await open(season({}, { backtest: { ...backtest(true, true), seasons: [2018, 2019, 2025] } }))
  expect(tested()).toContain('Tested on 2018, 2019, 2025,')
})

test('a backtest that lost names what it did not beat', async () => {
  await open(season({}, { backtest: backtest(false, false) }))
  expect(tested()).toContain('did not beat Elo ratings alone from week 8')
  expect(tested()).toContain('did not beat equal chances from week 12')
})

test('a file with no backtest says so', async () => {
  await open(season({}, { backtest: null }))
  expect(tested()).toContain('no test against past seasons')
})

test('a missing file', async () => {
  await open(null)
  expect($('[role=alert]').textContent).toContain('season.json')
})

test('the team view shows the same chances as the season page', async () => {
  const file = season({ MIA: { chances: { ...all(0.3), playoffs: 0.004, division: 0 }, status: { ...all('open'), division: 'out' } } })
  await open(file)
  const onSeason = cells('MIA')
  close()
  await mountIn(<SeasonChances code="MIA" />)
  expect($$('dd').slice(0, 5).map((d) => d.textContent)).toEqual(onSeason)
})

test('the team view with a missing file or unknown team', async () => {
  serve(null)
  await mountIn(<SeasonChances code="MIA" />)
  expect($('[role=alert]')).toBeTruthy()
  close()
  serve(season())
  await mountIn(<SeasonChances code="XXX" />)
  expect(body()).toContain('No season chances')
})

test('the teams page links all 32 teams, once each', async () => {
  serve(season())
  await mount(
    <App path="/football/nfl/teams" />,
  )
  expect($$('main a').map((a) => a.getAttribute('href')).sort()).toEqual(CODES.map((c) => `/football/nfl/team/${c}`))
  expect($('header a[href="/football/nfl/teams"]')).toBeTruthy()
})
