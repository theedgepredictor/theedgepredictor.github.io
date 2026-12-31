import { gameLines } from '../../lib/lines'

// Our spread, total and win chance beside Vegas, one tile each
export default function VsVegas({ game, rows }) {
  const lines = gameLines(game, rows)
  if (!lines.length) return <p className="text-sm text-mute">No Vegas line for this game yet.</p>
  return (
    <dl className="grid grid-cols-3 gap-2">
      {lines.map((l) => (
        <div key={l.stat} className="panel p-2 sm:p-3">
          <dt className="text-[0.65rem] tracking-wider text-mute uppercase sm:text-xs">{l.label}</dt>
          <dd className="display text-lg leading-tight font-bold sm:text-2xl"><span className="sr-only">Ours </span>{l.ours}</dd>
          <dd className="text-xs text-mute">Vegas {l.line}</dd>
        </div>
      ))}
    </dl>
  )
}
