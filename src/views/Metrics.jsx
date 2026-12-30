'use client'

import Link from 'next/link'
import DetailLink from '@/components/DetailLink'
import { useEffect, useState } from 'react'
import Loaded from '../components/Loaded'
import { useData, useFeed } from '../lib/data'
import { NA, num } from '../lib/format'
import { sourceId } from '../lib/metric-sources'
import { useLeague } from '@/lib/league'
import { findSport } from '@/lib/sports'

export default function Metrics() {
  const league = useLeague()
  const files = [useData(`${league}/metrics.json`), useData(`${league}/week.json`), useTeams(league)]
  return <Loaded of={files}>{(metrics, week, teams) => <Browser metrics={metrics} week={week} teams={teams} />}</Loaded>
}

function useTeams(league) {
  const { read, error } = useFeed()
  const [state, setState] = useState({})
  const path = `${league}/teams`
  useEffect(() => {
    if (!read) return
    const request = new AbortController()
    const codes = Object.values(findSport(league)?.divisions ?? {}).flatMap((d) => Object.values(d).join(' ').split(' '))
    // a week without every team (a bye in an example export) still ranks the teams it has
    Promise.allSettled(codes.map((code) => read(`${league}/teams/${code}.json`, request.signal))).then((results) => {
      if (request.signal.aborted) return
      const data = results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
      setState({ path, read, ...(data.length ? { data } : { error: true }) })
    })
    return () => request.abort()
  }, [league, path, read])
  return state.read === read && state.path === path ? state : { path, error: !read && error }
}

const mean = (games, key) => {
  const values = games.map((g) => g.stats[key]).filter((v) => v != null)
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
}
const present = (values) => Object.values(values).some((v) => v != null)

// team numbers sit in different places in week.json; the line-blended points and win are never listed
function teamValue(key, week, code) {
  for (const g of week.games) {
    const at = g.home.code === code ? 'home' : g.away.code === code ? 'away' : null
    if (!at) continue
    const side = g[at]
    if (key === 'total') return g.total
    if (key === 'spread_home') return at === 'home' ? g.spread_home : null
    const value = side.stats?.[key] ?? side[key] ?? side.situation?.[key] ?? g.weather?.[key]
    return typeof value === 'number' ? value : null
  }
}

function rowsFor(metric, teams, week) {
  const players = teams.flatMap((t) =>
    t.players.map((p) => ({
      id: p.id ?? p.name,
      name: p.name,
      team: t.code,
      pos: p.pos,
      values: {
        Projected: metric.key === 'snap' ? p.snap : p.projection[metric.key],
        'Season average': p.season.averages[metric.key],
        'Last 3': mean(p.last3, metric.key),
        Form: metric.key === 'rating' ? p.rating : p.form[metric.key],
      },
    })),
  )
  // a metric with no positions belongs to the team or the game
  const clubs =
    metric.positions.length && !metric.positions.includes('TEAM')
      ? []
      : teams.map((t) => ({
          id: t.code,
          name: t.name,
          team: t.code,
          values: { Projected: teamValue(metric.key, week, t.code), Form: t.form[metric.key] },
        }))
  return { players: players.filter((r) => present(r.values)), teams: clubs.filter((r) => present(r.values)) }
}

function Browser({ metrics, week, teams }) {
  const league = useLeague()
  const [key, setKey] = useState('passing_yards')
  const [code, setCode] = useState('')
  const [search, setSearch] = useState('')
  const metric = metrics.find((m) => m.key === key) ?? metrics[0]
  if (!metric) return <p className="panel p-4">No metrics are available.</p>
  const all = rowsFor(metric, teams, week)
  const keep = (r) => (!code || r.team === code) && r.name.toLowerCase().includes(search.trim().toLowerCase())
  const field = 'mt-1 block w-full rounded-md border border-line bg-panel p-2'
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">Metrics</h1>
      <p className="text-sm text-mute">
        {metrics.length} metrics. Pick one to rank every team and player that has it. Week {week.week} projections.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm font-semibold">
          Metric
          <select className={field} value={metric.key} onChange={(e) => setKey(e.target.value)}>
            {[...new Set(metrics.map((m) => m.kind))].map((kind) => (
              <optgroup key={kind} label={kind}>
                {metrics.filter((m) => m.kind === kind).map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.name}
                    {m.positions.length ? ` (${m.positions.join(', ')})` : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Team
          <select className={field} value={code} onChange={(e) => setCode(e.target.value)}>
            <option value="">All teams</option>
            {teams.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Name
          <input type="search" className={field} value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>
      <p className="text-sm text-mute">
        Source:{' '}
        <Link className="underline" href={`/${league}/sources#${sourceId(metric.source)}`}>
          {metric.source}
        </Link>
        {metric.better === 'lower' ? '. Lower is better.' : metric.better === 'higher' ? '. Higher is better.' : '.'}
      </p>
      {!all.teams.length && !all.players.length && <p className="panel p-4">No team or player values for this metric in the current data.</p>}
      <Ranking title="Teams" metric={metric} rows={all.teams.filter(keep)} href={(r) => `/${league}/team/${r.team}`} />
      <Ranking title="Players" metric={metric} rows={all.players.filter(keep)} href={(r) => `/${league}/team/${r.team}/player/${encodeURIComponent(r.id)}`} />
    </div>
  )
}

function Ranking({ title, metric, rows, href }) {
  if (!rows.length) return null
  const columns = Object.keys(rows[0].values).filter((c) => rows.some((r) => r.values[c] != null))
  const by = columns[0]
  const sign = metric.better === 'lower' ? 1 : -1
  const sorted = [...rows].sort((a, b) => (a.values[by] == null) - (b.values[by] == null) || sign * (a.values[by] - b.values[by]))
  return (
    <section className="panel overflow-x-auto p-3">
      <h2 className="mb-2 text-2xl font-bold">{title}</h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-mute">
            <th className="py-1 pr-2">Name</th>
            {columns.map((c) => <th key={c} className="px-2 text-right">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.id} className="border-t border-line">
              <td className="py-1 pr-2">
                <DetailLink className="font-semibold underline" href={href(r)}>{r.name}</DetailLink>
                {r.pos && <span className="text-mute"> {r.pos} {r.team}</span>}
              </td>
              {columns.map((c) => (
                <td key={c} className="px-2 text-right tabular-nums">{r.values[c] == null ? NA : num(r.values[c], Math.abs(r.values[c]) < 1 ? 3 : 1)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
