// Draws its children once every file has loaded: <Loaded of={[week, team]}>{(w, t) => ...}</Loaded>
export default function Loaded({ of, children }) {
  const failed = of.find((f) => f.error)
  if (failed) return <p role="alert">Could not load {failed.path}.</p>
  if (of.some((f) => !f.data)) return <p>Loading…</p>
  return children(...of.map((f) => f.data))
}
