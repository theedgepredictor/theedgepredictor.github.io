'use client'

import DetailLink from '@/components/DetailLink'
import Loaded from '../components/Loaded'
import { verdict } from '../components/Record'
import { useData } from '../lib/data'
import { NA, day, kickoff } from '../lib/format'
import { useLeague } from '../lib/league'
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
        <DetailLink className="underline" href={`/${league}/game/${game.id}`}>{game.away.code} at {game.home.code}</DetailLink>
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

// games on the next day that has one, today included; the last day of the week once all are played
function nextDay(games) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) // kickoffs are US Eastern
  const days = [...new Set(games.map((g) => g.kickoff.slice(0, 10)))].sort()
  const date = days.find((d) => d >= today) ?? days.at(-1)
  return [date, games.filter((g) => g.kickoff.startsWith(date))]
}

// the lines come from another repository, so the page still opens without them
const or = (file, empty) => (file.error ? { data: empty } : file)
const NONE = { open: 0, bets: 0 }

export default function Edge() {
  const league = useLeague()
  const week = useData(`${league}/week.json`)
  const metrics = useData(`${league}/metrics.json`)
  const props = useData(`${league}/props.json`)
  const bets = useData(`${league}/bets.json`)
  return (
    <Loaded of={[week, metrics, or(props, { record: {}, games: {} }), or(bets, { edge: NONE, all: NONE, stats: {}, bets: [] })]}>
      {(week, metrics, props, ledger) => {
        const [date, games] = nextDay(week.games)
        const proven = Object.values(props.record).some((r) => r.edge)
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-4xl font-bold">The edge</h1>
              <p className="text-mute">Where our numbers have beaten the line, and where they have not. A game with no edge is a game to skip.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Total label="$100 on every edge pick" of={ledger.edge} note="Paper bets at the average price across books, locked at kickoff. Past results do not promise future ones." />
              <Total label="$100 on every test bet too" of={ledger.all} note="Every bet our rules make on any stat, proven or not. It shows which models need work." />
            </div>
            <section>
              <h2 className="text-2xl font-bold">{date ? day(date) : 'No games to show'}</h2>
              {!proven && <p className="mb-2">No stat has proven it can beat the line on games it never saw, so there are no edge picks yet. Our test bets are listed under each game.</p>}
              <div className="mt-3 grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {games.map((game) => (
                  <Game key={game.id} game={game} league={league} metrics={metrics} lines={props.games[game.id]?.length} bets={ledger.bets.filter((b) => b.game === game.id)} />
                ))}
              </div>
            </section>
            <ByStat record={props.record} live={ledger.stats} metrics={metrics} />
          </div>
        )
      }}
    </Loaded>
  )
}
