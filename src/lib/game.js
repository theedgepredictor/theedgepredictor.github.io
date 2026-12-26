import { NA } from './format'

export function status({ status: s, score, away, home }) {
  if (s === 'upcoming') return 'Upcoming'
  const label = s === 'final' ? 'Final' : 'In progress'
  return score ? `${label}: ${away.code} ${score.away}, ${home.code} ${score.home}` : `${label}: score ${NA}`
}
