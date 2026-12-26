import { notFound } from 'next/navigation'
import { findSport, SPORTS } from '@/lib/sports'

export const generateStaticParams = () => SPORTS.map(({ path }) => {
  const [sport, league] = path.split('/')
  return { sport, league }
})

export default async function LeagueLayout({ children, params }) {
  const { sport, league } = await params
  if (!findSport(`${sport}/${league}`)) notFound()
  return children
}
