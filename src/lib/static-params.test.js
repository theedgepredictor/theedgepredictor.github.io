// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { gameIds, metricKeys, playerIds, teamCodes } from './static-params.js'

const root = mkdtempSync(join(tmpdir(), 'params-'))
const write = (file, data) => writeFileSync(join(root, 'public', 'data', 'a', 'b', file), JSON.stringify(data))

beforeAll(() => {
  for (const dir of ['teams', 'game_reviews']) mkdirSync(join(root, 'public', 'data', 'a', 'b', dir), { recursive: true })
  write('week.json', { games: [{ id: '2026_02_A_B' }] })
  write('game_reviews/2026_1.json', { games: [{ id: '2026_01_A_B' }, { id: '2026_02_A_B' }] })
  write('game_reviews/index.json', {})
  write('teams/PHI.json', { players: [{ id: '00-1' }, { id: null, name: 'No Id' }] })
  write('metrics.json', [{ key: 'targets', name: 'Targets' }])
  vi.spyOn(process, 'cwd').mockReturnValue(root)
})

afterAll(() => {
  vi.restoreAllMocks()
  rmSync(root, { recursive: true, force: true })
})

test('every address comes from the data files', () => {
  expect(teamCodes('a/b')).toEqual(['PHI'])
  expect(playerIds('a/b', 'PHI')).toEqual(['00-1', 'No Id'])
  expect(gameIds('a/b')).toEqual(['2026_02_A_B', '2026_01_A_B'])
  expect(metricKeys('a/b')).toContain('targets')
})
