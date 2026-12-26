import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, test, vi } from 'vitest'
import App from '../test/App'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const metrics = [
  { key: 'passing_yards', name: 'Passing yards', kind: 'projected', source: 'model', better: 'higher', positions: ['TEAM', 'QB'] },
]
const player = (id, name, yards) => ({ id, name, pos: 'QB', projection: { passing_yards: yards }, season: { averages: {} }, last3: [], form: {} })
const week = { week: 16, games: [{ home: { code: 'BUF', stats: { passing_yards: 250 } }, away: { code: 'MIA', stats: {} } }] }

test('ranks every player and team for a metric and credits sources', async () => {
  vi.stubGlobal('fetch', async (url) => {
    const code = url.match(/teams\/(\w+)\.json/)?.[1]
    const data = code
      ? { code, name: `${code} Name`, form: {}, players: code === 'BUF' ? [player('1', 'Low Arm', 180), player('2', 'Big Arm', 300)] : [] }
      : url.endsWith('metrics.json') ? metrics : week
    return { ok: true, json: async () => data }
  })
  const box = document.body.appendChild(document.createElement('div'))
  const root = createRoot(box)
  await act(async () => root.render(<App path="/football/nfl/metrics" />))
  await act(async () => new Promise((done) => setTimeout(done)))
  const text = box.textContent
  const rows = [...box.querySelectorAll('tbody tr')].map((r) => r.textContent)
  expect(rows).toEqual(['BUF Name250.0', 'Big Arm QB BUF300.0', 'Low Arm QB BUF180.0'])
  expect(text).toContain('Source: model')
  act(() => root.unmount())
  vi.unstubAllGlobals()
})
