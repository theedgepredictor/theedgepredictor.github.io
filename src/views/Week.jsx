'use client'

import { useLeague } from '@/lib/league'
import Link from 'next/link'
import DetailLink from '@/components/DetailLink'
import Loaded from '../components/Loaded'
import Score from '../components/Score'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { lift, paint } from '../lib/colors'
import { useData } from '../lib/data'
import { day, kickoff, line, made } from '../lib/format'
import { findSport } from '@/lib/sports'
import { status } from '../lib/game'

// games under their date, earliest first; a week number is extra, as not every sport has one
function byDate(games) {
  const dates = new Map()
  for (const game of games) {
    const date = game.kickoff?.slice(0, 10) ?? ''
    dates.set(date, [...(dates.get(date) ?? []), game])
  }
  return [...dates].sort(([a], [b]) => a.localeCompare(b))
}

export default function Week() {
  const league = useLeague()
  return (
    <Loaded of={[useData(`${league}/week.json`)]}>
      {(slate) => (
        <>
          <h1 className="text-4xl font-bold">{findSport(league)?.name} games</h1>
          {slate.week != null && <p className="display text-lg font-bold uppercase text-volt">Week {slate.week}</p>}
          {slate.games.length === 0 && <p>No games to show.</p>}
          {byDate(slate.games).map(([date, games]) => (
            <section key={date} className="mt-6">
              <h2 className="mb-3 text-2xl font-bold">{day(date)}</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {games.map((game) => (
                  <GameCard key={game.id} game={game} league={league} />
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </Loaded>
  )
}

function GameCard({ game, league }) {
  return (
    <article>
    <Card className="h-full gap-0 overflow-hidden bg-linear-to-b from-raised to-panel to-30% py-0">
      <p className="display border-b border-line px-4 py-2 text-sm uppercase tracking-wider text-mute">
        <b className="text-volt">{status(game)}</b> · {kickoff(game.kickoff)}
      </p>
      {['away', 'home'].map((at) => {
        const side = game[at]
        return (
          <div key={at} className="flex items-center gap-3 border-b border-line/60 pr-4">
            <span aria-hidden="true" className="display flex w-16 shrink-0 items-center justify-center self-stretch text-lg font-bold" style={{ ...paint(side.color), boxShadow: `inset -4px 0 ${lift(side.color)}` }}>
              {side.code}
            </span>
            <Link href={`/${league}/team/${side.code}`} className="py-4 font-semibold underline">{side.name}</Link>
            <span className="ml-auto flex flex-col items-end py-2 text-right"><Score game={game} at={at} /></span>
          </div>
        )
      })}
      <div className="mt-auto px-4 py-2 text-sm">
        <p className="font-semibold">{line(game)}</p>
        <p className="text-xs text-mute">{made(game.made)}</p>
        <Button asChild variant="outline" size="sm" className="display my-1 text-base uppercase tracking-wider">
          <DetailLink href={`/${league}/game/${game.id}`}>Matchup details</DetailLink>
        </Button>
      </div>
    </Card>
    </article>
  )
}
