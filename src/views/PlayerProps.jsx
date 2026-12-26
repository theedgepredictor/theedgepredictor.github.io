import PlayerLink from '../components/PlayerLink'
import { useData } from '../lib/data'
import { NA, metricName, num, pct } from '../lib/format'
import { useLeague } from '../lib/league'

// stats a line is offered on that metrics.json does not list
const NAMES = {
  rushing_receiving_yards: 'Rushing + receiving yards',
  passing_rushing_yards: 'Passing + rushing yards',
  kicking_points: 'Kicking points',
}

const price = (odds) => (odds == null ? NA : odds > 0 ? `+${odds}` : String(odds))
const plus = (text) => (Number(text) > 0 ? `+${text}` : text)
const difference = (row) => (row.ours == null || row.line == null ? NA : plus((row.ours - row.line).toFixed(1)))
const result = (v) => (v == null ? NA : plus(String(Math.round(v * 100))) + '%')

function past({ picks, won, profit, profit_range: range }) {
  return `${picks.toLocaleString('en-US')} picks, ${pct(won)} won, average result ${result(profit)} (range ${result(range?.[0])} to ${result(range?.[1])})`
}

const rightRate = (record) =>
  record?.right == null ? NA : `${pct(record.right)} of ${record.lines.toLocaleString('en-US')}, ${result(record.lean_profit)}`

function Lines({ rows, label, name, player, record }) {
  return (
    <div className="overflow-x-auto">
      <table aria-label={label} className="w-full text-sm whitespace-nowrap tabular-nums">
        <thead>
          <tr className="border-b border-line text-right text-mute">
            <th scope="col" className="py-1 text-left">Player</th>
            <th scope="col" className="px-2 text-left">Stat</th>
            <th scope="col" className="px-2">Line</th>
            <th scope="col" className="px-2">Ours</th>
            <th scope="col" className="px-2">Difference</th>
            <th scope="col" className="px-2">Over / Under</th>
            <th scope="col" className="pl-2">Past record</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.id}-${row.stat}`} className="border-b border-line text-right">
              <th scope="row" className="py-1 text-left font-normal">
                {player(row)} <span className="text-mute">{row.team}</span>
              </th>
              <td className="px-2 text-left">{name(row.stat)}</td>
              <td className="px-2">{row.line ?? NA}</td>
              <td className="px-2">{num(row.ours)}</td>
              <td className="px-2">{difference(row)}</td>
              <td className="px-2">{price(row.over)} / {price(row.under)}</td>
              <td className="pl-2">{rightRate(record[row.stat])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Vegas player lines beside our projection. The file is optional, so nothing shows until it has rows for this game
export default function PlayerProps({ game, metrics }) {
  const league = useLeague()
  const { data } = useData(`${league}/props.json`)
  const rows = data?.games?.[game.id]
  if (!rows?.length) return null

  const record = data.record ?? {}
  const name = (stat) => NAMES[stat] ?? metricName(stat, metrics)
  // link only players the game expects, the ones sure to have a page
  const expected = new Set([game.away, game.home].flatMap((team) => Object.values(team.players).flat().map((p) => p.id)))
  const player = (row) => <PlayerLink team={{ code: row.team }} player={row} id={expected.has(row.id) ? row.id : null} />
  const picks = rows.filter((row) => row.pick)
  const gaps = rows.filter((row) => !row.pick).slice(0, 8)
  const updated = Math.max(...rows.map((row) => Date.parse(row.updated)).filter(Number.isFinite))
  const [season, first, last] = data.checked ?? []
  const table = { name, player, record }

  return (
    <section className="mt-8 space-y-3">
      <div>
        <h2 className="mb-1 text-2xl font-bold">Player props</h2>
        <p className="text-sm text-mute">
          Vegas line beside our projection. Lines as of {Number.isFinite(updated) ? new Date(updated).toLocaleString() : NA}.
          {game.status !== 'upcoming' && ' Lines from before kickoff.'} Our number is an average that allows for a player sitting
          out, so a gap by itself is not a pick.
        </p>
      </div>

      {picks.length > 0 ? (
        <>
          <h3 className="text-xl font-bold">Edge picks</h3>
          <p className="text-sm text-mute">Past results do not promise future ones.</p>
          <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {picks.slice(0, 6).map((row) => {
              const stat = record[row.stat]
              return (
                <div key={`${row.id}-${row.stat}`} className="panel min-w-0 space-y-2 p-4 text-sm">
                  <h4 className="font-bold">{player(row)} <span className="text-xs text-mute">{row.team}</span></h4>
                  <p>{name(row.stat)}</p>
                  <p className="font-bold text-volt">
                    {row.pick === 'over' ? 'Over' : 'Under'} {row.line} ({price(row[row.pick])})
                  </p>
                  <p>Our projection {num(row.ours)}, difference {difference(row)}</p>
                  <p className="text-mute">Past picks on this stat: {stat ? past(stat) : NA}</p>
                  {stat?.check && (
                    <p className="text-mute">
                      Later weeks{data.checked && ` (${season} weeks ${first} to ${last})`}: {past(stat.check)}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </>
      ) : (
        <p>
          No edge picks in this game.
          {!Object.values(record).some((stat) => stat.edge) && ' No stat has proven it can beat the line yet, so these are comparisons only.'}
        </p>
      )}

      <p className="text-sm text-mute">
        Past record: how often our side of the line was right for that stat, over how many lines, and the average result at the
        prices offered. Below zero, betting every line our way lost money, even when we were right more than half the time.
      </p>
      {gaps.length > 0 && (
        <>
          <h3 className="text-xl font-bold">Biggest gaps</h3>
          <Lines rows={gaps} label="Biggest gaps" {...table} />
        </>
      )}
      <details className="border-t border-line">
        <summary className="cursor-pointer py-3 font-semibold">All {rows.length} lines</summary>
        <Lines rows={rows} label="All lines" {...table} />
      </details>
    </section>
  )
}
