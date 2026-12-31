'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { dataHref, readData, useData } from '../lib/data'
import { NA, kickoff, num, pct } from '../lib/format'
import { useLeague } from '../lib/league'
import { CAUSE_GROUP, reviewIndexPath, reviewWeekPath } from '../lib/reviews'

function SeasonTotals({ season }) {
  const totals = [
    ['Games reviewed', season.games ?? NA],
    ['Saved projections', season.saved_games ?? NA],
    ['Winner called correctly', pct(season.winner_right)],
    ['Average margin miss', num(season.margin_miss)],
    ['Margin in range', pct(season.in_range)],
    ['Line picked the winner', pct(season.line_winner_right)],
    ['Line’s average margin miss', num(season.line_margin_miss)],
  ]
  return (
    <section className="panel p-4 sm:p-5">
      <h2 className="mb-3 text-xl font-bold">Season totals</h2>
      <p className="mb-3 text-sm text-mute">These totals cover all reviewed games, including projections rebuilt after the games. Rebuilt numbers are not a live record.</p>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {totals.map(([label, value]) => (
          <div key={label} className="border-t border-line pt-2">
            <dt className="text-sm text-mute">{label}</dt>
            <dd className="display font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function CauseCounts({ counts, definitions }) {
  const causes = Object.entries(counts ?? {}).sort((a, b) => b[1] - a[1])
  return (
    <section className="panel p-4 sm:p-5">
      <h2 className="mb-3 text-xl font-bold">Verdicts by cause</h2>
      {causes.length ? (
        <dl className="grid gap-x-6 sm:grid-cols-2">
          {causes.map(([cause, count]) => {
            const definition = definitions?.[cause]
            return (
              <div key={cause} className="flex items-baseline justify-between gap-3 border-t border-line py-2">
                <dt>
                  {definition?.label ?? cause}
                  <span className="block text-xs text-mute">{CAUSE_GROUP[definition?.group] ?? NA}</span>
                </dt>
                <dd className="font-semibold tabular-nums">{count ?? NA}</dd>
              </div>
            )
          })}
        </dl>
      ) : <p>{counts ? 'No causes recorded.' : NA}</p>}
    </section>
  )
}

function SeasonReviews({ league, season }) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (!season.weeks) return
    const request = new AbortController()
    const weeks = [...new Set(season.weeks)].sort((a, b) => b - a)
    Promise.allSettled(weeks.map((week) => readData(reviewWeekPath(league, season.season, week), request.signal)))
      .then((files) => {
        if (!request.signal.aborted) setResult(files.map((file, i) => [weeks[i], file.value?.games]))
      })
    return () => request.abort()
  }, [league, season])

  const complete = result?.every(([, games]) => games)
  const saved = complete ? result.flatMap(([, games]) => games)
    .filter((game) => game.source === 'saved' && typeof game.miss?.winner_right === 'boolean') : []
  const calls = saved.filter((game) => game.publication_verified === true)
  const right = calls.filter((game) => game.miss.winner_right).length

  return (
    <>
      <section className="panel p-4 sm:p-5">
        <h2 className="mb-2 text-xl font-bold">Live winner record</h2>
        <p>{calls.length ? <b>{right} correct · {calls.length - right} incorrect</b> : result || !season.weeks ? NA : 'Loading…'}</p>
        <p className="mt-1 text-sm text-mute">Counts winner picks with independently verified publication before kickoff.</p>
        {saved.length > calls.length && <p className="text-sm text-mute">{saved.length - calls.length} saved picks without verified publication</p>}
      </section>
      <section>
        <h2 className="mb-3 text-2xl font-bold">Reviewed games</h2>
        {!season.weeks && <p>Weeks {NA}.</p>}
        {season.weeks && !result && <p>Loading…</p>}
        {result?.length === 0 && <p>No reviewed games.</p>}
        <div className="grid items-start gap-4 md:grid-cols-2">
          {result?.map(([week, games]) => (
            <section key={week} className="panel min-w-0 p-4">
              <h3 className="mb-2 font-bold">Week {week}</h3>
              {!games && <p>Reviews {NA}.</p>}
              {games?.length === 0 && <p>No reviewed games.</p>}
              {games?.length > 0 && (
                <ul>
                  {games.map((game) => (
                    <li key={game.id} className="border-t border-line py-2 text-sm">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <Link className="font-semibold underline" href={dataHref('/' + league + '/game/', { id: game.id })}>
                          {game.away ?? NA} at {game.home ?? NA}
                        </Link>
                        <span className="tabular-nums">{game.actual?.away ?? NA} – {game.actual?.home ?? NA}</span>
                      </div>
                      <p className="text-mute">{kickoff(game.kickoff)}{game.source === 'rebuilt' && ' · Rebuilt'}{game.source === 'saved' && game.publication_verified !== true && ' · Publication unverified'}</p>
                      <p>{game.verdict?.label ?? NA}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </section>
    </>
  )
}

export default function Results() {
  const league = useLeague()
  const { data, error } = useData(reviewIndexPath(league))
  const [selected, setSelected] = useState(null)
  const seasons = [...(data?.seasons ?? [])].sort((a, b) => b.season - a.season)
  const season = seasons.find((summary) => String(summary.season) === selected) ?? seasons[0]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-4xl font-bold">Results</h1>
        {season && (
          <label className="flex items-center gap-2 text-sm font-semibold">
            Season
            <select className="rounded-md border border-line bg-panel px-3 py-2" value={season.season} onChange={(event) => setSelected(event.target.value)}>
              {seasons.map((entry) => <option key={entry.season}>{entry.season}</option>)}
            </select>
          </label>
        )}
      </div>
      {error && <p>Results {NA}.</p>}
      {!data && !error && <p>Loading…</p>}
      {data && !season && <p>No reviewed seasons.</p>}
      {season && (
        <>
          <SeasonTotals season={season} />
          <CauseCounts counts={season.causes} definitions={data.causes} />
          <SeasonReviews key={`${league}/${season.season}`} league={league} season={season} />
        </>
      )}
    </div>
  )
}

