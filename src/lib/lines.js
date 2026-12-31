import { numbers } from './props'

// Our line beside Vegas for one game: spread, total points and the home win chance.
// The props file has them with prices; without it the week file's line and own points stand in (no win chance then).
export function gameLines(game, rows = []) {
  const find = (stat) => rows.find((r) => r.stat === stat && r.id == null)
  const { home, away, market } = game
  const points = home.own_points != null && away.own_points != null
  const current = {
    spread: points && market?.spread_home != null ? { stat: 'spread', line: market.spread_home, ours: home.own_points - away.own_points } : null,
    total: points && market?.total != null ? { stat: 'total', line: market.total, ours: home.own_points + away.own_points } : null,
    winner: home.own_win != null && Math.abs(market?.home_moneyline) >= 100 && Math.abs(market?.away_moneyline) >= 100
      ? { stat: 'winner', line: true, over: market.home_moneyline, under: market.away_moneyline, ours: home.own_win }
      : null,
  }
  const stand = {
    spread: game.spread_home == null || home.own_points == null || away.own_points == null ? null : { stat: 'spread', line: game.spread_home, ours: home.own_points - away.own_points },
    total: game.total == null || home.own_points == null || away.own_points == null ? null : { stat: 'total', line: game.total, ours: home.own_points + away.own_points },
  }
  const labels = { spread: 'Spread', total: 'Total points', winner: `${home.code} win chance` }
  return ['spread', 'total', 'winner']
    .map((stat) => ({ stat, row: current[stat] ?? find(stat) ?? stand[stat] }))
    .filter(({ row }) => row && row.line != null && row.ours != null)
    .map(({ stat, row }) => ({ stat, label: labels[stat], ...numbers(row, home.code), raw: row, current: row === current[stat] }))
}

// one player's prop line on a stat, if the books offer one
export const playerLine = (rows = [], id, stat) => rows.find((r) => r.id === id && r.stat === stat) ?? null

// the player lines our number is furthest from, in units of the stat's usual miss
export const furthest = (rows = [], n = 5) => rows.filter((r) => r.id != null && r.gap != null).sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap)).slice(0, n)
