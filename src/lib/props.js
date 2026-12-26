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
