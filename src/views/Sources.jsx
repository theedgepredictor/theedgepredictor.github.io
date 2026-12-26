'use client'

import { useData } from '@/lib/data'
import { useLeague } from '@/lib/league'
import { sourceId, sourcesFor } from '@/lib/metric-sources'

export default function Sources() {
  const league = useLeague()
  const { data, error } = useData(`${league}/metrics.json`)
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold sm:text-4xl">Sources</h1>
      <p className="max-w-prose text-mute">
        This site shows how to pull in public sports data and build metrics from it. Thank you to the people who collect and share
        it. The ratings and projections are our own unless marked.
      </p>
      {error && <p role="alert">The metric list is unavailable. Showing the known sources.</p>}
      {!data && !error && <p role="status">Checking the metric list for additional sources…</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {sourcesFor(data ?? []).map((source) => (
          <section key={source.key} id={sourceId(source.key)} className="panel min-w-0 scroll-mt-32 space-y-3 p-4 sm:p-5">
            <h2 className="wrap-break-word text-xl font-bold">{source.name}</h2>
            <dl className="space-y-2 text-sm">
              <div><dt className="font-semibold">Origin</dt><dd>{source.origin ?? 'Origin not available.'}</dd></div>
              <div><dt className="font-semibold">Credit</dt><dd>{source.credit ?? 'Credit details not available.'}</dd></div>
              <div><dt className="font-semibold">How it’s used</dt><dd>{source.use ?? 'Named in the metric list.'}</dd></div>
              <div>
                <dt className="font-semibold">License and terms</dt>
                <dd>{source.terms ?? 'terms not checked'}</dd>
                {source.note && <dd>{source.note}</dd>}
              </div>
              <div><dt className="font-semibold">Last checked</dt><dd>{source.checked ?? 'Not available'}</dd></div>
            </dl>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
              {source.url && <a href={source.url} className="underline">Source site <span className="sr-only">for {source.name}</span></a>}
              {source.termsUrl && <a href={source.termsUrl} className="underline">License or data use page</a>}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
