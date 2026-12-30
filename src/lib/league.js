import { useRouteParams } from './route-params'

// "football/nfl" from the address
export function useLeague() {
  const { sport, league } = useRouteParams()
  return `${sport}/${league}`
}
