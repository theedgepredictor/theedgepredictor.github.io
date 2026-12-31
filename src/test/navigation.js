import { useSyncExternalStore } from 'react'

let path = '/'
const listeners = new Set()

export function go(to) {
  const url = new URL(to, window.location.href)
  path = url.pathname.replace(/(.)\/$/, '$1')
  window.history.replaceState(null, '', url.pathname + url.search)
  listeners.forEach((listener) => listener())
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const usePathname = () => useSyncExternalStore(subscribe, () => path)

// params stay encoded, as Next leaves them
export function useParams() {
  const [, sport, league, root, first, , playerId] = usePathname().split('/')
  const base = { sport, league }
  if (root === 'game') return { ...base, id: first }
  if (root === 'learn' && first) return { ...base, metric: first }
  return root === 'team' ? { ...base, code: first, ...(playerId && { playerId }) } : base
}
