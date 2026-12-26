import Link from 'next/link'

const home = '/football/nfl/metrics'

// a static host cannot redirect, so the page does it
export default function Home() {
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}${home}`} />
      <Link href={home} className="underline">Open the metrics</Link>
    </>
  )
}
