import { leaguePlayerIds, params as list } from '@/lib/static-params'
import { PlayerPage } from '@/views/Players'

export const generateStaticParams = ({ params }) => list('id', () => leaguePlayerIds(`${params.sport}/${params.league}`))

export default function Page() {
  return <PlayerPage />
}
