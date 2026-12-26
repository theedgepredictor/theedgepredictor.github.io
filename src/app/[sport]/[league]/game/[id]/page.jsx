import { gameIds, params as list } from '@/lib/static-params'
import Matchup from '@/views/Matchup'

export const generateStaticParams = ({ params }) => list('id', () => gameIds(`${params.sport}/${params.league}`))

// Next skips generateStaticParams when the default export is the client view itself
export default function Page() {
  return <Matchup />
}
