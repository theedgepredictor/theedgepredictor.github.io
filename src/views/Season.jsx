'use client'

import { useLeague } from '@/lib/league'
import Link from 'next/link'
import Loaded from '../components/Loaded'
import { useData } from '../lib/data'
import { made } from '../lib/format'
import { OUTCOMES, chance, likeliestSeed } from '../lib/season'

export default function Season() {
  const league = useLeague()
  const season = useData(`${league}/season.json`)
  return <Loaded of={[season]}>{(file) => <SeasonView file={file} />}</Loaded>
}

function SeasonView({ file }) {
  const live = file.games.filter((g) => g.under_way)
  const winner = file.teams.find((t) => t.status.super_bowl === 'clinched')
  const favorite = file.teams.find((t) => t.code === file.champion)
  const p = favorite?.chances.super_bowl
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">{file.season} season</h1>
      <p className="text-sm text-mute">
        {made(file.made)}. The season was played {file.runs.toLocaleString('en-US')} times with winner model {file.model}.
      </p>
      <p data-testid="champion" className="panel p-4 text-lg">
        {winner ? (
          <>
            <TeamName code={winner.code} /> won the Super Bowl.
          </>
        ) : p == null ? (
          'Super Bowl chances are not available.'
        ) : (
          <>
            <TeamName code={favorite.code} /> is the most likely champion, winning the Super Bowl in {chance(p)} of runs; another team wins it in{' '}
            {chance(1 - p)}.
          </>
        )}
      </p>
      <Backtest test={file.backtest} />
      {live.length > 0 && (
        <p className="panel border-l-4! border-l-volt! p-3 text-sm">
          Being played now: {live.map((g) => `${g.away} at ${g.home}`).join(', ')}. Chances still use the pregame number until the final.
        </p>
      )}
      {['AFC', 'NFC'].map((conference) => (
        <Conference key={conference} name={conference} teams={file.teams.filter((t) => t.conference === conference)} />
      ))}
    </div>
  )
}

function Backtest({ test }) {
  let text = 'This file has no test against past seasons.'
  if (test?.seasons.length) {
    const lost = [
      ['beats_elo', 'Elo ratings alone'],
      ['beats_equal', 'equal chances'],
    ].flatMap(([key, name]) => {
      const weeks = test.weeks.filter((w) => !w[key]).map((w) => w.week)
      return weeks.length ? [`it did not beat ${name} from week ${weeks.join(' or ')}`] : []
    })
    const { seasons } = test
    const consecutive = seasons.every((year, i) => i === 0 || year === seasons[i - 1] + 1)
    const years = consecutive && seasons.length > 1 ? `${seasons[0]}–${seasons.at(-1)}` : seasons.join(', ')
    text = lost.length
      ? `Tested on playoff places in ${years}: ${lost.join(', and ')}.`
      : `Tested on ${years}, it judged playoff places better than Elo ratings alone and equal chances.`
  }
  return (
    <p data-testid="backtest" className="text-sm">
      {text}
    </p>
  )
}

function Conference({ name, teams }) {
  const league = useLeague()
  return (
    <section className="panel p-3 sm:p-4">
      <h2 className="mb-2 text-2xl font-bold">{name}</h2>
      <table className="w-full text-right text-sm tabular-nums">
        <thead>
          <tr className="border-b text-xs sm:text-sm">
            <th className="text-left">Team</th>
            {OUTCOMES.map(([key, label, short]) => (
              <th key={key} className="px-1">
                <span className="sm:hidden">{short}</span>
                <span className="hidden sm:inline">{label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {teams.map((t) => {
            const seed = likeliestSeed(t)
            return (
              <tr key={t.code} className="border-b border-line">
                <th scope="row" className="py-1 text-left font-normal">
                  <Link href={`/${league}/team/${t.code}`} className="font-medium underline">
                    <TeamName code={t.code} short />
                  </Link>
                  <span className="block text-xs text-mute">
                    {t.wins}-{t.losses}
                    {t.ties > 0 && `-${t.ties}`}
                  </span>
                  {seed && <span className="block text-xs text-mute">likeliest seed {seed.seed}</span>}
                </th>
                {OUTCOMES.map(([key]) => (
                  <td key={key} className="px-1">
                    {chance(t.chances[key], t.status[key])}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

// The code stands in until the team file loads, and on a narrow screen in the tables
function TeamName({ code, short }) {
  const league = useLeague()
  const { data } = useData(`${league}/teams/${code}.json`)
  return (
    <>
      <span aria-hidden="true" className="mr-1.5 inline-block size-2.5 rounded-full ring-1 ring-chalk/50" style={{ backgroundColor: data?.color }} />
      {short && <span className="sm:hidden">{code}</span>}
      <span className={short ? 'hidden sm:inline' : undefined}>{data?.name ?? code}</span>
    </>
  )
}
