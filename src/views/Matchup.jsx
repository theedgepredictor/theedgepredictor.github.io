'use client'

import { useLeague } from '@/lib/league'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import CardGrid, { DEFENSE, OFFENSE } from '../components/CardGrid'
import BoxScore from '../components/game/BoxScore'
import Field from '../components/game/Field'
import Lineup from '../components/team/Lineup'
import Toggle from '../components/Toggle'
import Loaded from '../components/Loaded'
import PlayerLink from '../components/PlayerLink'
import Score from '../components/Score'
import { colors, lift, paint } from '../lib/colors'
import { useData } from '../lib/data'
import { NA, kickoff, line, made, num, pct } from '../lib/format'
import { status } from '../lib/game'
import { gameReviewPath } from '../lib/reviews'
import GameReview from './GameReview'
import PlayerProps from './PlayerProps'
import ProjectionUncertainty from './ProjectionUncertainty'

const POS = { QB: 'Quarterback', RB: 'Running back', WR: 'Receiver', TE: 'Tight end', OL: 'Offensive line', ED: 'Edge rusher', DI: 'Interior line', LB: 'Linebacker', CB: 'Corner', S: 'Safety', K: 'Kicker' }
const GROUP = { QB: 'quarterback', RB: 'backs', WR: 'receivers', TE: 'tight ends', OL: 'line', ED: 'edge rushers', DI: 'interior line', LB: 'linebackers', CB: 'corners', S: 'safeties' }
const KIND = { projected: 'Projected', form: 'Form', context: 'Context' }

const nth = (n) => (n == null ? NA : n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'))
const signed = (v, digits = 1) => (v == null ? NA : `${v > 0 ? '+' : ''}${v.toFixed(digits)}`)
const stat = (v, metric) =>
  v == null ? NA : `${num(v, Math.abs(v) >= 1 || metric.key.endsWith('yards') ? 1 : 2)}${metric.unit && ` ${metric.unit}`}`
const projected = (metrics, pos) => metrics.filter((m) => m.kind === 'projected' && m.positions.includes(pos))

const SITUATION = [
  ['Miles from home stadium', 'miles', (v) => (v === 0 ? 'Home' : v.toLocaleString('en-US'))],
  ['Days since last game', 'rest', String],
  ['Playoff chances now', 'playoff_odds', pct],
  ['What a win adds to them', 'imp_playoff', (v) => `${Math.round(v * 100)} pts`],
  ['What a win adds to the first seed', 'imp_first', (v) => `${Math.round(v * 100)} pts`],
  ['Passes more than expected', 'pass_lean', (v) => `${signed(v)} pts`],
  ['Goes for it on short fourth downs', 'go', (v) => `${signed(v, 0)} pts`],
  ['Recent margin against the line', 'streak', signed],
  ['News tone against its own normal', 'news_tone', signed],
]

function TeamLink({ team, children = team.name }) {
  const league = useLeague()
  return <Link href={`/${league}/team/${team.code}`} className="underline">{children}</Link>
}

function Section({ title, note, children }) {
  return (
    <section className="mt-8">
      <h2 className="mb-1 text-2xl font-bold">{title}</h2>
      {note && <p className="mb-2 text-sm text-mute">{note}</p>}
      {children}
    </section>
  )
}

// away value, label, home value
function Compare({ away, home, rows }) {
  return (
    <table className="w-full text-sm tabular-nums">
      <thead>
        <tr className="border-b border-line">
          <th className="py-1 text-left"><TeamLink team={away}>{away.nick}</TeamLink></th>
          <th />
          <th className="text-right"><TeamLink team={home}>{home.nick}</TeamLink></th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, a, h]) => (
          <tr key={label} className="border-b border-line">
            <td className="py-1 font-semibold">{a}</td>
            <td className="px-2 text-center text-mute">{label}</td>
            <td className="text-right font-semibold">{h}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Why({ away, home, color }) {
  const why = home.why ?? {}
  const keys = Object.keys(why)
    .filter((k) => why[k] == null || Math.abs(why[k]) >= 0.05)
    .sort((a, b) => Math.abs(why[b] ?? 0) - Math.abs(why[a] ?? 0))
  if (keys.length === 0) return <p>Reasons {NA}.</p>
  const max = Math.max(1, ...keys.map((k) => Math.abs(why[k] ?? 0)))
  const bar = (v, c) => <span className="block h-4" style={{ width: `${(Math.abs(v) / max) * 100}%`, background: lift(c) }} />
  return keys.map((k) => (
    <div key={k} className="grid grid-cols-[7.5em_1fr_1fr_auto] items-center py-1 text-sm">
      <span className="capitalize">{k}</span>
      <span className="flex h-5 items-center justify-end border-r-2 border-chalk">{why[k] < 0 && bar(why[k], color.away)}</span>
      <span className="flex h-5 items-center">{why[k] > 0 && bar(why[k], color.home)}</span>
      <b className="pl-2 text-right tabular-nums">
        {why[k] == null ? NA : `${why[k] < 0 ? away.code : home.code} ${Math.abs(why[k]).toFixed(1)}`}
      </b>
    </div>
  ))
}

// change in rating over the last three weeks
function Move({ path }) {
  if (!path || path.length < 4) return null
  const last = path.at(-1)
  const first = path.at(-4)
  if (first == null || last == null) return null
  const d = last - first
  if (Math.abs(d) < 1.5) return <span className="text-mute">steady</span>
  return <b className={d > 0 ? 'text-green-700' : 'text-red-700'}>{d > 0 ? '▲' : '▼'} {Math.round(Math.abs(d))}</b>
}

function Stats({ player, metrics }) {
  const list = projected(metrics, player.pos)
  if (list.length === 0) return <p className="text-mute">No projected stats</p>
  return list.map((m) => (
    <p key={m.key}>{m.name} <b>{stat(player[m.key], m)}</b></p>
  ))
}

function Face({ face, game, color, metrics }) {
  const offense = game[face.off]
  const defSide = face.off === 'home' ? 'away' : 'home'
  const defense = game[defSide]
  const [group, i] = face.o
  const player = i == null ? null : offense.players[group]?.[i]
  const defender = defense.players[face.d[0]]?.[face.d[1]]
  const linemen = offense.players[group] ?? []
  if (!defender || (i == null ? linemen.length === 0 : !player)) return null
  const rated = linemen.filter((p) => p.rating != null)
  const head = (team, side, rating, name, pos) => (
    <div className={`flex items-center gap-2 p-3 ${side === defSide ? 'flex-row-reverse text-right' : ''}`} style={paint(color[side])}>
      <b className={rating == null ? 'text-xs' : 'display text-3xl'}>{rating ?? NA}</b>
      <span className="min-w-0">
        <span className="block font-semibold">{name}</span>
        <span className="text-xs">{POS[pos]}</span>
      </span>
    </div>
  )
  return (
    <div className="grid grid-cols-2 panel overflow-hidden text-sm">
      {player
        ? head(offense, face.off, player.rating, <PlayerLink team={offense} player={player} />, player.pos)
        : head(offense, face.off, rated.length ? Math.round(rated.reduce((s, p) => s + p.rating, 0) / rated.length) : null, <TeamLink team={offense}>{offense.nick} line</TeamLink>, group)}
      {head(defense, defSide, defender.rating, <PlayerLink team={defense} player={defender} />, defender.pos)}
      <div className="p-3">
        {player ? (
          <>
            <Stats player={player} metrics={metrics} />
            <Move path={player.path} />
          </>
        ) : (
          // a line has no stats of its own, so the team's sack and rush numbers stand in
          metrics
            .filter((m) => ['sacks_suffered', 'rushing_yards'].includes(m.key))
            .map((m) => <p key={m.key}>Team {m.name.toLowerCase()} <b>{stat(offense.stats[m.key], m)}</b></p>)
        )}
      </div>
      <div className="p-3 text-right">
        <Stats player={defender} metrics={metrics} />
        <Move path={defender.path} />
      </div>
      <p className="col-span-2 px-3 pb-2 text-xs text-mute">
        Whole group, of 32: {offense.nick} {GROUP[group]} <b>{nth(offense.units?.[group])}</b>, {defense.nick} {GROUP[face.d[0]]}{' '}
        <b>{nth(defense.units?.[face.d[0]])}</b>
      </p>
    </div>
  )
}

function Injuries({ team }) {
  const { out, in_doubt: doubt } = team
  if (!out && !doubt) return <p>Injury report {NA}.</p>
  const reserve = (p) => ['Injured reserve', 'Reserve list'].includes(p.status)
  const list = [...(out ?? []).filter((p) => !reserve(p)), ...(doubt ?? []), ...(out ?? []).filter(reserve)]
  if (list.length === 0) return <p>No one listed.</p>
  const expected = new Set(Object.values(team.players).flat().map((p) => p.id ?? p.name))
  return (
    <table className="w-full text-sm">
      <thead className="sr-only">
        <tr><th>Player</th><th>Injury</th><th>Status</th><th>Rating</th></tr>
      </thead>
      <tbody>
        {list.map((p) => (
          <tr key={p.id ?? p.name} className="border-b border-line">
            <td className="py-1">
              <PlayerLink team={team} player={p} id={expected.has(p.id ?? p.name) ? p.id ?? p.name : null} /> <span className="text-mute">{p.pos}</span>
            </td>
            <td className="px-2">{p.why}</td>
            <td className="px-2">{p.status || NA}</td>
            <td className="text-right tabular-nums">{p.rating ?? NA}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Projections({ team, metrics }) {
  const groups = Object.keys(POS).filter((pos) => team.players[pos]?.length)
  if (groups.length === 0) return <p>Projected players {NA}.</p>
  return groups.map((pos) => {
    const list = projected(metrics, pos)
    return (
      <div key={pos} className="mb-4 overflow-x-auto">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b border-line text-right text-mute">
              <th className="py-1 text-left">{POS[pos]}</th>
              <th className="px-2">Rating</th>
              <th className="px-2">Snaps</th>
              {list.map((m) => <th key={m.key} className="px-2">{m.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {team.players[pos].map((p) => (
              <tr key={p.id ?? p.name} className="border-b border-line text-right">
                <td className="py-1 text-left whitespace-nowrap">
                  <PlayerLink team={team} player={p} />
                  {p.status && <span className="text-mute"> {p.status}</span>}
                </td>
                <td className="px-2">{p.rating ?? (pos === 'K' ? '—' : NA)}</td>
                <td className="px-2">{pct(p.snap)}</td>
                {list.map((m) => <td key={m.key} className="px-2">{stat(p[m.key], m)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  })
}

function weather(w) {
  if (w?.indoor) return 'Indoors'
  if (w?.temp == null) return `Weather ${NA}`
  return `${w.temp}°F, wind ${w.wind == null ? NA : `${w.wind} mph`}${w.snow ? ', snow' : w.rain ? ', rain' : ''}`
}

// only week files that carry opp_allows show this: what the defense faced lately gave up, against those players' usual
function Allows({ offense, defense, metrics }) {
  const rows = Object.entries(offense.opp_allows ?? {}).filter(([, stats]) => Object.values(stats).some((v) => v != null))
  if (!rows.length) return null
  return (
    <section>
      <h3 className="mb-1 text-xl font-bold">What the {defense.nick} have given up lately</h3>
      <p className="mb-2 text-sm text-mute">Per game, above (+) or below (-) what those players usually get.</p>
      <dl className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {rows.map(([pos, stats]) => (
          <div key={pos} className="panel p-3">
            <dt className="font-bold">{POS[pos] ?? pos}</dt>
            {Object.entries(stats).map(([key, v]) => (
              <dd key={key} className="flex justify-between gap-2">
                <span className="text-mute">{metrics.find((m) => m.key === key)?.name ?? key}</span>
                <b>{signed(v)}</b>
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </section>
  )
}

// one side's offense beside the defense it faces
function Cards({ game, metrics }) {
  const [attack, setAttack] = useState('away')
  const offense = game[attack]
  const defense = game[attack === 'away' ? 'home' : 'away']
  const all = (team) => Object.values(team.players).flat()
  const lines = (p) => projected(metrics, p.pos).filter((m) => p[m.key] != null).slice(0, 3).map((m) => [m.name, p[m.key]])
  const option = (key) => `${game[key].nick} offense vs ${game[key === 'away' ? 'home' : 'away'].nick} defense`
  if (!all(offense).length && !all(defense).length) return <p>Projected players {NA}.</p>
  const missing = [...(defense.out ?? []), ...(defense.in_doubt ?? [])].filter((p) => ['ED', 'DI', 'LB', 'CB', 'S'].includes(p.pos))
  return (
    <div className="space-y-6">
      <Toggle label="Matchup" options={[option('away'), option('home')]} value={option(attack)} onChange={(v) => setAttack(v === option('away') ? 'away' : 'home')} />
      <p className="text-sm text-mute">
        These projections already allow for the opponent and for who is ruled out. One missing defender moves a number only a
        little, and the model cannot say by how much. Ratings do not change with the opponent.
      </p>
      <Allows offense={offense} defense={defense} metrics={metrics} />
      <section>
        <h3 className="mb-2 text-2xl font-bold">{offense.nick} offense</h3>
        <CardGrid team={offense} players={all(offense)} units={offense.units} lines={lines} rows={OFFENSE} />
      </section>
      <section>
        <h3 className="mb-2 text-2xl font-bold">{defense.nick} defense</h3>
        <CardGrid team={defense} players={all(defense)} units={defense.units} lines={lines} rows={DEFENSE} />
        <p className="text-sm">
          <b>Out or in doubt:</b> {missing.length ? missing.map((p) => `${p.name} (${p.pos}, ${p.status})`).join('; ') : 'no defenders listed'}
        </p>
      </section>
    </div>
  )
}

// the box score and the field need both team files, and the box score the lines; they load when first opened
const orEmpty = (file, empty) => (file.error ? { data: empty } : file)

function Extra({ view, game, metrics }) {
  const [lineupSide, setLineupSide] = useState('away')
  const league = useLeague()
  const files = [
    orEmpty(useData(`${league}/teams/${game.away.code}.json`), {}),
    orEmpty(useData(`${league}/teams/${game.home.code}.json`), {}),
    orEmpty(useData(`${league}/props.json`), { games: {} }),
  ]
  return (
    <Loaded of={files}>
      {(away, home, props) => {
        const teams = { away: away.players ? away : null, home: home.players ? home : null }
        if (view === 'Box score') return <BoxScore game={game} teams={teams} rows={props.games?.[game.id] ?? []} metrics={metrics} />
        if (view === 'Matchups') return <Field game={game} teams={teams} metrics={metrics} />
        return <div className="space-y-4">
          <Toggle label="Lineup team" options={[game.away.code, game.home.code]} value={game[lineupSide].code} onChange={(code) => setLineupSide(code === game.away.code ? 'away' : 'home')} />
          {teams[lineupSide] ? <Lineup key={lineupSide} team={teams[lineupSide]} metrics={metrics} /> : <p>The team’s lineup is unavailable.</p>}
        </div>
      }}
    </Loaded>
  )
}

function Game({ game, metrics, showHeading = true }) {
  const [view, setView] = useState('Overview')
  const { away, home } = game
  const color = colors(game)
  const sides = [['away', away], ['home', home]]
  const teamRows = metrics.filter(
    (m) => m.positions.includes('TEAM') && (m.kind === 'projected' || away.stats[m.key] != null || home.stats[m.key] != null),
  )
  return (
    <>
      {showHeading && <h1 className="sr-only">{away.name} at {home.name}</h1>}
      <p className="display text-lg uppercase tracking-wider text-volt"><b>{status(game)}</b></p>
      <p className="mb-3 text-sm text-mute">{made(game.made)}</p>
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-line">
        {sides.map(([key, team]) => (
          <div key={key} className={`flex flex-col gap-2 p-4 sm:p-6 ${key === 'home' ? 'items-end text-right' : 'items-start'}`} style={paint(color[key])}>
            <p className="display text-xl font-bold uppercase sm:text-3xl"><TeamLink team={team} /></p>
            <Score game={game} at={key} />
          </div>
        ))}
      </div>
      {away.own_win != null && home.own_win != null && (
        <div className="mt-1 flex h-3" aria-hidden="true">
          <span style={{ width: `${away.own_win * 100}%`, background: lift(color.away) }} />
          <span style={{ width: `${home.own_win * 100}%`, background: lift(color.home) }} />
        </div>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 border-b border-line pb-3 text-sm">
        <li>{kickoff(game.kickoff)}</li>
        {game.market?.observed_at && <li>Market observed {made(game.market.observed_at)}</li>}
        {game.live_weather?.observed_at && <li>Weather observed {made(game.live_weather.observed_at)}</li>}
        <li>{game.stadium ?? `Stadium ${NA}`}</li>
        <li>{weather(game.live_weather ?? game.weather)}</li>
        <li>{line(game.market ? { ...game, spread_home: game.market.spread_home ?? game.spread_home, total: game.market.total ?? game.total } : game)}</li>
      </ul>

      <div className="my-4">
        <Toggle label="View" options={['Overview', 'Box score', 'Matchups', 'Lineups', 'Lines', 'Card view']} value={view} onChange={setView} />
      </div>
      {view === 'Card view' && <Cards game={game} metrics={metrics} />}
      {view === 'Lines' && <PlayerProps game={game} metrics={metrics} />}
      {['Box score', 'Matchups', 'Lineups'].includes(view) && <Extra view={view} game={game} metrics={metrics} />}
      {view === 'Overview' && <>
      <PlayerProps game={game} metrics={metrics} />
      {game.status === 'upcoming' && <ProjectionUncertainty game={game} metrics={metrics} />}

      <div className="grid gap-x-10 md:grid-cols-2">
        <Section title="Why it leans that way" note={`Points each factor is worth to one side. Left helps the ${away.nick}, right the ${home.nick}.`}>
          <Why away={away} home={home} color={color} />
        </Section>
        <Section title="Team stats">
          <Compare
            away={away}
            home={home}
            rows={teamRows.map((m) => [`${m.name} (${KIND[m.kind] ?? m.kind})`, stat(away.stats[m.key], m), stat(home.stats[m.key], m)])}
          />
        </Section>
      </div>

      <Section title="Player against player" note="Ratings are ours, on Madden's scale. The arrow is the change over three weeks. Pairs go by position and playing time, not by who covers whom.">
        {!game.faces?.length && <p>Matchups {NA}.</p>}
        {sides.map(([key, team]) => {
          const faces = (game.faces ?? []).filter((f) => f.off === key)
          return faces.length > 0 && (
            <div key={key}>
              <h3 className="mt-4 mb-2 font-bold">When the {team.nick} have the ball</h3>
              <div className="grid gap-3 md:grid-cols-2">
                {faces.map((f) => <Face key={`${f.o}-${f.d}`} face={f} game={game} color={color} metrics={metrics} />)}
              </div>
            </div>
          )
        })}
      </Section>

      <div className="grid gap-x-10 md:grid-cols-2">
        <Section title="The situation" note="Context for the game, not a forecast.">
          <Compare
            away={away}
            home={home}
            rows={[
              ['Coach', away.coach ?? NA, home.coach ?? NA],
              ...SITUATION.map(([label, k, show]) => [label, ...[away, home].map((t) => (t.situation?.[k] == null ? NA : show(t.situation[k])))]),
            ]}
          />
        </Section>
        <Section title="Injuries and reserve lists">
          {sides.map(([key, team]) => (
            <div key={key} className="mb-4 overflow-x-auto">
              <h3 className="font-bold"><TeamLink team={team} /></h3>
              <Injuries team={team} />
            </div>
          ))}
        </Section>
      </div>

      <Section title="Every projected player">
        {sides.map(([key, team]) => (
          <details key={key} className="border-t border-line">
            <summary className="cursor-pointer py-3 font-semibold">{team.name}</summary>
            <Projections team={team} metrics={metrics} />
          </details>
        ))}
      </Section>
      </>}
    </>
  )
}

export default function Matchup() {
  const { id: routeId } = useParams()
  const [queryId, setQueryId] = useState(null)
  useEffect(() => {
    if (!routeId) setQueryId(new URLSearchParams(window.location.search).get('id'))
  }, [routeId])
  const id = routeId ?? queryId
  const league = useLeague()
  const week = useData(`${league}/week.json`)
  const metrics = useData(`${league}/metrics.json`)
  const reviewPath = gameReviewPath(league, id)
  const reviews = useData(reviewPath)
  const review = reviews.data?.games?.find((game) => game.id === id)
  const game = week.data?.games.find((entry) => entry.id === id)
  if (review) {
    if (!metrics.data && !metrics.error) return <p>Loading…</p>
    return (
      <>
        <GameReview key={id} review={review} league={league} metrics={metrics.data ?? []} />
        {game && metrics.data && (
          <details key={id} className="mt-6 border-t border-line">
            <summary className="cursor-pointer py-3 font-semibold">Original matchup details</summary>
            <Game game={game} metrics={metrics.data} showHeading={false} />
          </details>
        )}
      </>
    )
  }
  if ((!game || game.status === 'final') && reviewPath && !reviews.data && !reviews.error) return <p>Loading…</p>
  return (
    <Loaded of={[week, metrics]}>
      {(_, catalog) => game ? <Game key={id} game={game} metrics={catalog} /> : <p>Game not found.</p>}
    </Loaded>
  )
}
