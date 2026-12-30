'use client'

import Link from 'next/link'
import { useRouteParams } from '@/lib/route-params'
import DetailLink from '@/components/DetailLink'
import Loaded from '@/components/Loaded'
import { useData } from '@/lib/data'
import { useLeague } from '@/lib/league'
import { lessonsFor } from '@/lib/metric-lessons'
import { sourceFor, sourceId } from '@/lib/metric-sources'

function SourceLink({ league, source }) {
  if (!source) return 'Source information is not available.'
  return (
    <Link href={`/${league}/sources#${sourceId(source)}`} className="underline">
      {sourceFor(source)?.name ?? source}
    </Link>
  )
}

export default function Learn() {
  const league = useLeague()
  const metrics = useData(`${league}/metrics.json`)
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold sm:text-4xl">Learn the metrics</h1>
      <p className="max-w-prose text-mute">Explore where each metric comes from and how to calculate it.</p>
      <Loaded of={[metrics]}>
        {(data) => {
          const lessons = [...lessonsFor(league, data).values()]
          return lessons.length ? (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {lessons.map((metric) => (
                <li key={metric.key}>
                  <DetailLink href={`/${league}/learn/${encodeURIComponent(metric.key)}`} className="panel block h-full p-4 hover:border-volt">
                    <span className="block wrap-break-word font-semibold">{metric.name}</span>
                    <span className="mt-1 block text-sm text-mute">{sourceFor(metric.source)?.name ?? metric.source}</span>
                  </DetailLink>
                </li>
              ))}
            </ul>
          ) : <p>No metrics are available.</p>
        }}
      </Loaded>
    </div>
  )
}

function codeLink(url) {
  if (typeof url !== 'string') return null
  if (url.startsWith('/') && !/^\/[\\/]/.test(url)) return (process.env.NEXT_PUBLIC_BASE_PATH ?? '') + url
  if (/^https?:\/\//i.test(url)) return url
  return null
}

export function MetricLesson() {
  const league = useLeague()
  // Next hands the address over still encoded
  const key = decodeURIComponent(useRouteParams().metric)
  const metrics = useData(`${league}/metrics.json`)
  return (
    <article className="mx-auto min-w-0 max-w-3xl space-y-6">
      <Link href={`/${league}/learn`} className="text-sm font-semibold underline">All metrics</Link>
      <Loaded of={[metrics]}>
        {(data) => {
          const metric = lessonsFor(league, data).get(key)
          if (!metric) return <h1 className="text-3xl font-bold">Metric not found</h1>
          const url = codeLink(metric.code_url)
          return (
            <>
              <div>
                <h1 className="wrap-break-word text-3xl font-bold sm:text-4xl">{metric.name}</h1>
                <p className="mt-3 leading-relaxed">{metric.meaning ?? 'A definition is not available.'}</p>
              </div>
              <section className="panel space-y-3 p-4 sm:p-5">
                <h2 className="text-xl font-bold">Data and method</h2>
                <p><SourceLink league={league} source={metric.source} /></p>
                {metric.python && metric.source !== 'nflverse' && (
                  <p>Python sample input <SourceLink league={league} source="nflverse" /></p>
                )}
                <p className="leading-relaxed">{metric.method ?? 'A calculation method is not available.'}</p>
              </section>
              <section className="panel min-w-0 space-y-3 p-4 sm:p-5">
                <h2 className="text-xl font-bold">Code and worked example</h2>
                {url && <p><a href={url} className="underline">View calculation code</a></p>}
                {metric.python && (
                  <>
                    {metric.method !== metric.starterMethod && <p>This example uses the starter method.</p>}
                    <p>{metric.example}</p>
                    <p>Example result <strong>{metric.value ?? 'Not available'}</strong></p>
                    <p className="text-sm text-mute">
                      {metric.value == null ? 'This sample has not been run.' : 'This sample was run with locally cached nflverse files.'}
                      {' '}Use Python with pandas and a Parquet engine. Set <code>NFLVERSE_DIR</code> to use local files,
                      or run without it to read from nflverse releases.
                    </p>
                    <pre tabIndex={0} aria-label="Python example" className="overflow-x-auto rounded-md border border-line bg-ink p-3 text-sm leading-relaxed"><code>{metric.python}</code></pre>
                  </>
                )}
                {!metric.python && (
                  <p>{url ? 'The linked code has not been run for this page. An example result is not available.' : 'Code and an example result are not available.'}</p>
                )}
              </section>
              <section className="panel space-y-3 p-4 sm:p-5">
                <h2 className="text-xl font-bold">Predictive performance</h2>
                {metric.backtest?.length ? (
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {metric.backtest.map(({ label, value }) => (
                      <div key={label}>
                        <dt className="text-sm text-mute">{label}</dt>
                        <dd className="font-semibold">{value ?? 'Not available'}</dd>
                      </div>
                    ))}
                  </dl>
                ) : <p>Backtest results for this metric are not available.</p>}
              </section>
            </>
          )
        }}
      </Loaded>
    </article>
  )
}
