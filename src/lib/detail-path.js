import { findSport } from './sports.js'

export function detailRoute(pathname, basePath = '') {
  if (!pathname.startsWith(`${basePath}/`)) return null
  const parts = pathname.slice(basePath.length + 1).replace(/\/$/, '').split('/')
  const [sport, league, page, first, player, last] = parts
  if (!findSport(`${sport}/${league}`) || !first) return null
  try {
    // Views decode player and metric segments, while game IDs are plain text.
    if (parts.slice(3).some((part) => !part || /[/\\]/.test(decodeURIComponent(part)))) return null
  } catch {
    return null
  }
  const params = { sport, league }
  if (parts.length === 4 && page === 'game') return { page, params: { ...params, id: first } }
  if (parts.length === 4 && page === 'learn') return { page, params: { ...params, metric: first } }
  if (parts.length === 6 && page === 'team' && player === 'player' && /^[A-Z0-9]+$/.test(first)) {
    return { page, params: { ...params, code: first, playerId: last } }
  }
  return null
}