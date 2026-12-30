import { params } from '@/lib/static-params'
import Matchup from '@/views/Matchup'

export const generateStaticParams = () => params('id')

export default function Page() {
  return <Matchup />
}