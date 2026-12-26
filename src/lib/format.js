export const NA = 'not available'
export const num = (v, digits = 1) => (v == null ? NA : Number(v).toFixed(digits))
export const pct = (v) => (v == null ? NA : `${Math.round(v * 100)}%`)
export const metricName = (key, metrics) => {
  const name = metrics.find((metric) => metric.key === key)?.name
  return name ?? key.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}
// kickoff is US Eastern with no zone, so it is read and written as the same wall time
export const kickoff = (iso) =>
  iso ? `${new Date(iso).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} ET` : NA
export const made = (iso) => (iso ? `Numbers made ${new Date(iso).toLocaleString()}` : 'No prediction was saved before kickoff')
export const day = (date) =>
  date ? new Date(`${date}T12:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : `Date ${NA}`
// "BUF -6.5": spread_home is positive when the home team is favoured (nflverse)
export function line(game) {
  const { spread_home: s, total } = game
  const side = s == null ? NA : s === 0 ? 'even' : `${s > 0 ? game.home.code : game.away.code} -${Math.abs(s)}`
  return `Line: ${side}, total ${total ?? NA}`
}
// The two sides of a game are rounded together (away is 100 minus home), so they never add to 101%
export function winPct(game, at) {
  const home = game.home.own_win
  if (at === 'home' || home == null || game.away.own_win == null) return pct(game[at].own_win)
  return `${100 - Math.round(home * 100)}%`
}
