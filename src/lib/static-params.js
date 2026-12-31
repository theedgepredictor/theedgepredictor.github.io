// Legacy direct paths are generated at build time. New IDs use the static game and player route shells.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import staticRoutes from './static-routes.json'
import { lessonsFor } from './metric-lessons.js'

const at = (league, path) => join(process.cwd(), 'public', 'data', league, path)
const read = (league, path) => JSON.parse(readFileSync(at(league, path), 'utf8'))
const list = (league, dir) => (existsSync(at(league, dir)) ? readdirSync(at(league, dir)) : [])

const bundled = (league) => league === 'football/nfl' ? staticRoutes : { games: [], metrics: [], teams: {} }

export const teamCodes = (league) => {
  const files = list(league, 'teams').filter((file) => file.endsWith('.json'))
  return files.length ? files.map((file) => file.replace(/\.json$/, '')) : Object.keys(bundled(league).teams)
}
export const playerIds = (league, code) => existsSync(at(league, `teams/${code}.json`))
  ? read(league, `teams/${code}.json`).players.map((p) => p.id ?? p.name)
  : bundled(league).teams[code] ?? []
export const leaguePlayerIds = (league) => [...new Set(teamCodes(league).flatMap((code) => playerIds(league, code)))].filter((id) => /^\d{2}-\d{7}$/.test(id))
export const metricKeys = (league) => [...lessonsFor(
  league,
  existsSync(at(league, 'metrics.json')) ? read(league, 'metrics.json') : bundled(league).metrics.map((key) => ({ key })),
).keys()]

export function gameIds(league) {
  if (!existsSync(at(league, 'week.json'))) return bundled(league).games
  const reviews = list(league, 'game_reviews').filter((file) => /^\d{4}_\d+\.json$/.test(file))
  const files = ['week.json', ...reviews.map((file) => `game_reviews/${file}`)]
  return [...new Set(files.flatMap((file) => read(league, file).games.map((game) => game.id)))]
}

// only an export needs the list; a server build draws each address when asked
export const params = (name, values) => (process.env.STATIC_EXPORT ? values().map((value) => ({ [name]: value })) : [])
