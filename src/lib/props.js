import { NA, metricName, num, pct } from './format'

// stats a line is offered on that metrics.json does not list
const NAMES = {
  spread: 'Spread',
  total: 'Total points',
  winner: 'Winner',
  rushing_receiving_yards: 'Rushing + receiving yards',
  passing_rushing_yards: 'Passing + rushing yards',
  kicking_points: 'Kicking points',
}
// the order a game page lists them in
export const STATS = [
  'spread', 'total', 'winner', 'passing_yards', 'completions', 'attempts', 'passing_tds', 'passing_interceptions', 'passing_rushing_yards',
  'rushing_yards', 'carries', 'receiving_yards', 'receptions', 'rushing_receiving_yards', 'tackles', 'def_sacks', 'kicking_points', 'fg_made', 'pat_made',
]

export const statName = (stat, metrics) => NAMES[stat] ?? metricName(stat, metrics)
export const price = (odds) => (odds == null ? NA : odds > 0 ? `+${odds}` : String(odds))
const plus = (text) => (Number(text) > 0 ? `+${text}` : text)
export const back = (v) => (v == null ? NA : `${plus((v * 100).toFixed(1))}%`)
export const chance = (v) => (v < 0.01 ? '<1%' : pct(v)) // a measured 0 is not a certainty
export const money = (v) => (v == null ? NA : `${v < 0 ? '-' : v > 0 ? '+' : ''}$${Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 0 })}`)

// a bookmaker writes the favorite's points with a minus; the data counts home points minus away points
const spread = (code, points) => `${code} ${points === 0 ? 'even' : plus(String(points))}`
const returns = (odds) => (odds > 0 ? 100 / (100 + odds) : odds / (odds - 100))

// The line, our number and the gap as shown. `home` and `away` are team codes
export function numbers(row, home) {
  if (row.stat === 'winner') {
    const line = returns(row.over) / (returns(row.over) + returns(row.under)) // the home side's chance with the books' cut taken out
    return { line: `${home} ${pct(line)}`, ours: `${home} ${pct(row.ours)}`, gap: `${plus(String(Math.round((row.ours - line) * 100)))} pts` }
  }
  const gap = plus((row.ours - row.line).toFixed(1))
  if (row.stat === 'spread') return { line: spread(home, -row.line), ours: spread(home, -Number(row.ours.toFixed(1))), gap }
  return { line: String(row.line), ours: num(row.ours), gap }
}

// What to bet, in words: "Over 60.5", "CIN +7.5", "BAL to win"
export function call(row, side, home, away) {
  const over = side === 'over'
  if (row.stat === 'winner') return `${over ? home : away} to win`
  if (row.stat === 'spread') return over ? spread(home, -row.line) : spread(away, row.line)
  return `${over ? 'Over' : 'Under'} ${row.line}`
}

// Whole-team totals leave out the sums of two stats, which would count the same yards twice
const TEAM_STATS = STATS.filter((stat) => !['spread', 'total', 'winner', 'rushing_receiving_yards', 'passing_rushing_yards'].includes(stat))
const POSITIONS = { QB: ['QB'], RB: ['RB'], WR: ['WR'], TE: ['TE'], Defense: ['ED', 'DI', 'LB', 'CB', 'S'], Kicker: ['K'] }
export const WHOLE = 'Whole team'
export const GROUPS = [WHOLE, ...Object.keys(POSITIONS)]
const projected = (p, stat) => (stat === 'kicking_points' ? 3 * (p.fg_made ?? 0) + (p.pat_made ?? 0) : p[stat] ?? 0)

export const groupPlayers = (team, group) =>
  Object.entries(team.players).filter(([pos]) => group === WHOLE || POSITIONS[group].includes(pos)).flatMap(([, players]) => players)

// One row per stat. Not every player has a line, so `line` and `ours` add up the same players; `full` is all of ours
export function teamTotals(rows, team, group, side) {
  const sum = (values) => values.reduce((a, b) => a + b, 0)
  const players = groupPlayers(team, group)
  const ids = new Set(players.map((p) => p.id))
  const totals = TEAM_STATS.flatMap((stat) => {
    const lined = rows.filter((row) => row.stat === stat && ids.has(row.id))
    const full = sum(players.map((p) => projected(p, stat)))
    return lined.length ? [{ stat, line: sum(lined.map((r) => r.line)), ours: sum(lined.map((r) => r.ours)), full, players: lined.length }] : []
  })
  const [spread, total] = ['spread', 'total'].map((stat) => rows.find((row) => row.stat === stat))
  if (group !== WHOLE || !spread || !total) return totals
  // the spread and the total together give each team's points
  const points = (key) => (total[key] + (side === 'home' ? 1 : -1) * spread[key]) / 2
  return [{ stat: 'points', line: points('line'), ours: points('ours'), full: points('ours'), players: null }, ...totals]
}
