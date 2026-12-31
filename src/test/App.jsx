import Layout from '@/components/Layout'
import Edge from '@/views/Edge'
import Matchup from '@/views/Matchup'
import Metrics from '@/views/Metrics'
import Results from '@/views/Results'
import Season from '@/views/Season'
import Team from '@/views/Team'
import Teams from '@/views/Teams'
import Week from '@/views/Week'
import Learn from '@/app/[sport]/[league]/learn/page'
import MetricLesson from '@/app/[sport]/[league]/learn/[metric]/page'
import Sources from '@/app/[sport]/[league]/sources/page'
import { go, usePathname } from './navigation'

const VIEWS = { '': Week, edge: Edge, game: Matchup, learn: Learn, metrics: Metrics, games: Week, record: Results, results: Results, season: Season, sources: Sources, team: Team, teams: Teams }

function Route() {
  const [, , , section, metric] = usePathname().split('/')
  const View = section === 'learn' && metric ? MetricLesson : VIEWS[section ?? '']
  return (
    <Layout>
      <View />
    </Layout>
  )
}

export default function App({ path }) {
  go(path)
  return <Route />
}
