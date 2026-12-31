'use client'

import Link from 'next/link'
import { useState } from 'react'
import Loaded from '../components/Loaded'
import Toggle from '../components/Toggle'
import { paint } from '../lib/colors'
import { verdict } from '../components/Record'
import { dataHref, useData } from '../lib/data'
import { NA, day, kickoff, made } from '../lib/format'
import { useLeague } from '../lib/league'
import { gameLines } from '../lib/lines'
import { back, call, chance, money, price, STATS, statName } from '../lib/props'

const tone = (v) => (v > 0 ? 'text-volt' : '')
const luck = (t) => (t?.luck == null ? 'Too early' : chance(t.luck))

function Total({ label, of: t, note }) {
  return (
    <section className="panel p-4">
      <h2 className="font-bold">{label}</h2>
      <p className={`display text-4xl font-bold tabular-nums ${tone(t.profit)}`}>{t.bets ? money(t.profit) : '$0'}</p>
      <p className="text-sm">
        {t.bets
          ? `${t.won} won, ${t.lost} lost. Return ${back(t.back)}. Chance it is luck: ${luck(t).toLowerCase()}.`
          : 'No finished bets yet.'}
        {t.open > 0 && ` ${t.open} still open.`}
      </p>
      <p className="mt-1 text-xs text-mute">{note}</p>
    </section>
  )
}

function Bet({ bet, game, metrics }) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line/60 py-1">
      <span>
        {bet.name && `${bet.name} `}<b className={bet.edge ? 'text-volt' : ''}>{call(bet, bet.side, game.home.code, game.away.code)}</b>
        {bet.name && ` ${statName(bet.stat, metrics).toLowerCase()}`} ({price(bet[bet.side])})
      </span>
      {bet.profit != null && <span className="tabular-nums">{bet.result === 'out' ? 'Refunded' : money(bet.profit)}</span>}
    </li>
  )
}

function Game({ game, bets, lines, metrics, league }) {
  const [edges, tests] = [bets.filter((b) => b.edge), bets.filter((b) => !b.edge)]
  return (
    <article className="panel min-w-0 p-4 text-sm">
      <h3 className="text-lg font-bold">
        <Link className="underline" href={dataHref('/' + league + '/game/', { id: game.id })}>{game.away.code} at {game.home.code}</Link>
      </h3>
      <p className="mb-2 text-xs text-mute">{kickoff(game.kickoff)}</p>
      {edges.length > 0
        ? <ul>{edges.map((b) => <Bet key={`${b.id}-${b.stat}`} bet={b} game={game} metrics={metrics} />)}</ul>
        : <p className="font-semibold">{lines ? 'No edge in this game' : 'No lines for this game yet'}</p>}
      {tests.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-mute">{tests.length} test {tests.length === 1 ? 'bet' : 'bets'}, not proven</summary>
          <ul className="mt-1">{tests.map((b) => <Bet key={`${b.id}-${b.stat}`} bet={b} game={game} metrics={metrics} />)}</ul>
        </details>
      )}
    </article>
  )
}

function ByStat({ record, live, metrics }) {
  const stats = STATS.filter((s) => record[s] || live[s])
    .sort((a, b) => (record[b]?.passed ?? 0) - (record[a]?.passed ?? 0) || (record[b]?.profit ?? -9) - (record[a]?.profit ?? -9))
  return (
    <section>
      <h2 className="text-2xl font-bold">Return by stat</h2>
      <p className="mb-2 text-sm text-mute">
        Luck is how often the same games, redrawn at random, would show no profit. Near 0% points to signal; a high number is noise.
        Past test is games the rules were not set on. Edge means it passed there and again on later weeks. This season is $100 on every bet since tracking began.
      </p>
      <div className="overflow-x-auto">
        <table aria-label="Return by stat" className="w-full text-sm whitespace-nowrap tabular-nums">
          <thead className="text-mute">
            <tr className="text-right">
              <td />
              <th scope="colgroup" colSpan={3} className="border-b border-line px-2 text-center">Past test</th>
              <th scope="colgroup" colSpan={4} className="border-b border-line px-2 text-center">This season, $100 a bet</th>
              <td />
            </tr>
            <tr className="border-b border-line text-right">
              <th scope="col" className="py-1 text-left">Stat</th>
              <th scope="col" className="px-2">Picks</th>
              <th scope="col" className="px-2">Return</th>
              <th scope="col" className="px-2">Luck</th>
              <th scope="col" className="px-2">Won-lost</th>
              <th scope="col" className="px-2">Profit</th>
              <th scope="col" className="px-2">Return</th>
              <th scope="col" className="px-2">Luck</th>
              <th scope="col" className="pl-2 text-left">Verdict</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => {
              const [was, now] = [record[s], live[s]]
              return (
                <tr key={s} className="border-b border-line/60 text-right">
                  <th scope="row" className="py-1 text-left font-normal">{statName(s, metrics)}</th>
                  <td className="px-2">{was?.picks?.toLocaleString('en-US') ?? NA}</td>
                  <td className="px-2">{was?.profit == null ? '–' : back(was.profit)}</td>
                  <td className="px-2">{was?.luck == null ? '–' : chance(was.luck)}</td>
                  <td className="px-2">{now?.bets ? `${now.won}-${now.lost}` : '–'}</td>
                  <td className="px-2">{now?.bets ? money(now.profit) : '–'}</td>
                  <td className="px-2">{now?.bets ? back(now.back) : '–'}</td>
                  <td className="px-2">{now?.bets ? luck(now) : '–'}</td>
                  <td className="pl-2 text-left">{verdict(was)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}


// Compare spread and total in points and win chance in percentage points.
function disagreement(lines) {
  const units = { spread: 7, total: 7, winner: 10 }
  return Math.max(-1, ...lines.map((line) => Math.abs(parseFloat(line.gap)) / units[line.stat]))
}

function VsVegas({ games, props, bets, league }) {
  const [filter, setFilter] = useState('All')
  const dates = [...new Set(games.map((game) => game.kickoff?.slice(0, 10)).filter(Boolean))].sort()
  const labels = new Map(dates.map((date) => [day(date), date]))
  const rows = games.filter((game) => filter === 'All' || game.kickoff?.startsWith(labels.get(filter)))
    .map((game) => ({ game, lines: gameLines(game, props.games[game.id] ?? []) }))
    .sort((a, b) => disagreement(b.lines) - disagreement(a.lines))
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-2xl font-bold">Games against Vegas</h2>
        {dates.length > 1 && <Toggle label="Game day" options={['All', ...labels.keys()]} value={filter} onChange={setFilter} />}
      </div>
      {rows.length === 0 && <p>No games to show.</p>}
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {rows.map(({ game, lines }) => {
          const testBets = bets.filter((bet) => bet.game === game.id && !bet.edge).length
          return (
            <li key={game.id} className="panel overflow-hidden text-sm">
              <Link className="grid grid-cols-2 font-bold underline" href={dataHref('/' + league + '/game/', { id: game.id })}>
                <span className="p-2" style={paint(game.away.color ?? '#27344f')}>{game.away.code}</span><span className="p-2 text-right" style={paint(game.home.color ?? '#27344f')}>{game.home.code}</span>
              </Link>
              <div className="space-y-1 p-2">
                <p className="text-xs text-mute">{kickoff(game.kickoff)}</p>
                {lines.length ? <table className="w-full tabular-nums">
                  <thead><tr className="text-xs text-mute"><td /><th scope="col" className="text-right font-normal text-volt">Ours</th><th scope="col" className="text-right font-normal">Vegas</th></tr></thead>
                  <tbody>{lines.map((l) => (
                    <tr key={l.stat}><th scope="row" className="text-left font-normal text-mute">{l.label}</th><td className="text-right font-bold">{l.ours}</td><td className="text-right">{l.line}</td></tr>
                  ))}</tbody>
                </table> : <p className="text-xs text-mute">No Vegas line available.</p>}
                <div className="flex flex-wrap justify-between gap-2 text-xs text-mute">
                  {lines.some((line) => line.current) && <span>{made(game.live_made)}</span>}
                  {testBets > 0 && <span className="ml-auto rounded bg-yellow-300 px-1 text-ink">{testBets} test {testBets === 1 ? 'bet' : 'bets'}</span>}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// the lines come from another repository, so the page still opens without them
const or = (file, empty) => (file.error ? { data: empty } : file)
const NONE = { open: 0, bets: 0 }

export default function Edge() {
  const league = useLeague()
  const [view, setView] = useState('Games vs Vegas')
  const week = useData(`${league}/week.json`)
  const metrics = useData(`${league}/metrics.json`)
  const props = useData(`${league}/props.json`)
  const bets = useData(`${league}/bets.json`)
  return (
    <Loaded of={[week, metrics, or(props, { record: {}, games: {} }), or(bets, { edge: NONE, all: NONE, stats: {}, bets: [] })]}>
      {(week, metrics, props, ledger) => {
        const currentIds = new Set(week.games.map((game) => game.id))
        const weeklyPicks = ledger.bets.filter((bet) => bet.edge && currentIds.has(bet.game)).length
        const proven = Object.values(props.record).some((r) => r.edge)
        return (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-4xl font-bold">The Edge{week.week != null && ' · Week ' + week.week}</h1>
                <p className="text-mute">Our projections, market lines and paper-bet results.</p>
              </div>
              <Toggle label="Edge view" options={['Games vs Vegas', 'Test bets', 'Return by stat']} value={view} onChange={setView} />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <section className="panel col-span-2 border-t-2! border-t-volt! p-4 sm:col-span-1">
                <h2 className="font-bold">Proven picks this week</h2>
                <p className="display text-4xl font-bold tabular-nums">{weeklyPicks}</p>
                <p className="text-sm text-mute">{proven ? 'Picks on stats that passed the holdout test.' : 'No stat has proven it can beat the line on games it never saw, so there are no edge picks yet.'}</p>
              </section>
              <Total label="$100 on every edge pick" of={ledger.edge} note="Paper bets at the average price across books, locked at kickoff." />
              <Total label="$100 on every test bet" of={ledger.all} note="Paper bets used to test each stat." />
            </div>
            {view === 'Games vs Vegas' && <VsVegas games={week.games} props={props} bets={ledger.bets} league={league} />}
            {view === 'Test bets' && <section className="space-y-3">
              <h2 className="text-2xl font-bold">Test bets</h2>
              {week.games.length === 0 && <p>No games to show.</p>}
              <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {week.games.map((game) => (
                  <Game key={game.id} game={game} league={league} metrics={metrics} lines={props.games[game.id]?.length} bets={ledger.bets.filter((b) => b.game === game.id)} />
                ))}
              </div>
            </section>}
            {view === 'Return by stat' && <ByStat record={props.record} live={ledger.stats} metrics={metrics} />}
          </div>
        )
      }}
    </Loaded>
  )
}
