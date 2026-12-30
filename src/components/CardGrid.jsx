'use client'

import DetailLink from '@/components/DetailLink'
import { POSITIONS } from './PlayerCard'
import { lift } from '../lib/colors'
import { num } from '../lib/format'
import { tier } from '../lib/tier'
import { useLeague } from '@/lib/league'

export const OFFENSE = [['QB', 'RB', 'WR', 'TE'], ['OL']]
export const DEFENSE = [['ED', 'DI'], ['LB'], ['CB', 'S']]
export const SPECIAL = [['K']]

export const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th')

// Player cards laid out like a lineup. `lines(player)` gives the few numbers printed on a card.
export default function CardGrid({ team, players, rows, units, lines }) {
  return rows.map((positions) => (
    <div key={positions.join()} className="mb-4 flex flex-wrap gap-x-6 gap-y-4">
      {positions.map((pos) => {
        const group = players.filter((p) => p.pos === pos).sort((a, b) => (b.snap ?? 0) - (a.snap ?? 0))
        if (!group.length) return null
        return (
          <section key={pos} className="min-w-0">
            <h4 className="display mb-1 text-sm font-bold uppercase tracking-widest text-mute">
              {POSITIONS[pos]}
              {units?.[pos] != null && <span className="text-volt"> · {nth(units[pos])} of 32</span>}
            </h4>
            <ul className="flex flex-wrap gap-2">
              {group.map((p) => <MiniCard key={p.id ?? p.name} team={team} player={p} lines={lines?.(p) ?? []} />)}
            </ul>
          </section>
        )
      })}
    </div>
  ))
}

// card-width versions of the metric names
const SHORT = { Attempts: 'Att', Completions: 'Comp', Passing: 'Pass', Rushing: 'Rush', Receiving: 'Rec', yards: 'yds', touchdowns: 'TD', Interceptions: 'Int', defended: 'def', 'for loss': 'TFL' }
const short = (name) => Object.entries(SHORT).reduce((out, [long, brief]) => out.replace(long, brief), name)

function MiniCard({ team, player: p, lines }) {
  const league = useLeague()
  return (
    <li className="w-28">
      <DetailLink
        href={`/${league}/team/${team.code}/player/${encodeURIComponent(p.id ?? p.name)}`}
        className={`card-frame ${tier(p.rating).className} team-wash flex h-full flex-col overflow-hidden rounded-lg border-2 border-(--tier) motion-safe:transition-transform motion-safe:hover:-translate-y-1`}
        style={{ '--team': team.color ?? '#27344f' }}
      >
        <span className="flex items-start justify-between p-2">
          <b className="display text-4xl leading-none">{p.rating == null ? '–' : Math.round(p.rating)}</b>
          <small className="display rounded px-1 font-bold" style={{ background: lift(team.color) }}>
            <span className="rounded bg-ink/80 px-1">{p.pos}</span>
          </small>
        </span>
        <span className="min-h-10 px-2 text-sm font-semibold leading-tight wrap-break-word">{p.name}</span>
        {p.status && <span className="mx-2 mt-1 rounded bg-red-700 px-1 text-xs font-bold text-ink">{p.status}</span>}
        <span className="mt-auto block bg-ink/70 px-2 py-1 text-xs">
          {lines.map(([label, value]) => (
            <span key={label} className="flex justify-between gap-1">
              <span className="truncate text-mute">{short(label)}</span>
              <b>{num(value)}</b>
            </span>
          ))}
        </span>
      </DetailLink>
    </li>
  )
}
