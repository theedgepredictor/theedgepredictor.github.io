import { params as list, teamCodes } from '@/lib/static-params'
import Team from '@/views/Team'

export const generateStaticParams = ({ params }) => list('code', () => teamCodes(`${params.sport}/${params.league}`))

export default function TeamLayout({ children }) {
  return (
    <>
      <Team />
      {children}
    </>
  )
}
