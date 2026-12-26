import { params as list, playerIds } from '@/lib/static-params'

export const generateStaticParams = ({ params }) =>
  list('playerId', () => playerIds(`${params.sport}/${params.league}`, params.code))

// the layout above draws the whole team view
export default function Page() {
  return null
}
