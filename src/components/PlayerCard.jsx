import { NA, num, pct } from '../lib/format'
import { tier } from '../lib/tier'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'

export const POSITIONS = {
  QB: 'Quarterback', RB: 'Running back', WR: 'Receiver', TE: 'Tight end', OL: 'Offensive line',
  ED: 'Edge rush', DI: 'Interior line', LB: 'Linebacker', CB: 'Cornerback', S: 'Safety', K: 'Kicker',
}
const TONE = {
  up: { arrow: '▲ ', label: 'better: ', className: 'font-semibold text-green-700' },
  down: { arrow: '▼ ', label: 'worse: ', className: 'font-semibold text-red-700' },
}

// Last three against the season: more than 10% either way, and only when there is enough to judge
function trend(metric, season, last, games) {
  if (season == null || last == null || games < 5 || season < (/yards/.test(metric.key) ? 10 : 1)) return
  const change = (metric.better === 'lower' ? -1 : 1) * (last - season)
  // the small extra stops rounding error from colouring an exact 10%
  if (Math.abs(change) > season * 0.1 + 1e-9) return TONE[change > 0 ? 'up' : 'down']
}

function average(last3, key) {
  const values = last3.map((g) => g.stats[key]).filter((v) => v != null)
  return values.length ? values.reduce((a, v) => a + v, 0) / values.length : null
}

function pathText(path) {
  if (!path || path.length < 2 || path[0] == null || path.at(-1) == null) return ''
  const change = path.at(-1) - path[0]
  const word = Math.abs(change) < 0.05 ? 'Steady' : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change).toFixed(1)}`
  return (
    <>
      {word !== 'Steady' && <span aria-hidden="true" className={change > 0 ? 'text-green-700' : 'text-red-700'}>{change > 0 ? '▲ ' : '▼ '}</span>}
      {word} over the last {path.length} ratings
    </>
  )
}

export default function PlayerCard({ player: p, metrics, color }) {
  const mine = metrics.filter((m) => m.positions.includes(p.pos))
  const rows = mine
    .map((m) => ({ m, season: p.season.averages[m.key], last: average(p.last3, m.key), projected: p.projection[m.key] }))
    .filter((r) => r.season != null || r.last != null || r.projected != null || (r.m.kind === 'projected' && p.pos !== 'OL'))
  const form = mine.filter((m) => p.form[m.key] != null)
  const rank = tier(p.rating)
  return (
    <Card className={`card-frame gap-0 overflow-hidden py-0 ${rank.className}`}>
      <header className="team-wash p-4" style={{ '--team': color ?? '#27344f' }}>
        <div className="flex items-start gap-4">
          <div className="rating-chip w-24 shrink-0 pt-2 pb-6 text-center">
            <p aria-label="Our rating" className="display text-6xl font-bold leading-none">{p.rating == null ? '–' : Math.round(p.rating)}</p>
            <p className="display text-xs font-bold uppercase tracking-widest">Ours</p>
          </div>
          <div className="min-w-0">
            <p className="display mb-1 flex gap-2 text-sm font-bold uppercase tracking-widest">
              <Badge variant="outline" className="border-(--tier) text-(--tier)">{rank.name}</Badge>
              <Badge variant="secondary">{p.pos}</Badge>
            </p>
            <h3 className="text-3xl font-bold leading-none wrap-break-word">{p.name}</h3>
            <p className="mt-1 text-sm">{[POSITIONS[p.pos] ?? p.pos, p.status, p.starter === 'predicted' && 'predicted starter'].filter(Boolean).join(', ')}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <p className="rounded border border-line bg-ink/60 px-3 py-2">
            {p.madden ? <>Madden: <b className="display text-2xl">{p.madden.rating}</b>{p.madden.estimated ? ' (estimated)' : ''}</> : `Madden: ${NA}`}
            <span className="block text-xs text-mute">launch rating</span>
          </p>
          <p className="rounded border border-line bg-ink/60 px-3 py-2">{p.snap == null ? `Snaps: ${NA}` : `${pct(p.snap)} of snaps`}</p>
        </div>
        <p className="mt-2 text-sm">{pathText(p.path)}</p>
      </header>
      {rows.length > 0 && (
        <table className="w-full text-right text-sm">
          <thead>
            <tr className="border-b border-line text-mute">
              <th className="p-2 text-left">Per game</th>
              <th className="p-2">Season</th>
              <th className="p-2">Last three</th>
              <th className="bg-volt/10 p-2 text-volt!">Projected</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ m, season, last, projected }) => {
              const tone = trend(m, season, last, p.season.games)
              return (
                <tr key={m.key} className="border-b border-line">
                  <th scope="row" className="p-2 text-left font-normal">
                    {m.name}
                    {m.kind !== 'projected' && <small className="text-mute"> ({m.kind})</small>}
                  </th>
                  <td className="p-2">{num(season)}</td>
                  <td className={`p-2 ${tone?.className ?? ''}`.trim()}>
                    {tone && <><span aria-hidden="true">{tone.arrow}</span><span className="sr-only">{tone.label}</span></>}
                    {num(last)}
                  </td>
                  <td className="bg-volt/10 p-2 font-bold">{m.kind === 'projected' ? num(projected) : '–'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {form.length > 0 && (
        <section className="border-t border-line p-4">
          <h4 className="font-bold">Lately, not a forecast</h4>
          {form.map((m) => (
            <p key={m.key} className="flex justify-between gap-4 text-sm">
              <span>{m.name} <small className="text-mute">({m.kind})</small></span>
              <b>{num(p.form[m.key])} {m.unit}</b>
            </p>
          ))}
        </section>
      )}
      {p.madden && (
        <section className="border-t border-line p-4">
          <h4 className="font-bold">Madden skills</h4>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {Object.entries(p.madden.skills).map(([name, value]) => (
              <div key={name} className="grid grid-cols-[1fr_auto] content-end gap-x-2">
                <dt>{name}</dt>
                <dd className="display text-base font-bold">{value}</dd>
                <Progress aria-hidden="true" value={value} className="col-span-2 h-1.5 bg-line *:data-[slot=progress-indicator]:bg-(--tier)" />
              </div>
            ))}
          </dl>
        </section>
      )}
    </Card>
  )
}
