import { existsSync, readFileSync } from 'node:fs'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'
import App from '@/test/App'
import { sourceFor, sourceId } from '@/lib/metric-sources'
import { go } from '@/test/navigation'

const league = '/football/nfl'
const starters = [
  ['epa_per_dropback', 'nflverse', '0.1491'],
  ['target_share', 'model', '35.14%'],
  ['adjusted_pass_offense', 'model', '0.0247'],
  ['elo', 'model', '1607.15'],
  ['own_win', 'model', '60.3%'],
]
const metrics = [
  { key: 'own_win', name: 'Win chance', source: 'model' },
  { key: 'depth_of_target', name: 'Depth of target', source: 'nflverse' },
  { key: 'pressures', name: 'Pressures', source: 'Pro Football Reference' },
  { key: 'separation', name: 'Separation', source: 'Next Gen Stats' },
  { key: 'time_to_throw', name: 'Time to throw', source: 'FTN' },
]

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root

async function open(path, data = metrics) {
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: data != null,
    status: data == null ? 404 : 200,
    json: async () => data,
  })))
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<App path={league + path} />))
}

afterEach(() => {
  if (root) act(() => root.unmount())
  root = null
  document.body.replaceChildren()
  document.documentElement.removeAttribute('data-theme')
  localStorage.clear()
  vi.unstubAllGlobals()
})

const main = () => document.querySelector('main')
const sourceLink = (source) => `${league}/sources#${sourceId(source)}`
const sourceRow = (source) => document.getElementById(sourceId(source))

test('Learn links to all five starters and every metric added to the list', async () => {
  await open('/learn')
  expect(fetch).toHaveBeenCalledWith('/data/football/nfl/metrics.json', expect.anything())
  for (const key of new Set([...starters.map(([key]) => key), ...metrics.map(({ key }) => key)])) {
    expect(main().querySelector(`a[href="${league}/learn/${key}"]`)).toBeTruthy()
  }
  expect(document.querySelector('header a[aria-current="page"]').textContent).toBe('Learn')
})

test.each(starters)('%s shows a Python example, verified value and source', async (key, source, value) => {
  await open(`/learn/${key}`)
  expect(main().querySelector('pre code').textContent).toContain('nflverse/nflverse-data/releases/download')
  expect(main().querySelector(`a[href="${sourceLink(source)}"]`)).toBeTruthy()
  expect(main().textContent).toContain(value)
  expect(main().textContent).toContain('Backtest results for this metric are not available.')
})

test('an export can override a starter method and code and supply its saved backtest results', async () => {
  await open('/learn/own_win', [{
    ...metrics[0],
    method: 'New published method.',
    code_url: 'https://example.com/calculate.py',
    backtest: [
      { label: 'Difference from baseline', value: -0.21 },
      { label: 'Improvement in another season', value: 0 },
      { label: 'Result from a missing season', value: null },
    ],
  }])
  expect(main().textContent).toContain('New published method.')
  expect(main().querySelector('a[href="https://example.com/calculate.py"]')).toBeTruthy()
  expect(main().querySelector('pre')).toBeNull()
  expect(main().textContent).toContain('has not been run')
  expect([...main().querySelectorAll('dd')].map((row) => row.textContent)).toEqual(['-0.21', '0', 'Not available'])
})

test('a new metric uses the same lesson route and unavailable fields are identified', async () => {
  await open('/learn/time_to_throw')
  expect(main().querySelector('h1').textContent).toBe('Time to throw')
  expect(main().textContent).toContain('A calculation method is not available.')
  expect(main().textContent).toContain('Code and an example result are not available.')
  expect(main().querySelector(`a[href="${sourceLink('FTN')}"]`)).toBeTruthy()
  await act(async () => go(`${league}/learn/unknown`))
  expect(main().querySelector('h1').textContent).toBe('Metric not found')
})

test('a method-only override keeps the Python example identified as the starter method', async () => {
  await open('/learn/own_win', [{ ...metrics[0], method: 'Updated method.' }])
  expect(main().textContent).toContain('Updated method.')
  expect(main().textContent).toContain('This example uses the starter method.')
  expect(main().querySelector('pre code')).toBeTruthy()
})

test('every source named in the available league export has a curated Sources entry', async () => {
  const path = ['public/data/football/nfl/metrics.json', 'public/football/nfl/metrics.json'].find(existsSync)
  const exported = path ? JSON.parse(readFileSync(path, 'utf8')) : []
  const allMetrics = [...metrics, ...exported]
  await open('/sources', allMetrics)
  for (const { source } of allMetrics) {
    expect(sourceFor(source), `Add a Sources entry for ${source}`).toBeDefined()
    expect(sourceRow(source)).toBeTruthy()
    expect(sourceRow(source).textContent).toContain(sourceFor(source).terms ?? 'terms not checked')
  }
  expect(sourceRow('FTN').textContent).toContain('FTN Data via nflverse, CC BY-SA 4.0')
  expect(sourceRow('nflverse').textContent).toContain('including the NFL')
  expect(sourceRow('FTN').textContent).toContain('CC-BY-SA 4.0')
  expect(sourceRow('Betting lines').querySelector('a[href$="/schedules"]')).toBeTruthy()
})

test('a new source is visible while its credit and terms are being researched', async () => {
  await open('/sources', [{ key: 'new_metric', source: 'New provider' }])
  expect(sourceRow('New provider').textContent).toContain('terms not checked')
})

test('the disclaimer links to Sources from existing pages and the education pages', async () => {
  await open('/learn')
  for (const path of ['/learn', '/learn/elo', '/sources', '']) {
    // The week route only needs an empty game list here.
    if (!path) fetch.mockResolvedValue({ ok: true, json: async () => ({ games: [] }) })
    await act(async () => go(league + path))
    const footer = document.querySelector('footer')
    expect(footer.textContent).toContain('This is an educational hobby project.')
    expect(footer.querySelector(`a[href="${league}/sources"]`)).toBeTruthy()
  }
})

