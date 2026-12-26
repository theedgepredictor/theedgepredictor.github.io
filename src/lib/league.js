import { useParams } from 'next/navigation'

// "football/nfl" from the address
export function useLeague() {
  const { sport, league } = useParams()
  return `${sport}/${league}`
}
