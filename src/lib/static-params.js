// Build only: a static export needs every address listed up front, read from public/data
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { lessonsFor } from './metric-lessons.js'

const at = (league, path) => join(process.cwd(), 'public', 'data', league, path)
const read = (league, path) => JSON.parse(readFileSync(at(league, path), 'utf8'))
const list = (league, dir) => (existsSync(at(league, dir)) ? readdirSync(at(league, dir)) : [])

export const teamCodes = (league) => list(league, 'teams').map((file) => file.replace(/\.json$/, ''))
export const playerIds = (league, code) => read(league, `teams/${code}.json`).players.map((p) => p.id ?? p.name)
export const metricKeys = (league) => [...lessonsFor(league, read(league, 'metrics.json')).keys()]

export function gameIds(league) {
  const reviews = list(league, 'game_reviews').filter((file) => /^\d{4}_\d+\.json$/.test(file))
  const files = ['week.json', ...reviews.map((file) => `game_reviews/${file}`)]
  return [...new Set(files.flatMap((file) => read(league, file).games.map((game) => game.id)))]
}

// only an export needs the list; a server build draws each address when asked
export const params = (name, values) => (process.env.STATIC_EXPORT ? values().map((value) => ({ [name]: value })) : [])
