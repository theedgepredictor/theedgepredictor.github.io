'use client'

import { useState } from 'react'
import Link from 'next/link'
import { dataHref } from '../../lib/data'
import { useLeague } from '../../lib/league'
import BoxCard, { Shield } from '../cards/BoxCard'
import CardSheet from '../cards/CardSheet'
import Toggle from '../Toggle'
import { sidePlayers } from './BoxScore'
import { cardPlayer, fmt, line } from '../../lib/cards'
import { DEFENSE_LOOKS, OFFENSE_LOOKS, defenseSlots, fill, offenseSlots } from '../../lib/lineup'

// where each slot stands, in % of the field, offense at the bottom
const BACKS = { gun: { QB: [49, 71], HB: [60, 71] }, uc: { QB: [49, 67], HB: [49, 86] }, i: { QB: [49, 66], FB: [49, 79], HB: [49, 92] } }
const OFF = { LT: [30, 57], LG: [39.5, 57], C: [49, 57], RG: [58.5, 57], RT: [68, 57], Y: [79, 57], TE2: [19, 57], X: [6, 57], Z: [94, 57], SLOT: [17, 61], SLOT2: [83, 61] }
const DEF43 = { RE: [25, 43], DT2: [40, 43], DT: [54, 43], LE: [72, 43], WILL: [34, 29], MIKE: [50, 29], SAM: [67, 29] }
const DEF34 = { ROLB: [22, 43], DE2: [36, 43], NT: [50, 43], DE: [64, 43], LOLB: [78, 43], ILB2: [42, 29], ILB: [57, 29] }
const SECONDARY = { RCB: [6, 12], LCB: [94, 12], NB: [17, 20], DC: [83, 20], FS: [44, 8], SS: [79, 14] }
// a Face for each pair of slots that line up across from each other
const PAIRS43 = [['X', 'RCB'], ['Z', 'LCB'], ['SLOT', 'NB'], ['SLOT2', 'DC'], ['Y', 'SS'], ['TE2', 'SAM'], ['HB', 'MIKE'], ['FB', 'WILL'], ['LT', 'RE'], ['RT', 'LE'], ['C', 'DT'], ['LG', 'DT2'], ['QB', 'FS']]
const PAIRS34 = [['X', 'RCB'], ['Z', 'LCB'], ['SLOT', 'NB'], ['SLOT2', 'DC'], ['Y', 'SS'], ['TE2', 'ILB2'], ['HB', 'ILB'], ['FB', 'ILB2'], ['LT', 'ROLB'], ['RT', 'LOLB'], ['C', 'NT'], ['LG', 'DE2'], ['RG', 'DE'], ['QB', 'FS']]
const LEAN = { off: 'bg-green-700', def: 'bg-red-700', even: 'bg-chalk' }
const STROKE = { off: 'var(--color-green-700)', def: 'var(--color-red-700)', even: 'var(--color-chalk)' }

const per = (a, b) => (a != null && b ? a / b : null)
const signed = (v) => (v == null ? '–' : `${v > 0 ? '+' : ''}${fmt(v)}`)

// Box-score gaps for one Face: yards per target against yards per target allowed, and so on. Ratings when there are no numbers to set side by side
export function face(o, d) {
  const A = (p, k) => line(p, k).a
  let rows = []
  let gap = null
  let unit = ''
  if (['WR', 'TE'].includes(o.pos)) {
    const ours = per(A(o, 'receiving_yards'), A(o, 'targets'))
    const theirs = per(A(d, 'yds_allowed'), A(d, 'tgt_allowed'))
    rows = [['Targets / allowed', A(o, 'targets'), A(d, 'tgt_allowed')], ['Yards / allowed', A(o, 'receiving_yards'), A(d, 'yds_allowed')], ['Yards a target', ours, theirs]]
    if (ours != null && theirs != null) [gap, unit] = [ours - theirs, 1]
  } else if (o.pos === 'RB') {
    rows = [['Carries', A(o, 'carries'), null], ['Rushing yards', A(o, 'rushing_yards'), null], ['Yards a carry', per(A(o, 'rushing_yards'), A(o, 'carries')), null], [`${d.name.split(' ').at(-1)} tackles, TFL`, null, `${fmt(A(d, 'tackles'))}, ${fmt(A(d, 'def_tackles_for_loss'))}`]]
  } else if (o.pos === 'QB') {
    rows = [['Passing yards', A(o, 'passing_yards'), null], ['Yards an attempt', per(A(o, 'passing_yards'), A(o, 'attempts')), null], [`${d.name.split(' ').at(-1)} passes defended`, null, A(d, 'def_pass_defended')]]
  } else {
    rows = [[`${d.name.split(' ').at(-1)} sacks`, null, A(d, 'def_sacks')], [`${d.name.split(' ').at(-1)} QB hits`, null, A(d, 'def_qb_hits')]]
  }
  if (gap == null && o.rating != null && d.rating != null) [gap, unit] = [o.rating - d.rating, 5]
  const side = gap == null ? 'even' : gap >= unit ? 'off' : gap <= -unit ? 'def' : 'even'
  return { rows, gap, side, byRating: unit === 5 }
}

function arrange(game, teams, attack, look) {
  const defense = attack === 'away' ? 'home' : 'away'
  const teamPlayers = Object.values(teams).flatMap((team) => [...team.players, ...(team.lineup_players ?? [])]).map((player) => cardPlayer(player))
  const people = new Map([...teamPlayers, ...sidePlayers(game, 'away', teams.away), ...sidePlayers(game, 'home', teams.home)].map((p) => [p.id ?? p.name, p]))
  const find = (id) => people.get(id)
  const off = fill(teams[attack], offenseSlots(teams[attack], look.o)).filter((s) => s.id && find(s.id))
  const def = fill(teams[defense], defenseSlots(teams[defense], look.d)).filter((s) => s.id && find(s.id))
  const threeFour = teams[defense]?.depth?.front === '3-4'
  const where = { ...OFF, ...BACKS[OFFENSE_LOOKS[look.o].align], ...(threeFour ? DEF34 : DEF43), ...SECONDARY }
  const at = (list, s) => list.find((x) => x.slot === s)
  const faces = (threeFour ? PAIRS34 : PAIRS43)
    .map(([a, b]) => [at(off, a), at(def, b)])
    .filter(([a, b]) => a && b && where[a.slot] && where[b.slot])
    .map(([a, b]) => ({ a, b, o: { ...find(a.id), slot: a.slot }, d: { ...find(b.id), slot: b.slot } }))
    .map((f) => ({ ...f, ...face(f.o, f.d) }))
  return { off, def, where, faces, find, defense }
}

// All 22 in formation. Tap a card for its Face; the lines between pairs are off until asked for
export default function Field({ game, teams, metrics }) {
  const [attack, setAttack] = useState('away')
  const [look, setLook] = useState({ o: '11', d: 'nickel' })
  const [lines, setLines] = useState(false)
  const [picked, setPicked] = useState(null)
  const [mobile, setMobile] = useState(false)
  if (!teams.away || !teams.home) return <p>Team files are needed for the field view.</p>
  const { off, def, where, faces, find, defense } = arrange(game, teams, attack, look)
  const current = faces.find((f) => f.a.id === picked || f.b.id === picked) ?? faces[0]
  const nick = (s) => game[s].nick
  const byLabel = (looks) => Object.fromEntries(Object.entries(looks).map(([k, v]) => [v.label, k]))
  const spot = (s, sideKey) => {
    const [x, y] = where[s.slot] ?? [50, 50]
    return (
      <div key={`${sideKey}-${s.slot}`} className="absolute flex flex-col items-center gap-0.5" style={{ left: `calc(${x}% - 60px)`, top: `calc(${y}% - 62px)` }}>
        <BoxCard player={{ ...find(s.id), slot: s.slot }} team={game[sideKey]} size="sm" metrics={metrics} active={current && (current.a.id === s.id || current.b.id === s.id)} onPick={setPicked} />
      </div>
    )
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Toggle label="Who has the ball" options={[`${nick('away')} have the ball`, `${nick('home')} have the ball`]} value={`${nick(attack)} have the ball`} onChange={(v) => { setAttack(v.startsWith(nick('away')) ? 'away' : 'home'); setPicked(null) }} />
        <Toggle label="Offense look" options={Object.values(OFFENSE_LOOKS).map((l) => l.label)} value={OFFENSE_LOOKS[look.o].label} onChange={(v) => setLook({ ...look, o: byLabel(OFFENSE_LOOKS)[v] })} />
        <Toggle label="Defense look" options={Object.values(DEFENSE_LOOKS).map((l) => l.label)} value={DEFENSE_LOOKS[look.d].label} onChange={(v) => setLook({ ...look, d: byLabel(DEFENSE_LOOKS)[v] })} />
        <Toggle label="Matchup lines" options={['Lines off', 'Lines on']} value={lines ? 'Lines on' : 'Lines off'} onChange={(v) => setLines(v === 'Lines on')} />
      </div>
      <p className="text-sm text-mute">{OFFENSE_LOOKS[look.o].note} against {DEFENSE_LOOKS[look.d].label.toLowerCase()}: {DEFENSE_LOOKS[look.d].note}. Pairs are based on positions. {!teams[defense].depth?.front && ' The defensive front is an example alignment.'}</p>
      <div className="grid items-start gap-4 xl:grid-cols-[1fr_22rem]">
        <div className="hidden overflow-x-auto rounded-2xl border border-line md:block">
          <div className="relative h-[1180px] min-w-[1260px] bg-[#0d3321] bg-[repeating-linear-gradient(180deg,rgb(255_255_255/0.06)_0_2px,transparent_2px_10%)]">
            {lines && (
              <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                {faces.map((f) => (
                  <line key={`${f.a.slot}-${f.b.slot}`} x1={where[f.a.slot][0]} y1={where[f.a.slot][1]} x2={where[f.b.slot][0]} y2={where[f.b.slot][1]} stroke={STROKE[f.side]} strokeWidth={f === current ? 6 : 3} vectorEffect="non-scaling-stroke" />
                ))}
              </svg>
            )}
            <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1 bg-volt shadow-[0_0_18px_var(--color-volt)]" />
            {off.map((s) => spot(s, attack))}
            {def.map((s) => spot(s, defense))}
          </div>
        </div>
        <aside className="space-y-3">
          {current && <div className="hidden md:block"><FacePanel f={current} game={game} attack={attack} defense={defense} metrics={metrics} /></div>}
          <section className="panel p-3">
            <h3 className="display mb-1 text-lg font-bold uppercase">Every pair in this look</h3>
            <ul className="space-y-1">
              {faces.map((f) => (
                <li key={`${f.a.slot}-${f.b.slot}`}>
                  <button type="button" aria-pressed={f === current} onClick={() => { setPicked(f.a.id); if (window.matchMedia('(max-width: 767px)').matches) setMobile(true) }} className="flex min-h-9 w-full cursor-pointer items-center justify-between gap-2 rounded px-2 text-left text-sm aria-pressed:bg-raised">
                    <span className="flex items-center gap-2"><Shield rating={f.o.rating} small /> {f.a.slot} {f.o.name.split(' ').at(-1)} vs {f.b.slot} {f.d.name.split(' ').at(-1)}</span>
                    <b className={`rounded-full px-2 text-xs text-ink ${LEAN[f.side]}`}>{f.side === 'off' ? game[attack].code : f.side === 'def' ? game[defense].code : 'Even'}</b>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
      {mobile && current && <CardSheet title={current.o.name + ' vs ' + current.d.name} onClose={() => setMobile(false)}>
        <FacePanel f={current} game={game} attack={attack} defense={defense} metrics={metrics} />
      </CardSheet>}
    </div>
  )
}

function FacePanel({ f, game, attack, defense, metrics }) {
  const league = useLeague()
  const verdict = f.gap == null ? 'Comparison unavailable' : f.side === 'even' ? 'Even' : `${f.side === 'off' ? game[attack].code : game[defense].code} ${f.byRating ? 'on ratings' : 'on the numbers'}`
  const proj = f.o.projection ?? {}
  const main = { WR: ['targets', 'receptions', 'receiving_yards'], TE: ['targets', 'receptions', 'receiving_yards'], RB: ['carries', 'rushing_yards', 'receptions'], QB: ['passing_yards', 'passing_tds', 'passing_interceptions'] }[f.o.pos] ?? []
  return (
    <section className="panel space-y-2 p-3">
      <h3 className="display text-xl font-bold uppercase">{f.a.slot} vs {f.b.slot}</h3>
      <b className={`inline-block rounded-full px-3 py-0.5 text-sm text-ink ${LEAN[f.side]}`}>{verdict}{f.gap != null && ` (${signed(f.gap)})`}</b>
      <div className="flex justify-center gap-2">
        <BoxCard player={f.o} team={game[attack]} size="md" metrics={metrics} />
        <BoxCard player={f.d} team={game[defense]} size="md" metrics={metrics} />
      </div>
      {f.o.id && f.d.id && <Link className="text-sm text-volt underline" href={dataHref('/' + league + '/compare/', { a: f.o.id, b: f.d.id })}>Compare both players</Link>}
      <table className="w-full text-sm tabular-nums">
        <thead><tr className="text-xs text-mute"><th scope="col" className="text-left">Season, a game</th><th scope="col" className="text-right">{f.o.name.split(' ').at(-1)}</th><th scope="col" className="text-right">{f.d.name.split(' ').at(-1)}</th></tr></thead>
        <tbody>
          {f.rows.map(([label, a, b]) => (
            <tr key={label} className="border-t border-line"><th scope="row" className="py-1 text-left font-normal">{label}</th><td className="text-right">{typeof a === 'string' ? a : fmt(a)}</td><td className="text-right">{typeof b === 'string' ? b : fmt(b)}</td></tr>
          ))}
        </tbody>
      </table>
      {main.length > 0 && <p className="text-sm">This week: {main.map((k) => `${fmt(proj[k])} ${k.replaceAll('_', ' ').replace('receiving ', 'rec ').replace('rushing ', 'rush ').replace('passing ', 'pass ')}`).join(', ')}.</p>}
    </section>
  )
}
