import Link from 'next/link'
import { NA, kickoff, metricName } from '../lib/format'
import { CAUSE_GROUP } from '../lib/reviews'

const sides = ['away', 'home']
const signed = (value) => value == null ? NA : value > 0 ? `+${value}` : value

function Comparison({ label, rows, total }) {
  function row([name, projected, actual], bold = false) {
    return (
      <tr key={name} className={bold ? 'border-t border-line font-bold' : 'border-t border-line'}>
        <th scope="row" className={`py-2 pr-2 text-left ${bold ? 'font-bold' : 'font-normal'}`}>{name}</th>
        <td className="px-1">{projected ?? NA}</td>
        <td className="pl-1 font-semibold">{actual ?? NA}</td>
      </tr>
    )
  }

  return (
    <table aria-label={label} className="w-full text-right text-sm tabular-nums">
      <thead>
        <tr>
          <th scope="col" className="sr-only">Measure</th>
          <th scope="col" className="px-1 pb-2">Projected</th>
          <th scope="col" className="pl-1 pb-2">Actual</th>
        </tr>
      </thead>
      <tbody>{rows.map((item) => row(item))}</tbody>
      {total && <tfoot>{row(total, true)}</tfoot>}
    </table>
  )
}

function Causes({ causes }) {
  return (
    <section className="panel min-w-0 p-4 sm:p-5">
      <h2 className="mb-2 text-xl font-bold">Causes</h2>
      <p className="mb-3 text-sm text-mute">Causes can overlap. Read each estimate on its own.</p>
      {causes?.length ? (
        <ul>
          {causes.map((cause) => (
            <li key={cause.cause} className="space-y-1 border-t border-line py-2">
              <div className="flex flex-wrap justify-between gap-x-3">
                <h3 className="font-bold">{cause.label ?? cause.cause ?? NA}</h3>
                <span className="text-sm font-semibold tabular-nums">
                  {cause.points == null ? NA : `${cause.points} pts`} helped {cause.helped ?? NA}
                </span>
              </div>
              <p className="text-xs text-mute">{CAUSE_GROUP[cause.group] ?? NA} · {cause.sure ? `${cause.sure} confidence` : `Confidence ${NA}`}</p>
              <p className="text-sm">{cause.evidence ?? NA}</p>
            </li>
          ))}
        </ul>
      ) : <p>{causes ? 'No individual causes listed.' : NA}</p>}
    </section>
  )
}

function PlayerStat({ label, values }) {
  const { p, a, low, high, in_range: inRange } = values ?? {}
  return (
    <div className="border-t border-line py-2">
      <p className="font-semibold">{label}</p>
      <dl className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
        <div><dt className="text-xs text-mute">Projected</dt><dd>{p ?? NA}</dd></div>
        <div><dt className="text-xs text-mute">Actual</dt><dd className="font-semibold">{a ?? NA}</dd></div>
        <div>
          <dt className="text-xs text-mute">Range</dt>
          <dd>{low ?? NA} to {high ?? NA}</dd>
        </div>
      </dl>
      <p className="mt-1 text-xs text-mute">{inRange == null ? `Range result ${NA}` : inRange ? 'In range' : 'Outside range'}</p>
    </div>
  )
}

function Players({ players, metrics }) {
  return (
    <section>
      <h2 className="mb-3 text-2xl font-bold">Player results</h2>
      {!players?.length && <p>{NA}</p>}
      <ul className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {players?.map((player) => {
          const others = Object.keys(player.stats ?? {}).filter((key) => key !== player.main)
          return (
            <li key={`${player.team}-${player.id ?? player.name}`} className="panel min-w-0 p-4 text-sm">
              <h3 className="wrap-anywhere font-bold">{player.name ?? NA}</h3>
              <p className="mb-2 text-xs text-mute">{player.team ?? NA} · {player.pos ?? NA}</p>
              {player.main && <PlayerStat label={metricName(player.main, metrics)} values={player.stats?.[player.main]} />}
              {player.note && <p className="mb-2 text-mute">{player.note}</p>}
              {others.length > 0 && (
                <details>
                  <summary className="cursor-pointer py-1 font-semibold">More stats</summary>
                  {others.map((key) => <PlayerStat key={key} label={metricName(key, metrics)} values={player.stats[key]} />)}
                </details>
              )}
              {!player.main && !others.length && <p>{NA}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function GameReview({ review, league, metrics }) {
  const { projected, actual, verdict } = review
  const scoreRows = [
    ...sides.map((side) => [review[side] ?? NA, projected?.[side], actual?.[side]]),
    ['Total', projected?.total, actual?.total],
    ['Home margin', signed(projected?.margin), signed(actual?.margin)],
  ]
  return (
    <div className="space-y-5">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mute">
        <span className="display font-bold uppercase text-volt">Final · Game review</span>
        <span>{kickoff(review.kickoff)}</span>
        {review.source === 'rebuilt' && <b className="rounded-md border border-line bg-panel px-2 py-0.5 text-chalk">Rebuilt after the game</b>}
      </p>
      <div>
        <p className="mb-1 wrap-anywhere text-sm font-semibold">
          <Link className="underline" href={`/${league}/team/${review.away}`}>{review.away}</Link>
          {' at '}
          <Link className="underline" href={`/${league}/team/${review.home}`}>{review.home}</Link>
        </p>
        <h1 className="wrap-anywhere text-3xl font-bold sm:text-4xl">{verdict?.headline ?? 'Game review'}</h1>
        <p className="mt-2 text-sm text-mute">
          <strong className="text-chalk">{verdict?.label ?? verdict?.cause ?? NA}</strong>
          {' · '}{CAUSE_GROUP[verdict?.group] ?? NA}{' · '}{verdict?.sure ? `${verdict.sure} confidence` : `Confidence ${NA}`}
        </p>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className="panel min-w-0 p-4 sm:p-5">
          <h2 className="mb-3 text-xl font-bold">Score</h2>
          <Comparison label="Score comparison" rows={scoreRows} />
        </section>
        <section className="panel min-w-0 p-4 sm:p-5">
          <h2 className="mb-2 text-xl font-bold">What happened</h2>
          {review.writeup?.length
            ? review.writeup.map((paragraph, i) => <p key={i} className="mt-2 wrap-anywhere text-sm">{paragraph}</p>)
            : <p>{NA}</p>}
        </section>
        <Causes causes={review.causes} />
        <section className="panel min-w-0 p-4 sm:p-5">
          <h2 className="mb-2 text-xl font-bold">Where the points came from</h2>
          <p className="mb-3 text-sm text-mute">These parts add up to the margin. Positive points favor {review.home} and negative points favor {review.away}.</p>
          {review.points_from?.length ? (
            <Comparison label="Points by part"
              rows={review.points_from.map((part) => [part.label ?? part.part, signed(part.expected), signed(part.points)])}
              total={['Home margin', signed(projected?.margin), signed(actual?.margin)]}
            />
          ) : <p>{NA}</p>}
        </section>
      </div>
      <section>
        <h2 className="mb-3 text-2xl font-bold">Team stats</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {sides.map((side) => {
            const stats = review.team_stats?.[side] ?? {}
            const keys = [...new Set([...metrics.map((metric) => metric.key), ...Object.keys(stats)])].filter((key) => Object.hasOwn(stats, key))
            return (
              <div key={side} className="panel min-w-0 p-4 sm:p-5">
                <h3 className="mb-2 font-bold">{review[side] ?? NA}</h3>
                {keys.length
                  ? <Comparison label={`${review[side]} team stats`} rows={keys.map((key) => [metricName(key, metrics), stats[key]?.p, stats[key]?.a])} />
                  : <p>{NA}</p>}
              </div>
            )
          })}
        </div>
      </section>
      <Players players={review.players} metrics={metrics} />
    </div>
  )
}

