import { num, winPct } from '../lib/format'

// Our own projected score and win chance for one side of a game in week.json.
// `points` and `win` mix in the betting line, so they are never shown.
export default function Score({ game, at }) {
  const side = game[at]
  return (
    <span className="inline-flex flex-col items-[inherit]">
      <span className="text-xs opacity-90">Projected points</span>
      <b className={side.own_points == null ? 'text-sm' : 'display text-4xl leading-none'}>{num(side.own_points)}</b>
      <span className="text-xs opacity-90">Projected win chance: {winPct(game, at)}</span>
    </span>
  )
}
