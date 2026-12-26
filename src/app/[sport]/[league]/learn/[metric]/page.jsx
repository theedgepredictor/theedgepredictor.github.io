import { metricKeys, params as list } from '@/lib/static-params'
import { MetricLesson } from '@/views/Learn'

export const generateStaticParams = ({ params }) => list('metric', () => metricKeys(`${params.sport}/${params.league}`))

// Next skips generateStaticParams when the default export is the client view itself
export default function Page() {
  return <MetricLesson />
}
