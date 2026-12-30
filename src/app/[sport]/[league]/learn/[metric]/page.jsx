import { metricKeys, params as list } from '@/lib/static-params'
import { MetricLesson } from '@/views/Learn'

export const generateStaticParams = ({ params }) => list('metric', () => metricKeys(`${params.sport}/${params.league}`))

export default function Page() {
  return <MetricLesson />
}