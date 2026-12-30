'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import theme from '@/themes/broadcast'
import { Button } from '@/components/ui/button'
import { findSport, SPORTS } from '@/lib/sports'
import { useData, useFeed } from '@/lib/data'

// When the data last changed, in the reader's own time
function Updated() {
  const made = useData('football/nfl/week.json').data?.made
  if (!made) return null
  const when = new Date(made).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
  return <p className="mb-3 text-right text-xs text-mute">Last updated <time dateTime={made}>{when}</time></p>
}

function FeedStatus() {
  const { error, stale, retry } = useFeed()
  if (!error && !stale) return null
  return (
    <p className="mb-3 text-sm text-mute" role="status">
      {stale ? 'Showing the last available NFL data. It may be out of date.' : 'Could not load NFL data.'}{' '}
      <button type="button" className="underline" onClick={retry}>Retry</button>
    </p>
  )
}

export default function Layout({ children }) {
  // an exported site ends each address with a slash
  const path = usePathname()?.replace(/(.)\/$/, '$1')
  const league = findSport(path?.split('/').slice(1, 3).join('/')) ?? SPORTS[0]
  const { Logo } = theme
  return (
    <>
      <header className="z-10 border-b md:sticky md:top-0 border-line bg-ink/95 px-4 py-2">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1">
          <Link href={`/${SPORTS[0].path}/edge`} className="mr-auto flex items-center gap-2 py-1 text-lg leading-none sm:text-xl">
            <Logo />
          </Link>
          {SPORTS.map((sport) => (
            <nav key={sport.path} aria-label={sport.name} className="flex flex-wrap items-center gap-1">
              <span className="display mr-1 rounded-sm border border-line px-1.5 py-0.5 text-xs font-bold text-mute">{sport.name}</span>
              {sport.links.map(([page, label]) => {
                const href = `/${sport.path}${page}`
                const active = path === href || (page === '/learn' && path?.startsWith(`${href}/`))
                return (
                  <Button key={href} asChild variant="ghost" size="sm" className="display px-2 uppercase aria-[current]:bg-primary aria-[current]:text-primary-foreground">
                    <Link href={href} aria-current={active ? (path === href ? 'page' : 'location') : undefined}>{label}</Link>
                  </Button>
                )
              })}
            </nav>
          ))}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <FeedStatus />
        <Updated />
        {children}
      </main>
      <footer className="border-t border-line">
        <p className="mx-auto max-w-5xl px-4 py-4 text-sm text-mute">
          This is an educational hobby project. All data, names and trademarks belong to their respective owners. We aren't
          affiliated with or endorsed by any of them.{' '}
          <Link href={`/${league.path}/sources`} className="font-semibold text-chalk underline">Sources</Link>
        </p>
      </footer>
    </>
  )
}
