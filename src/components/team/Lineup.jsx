'use client'

import { useState } from 'react'
import BoxCard, { Shield } from '../cards/BoxCard'
import Toggle from '../Toggle'
import { cardPlayer, fmt } from '../../lib/cards'
import { DEFENSE_LOOKS, OFFENSE_LOOKS, averageRating, defenseSlots, fill, isBack, isLine, offenseSlots, onReport, specialSlots } from '../../lib/lineup'

const idOf = (p) => p.id ?? p.name
const MODES = ['As listed', 'Sit reported players']
const TAG = { Questionable: 'Questionable', Doubtful: 'Doubtful', DNP: 'DNP', LP: 'LP' }
const signed = (v) => (v == null ? '–' : `${v > 0 ? '+' : ''}${fmt(v)}`)

// rows a lineup reads in: receivers out wide, then the line, then the backs (defense: the front, linebackers, secondary)
function rows(filled, offense) {
  if (offense) {
    return [
      ['Receivers', filled.filter((f) => ['X', 'SLOT', 'SLOT2', 'Z'].includes(f.slot))],
      ['Line', filled.filter((f) => isLine(f.slot))],
      ['Backfield', filled.filter((f) => ['QB', 'HB', 'FB'].includes(f.slot))],
    ]
  }
  const backs = filled.filter((f) => isBack(f.slot))
  const lb = filled.filter((f) => /LB|WILL|MIKE|SAM/.test(f.slot) && !isBack(f.slot))
  return [['Secondary', backs], ['Linebackers', lb], ['Front', filled.filter((f) => !backs.includes(f) && !lb.includes(f))]]
}

// The team's lineup in a chosen look, with the injury report played out: sit or play anyone, or drag a backup into a slot
export default function Lineup({ team, metrics }) {
  const [unit, setUnit] = useState('Offense')
  const [look, setLook] = useState({ Offense: '11', Defense: 'base' })
  const [mode, setMode] = useState(MODES[0])
  const [sit, setSit] = useState(new Set())
  const [play, setPlay] = useState(new Set())
  const [over, setOver] = useState({})
  const [holding, setHolding] = useState(null)
  const offense = unit === 'Offense'
  const special = unit === 'Special teams'
  const looks = offense ? OFFENSE_LOOKS : DEFENSE_LOOKS
  const slots = special ? specialSlots(team) : offense ? offenseSlots(team, look.Offense) : defenseSlots(team, look.Defense)
  const roster = [...team.players, ...(team.lineup_players ?? [])]
  const people = new Map(roster.map((p) => [idOf(p), cardPlayer(p)]))
  const find = (id) => people.get(id)
  const report = onReport(team)
  const status = new Map((team.injuries ?? []).map((p) => [p.id, p.status]))
  const chosen = { sit, play, allSit: mode === MODES[1], over }
  const listed = fill(team, slots)
  const now = fill(team, slots, chosen)
  const before = averageRating(listed, find)
  const after = averageRating(now, find)
  const inSlots = new Set(now.map((f) => f.id))
  const bench = roster.filter((p) => !inSlots.has(idOf(p)) && (special ? ['K', 'P', 'LS'] : offense ? ['QB', 'RB', 'WR', 'TE', 'OL'] : ['ED', 'DI', 'LB', 'CB', 'S']).includes(p.pos))
  const changes = now.filter((f, i) => f.id !== listed[i].id)

  const toggle = (id) => {
    const out = !now.some((f) => f.id === id)
    const next = (set, add) => add ? new Set([...set, id]) : new Set([...set].filter((value) => value !== id))
    if (out) { setSit(next(sit, false)); setPlay(next(play, true)) } else { setSit(next(sit, true)); setPlay(next(play, false)) }
  }
  const place = (slot, id) => {
    if (!find(id)) return
    setOver({ ...Object.fromEntries(Object.entries(over).filter(([, assigned]) => assigned !== id)), [slot]: id })
    setSit(new Set([...sit].filter((x) => x !== id)))
    setPlay(new Set([...play, id]))
    setHolding(null)
  }
  const reset = () => { setSit(new Set()); setPlay(new Set()); setOver({}); setMode(MODES[0]); setHolding(null) }
  const byLabel = Object.fromEntries(Object.entries(looks).map(([k, v]) => [v.label, k]))

  const card = (f) => {
    const p = find(f.id)
    if (!p) return <button key={f.slot} type="button" disabled={!holding} onClick={() => place(f.slot, holding)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => place(f.slot, event.dataTransfer.getData('text/plain'))} className="grid h-24 w-30 place-items-center rounded-xl border border-dashed border-line text-xs text-mute">{f.slot}: unfilled</button>
    const tag = status.get(f.id) ?? report.get(f.id)
    return (
      <div
        key={f.slot}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => place(f.slot, e.dataTransfer.getData('text/plain'))}
        className="flex flex-col items-center gap-1"
      >
        <BoxCard player={{ ...p, slot: f.slot }} team={team} size="sm" metrics={metrics} tag={f.sub ? 'IN' : TAG[tag]} active={holding != null} onPick={holding ? () => place(f.slot, holding) : toggle} />
        {f.sub && <span className="text-[0.65rem] text-mute">for {find(f.starter)?.name.split(' ').at(-1) ?? 'the starter'}</span>}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Toggle label="Unit" options={['Offense', 'Defense', 'Special teams']} value={unit} onChange={(v) => { setUnit(v); setHolding(null) }} />
        {!special && <Toggle label="Look" options={Object.values(looks).map((l) => l.label)} value={looks[look[unit]].label} onChange={(v) => setLook({ ...look, [unit]: byLabel[v] })} />}
        <Toggle label="Injury report" options={MODES} value={mode} onChange={setMode} />
      </div>
      <p className="text-sm text-mute">
        {special ? 'Special teams.' : looks[look[unit]].note + '.'} Tap a card to sit that player, or tap a backup and then a slot to put them in. On a computer you can also drag a backup onto a card.
        {' '}A what-if lineup shows changes in average rating. Game projections stay fixed.
        {!team.depth && ' Slots are filled by playing time because no depth chart is available.'}
        {unit === 'Defense' && !team.depth?.front && ' The defensive front is an example alignment.'}
      </p>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_16rem]">
        <div className="space-y-4">
          {(special ? [['Special teams', now]] : rows(now, offense)).map(([title, list]) => list.length > 0 && (
            <section key={title} aria-label={title}>
              <h3 className="display mb-1 text-sm tracking-wider text-mute uppercase">{title}</h3>
              <div className="flex flex-wrap justify-center gap-2 md:gap-3">{list.map(card)}</div>
            </section>
          ))}
        </div>
        <aside className="space-y-3 lg:sticky lg:top-20">
          <section className="panel p-3" aria-live="polite">
            <h3 className="display text-lg font-bold uppercase">What changed</h3>
            <p className="flex items-center justify-between text-sm">
              <span>Average rating</span>
              <span className="flex items-center gap-2"><Shield rating={before} small /> <span aria-hidden="true">→</span> <Shield rating={after} small /></span>
            </p>
            <p className={`text-sm font-bold ${after != null && before != null && after < before ? 'text-red-700' : 'text-mute'}`}>{signed(after != null && before != null ? after - before : null)} on the {unit.toLowerCase()}</p>
            {changes.length === 0 ? <p className="mt-1 text-sm text-mute">Everyone as listed.</p> : (
              <ul className="mt-1 space-y-0.5 text-sm">
                {changes.map((f) => <li key={f.slot}>{f.slot}: {find(f.id)?.name ?? 'nobody'} in for {find(f.starter)?.name ?? 'the starter'}</li>)}
              </ul>
            )}
            {(changes.length > 0 || mode !== MODES[0]) && <button type="button" onClick={reset} className="mt-2 min-h-9 cursor-pointer text-sm text-volt underline">Back to the listed lineup</button>}
          </section>
          <section className="panel p-3">
            <h3 className="display text-lg font-bold uppercase">Backups</h3>
            {bench.length === 0 && <p className="text-sm text-mute">No backups in the data for this unit.</p>}
            <ul className="space-y-1">
              {bench.map((p) => (
                <li key={idOf(p)}>
                  <button
                    type="button"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', idOf(p))}
                    aria-pressed={holding === idOf(p)}
                    onClick={() => setHolding(holding === idOf(p) ? null : idOf(p))}
                    className="flex min-h-10 w-full cursor-grab items-center gap-2 rounded px-2 text-left text-sm aria-pressed:bg-raised aria-pressed:ring-1 aria-pressed:ring-volt"
                  >
                    <Shield rating={p.rating} small /> <span className="flex-1">{p.name}</span> <span className="text-xs text-mute">{p.pos}</span>
                  </button>
                </li>
              ))}
            </ul>
            {holding && <p className="mt-1 text-xs text-volt">Now tap the card whose slot {find(holding)?.name ?? 'this player'} should take.</p>}
          </section>
        </aside>
      </div>
    </div>
  )
}
