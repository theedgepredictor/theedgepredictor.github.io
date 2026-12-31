import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../test/App'
import { fixtureFetch, league, rebuiltId, savedId, upcomingId } from '../test/reviewFixtures'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root

const main = () => document.querySelector('main')
const section = (heading) => [...main().querySelectorAll('h2')].find((h) => h.textContent === heading)?.closest('section')
const cells = (table) => [...table.querySelectorAll('tbody tr')].map((row) => [...row.cells].map((cell) => cell.textContent))

async function open(page, overrides) {
  vi.stubGlobal('fetch', vi.fn(fixtureFetch(overrides)))
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<App path={`/${league}/${page}`} />))
}

afterEach(() => {
  act(() => root?.unmount())
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

test('the matchup compares the reviewed score and stats and distinguishes causes from additive points', async () => {
  await open(`game/${savedId}`)
  expect(main().querySelector('h1').textContent).toBe('The away team finished its drives')
  expect(main().textContent).toContain('Scoring rate · Unexplained · medium confidence')
  expect(cells(main().querySelector('[aria-label="Score comparison"]'))).toEqual([
    ['HOU', '17.4', '24'], ['PHI', '24.4', '14'], ['Total', '41.8', '38'], ['Home margin', '+7', '-10'],
  ])
  expect(cells(main().querySelector('[aria-label="PHI team stats"]'))).toEqual([
    ['Passing yards', '221.5', '156'], ['Turnovers', 'not available', '0'],
  ])
  expect(section('Causes').textContent).toContain('Causes can overlap')
  expect(section('Causes').textContent).toContain('11 pts helped HOU')
  expect(section('Causes').textContent).toContain('8 pts helped HOU')
  expect(section('Causes').querySelectorAll('li')).toHaveLength(2)
  expect(section('Causes').textContent).not.toContain('19 pts')
  const parts = main().querySelector('[aria-label="Points by part"]')
  expect(cells(parts)).toEqual([['Passing', '+4', '-6'], ['Kicks', '+3', '-4']])
  expect([...parts.tFoot.rows[0].cells].map((cell) => cell.textContent)).toEqual(['Home margin', '+7', '-10'])
  expect(section('What happened').textContent).toContain('Early passing also swung the result.')
  expect(section('Player results').textContent).toContain('33 to 75Outside range')
  expect(section('Player results').textContent).toContain('30 to 63In range')
  const more = section('Player results').querySelector('details')
  expect(more.textContent).toContain('not available to not available')
  expect(more.textContent).toContain('Range result not available')
})

test('Results links earlier weeks, labels rebuilt games and reports only verified winner picks', async () => {
  await open('results')
  expect(document.querySelector('nav [aria-current="page"]').textContent).toBe('Record')
  expect(section('Season totals').textContent).toContain('Games reviewed3')
  expect(section('Season totals').textContent).toContain('Winner called correctly50%')
  expect(section('Verdicts by cause').textContent).toContain('Scoring rateUnexplained2')
  expect(section('Live winner record').textContent).toContain('0 correct · 1 incorrect')
  const list = section('Reviewed games')
  expect(list.querySelectorAll('a')).toHaveLength(3)
  const older = list.querySelector(`[href="/${league}/game/?id=${rebuiltId}"]`)
  expect(older.closest('li').textContent).toContain('Rebuilt')
  await act(async () => older.click())
  expect(main().querySelector('h1').textContent).toBe('The margin landed in range')
  expect(main().textContent).toContain('Rebuilt')
  expect(fetch).toHaveBeenCalledWith(`/data/${league}/game_reviews/2026_2.json`, expect.anything())
})

test('selecting another season shows its reviews and does not count its rebuilt picks', async () => {
  await open('results')
  const select = main().querySelector('select')
  await act(async () => {
    select.value = '2025'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(section('Season totals').textContent).toContain('Saved projections0')
  expect(section('Live winner record').textContent).toContain('not available')
  expect(section('Reviewed games').querySelectorAll('a')).toHaveLength(1)
  expect(section('Reviewed games').textContent).toContain('Week 1')
})

test('missing review weeks leave the live record unavailable and keep the other links', async () => {
  await open('results', { 'game_reviews/2026_2.json': null })
  expect(section('Live winner record').textContent).toContain('not available')
  expect(section('Reviewed games').textContent).toContain('Week 2Reviews not available')
  expect(section('Reviewed games').querySelectorAll('a')).toHaveLength(2)
})

test('an older matchup loads from the review even if the current week and metrics are unavailable', async () => {
  await open(`game/${rebuiltId}`, { 'week.json': null, 'metrics.json': null })
  expect(main().querySelector('h1').textContent).toBe('The margin landed in range')
  expect(section('Team stats').textContent).toContain('Passing yards')
})

test('the current matchup still works when its review file is absent', async () => {
  await open(`game/${savedId}`, { 'game_reviews/2026_16.json': null })
  expect(main().textContent).toContain('Final: HOU 24, PHI 14')
  expect(main().textContent).not.toContain('Game review')
})

test('upcoming ranges show each bound and use a common scale for the same player stat', async () => {
  await open(`game/${upcomingId}`)
  const projection = section('Projection uncertainty')
  expect(projection.textContent).toContain('MarginLow -8High 12')
  expect(projection.textContent).toContain('PointsLow 14High 30')
  expect(projection.textContent).toContain('PointsLow 12High 24')
  expect(projection.textContent).toContain('Receiving yardsLow 40High 70')
  expect(projection.textContent).toContain('Touchdowns chance of at least one35%')
  expect(projection.textContent).toContain('Interceptions chance of at least one0%')
  expect(projection.textContent).toContain('Boom chance16%')
  expect(projection.textContent).toContain('Bust chance0%')
  for (const level of ['steady', 'typical', 'volatile']) expect(projection.textContent).toContain(level)
  expect(projection.textContent).not.toMatch(/Fumbles|Missing|Low 0High 50/)
  const playerBars = [...projection.querySelectorAll(':scope > details [aria-hidden="true"] span')]
  expect(playerBars.map((bar) => bar.style.width)).toEqual(['37.5%', '75%'])
})

