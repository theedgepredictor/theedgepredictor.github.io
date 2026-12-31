import { metricName } from './format'

// The stats a card leads with for each position, then the rest the large card adds.
// Coverage stats (targets and yards allowed) and pressures show when the data carries them; until then a card falls back.
export const FRONT = {
  QB: ['passing_yards', 'passing_tds', 'passing_interceptions'],
  RB: ['carries', 'rushing_yards', 'receptions'],
  WR: ['targets', 'receiving_yards', 'receptions'],
  TE: ['targets', 'receiving_yards', 'receptions'],
  OL: [],
  ED: ['pressures', 'def_sacks', 'def_qb_hits'],
  DI: ['pressures', 'def_sacks', 'def_tackles_for_loss'],
  LB: ['tackles', 'def_tackles_for_loss', 'tgt_allowed'],
  CB: ['tgt_allowed', 'yds_allowed', 'def_pass_defended'],
  S: ['tgt_allowed', 'yds_allowed', 'tackles'],
  K: ['fg_made', 'pat_made'],
}
const MORE = {
  QB: ['attempts', 'completions', 'sacks_suffered', 'carries', 'rushing_yards'],
  RB: ['rushing_tds', 'targets', 'receiving_yards', 'receiving_tds'],
  WR: ['receiving_tds', 'tgt_share', 'receiving_air_yards'],
  TE: ['receiving_tds', 'tgt_share'],
  OL: [],
  ED: ['tackles', 'def_tackles_for_loss'],
  DI: ['tackles', 'def_qb_hits'],
  LB: ['def_sacks', 'def_pass_defended', 'yds_allowed'],
  CB: ['def_interceptions', 'tackles'],
  S: ['def_pass_defended', 'def_interceptions'],
  K: [],
}
// used when a position's lead stats are missing from the data
const FALLBACK = {
  ED: ['def_sacks', 'def_qb_hits', 'tackles'],
  DI: ['def_sacks', 'def_tackles_for_loss', 'tackles'],
  LB: ['tackles', 'def_tackles_for_loss', 'def_sacks'],
  CB: ['def_pass_defended', 'def_interceptions', 'tackles'],
  S: ['tackles', 'def_pass_defended', 'def_interceptions'],
}
const NAMES = { tgt_allowed: 'Targets allowed', yds_allowed: 'Yards allowed', pressures: 'Pressures' }
const SHORT = {
  passing_yards: 'PASS', passing_tds: 'P TD', passing_interceptions: 'INT', carries: 'CAR', rushing_yards: 'RUSH', receptions: 'REC',
  targets: 'TGT', receiving_yards: 'YDS', tackles: 'TKL', def_sacks: 'SACK', def_qb_hits: 'HITS', def_tackles_for_loss: 'TFL',
  def_pass_defended: 'PD', def_interceptions: 'INT', pressures: 'PRES', tgt_allowed: 'TGT ALW', yds_allowed: 'YDS ALW', fg_made: 'FG', pat_made: 'XP',
}
// lower is better for these, so an arrow points the other way
const LOWER = new Set(['passing_interceptions', 'sacks_suffered', 'tgt_allowed', 'yds_allowed'])

export const statLabel = (key, metrics = []) => NAMES[key] ?? metricName(key, metrics)
export const statShort = (key) => SHORT[key] ?? key.slice(0, 4).toUpperCase()
export const lowerIsBetter = (key) => LOWER.has(key)

// "12.3", "0.45", or missing
export const fmt = (v) => (v == null || Number.isNaN(v) ? '–' : Math.abs(v) >= 1 || v === 0 ? (Math.round(v * 10) / 10).toFixed(1) : v.toFixed(2))

const average = (games, key) => {
  const values = (games ?? []).map((g) => g.stats?.[key]).filter((v) => v != null)
  return values.length ? values.reduce((a, v) => a + v, 0) / values.length : null
}

// One shape for a player from the team file (projection, season, last3) or the week file (stats flat on the player),
// filled in from the team file when both are at hand
export function cardPlayer(player, teamPlayer) {
  const base = { ...teamPlayer, ...player }
  const projection = Object.fromEntries(Object.entries(player).filter(([k, v]) => typeof v === 'number' && !['rating', 'snap'].includes(k)))
  return {
    ...base,
    projection: player.projection ?? projection,
    range: player.range ?? teamPlayer?.projection?.range ?? {},
    season: base.season ?? { games: 0, averages: {} },
    last3: base.last3 ?? [],
  }
}

// projected, season average and last-three average for one stat
export function line(p, key) {
  const observed = p.box?.[key]
  return { p: p.projection?.[key] ?? observed?.p ?? null, a: observed?.a ?? p.season?.averages?.[key] ?? null, l3: observed?.l3 ?? average(p.last3, key), range: p.range?.[key] ?? observed?.range }
}

const has = (p, key) => { const l = line(p, key); return l.p != null || l.a != null || l.l3 != null }

// the keys a card of this size shows
export function cardKeys(p, size) {
  const lead = FRONT[p.pos] ?? []
  const front = [...new Set([...lead.filter((k) => has(p, k)), ...(FALLBACK[p.pos] ?? lead)])]
  if (size === 'lg') return [...front, ...(MORE[p.pos] ?? [])].filter((k, i, all) => all.indexOf(k) === i && has(p, k))
  return front.slice(0, size === 'sm' ? 2 : 3)
}

// Last three against the season: more than 10% either way, and only with enough games to judge (as on the player card)
export function trend(p, key) {
  const { a, l3 } = line(p, key)
  if (a == null || l3 == null || (p.season?.games ?? 0) < 5 || a < (/yards|yds/.test(key) ? 10 : 1)) return null
  const change = (lowerIsBetter(key) ? -1 : 1) * (l3 - a)
  return Math.abs(l3 - a) > a * 0.1 + 1e-9 ? (change > 0 ? 'up' : 'down') : null
}

// projection above or below the season average by more than 10%
export function lean(p, key) {
  const { p: proj, a } = line(p, key)
  if (proj == null || a == null || a < (/yards|yds/.test(key) ? 10 : 0.5) || Math.abs(proj - a) <= a * 0.1) return null
  return (lowerIsBetter(key) ? -1 : 1) * (proj - a) > 0 ? 'up' : 'down'
}
