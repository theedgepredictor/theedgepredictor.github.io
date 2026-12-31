'use client'

import { useLeague } from '@/lib/league'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import Loaded from '../components/Loaded'
import CardGrid, { DEFENSE, OFFENSE, SPECIAL } from '../components/CardGrid'
import PlayerCard, { POSITIONS } from '../components/PlayerCard'
import Toggle from '../components/Toggle'
import Lineup from '../components/team/Lineup'
import SeasonChances from '../components/SeasonChances'
import { lift } from '../lib/colors'
import { dataHref, useData } from '../lib/data'
import { NA, kickoff, line, made, num, winPct } from '../lib/format'
import { tier } from '../lib/tier'
import { Progress } from '@/components/ui/progress'

export default function Team() {
  const params = useParams()
  const { code } = params
  // Next hands the address over still encoded; a player with no id is found by name
  const playerId = params.playerId && decodeURIComponent(params.playerId)
  const league = useLeague()
  const files = [useData(`${league}/teams/${code}.json`), useData(`${league}/week.json`), useData(`${league}/metrics.json`)]
  return (
    <Loaded of={files}>
      {(team, week, metrics) => <Page team={team} week={week} metrics={metrics} playerId={playerId} />}
    </Loaded>
  )
}

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`
const record = (r) => (r ? [count(r.w, 'win', 'wins'), count(r.l, 'loss', 'losses'), r.t > 0 && count(r.t, 'tie', 'ties')].filter(Boolean).join(', ') : `Record: ${NA}`)

// a player the data could not match has no id, so the name stands in
const idOf = (p) => p.id ?? p.name

function Page({ team, week, metrics, playerId }) {
  const league = useLeague()
  const player = playerId ? team.players.find((p) => idOf(p) === playerId) : team.players[0]
  const card = useRef(null)
  // on a phone the card sits above the list, so bring it into view
  useEffect(() => {
    if (playerId) card.current?.scrollIntoView?.({ block: 'nearest' })
  }, [playerId])
  const form = metrics.filter((m) => m.positions.includes('TEAM') && team.form[m.key] != null)
  // a player's address opens the overview, where the full card is
  const [view, setView] = useState('Overview')
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('view')
    if (requested === 'Lineup') setView(requested)
  }, [])
  const [side, setSide] = useState('Offense')
  const cards = view === 'Player cards' && !playerId
  const lineup = view === 'Lineup' && !playerId
  const overview = view === 'Overview' || !!playerId
  const depth = view === 'Depth chart' && !playerId
  const schedule = view === 'Schedule' && !playerId
  const injuries = view === 'Injuries' && !playerId
  const lines = (p) =>
    metrics
      .filter((m) => m.positions.includes(p.pos) && p.projection?.[m.key] != null)
      .slice(0, 3)
      .map((m) => [m.name, p.projection[m.key]])

  return (
    <div className="space-y-6">
      <section className="panel team-wash border-t-4! p-4 sm:p-6" style={{ '--team': team.color, borderTopColor: lift(team.color) }}>
        <h1 className="text-4xl font-bold leading-none sm:text-6xl">{team.name}</h1>
        <p>{record(team.record)}. Coach {team.coach ?? NA}</p>
        <p className="text-sm text-mute">{made(team.made)}</p>
        {(overview || schedule) && <ul className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
          {team.results.map((r) => (
            <li key={r.week} className={`rounded border border-line bg-ink/60 px-2 py-1 ${{ W: 'text-green-700', L: 'text-red-700' }[r.result] ?? ''}`}>
              {r.result} {r.points_for}-{r.points_against} {r.home ? 'vs' : 'at'} {r.opp}
            </li>
          ))}
        </ul>}
        {(overview || schedule) && team.results.length === 0 && <p>No results yet.</p>}
      </section>

      {!playerId && <Toggle label="View" options={['Overview', 'Lineup', 'Depth chart', 'Schedule', 'Injuries', 'Player cards']} value={view} onChange={setView} />}
      {lineup && <Lineup team={team} metrics={metrics} />}
      {cards && (
        <section>
          <Toggle label="Unit" options={['Offense', 'Defense', 'Special teams']} value={side} onChange={setSide} />
          <div className="mt-4">
            <CardGrid team={team} players={team.players} units={team.units} lines={lines} rows={{ Offense: OFFENSE, Defense: DEFENSE }[side] ?? SPECIAL} />
          </div>
          {team.players.length === 0 && <p>No expected players.</p>}
        </section>
      )}

      {(overview || schedule) && <NextGame team={team} week={week} />}

      {overview && <section>
        <h2 className="mb-2 text-2xl font-bold">Expected to play</h2>
        {team.players.length === 0 ? (
          <p>No expected players.</p>
        ) : (
          <div className="grid items-start gap-6 md:grid-cols-[5fr_7fr]">
            <ul className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
              {team.players.map((p) => (
                <li key={idOf(p)}>
                  <Link
                    scroll={false}
                    href={`/${league}/team/${team.code}/player/${encodeURIComponent(idOf(p))}`}
                    aria-current={p === player ? 'page' : undefined}
                    className={`${tier(p.rating).className} flex h-full min-h-16 items-center gap-3 rounded-lg border border-line bg-panel p-1 pr-3 aria-[current=page]:border-volt aria-[current=page]:bg-raised aria-[current=page]:ring-1 aria-[current=page]:ring-volt motion-safe:transition-transform motion-safe:hover:-translate-y-0.5`}
                  >
                    <b className="rating-chip display w-11 shrink-0 pt-1.5 pb-3 text-center text-2xl leading-none">{p.rating == null ? '–' : Math.round(p.rating)}</b>
                    <span className="min-w-0 font-semibold leading-tight">{p.name}</span>
                    <small className="display ml-auto font-bold text-mute">{p.pos}</small>
                  </Link>
                </li>
              ))}
            </ul>
            <article ref={card} aria-live="polite" className="order-first scroll-mt-20 md:order-none">
              {player ? <PlayerCard player={player} metrics={metrics} color={team.color} /> : <p className="panel p-4">That player is not on the expected list.</p>}
            </article>
          </div>
        )}
      </section>}

      {overview && <SeasonChances code={team.code} />}

      {(overview || depth) && <section>
        <h2 className="mb-2 text-2xl font-bold">Unit rank out of 32</h2>
        <dl className="grid gap-x-8 sm:grid-cols-2">
          {Object.entries(team.units).map(([pos, rank]) => (
            <div key={pos} className="grid grid-cols-[8rem_1fr_2rem] items-center gap-2 text-sm">
              <dt>{POSITIONS[pos] ?? pos}</dt>
              <dd aria-hidden="true">
                {rank != null && <Progress value={((33 - rank) / 32) * 100} className="bg-line" />}
              </dd>
              <dd className="text-right font-bold">{rank ?? '–'}</dd>
            </div>
          ))}
        </dl>
      </section>}
      {depth && <CardGrid team={team} players={[...team.players, ...(team.lineup_players ?? [])]} units={team.units} lines={lines} rows={[...OFFENSE, ...DEFENSE, ...SPECIAL]} />}

      {overview && form.length > 0 && (
        <section>
          <h2 className="mb-2 text-2xl font-bold">Team form, not a forecast</h2>
          {form.map((m) => (
            <p key={m.key} className="flex max-w-md justify-between gap-4 text-sm">
              <span>{m.name} <small className="text-mute">({m.kind})</small></span>
              <b>{num(team.form[m.key], 2)} {m.unit}</b>
            </p>
          ))}
        </section>
      )}

      {(overview || injuries) && <>
        {team.live_made && <p className="text-sm text-mute">Latest availability {made(team.live_made)}</p>}
        <Hurt title="Injury report" players={team.injuries} />
        <Hurt title="Injured reserve" players={team.reserve} />
      </>}
    </div>
  )
}

function NextGame({ team, week }) {
  const league = useLeague()
  const { next } = team
  const game = next && week.games.find((g) => g.id === next.game_id)
  return (
    <section className="panel border-l-4! border-l-volt! p-4">
      <h2 className="text-2xl font-bold">Next game</h2>
      {!next ? (
        <p>{team.week < 18 ? 'Bye week. No game this week.' : team.week === 18 ? 'Next game not known.' : 'No more games: the season is over for this team.'}</p>
      ) : (
        <>
          <p>
            <Link href={dataHref('/' + league + '/game/', { id: next.game_id })} className="font-bold underline">
              Week {next.week} {next.home ? 'vs' : 'at'} {next.opp}
            </Link>{' '}
            {kickoff(next.kickoff)}
          </p>
          {game ? <Numbers team={team} game={game} /> : <p>Projection: {NA}</p>}
        </>
      )}
    </section>
  )
}

const STATUS = { upcoming: 'Upcoming', in_progress: 'In progress', final: 'Final' }

function Numbers({ team, game }) {
  const [us, them] = game.home.code === team.code ? ['home', 'away'] : ['away', 'home']
  const a = game[us]
  const b = game[them]
  return (
    <>
      <p>
        {STATUS[game.status]}
        {game.score ? `, score ${a.nick} ${game.score[us]}, ${b.nick} ${game.score[them]}` : game.status !== 'upcoming' && `, score ${NA}`}
      </p>
      <p>
        Projected: <b>{a.nick} {num(a.own_points)}</b>, <b>{b.nick} {num(b.own_points)}</b>. {a.nick} win chance <b>{winPct(game, us)}</b>
      </p>
      <p className="text-sm">{line(game)}. {made(game.made)}</p>
    </>
  )
}

function Hurt({ title, players }) {
  return (
    <section>
      <h2 className="mb-1 text-2xl font-bold">{title}</h2>
      {players.length === 0 ? (
        <p>No one listed.</p>
      ) : (
        <ul className="text-sm">
          {players.map((p) => (
            <li key={p.id ?? p.name}>
              {[`${p.name} (${p.pos})`, p.status, p.why, p.rating != null && `rated ${p.rating}`].filter(Boolean).join(', ')}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
