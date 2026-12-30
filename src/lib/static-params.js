import { findSport } from './sports.js'
import { lessonsFor } from './metric-lessons.js'

export const teamCodes = (league) => Object.values(findSport(league)?.divisions ?? {})
  .flatMap((conference) => Object.values(conference).join(' ').split(' '))

export const metricKeys = (league) => [...lessonsFor(league, []).keys()]

// Next requires a build-time entry for each dynamic segment in an export.
// The Pages fallback serves all other game, player and lesson addresses.
export const params = (name, values = () => []) => {
  if (!process.env.STATIC_EXPORT) return []
  const known = values()
  return (known.length ? known : ['_detail']).map((value) => ({ [name]: value }))
}