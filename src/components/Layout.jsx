'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import theme from '@/themes/broadcast'
import { Button } from '@/components/ui/button'
import { findSport, SPORTS } from '@/lib/sports'
import { dataHref, selectedWeek, useData } from '@/lib/data'

// When the data last changed, in the reader's own time
function Updated() {
  const made = useData('football/nfl/week.json').data?.made
  if (!made) return null
  const when = new Date(made).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
  return <p className="mb-3 text-right text-xs text-mute">Last updated <time dateTime={made}>{when}</time></p>
}

// which link a page sits under: its own, or Learn for a metric and Games for a game
function current(path, href, page) {
  if (path === href) return 'page'
  if (page === '/learn' && path?.startsWith(`${href}/`)) return 'location'
  if (page === '/games' && (path === href.replace('/games', '') || path === href.replace('/games', '/game') || path?.startsWith(`${href.replace('/games', '')}/game/`))) return 'location'
  if (page === '/teams' && path?.startsWith(`${href.replace(/s$/, '')}/`)) return 'location'
  if (page === '/players' && path?.startsWith(`${href.replace(/s$/, '')}/`)) return 'location'
  if (page === '/record' && path === href.replace('/record', '/results')) return 'page'
  return undefined
}

function Tab({ sport, page, label, path, selection, className = '' }) {
  const href = `/${sport.path}${page}`
  return (
    <Button asChild variant="ghost" size="sm" className={`display px-2 uppercase aria-[current]:bg-primary aria-[current]:text-primary-foreground ${className}`}>
      <Link href={selection ? dataHref(href, selection) : href} aria-current={current(path, href, page)}>{label}</Link>
    </Button>
  )
}

// phones: the first four links stay at the bottom of the screen, the rest under More
function Bottom({ sport, path, selection }) {
  const [four, rest] = [sport.links.slice(0, 4), [...sport.links.slice(4), ...(sport.more ?? [])]]
  return (
    <nav aria-label={`${sport.name} on a phone`} className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-ink/95 px-1 py-1 md:hidden">
      {four.map(([page, label]) => <Tab key={page} sport={sport} page={page} label={label} path={path} selection={selection} className="h-11 justify-center" />)}
      <details className="relative">
        <summary className="display flex h-11 cursor-pointer list-none items-center justify-center text-sm uppercase">More</summary>
        <div className="absolute right-0 bottom-12 flex w-44 flex-col rounded-lg border border-line bg-panel p-1">
          {rest.map(([page, label]) => <Tab key={page} sport={sport} page={page} label={label} path={path} selection={selection} className="justify-start" />)}
        </div>
      </details>
    </nav>
  )
}

function WeekPicker({ league }) {
  const index = useData(league.path + '/index.json').data
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  if (!ready || !index?.weeks?.length) return null
  const week = selectedWeek() ?? index
  return (
    <label className="text-xs text-mute">
      <span className="sr-only">Football week</span>
      <select className="rounded border border-line bg-panel px-2 py-1" value={week.season + ':' + week.week} onChange={(event) => {
        const [season, weekNo] = event.target.value.split(':')
        const url = new URL(window.location.href)
        url.searchParams.set('season', season)
        url.searchParams.set('week', weekNo)
        window.location.assign(url.href)
      }}>
        {index.weeks.map((w) => <option key={w.season + ':' + w.week} value={w.season + ':' + w.week}>{league.name} · {w.season} Week {w.week}</option>)}
      </select>
    </label>
  )
}

export default function Layout({ children }) {
  // an exported site ends each address with a slash
  const path = usePathname()?.replace(/(.)\/$/, '$1')
  const league = findSport(path?.split('/').slice(1, 3).join('/')) ?? SPORTS[0]
  const { Logo } = theme
  const [selection, setSelection] = useState(null)
  useEffect(() => setSelection(selectedWeek()), [path])
  return (
    <>
      <header className="z-10 border-b md:sticky md:top-0 border-line bg-ink/95 px-4 py-2">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1">
          <Link href={selection ? dataHref('/' + SPORTS[0].path + '/edge', selection) : '/' + SPORTS[0].path + '/edge'} className="mr-auto flex items-center gap-2 py-1 text-lg leading-none sm:text-xl">
            <Logo />
          </Link>
          {SPORTS.map((sport) => (
            <nav key={sport.path} aria-label={sport.name} className="flex flex-wrap items-center gap-1">
              <span className="display mr-1 rounded-sm border border-line px-1.5 py-0.5 text-xs font-bold text-mute">{sport.name}</span>
              {sport.links.map(([page, label]) => <Tab key={page} sport={sport} page={page} label={label} path={path} selection={selection} className="hidden md:inline-flex" />)}
              <WeekPicker league={sport} />
              <form action={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/${sport.path}/players/`} className="hidden lg:block">
                {selection && Object.entries(selection).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
                <input type="search" name="q" aria-label="Search players or teams" placeholder="Search players or teams" className="w-44 rounded border border-line bg-panel px-2 py-1 text-sm" />
              </form>
            </nav>
          ))}
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pt-6 pb-20 md:pb-6">
        <Updated />
        {children}
      </main>
      {SPORTS.map((sport) => <Bottom key={sport.path} sport={sport} path={path} selection={selection} />)}
      <footer className="border-t border-line pb-16 md:pb-0">
        <p className="mx-auto max-w-5xl px-4 py-4 text-sm text-mute">
          This is an educational hobby project. All data, names and trademarks belong to their respective owners. We aren't
          affiliated with or endorsed by any of them.{' '}
          <Link href={`/${league.path}/sources`} className="font-semibold text-chalk underline">Sources</Link>
        </p>
      </footer>
    </>
  )
}
