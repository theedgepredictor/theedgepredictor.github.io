import { useState } from 'react'
import PlayerLink from '../components/PlayerLink'
import { Record } from '../components/Record'
import Toggle from '../components/Toggle'
import { useData } from '../lib/data'
import { NA, num } from '../lib/format'
import { useLeague } from '../lib/league'
import { call, groupPlayers, GROUPS, numbers, price, STATS, statName, teamTotals, WHOLE } from '../lib/props'

const signed = (v) => (Number(v.toFixed(1)) > 0 ? '+' : '') + v.toFixed(1)

// One team: Vegas and us, added up over the same players
function TeamTotals({ team, totals, metrics }) {
  return (
    <section className="panel min-w-0 p-4">
      <h3 className="mb-2 text-lg font-bold">{team.name}</h3>
      {totals.length === 0 ? <p className="text-sm">No lines for this group.</p> : (
        <table aria-label={`${team.name} totals`} className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b border-line text-right text-mute">
              <th scope="col" className="py-1 text-left">Total</th>
              <th scope="col" className="px-1 sm:px-2">Vegas</th>
              <th scope="col" className="px-1 sm:px-2">Ours</th>
              <th scope="col" className="px-1 sm:px-2">Gap</th>
              <th scope="col" className="pl-1 sm:pl-2">All of ours</th>
            </tr>
          </thead>
          <tbody>
            {totals.map((t) => (
              <tr key={t.stat} className="border-b border-line/60 text-right last:border-0">
                <th scope="row" className="py-1.5 text-left font-normal">
                  {t.stat === 'points' ? 'Points' : statName(t.stat, metrics)}
                  <span className="block text-xs text-mute">
                    {t.players == null ? 'from the game line' : `${t.players} ${t.players === 1 ? 'player' : 'players'}, ${t.full > 0 ? Math.min(100, Math.round((t.ours / t.full) * 100)) : 0}% of ours`}
                  </span>
                </th>
                <td className="px-1 sm:px-2">{num(t.line)}</td>
                <td className="px-1 font-semibold sm:px-2">{num(t.ours)}</td>
                <td className="px-1 sm:px-2">{signed(t.ours - t.line)}</td>
                <td className="pl-1 text-mute sm:pl-2">{num(t.full)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

// One stat: every line on it in this game beside our number
function Stat({ rows, name, record, game, player }) {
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
  const [group, setGroup] = useState(WHOLE)
  const rows = data?.games?.[game.id]
  if (!rows?.length) return null

  const sides = ['away', 'home']
  // link only players the game expects, the ones sure to have a page
  const expected = new Set(sides.flatMap((at) => groupPlayers(game[at], WHOLE).map((p) => p.id)))
  const player = (row) => <PlayerLink team={{ code: row.team }} player={row} id={expected.has(row.id) ? row.id : null} />
  const picks = rows.filter((row) => row.pick)
  const inGroup = new Set(sides.flatMap((at) => groupPlayers(game[at], group).map((p) => p.id)))
  const single = group === WHOLE ? rows : rows.filter((row) => inGroup.has(row.id))
  // the game's own lines are read on every update, so they would hide how old the player lines are
  const dated = rows.some((row) => row.id) ? rows.filter((row) => row.id) : rows
  const updated = Math.max(...dated.map((row) => Date.parse(row.updated)).filter(Number.isFinite))

  return (
    <section className="mt-8 space-y-3">
      <h2 className="text-2xl font-bold">Line vs. our projection</h2>
      <p className="font-semibold">{picks.length ? `${picks.length} edge ${picks.length === 1 ? 'pick' : 'picks'} in this game` : 'No edge in this game'}</p>
      {picks.length > 0 && (
        <ul className="text-sm">
          {picks.map((row) => (
            <li key={`${row.id}-${row.stat}`}>
              {row.id && <>{player(row)} </>}<b className="text-volt">{call(row, row.pick, game.home.code, game.away.code)}</b>
              {row.id && ` ${statName(row.stat, metrics).toLowerCase()}`} ({price(row[row.pick])})
            </li>
          ))}
        </ul>
      )}
      <Toggle label="Position group" options={GROUPS} value={group} onChange={setGroup} />
      <div className="grid items-start gap-3 md:grid-cols-2">
        {sides.map((at) => <TeamTotals key={at} team={game[at]} totals={teamTotals(rows, game[at], group, at)} metrics={metrics} />)}
      </div>
      <p className="text-sm text-mute">
        Vegas has no line for every player, so Vegas and Ours add up the same players, and the small print says how much of our
        own total they make up. All of ours counts everyone we project. Lines sit near a player’s middle result and ours is an
        average, so ours tends to run higher, more so with more players added up. Lines as of {Number.isFinite(updated) ? new Date(updated).toLocaleString() : NA}.
        {game.status !== 'upcoming' && ' From before kickoff.'} Past results do not promise future ones.
      </p>
      {single.length > 0 && (
        <details className="border-t border-line">
          <summary className="cursor-pointer py-3 font-semibold">Lines by player</summary>
          <div className="grid items-start gap-3 md:grid-cols-2">
            {STATS.map((stat) => [stat, single.filter((row) => row.stat === stat).sort((a, b) => b.line - a.line)])
              .filter(([, lines]) => lines.length)
              .map(([stat, lines]) => (
                <Stat key={stat} rows={lines} name={statName(stat, metrics)} record={data.record?.[stat]} game={game} player={player} />
              ))}
          </div>
        </details>
      )}
    </section>
  )
}
