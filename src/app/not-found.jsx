'use client'

import { useEffect, useState } from 'react'
import { detailRoute } from '@/lib/detail-path'
import { DetailParams } from '@/lib/route-params'
import { MetricLesson } from '@/views/Learn'
import Matchup from '@/views/Matchup'
import Team from '@/views/Team'

const views = { game: Matchup, learn: MetricLesson, team: Team }

export default function NotFound() {
  const [route, setRoute] = useState(undefined)
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_STATIC_EXPORT) {
      setRoute(detailRoute(window.location.pathname, process.env.NEXT_PUBLIC_BASE_PATH))
    }
  }, [])

  if (!process.env.NEXT_PUBLIC_STATIC_EXPORT || route === null) return <p>Page not found.</p>
  if (!route) return null

  const View = views[route.page]
  return <DetailParams.Provider value={route.params}><View /></DetailParams.Provider>
}