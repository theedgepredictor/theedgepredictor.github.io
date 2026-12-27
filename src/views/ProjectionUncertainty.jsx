import { metricName, pct } from '../lib/format'

const LEVELS = ['steady', 'typical', 'volatile']
const hasProbability = (value) => Number.isFinite(value) && value >= 0 && value <= 1

function uncertainty(subject) {
  const ranges = Object.entries(subject.range ?? {}).filter(([, bounds]) =>
    Array.isArray(bounds) && bounds.length === 2 && bounds.every(Number.isFinite) && bounds[0] <= bounds[1],
  )
  const any = Object.entries(subject.any ?? {}).filter(([, chance]) => hasProbability(chance))
  const { level, boom, bust } = subject.swing ?? {}
  const swing = {
    level: LEVELS.includes(level) ? level : null,
    boom: hasProbability(boom) ? boom : null,
    bust: hasProbability(bust) ? bust : null,
  }
  return { ranges, any, swing, visible: ranges.length > 0 || any.length > 0 || Object.values(swing).some((value) => value != null) }
}

function domains(subjects) {
  const result = new Map()
  for (const { ranges } of subjects) {
    for (const [key, [low, high]] of ranges) {
      const [min, max] = result.get(key) ?? [0, 0]
      result.set(key, [Math.min(min, low), Math.max(max, high)])
    }
  }
  return result
}

function Range({ label, bounds, domain }) {
  const [low, high] = bounds
  const [min, max] = domain
  const position = (value) => min === max ? 50 : (100 * (value - min)) / (max - min)
  return (
    <div>
      <dt className="font-semibold">{label}</dt>
      <dd className="tabular-nums">
        <div className="my-1.5 rounded-sm bg-line">
          <div className="relative mx-1 h-2" aria-hidden="true">
            <span
              className="absolute h-full min-w-1 rounded-sm bg-volt"
              style={{ left: `min(${position(low)}%, calc(100% - 4px))`, width: `${position(high) - position(low)}%` }}
            />
          </div>
        </div>
        <span className="flex flex-wrap justify-between gap-x-2 text-xs text-mute">
          <span>Low <b className="text-chalk">{low}</b></span>
          <span>High <b className="text-chalk">{high}</b></span>
        </span>
      </dd>
    </div>
  )
}

function ProjectionCard({ entry, scale, metrics, heading }) {
  const { name, pos, ranges, any, swing } = entry
  const Heading = heading
  return (
    <div className="panel min-w-0 space-y-3 p-4 text-sm">
      <Heading className="wrap-anywhere font-bold">{name}{pos && <span className="ml-2 text-xs text-mute">{pos}</span>}</Heading>
      {swing.level && <p className="text-xs font-bold uppercase text-volt">{swing.level}</p>}
      <dl className="space-y-2">
        {ranges.map(([stat, bounds]) => (
          <Range key={stat} label={metricName(stat, metrics)} bounds={bounds} domain={scale.get(stat)} />
        ))}
        {any.map(([stat, chance]) => (
          <div key={stat} className="flex flex-wrap justify-between gap-x-2 border-t border-line pt-2">
            <dt>{metricName(stat, metrics)} <span className="text-mute">chance of at least one</span></dt>
            <dd className="font-semibold tabular-nums">{pct(chance)}</dd>
          </div>
        ))}
        {swing.boom != null && <div className="flex justify-between gap-2"><dt>Boom chance</dt><dd className="font-semibold">{pct(swing.boom)}</dd></div>}
        {swing.bust != null && <div className="flex justify-between gap-2"><dt>Bust chance</dt><dd className="font-semibold">{pct(swing.bust)}</dd></div>}
      </dl>
    </div>
  )
}

export default function ProjectionUncertainty({ game, metrics }) {
  const teams = [game.away, game.home]
  const gameEntry = { name: 'Game', ...uncertainty(game) }
  const teamEntries = teams.map((team) => ({ name: team.nick, ...uncertainty(team) })).filter((entry) => entry.visible)
  const players = teams.map((team) => Object.values(team.players ?? {}).flat().map((player) => ({
    id: player.id ?? player.name, name: player.name, pos: player.pos, ...uncertainty(player),
  })).filter((entry) => entry.visible))
  if (!gameEntry.visible && !teamEntries.length && !players.some((entries) => entries.length)) return null

  const teamScale = domains(teamEntries)
  const playerScale = domains(players.flat())
  return (
    <section className="mt-8 space-y-3">
      <h2 className="text-2xl font-bold">Projection uncertainty</h2>
      <div className="grid items-start gap-3 md:grid-cols-2 lg:grid-cols-3">
        {gameEntry.visible && <ProjectionCard entry={gameEntry} scale={domains([gameEntry])} metrics={metrics} heading="h3" />}
        {teamEntries.map((entry) => <ProjectionCard key={entry.name} entry={entry} scale={teamScale} metrics={metrics} heading="h3" />)}
      </div>
      {teams.map((team, i) => players[i].length > 0 && (
        <details key={team.code} className="border-t border-line">
          <summary className="cursor-pointer py-3"><h3 className="inline font-bold">{team.nick} players</h3></summary>
          <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {players[i].map((entry) => <ProjectionCard key={entry.id} entry={entry} scale={playerScale} metrics={metrics} heading="h4" />)}
          </div>
        </details>
      ))}
    </section>
  )
}

