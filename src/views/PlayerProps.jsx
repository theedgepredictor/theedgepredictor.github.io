import PlayerLink from '../components/PlayerLink'
import { Record } from '../components/Record'
import { useData } from '../lib/data'
import { NA } from '../lib/format'
import { useLeague } from '../lib/league'
import { call, numbers, price, STATS, statName } from '../lib/props'

// One stat: every line on it in this game beside our number
function Stat({ rows, name, record, game, player }) {
  const side = (row) => row.pick && call(row, row.pick, game.home.code, game.away.code)
  return (
    <section className="panel min-w-0 p-4">
      <h3 className="font-bold">{name}</h3>
      <p className="mb-2 text-xs text-mute"><Record of={record} /></p>
      <div className="overflow-x-auto">
        <table aria-label={name} className="w-full text-sm whitespace-nowrap tabular-nums">
          <thead>
            <tr className="border-b border-line text-right text-mute">
              <th scope="col" className="py-1 text-left">{rows[0].id ? 'Player' : 'Game'}</th>
              <th scope="col" className="px-2">Line</th>
              <th scope="col" className="px-2">Ours</th>
              <th scope="col" className="pl-2">Gap</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const shown = numbers(row, game.home.code)
              return (
                <tr key={row.id ?? row.stat} className="border-b border-line/60 text-right last:border-0">
                  <th scope="row" className="py-1 text-left font-normal whitespace-normal">
                    {row.id ? <>{player(row)} <span className="text-mute">{row.team}</span></> : `${game.away.code} at ${game.home.code}`}
                    {row.pick && <b className="block text-volt">Edge: {side(row)} ({price(row[row.pick])})</b>}
                  </th>
                  <td className="px-2">{shown.line}</td>
                  <td className="px-2 font-semibold">{shown.ours}</td>
                  <td className="pl-2 text-mute">{shown.gap}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// Vegas lines beside our numbers. The file is optional, so nothing shows until it has rows for this game
export default function PlayerProps({ game, metrics }) {
  const league = useLeague()
  const { data } = useData(`${league}/props.json`)
  const rows = data?.games?.[game.id]
  if (!rows?.length) return null

  // link only players the game expects, the ones sure to have a page
  const expected = new Set([game.away, game.home].flatMap((team) => Object.values(team.players).flat().map((p) => p.id)))
  const player = (row) => <PlayerLink team={{ code: row.team }} player={row} id={expected.has(row.id) ? row.id : null} />
  const picks = rows.filter((row) => row.pick).length
  // the game's own lines are read on every update, so they would hide how old the player lines are
  const dated = rows.some((row) => row.id) ? rows.filter((row) => row.id) : rows
  const updated = Math.max(...dated.map((row) => Date.parse(row.updated)).filter(Number.isFinite))

  return (
    <section className="mt-8 space-y-3">
      <h2 className="text-2xl font-bold">Line vs. our projection</h2>
      <p className="font-semibold">{picks ? `${picks} edge ${picks === 1 ? 'pick' : 'picks'} in this game` : 'No edge in this game'}</p>
      <p className="text-sm text-mute">
        Lines as of {Number.isFinite(updated) ? new Date(updated).toLocaleString() : NA}.
        {game.status !== 'upcoming' && ' From before kickoff.'} Our number is an average that allows for a player sitting out, so a
        gap by itself is not a pick. Past results do not promise future ones.
      </p>
      <div className="grid items-start gap-3 md:grid-cols-2">
        {STATS.map((stat) => [stat, rows.filter((row) => row.stat === stat).sort((a, b) => b.line - a.line)])
          .filter(([, lines]) => lines.length)
          .map(([stat, lines]) => (
            <Stat key={stat} rows={lines} name={statName(stat, metrics)} record={data.record?.[stat]} game={game} player={player} />
          ))}
      </div>
    </section>
  )
}
