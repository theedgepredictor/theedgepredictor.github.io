'use client'

import { useState } from 'react'
import BoxCard, { Shield } from '../cards/BoxCard'
import CardSheet from '../cards/CardSheet'
import Toggle from '../Toggle'
import VsVegas from './VsVegas'
import { cardPlayer, fmt, lean, line } from '../../lib/cards'
import { furthest, playerLine } from '../../lib/lines'
import { statName } from '../../lib/props'

const SECTIONS = [
  { title: 'Passing', pos: ['QB'], keys: ['attempts', 'completions', 'passing_yards', 'passing_tds', 'passing_interceptions', 'sacks_suffered'], sort: 'attempts' },
  { title: 'Rushing', pos: ['RB', 'QB'], keys: ['carries', 'rushing_yards', 'rushing_tds'], sort: 'carries', min: 1 },
  { title: 'Receiving', pos: ['WR', 'TE', 'RB'], keys: ['targets', 'receptions', 'receiving_yards', 'receiving_tds'], sort: 'targets', min: 0.5 },
  { title: 'Coverage, allowed', pos: ['CB', 'S', 'LB'], keys: ['tgt_allowed', 'yds_allowed', 'def_pass_defended', 'def_interceptions'], sort: 'tgt_allowed', needs: 'tgt_allowed' },
  { title: 'Pass rush', pos: ['ED', 'DI', 'LB'], keys: ['pressures', 'def_sacks', 'def_qb_hits', 'def_tackles_for_loss'], sort: 'def_sacks', max: 6 },
  { title: 'Tackling', pos: ['ED', 'DI', 'LB', 'CB', 'S'], keys: ['tackles', 'def_tackles_for_loss', 'def_sacks'], sort: 'tackles', max: 8 },
]
const SHORT = { attempts: 'Att', completions: 'Cmp', passing_yards: 'Yds', passing_tds: 'TD', passing_interceptions: 'Int', sacks_suffered: 'Sacked', carries: 'Car', rushing_yards: 'Yds', rushing_tds: 'TD', targets: 'Tgt', receptions: 'Rec', receiving_yards: 'Yds', receiving_tds: 'TD', tgt_allowed: 'Tgt alw', yds_allowed: 'Yds alw', def_pass_defended: 'PD', def_interceptions: 'Int', pressures: 'Pres', def_sacks: 'Sacks', def_qb_hits: 'QB hits', def_tackles_for_loss: 'TFL', tackles: 'Tkl' }
const TONE = { up: 'text-green-700', down: 'text-red-700' }
const KEY = { QB: 'passing_yards', RB: 'rushing_yards', WR: 'receiving_yards', TE: 'receiving_yards', ED: 'def_sacks', DI: 'def_sacks', LB: 'tackles', CB: 'def_pass_defended', S: 'tackles' }

const value = (p, k) => line(p, k).p ?? line(p, k).a ?? 0

// players of one side, filled in from that team's file
export function sidePlayers(game, side, teamFile) {
  const byId = new Map([...(teamFile?.players ?? []), ...(teamFile?.lineup_players ?? [])].map((p) => [p.id ?? p.name, p]))
  return Object.values(game[side].players ?? {}).flat().map((p) => cardPlayer(p, byId.get(p.id ?? p.name)))
}

function Cell({ p, k, rows }) {
  const l = line(p, k)
  const v = playerLine(rows, p.id, k)
  return (
    <td className="px-2 py-1.5 text-right whitespace-nowrap">
      <b className={`block text-base ${TONE[lean(p, k)] ?? ''}`}>{fmt(l.p)}</b>
      <span className="block text-xs text-mute">{fmt(l.a)} · {fmt(l.l3)}</span>
      {v && <span className={`block text-xs font-bold ${v.ours > v.line ? 'text-green-700' : v.ours < v.line ? 'text-red-700' : 'text-mute'}`}>Vegas {v.line}</span>}
    </td>
  )
}

function Section({ s, players, rows, pick }) {
  const list = players
    .filter((p) => s.pos.includes(p.pos) && (!s.needs || line(p, s.needs).a != null) && (!s.min || value(p, s.sort) >= s.min))
    .sort((a, b) => value(b, s.sort) - value(a, s.sort))
    .slice(0, s.max ?? 99)
  if (!list.length) return null
  return (
    <div className="panel overflow-x-auto">
      <table className="w-full text-sm tabular-nums">
        <caption className="display px-3 py-2 text-left text-lg font-bold uppercase">{s.title}</caption>
        <thead>
          <tr className="display text-xs text-mute uppercase">
            <th scope="col" className="px-3 py-1 text-left">Player</th>
            {s.keys.map((k) => <th key={k} scope="col" className="px-2 text-right">{SHORT[k]}</th>)}
          </tr>
        </thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.id ?? p.name} className="border-t border-line">
              <th scope="row" className="px-3 py-1.5 text-left font-normal">
                <button type="button" onClick={() => pick(p.id ?? p.name)} className="flex cursor-pointer items-center gap-2 text-left">
                  <Shield rating={p.rating} small />
                  <span><b className="block">{p.name}</b><span className="text-xs text-mute">{p.pos}{p.status ? ` · ${p.status}` : ''}</span></span>
                </button>
              </th>
              {s.keys.map((k) => <Cell key={k} p={p} k={k} rows={rows} />)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// phone: one row a player, one key stat with the season average and the Vegas line under it
function Rows({ players, rows, pick }) {
  const list = players.filter((p) => KEY[p.pos] && (line(p, KEY[p.pos]).p != null || line(p, KEY[p.pos]).a != null))
  return (
    <ul className="space-y-1.5">
      {list.map((p) => {
        const k = KEY[p.pos]
        const l = line(p, k)
        const v = playerLine(rows, p.id, k)
        return (
          <li key={p.id ?? p.name}>
            <button type="button" onClick={() => pick(p.id ?? p.name)} className="grid w-full cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-3 rounded-lg border border-line bg-panel p-2 text-left">
              <Shield rating={p.rating} small />
              <span className="min-w-0"><b className="block truncate">{p.name}</b><span className="text-xs text-mute">{p.pos} · {SHORT[k].toLowerCase()}</span></span>
              <span className="text-right">
                <b className={`display block text-xl leading-none ${v ? (v.ours > v.line ? 'text-green-700' : 'text-red-700') : ''}`}>{fmt(l.p ?? l.a)}</b>
                <span className="text-[0.65rem] text-mute">{l.p == null ? 'season' : `szn ${fmt(l.a)}`}{v ? ` · Vegas ${v.line}` : ''}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

// The game's projected box score: each player's projection over the season average and last three, and the Vegas line
export default function BoxScore({ game, teams, rows = [], metrics }) {
  const [side, setSide] = useState('away')
  const [picked, setPicked] = useState(null)
  const [mobile, setMobile] = useState(false)
  const team = game[side]
  const bySide = { away: sidePlayers(game, 'away', teams.away), home: sidePlayers(game, 'home', teams.home) }
  const players = bySide[side]
  const all = [...bySide.away, ...bySide.home]
  const chosen = players.find((p) => (p.id ?? p.name) === picked) ?? players.find((p) => p.pos === 'QB') ?? players[0]
  const names = { [game.away.nick]: 'away', [game.home.nick]: 'home' }
  const gaps = furthest(rows, 5)
  const moves = all
    .flatMap((p) => ['passing_yards', 'rushing_yards', 'receiving_yards'].map((k) => ({ p, k, ...line(p, k) })))
    .filter((m) => m.p != null && m.a != null && m.a >= 25)
    .sort((a, b) => Math.abs(b.p - b.a) - Math.abs(a.p - a.a))
    .slice(0, 3)
  return (
    <div className="space-y-5">
      <VsVegas game={game} rows={rows} />
      <div className="grid gap-3 md:grid-cols-2">
        <section className="panel p-3">
          <h3 className="display text-lg font-bold uppercase">Biggest moves this week</h3>
          <p className="mb-1 text-xs text-mute">Projected yards against the player’s own season average.</p>
          {moves.map((m) => (
            <p key={`${m.p.id}-${m.k}`} className="flex justify-between gap-2 text-sm">
              <span>{m.p.name} · {statName(m.k, metrics).toLowerCase()}</span>
              <b className={m.p > m.a ? 'text-green-700' : 'text-red-700'}>{m.p > m.a ? '+' : ''}{fmt(m.p - m.a)}</b>
            </p>
          ))}
        </section>
        <section className="panel p-3">
          <h3 className="display text-lg font-bold uppercase">Furthest from the player lines</h3>
          {gaps.length === 0 && <p className="text-sm">No player lines for this game yet.</p>}
          {gaps.map((r) => (
            <p key={`${r.id}-${r.stat}`} className="flex justify-between gap-2 text-sm">
              <span>{r.name} · {statName(r.stat, metrics).toLowerCase()}</span>
              <span><span className="text-mute">Vegas {r.line}</span> <b className={r.ours > r.line ? 'text-green-700' : 'text-red-700'}>ours {fmt(r.ours)}</b></span>
            </p>
          ))}
        </section>
      </div>
      <Toggle label="Team" options={[game.away.nick, game.home.nick]} value={team.nick} onChange={(v) => { setSide(names[v]); setPicked(null) }} />
      <p className="text-sm text-mute">Each cell: our projection for this game, then the season average and last three games, then the Vegas line where there is one. Green or red when the projection is more than 10% above or below the season average.</p>
      <div className="grid items-start gap-4 md:grid-cols-[1fr_20rem]">
        <div className="hidden space-y-3 md:block">
          {SECTIONS.map((s) => <Section key={s.title} s={s} players={players} rows={rows} pick={setPicked} />)}
        </div>
        <div className="md:hidden"><Rows players={players} rows={rows} pick={(id) => { setPicked(id); setMobile(true) }} /></div>
        {chosen && (
          <aside aria-live="polite" className="hidden md:sticky md:top-20 md:block">
            <BoxCard player={chosen} team={team} size="lg" metrics={metrics} />
          </aside>
        )}
      </div>
      {mobile && chosen && <CardSheet title={chosen.name} onClose={() => setMobile(false)}><BoxCard player={chosen} team={team} size="lg" metrics={metrics} /></CardSheet>}
    </div>
  )
}
