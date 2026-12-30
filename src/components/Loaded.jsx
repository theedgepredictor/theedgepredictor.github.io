import { useFeed } from '@/lib/data'

// Draws its children once every file has loaded: <Loaded of={[week, team]}>{(w, t) => ...}</Loaded>
export default function Loaded({ of, children }) {
  const { retry } = useFeed()
  const failed = of.find((f) => f.error)
  if (failed) return (
    <p role="alert">Could not load {failed.path}.{retry && <> <button type="button" className="underline" onClick={retry}>Retry</button></>}</p>
  )
  if (of.some((f) => !f.data)) return <p>Loading…</p>
  return children(...of.map((f) => f.data))
}
