'use client'

import { useLeague } from '@/lib/league'
import Link from 'next/link'
import { lift } from '../lib/colors'
import { useData } from '../lib/data'
import { findSport } from '@/lib/sports'

export default function Teams() {
  const divisions = findSport(useLeague())?.divisions ?? {}
  return (
    <>
      <h1 className="mb-4 text-4xl font-bold">Teams</h1>
      <div className="grid gap-8 md:grid-cols-2">
        {Object.entries(divisions).map(([conference, groups]) => (
          <section key={conference}>
            <h2 className="mb-3 text-2xl font-bold">{conference}</h2>
            {Object.entries(groups).map(([division, codes]) => (
              <div key={division} className="mb-4">
                <h3 className="mb-1 text-sm text-mute">{conference} {division}</h3>
                <ul className="grid grid-cols-2 gap-2">
                  {codes.split(' ').map((code) => <Tile key={code} code={code} />)}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  )
}

// the code stands in until the team file loads
function Tile({ code }) {
  const league = useLeague()
  const { data } = useData(`${league}/teams/${code}.json`)
  return (
    <li>
      <Link
        href={`/${league}/team/${code}`}
        className="team-wash flex h-full min-h-16 items-center gap-3 rounded-lg border border-l-4 border-line px-3 py-2 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5"
        style={{ '--team': data?.color ?? '#27344f', borderLeftColor: lift(data?.color) }}
      >
        <span aria-hidden="true" className="display w-10 shrink-0 text-xl font-bold">{code}</span>
        <span className="text-sm font-semibold leading-tight">{data?.name ?? code}</span>
      </Link>
    </li>
  )
}
