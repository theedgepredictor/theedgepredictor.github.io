'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import BoxCard, { Shield } from '../components/cards/BoxCard'
import Loaded from '../components/Loaded'
import Toggle from '../components/Toggle'
import { cardPlayer, fmt, statLabel } from '../lib/cards'
import { dataHref, readData, useData } from '../lib/data'
import { useLeague } from '../lib/league'
import { statName } from '../lib/props'
import { findSport } from '../lib/sports'

function useTeams(league) {
  const [snapshot, setSnapshot] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    const groups = Object.values(findSport(league)?.divisions ?? {}).flatMap(Object.values)
    const codes = groups.flatMap((group) => group.split(' '))
    const legacy = () => Promise.allSettled(codes.map((code) => readData(league + '/teams/' + code + '.json', controller.signal))).then((files) => {
      if (!controller.signal.aborted) {
        const teams = files.flatMap((file) => file.status === 'fulfilled' ? [file.value] : [])
        setSnapshot({ league, data: teams, missing: codes.length - teams.length })
      }
    })
    readData(league + '/teams.json', controller.signal).then((bundle) => {
      if (controller.signal.aborted) return
      const teams = codes.flatMap((code) => bundle.teams?.[code] ? [bundle.teams[code]] : [])
      setSnapshot({ league, data: teams, missing: codes.length - teams.length })
    }).catch(() => {
      if (!controller.signal.aborted) {
        const current = !new URLSearchParams(window.location.search).has('season')
        if (current) legacy()
        else setSnapshot({ league, error: true, path: 'teams for this week' })
      }
    })
    return () => controller.abort()
  }, [league])
  return snapshot?.league === league ? snapshot : {}
}

function useQuery() {
  const [query, setQuery] = useState(null)
  useEffect(() => setQuery(new URLSearchParams(window.location.search)), [])
  return query
}

const playerHref = (league, id) => dataHref('/' + league + '/player/', { id })
const compareHref = (league, a, b) => dataHref('/' + league + '/compare/', { a, b })
const roster = (teams) => teams.flatMap((team) => [...team.players, ...(team.lineup_players ?? [])].filter((player) => player.id).map((player) => ({ player, team })))
const byName = (a, b) => a.player.name.localeCompare(b.player.name)
const rating = ({ player }) => player.rating ?? -1
const gaps = (props) => Object.values(props?.games ?? {}).flatMap((rows) => rows.filter((r) => r.id && Number.isFinite(r.gap))).sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))

function Missing({ count }) {
  return count > 0 && <p className="text-sm text-mute">{count} team {count === 1 ? 'file is' : 'files are'} unavailable.</p>
}

function Directory({ teams, missing, props, query, league }) {
  const [text, setText] = useState(query)
  const [view, setView] = useState('All')
  const [position, setPosition] = useState('')
  const [teamCode, setTeamCode] = useState('')
  const [compare, setCompare] = useState([])
  const [limit, setLimit] = useState(48)
  const players = roster(teams)
  const gapById = new Map()
  for (const row of gaps(props)) if (!gapById.has(row.id)) gapById.set(row.id, row)
  const results = players
    .filter(({ player, team }) => [player.name, team.name, team.code].some((v) => v?.toLowerCase().includes(text.trim().toLowerCase())))
    .filter(({ player, team }) => (view !== 'By position' || !position || player.pos === position) && (!teamCode || team.code === teamCode))
    .filter(({ player }) => view !== 'Biggest line gaps' || gapById.has(player.id))
    .sort((a, b) => view === 'Biggest line gaps'
      ? Math.abs(gapById.get(b.player.id).gap) - Math.abs(gapById.get(a.player.id).gap)
      : rating(b) - rating(a) || byName(a, b))
  const toggleCompare = (id) => setCompare((prev) => prev.includes(id) ? prev.filter((p) => p !== id) : [...prev.slice(-1), id])
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">Players</h1>
      <Toggle label="Player list" options={['All', 'By position', 'Biggest line gaps']} value={view} onChange={(next) => { setView(next); setLimit(48) }} />
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">Search players or teams<input type="search" value={text} onChange={(e) => { setText(e.target.value); setLimit(48) }} className="rounded border border-line bg-panel p-2" /></label>
        <label className="grid gap-1 text-sm">Team<select value={teamCode} onChange={(e) => setTeamCode(e.target.value)} className="rounded border border-line bg-panel p-2"><option value="">All teams</option>{teams.map((team) => <option key={team.code} value={team.code}>{team.name}</option>)}</select></label>
        {view === 'By position' && <label className="grid gap-1 text-sm">Position<select value={position} onChange={(e) => setPosition(e.target.value)} className="rounded border border-line bg-panel p-2"><option value="">All positions</option>{[...new Set(players.map(({ player }) => player.pos).filter(Boolean))].sort().map((pos) => <option key={pos}>{pos}</option>)}</select></label>}
        {compare.length === 2 && <Link className="rounded bg-volt px-3 py-2 font-bold text-ink" href={compareHref(league, ...compare)}>Compare 2 players</Link>}
      </div>
      <Missing count={missing} />
      <ul className="grid gap-2 md:grid-cols-2">
        {results.slice(0, limit).map(({ player, team }) => {
          const prop = gapById.get(player.id)
          return (
            <li key={team.code + '-' + player.id} className="panel flex items-center gap-3 p-2">
              <Shield rating={player.rating} small />
              <Link href={playerHref(league, player.id)} className="min-w-0 flex-1 font-semibold underline">{player.name} <span className="text-sm font-normal text-mute">{team.code} · {player.pos}</span></Link>
              {view === 'Biggest line gaps' && <span className="text-right text-xs text-mute">{statName(prop.stat)}<br />Ours {fmt(prop.ours)} · Vegas {fmt(prop.line)}</span>}
              <label className="flex gap-1 text-xs"><input aria-label={'Compare ' + player.name} type="checkbox" checked={compare.includes(player.id)} onChange={() => toggleCompare(player.id)} />Compare</label>
            </li>
          )
        })}
      </ul>
      {results.length === 0 && <p>{view === 'Biggest line gaps' ? 'No player line gaps are available for this selection.' : 'No players match this search.'}</p>}
      {results.length > limit && <button type="button" className="text-volt underline" onClick={() => setLimit(limit + 48)}>Show more players</button>}
    </div>
  )
}

export function Players() {
  const league = useLeague()
  const teams = useTeams(league)
  const props = useData(league + '/props.json').data
  const query = useQuery()
  return <Loaded of={[teams]}>{(data) => query && <Directory teams={data} missing={teams.missing} props={props} query={query.get('q') ?? ''} league={league} />}</Loaded>
}

function GameLog({ player, metrics }) {
  const games = player.last3 ?? []
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-bold">Recent games</h2>
      {games.length === 0 && <p>No game log is available for this player.</p>}
      {games.map((game, i) => <article key={game.game_id ?? i} className="panel p-3">
        <h3 className="font-bold">{game.week != null ? 'Week ' + game.week : 'Game ' + (i + 1)}{game.opp ? ' · ' + game.opp : ''}</h3>
        {Object.entries(game.stats ?? {}).filter(([, value]) => value != null).map(([key, value]) => <p key={key} className="text-sm">{statLabel(key, metrics)} {fmt(value)}</p>)}
      </article>)}
    </section>
  )
}

function PlayerDetail({ entry, props, metrics, league }) {
  const [view, setView] = useState('Card')
  const { player, team } = entry
  const rows = gaps(props).filter((r) => r.id === player.id)
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">{player.name}</h1>
      <Link className="text-volt underline" href={dataHref('/' + league + '/team/' + team.code)}>{team.name}</Link>
      <Toggle label="Player view" options={['Card', 'Game log', 'Lines', 'Skills']} value={view} onChange={setView} />
      {view === 'Game log' && <GameLog player={player} metrics={metrics} />}
      {view === 'Lines' && <ul className="space-y-2">
        {rows.length === 0 && <li>No market lines are available for this player.</li>}
        {rows.map((row) => <li key={row.stat} className="panel p-3">{statName(row.stat, metrics)} · Ours {fmt(row.ours)} · Vegas {fmt(row.line)}</li>)}
      </ul>}
      {(view === 'Card' || view === 'Skills') && <BoxCard key={view} initialSide={view === 'Skills' ? 'skills' : 'box'} player={cardPlayer(player)} team={team} size="lg" metrics={metrics} />}
      <Link className="text-volt underline" href={compareHref(league, player.id, '')}>Compare with another player</Link>
    </div>
  )
}

export function PlayerPage() {
  const league = useLeague()
  const { id } = useParams()
  const query = useQuery()
  const teams = useTeams(league)
  const props = useData(league + '/props.json').data
  const metrics = useData(league + '/metrics.json').data ?? []
  return <Loaded of={[teams]}>{(data) => {
    if (!id && !query) return null
    const playerId = id ?? query.get('id')
    const matches = roster(data).filter(({ player }) => player.id === playerId)
    const entry = matches.length === 1 ? matches[0] : null
    return entry
      ? <PlayerDetail entry={entry} props={props} metrics={metrics} league={league} />
      : <p>{matches.length > 1 ? 'More than one team lists this player.' : 'Player not found in the current team files.'} <Link className="underline" href={dataHref('/' + league + '/players')}>Open Players</Link></p>
  }}</Loaded>
}

function CompareBoard({ entries, query, metrics }) {
  const [a, setA] = useState(query.get('a') ?? '')
  const [b, setB] = useState(query.get('b') ?? '')
  const [view, setView] = useState('Box score')
  const [search, setSearch] = useState('')
  const searchTerm = search.trim().toLowerCase()
  const matches = entries.filter(({ player, team }) => (player.name + ' ' + team.code).toLowerCase().includes(searchTerm))
  const unique = new Map()
  for (const entry of entries) unique.set(entry.player.id, unique.has(entry.player.id) ? null : entry)
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">Compare players</h1>
      <label className="grid max-w-sm gap-1 text-sm">Find a player<input className="rounded border border-line bg-panel p-2" type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      <div className="flex flex-wrap gap-3">
        {[[a, setA], [b, setB]].map(([value, select], i) => <label key={i} className="grid max-w-full gap-1 text-sm">
          {i ? 'Second player' : 'First player'}
          <select className="max-w-full rounded border border-line bg-panel p-2" value={value} onChange={(e) => select(e.target.value)}>
            <option value="">Choose a player</option>
            {(searchTerm ? matches : entries).filter(({ player }) => unique.get(player.id)).filter(({ player }) => player.id !== value).map(({ player, team }) =>
              <option key={player.id} value={player.id}>{player.name} · {team.code}</option>
            )}
            {value && <option value={value}>{unique.get(value)?.player.name ?? 'Player unavailable'}</option>}
          </select>
        </label>)}
      </div>
      <Toggle label="Compare view" options={['Box score', 'Skills']} value={view} onChange={setView} />
      <div className="grid gap-4 sm:grid-cols-2">
        {[[a, unique.get(a)], [b, unique.get(b)]].map(([id, entry], i) => entry && <BoxCard key={view + ':' + i + ':' + id} initialSide={view === 'Skills' ? 'skills' : 'box'} player={cardPlayer(entry.player)} team={entry.team} size="lg" metrics={metrics} />)}
      </div>
    </div>
  )
}

export function PlayerCompare() {
  const league = useLeague()
  const query = useQuery()
  const teams = useTeams(league)
  const metrics = useData(league + '/metrics.json').data ?? []
  return <Loaded of={[teams]}>{(data) => query && <CompareBoard entries={roster(data).sort(byName)} query={query} metrics={metrics} />}</Loaded>
}

function Report({ teams, missing, league }) {
  const [view, setView] = useState('This week')
  const reserve = view === 'Injured reserve'
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">Injuries</h1>
      <Toggle label="Report" options={['This week', 'Injured reserve']} value={view} onChange={setView} />
      <Missing count={missing} />
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{teams.map((team) => {
        const playerById = new Map([...team.players, ...(team.lineup_players ?? [])].map((p) => [p.id, p]))
        const rows = new Map((reserve ? team.reserve ?? [] : team.injuries ?? []).map((p) => [p.id ?? p.name, p]))
        if (!reserve) for (const [id, practice] of Object.entries(team.practice ?? {})) {
          const player = rows.get(id) ?? playerById.get(id)
          if (player) rows.set(id, { ...player, practice })
        }
        return (
          <article key={team.code} className="panel p-3">
            <h2 className="font-bold"><Link href={dataHref('/' + league + '/team/' + team.code, { view: 'Lineup' })} className="underline">{team.name}</Link></h2>
            {rows.size === 0 && <p className="text-sm text-mute">No entries in the available data.</p>}
            <ul>{[...rows].map(([key, p]) => <li key={key} className="text-sm">{[p.name, p.status, p.practice].filter(Boolean).join(' · ')}</li>)}</ul>
          </article>
        )
      })}</div>
    </div>
  )
}

export function InjuryDirectory() {
  const league = useLeague()
  const teams = useTeams(league)
  return <Loaded of={[teams]}>{(data) => <Report teams={data} league={league} missing={teams.missing} />}</Loaded>
}
