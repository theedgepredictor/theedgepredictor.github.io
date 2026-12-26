import { useLeague } from '@/lib/league'
import { useData } from '../lib/data'
import { made, pct } from '../lib/format'
import { OUTCOMES, chance, likeliestSeed } from '../lib/season'
import Loaded from './Loaded'

// One team's season chances, from the same file as the season page
export default function SeasonChances({ code }) {
  const league = useLeague()
  const season = useData(`${league}/season.json`)
  return (
    <Loaded of={[season]}>
      {(file) => {
        const team = file.teams.find((t) => t.code === code)
        if (!team) return <p>No season chances for {code}.</p>
        const seed = likeliestSeed(team)
        const live = file.games.some((g) => g.under_way && (g.home === code || g.away === code))
        return (
          <section className="panel p-4">
            <h2 className="mb-2 text-2xl font-bold">Season chances</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
              {OUTCOMES.map(([key, label]) => (
                <div key={key} className="contents">
                  <dt>{label}</dt>
                  <dd className="tabular-nums">{chance(team.chances[key], team.status[key])}</dd>
                </div>
              ))}
              {seed && (
                <>
                  <dt>Likeliest seed</dt>
                  <dd>
                    {seed.seed} ({pct(seed.p)})
                  </dd>
                </>
              )}
            </dl>
            {live && <p className="text-sm">A game is being played: these chances still use its pregame number.</p>}
            <p className="text-sm text-mute">{made(file.made)}</p>
          </section>
        )
      }}
    </Loaded>
  )
}
