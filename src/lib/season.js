// Reading season.json, shared by the season page and the team view
import { NA, pct } from './format'

export const OUTCOMES = [
  ['playoffs', 'Playoffs', 'Playoffs'],
  ['division', 'Division', 'Div.'],
  ['first_seed', 'First seed', '1st seed'],
  ['conference', 'Conference', 'Conf.'],
  ['super_bowl', 'Super Bowl', 'Super Bowl'],
]

// "clinched" and "out" only when the file says so: runs that all agree still read <1% or >99%
export function chance(p, status) {
  if (status === 'clinched' || status === 'out') return status
  if (p == null) return NA
  if (p < 0.01) return '<1%'
  return p >= 0.995 ? '>99%' : pct(p)
}

export function likeliestSeed({ seed_chances: seeds }) {
  if (!seeds) return null
  const p = Math.max(...seeds)
  return p > 0 ? { seed: seeds.indexOf(p) + 1, p } : null
}
