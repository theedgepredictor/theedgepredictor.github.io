// Formations, slots and who plays in them. A team file with `depth` (docs/data-shape.md) gives real slots and backups;
// without it the expected players fill the slots by playing time.

const idOf = (p) => p.id ?? p.name

export const OFFENSE_LOOKS = {
  11: { label: '11 personnel', note: '3 WR, 1 TE, 1 RB', align: 'gun' },
  12: { label: '12 personnel', note: '2 WR, 2 TE, 1 RB', align: 'uc' },
  21: { label: '21 personnel', note: '2 WR, 1 TE, 2 RB', align: 'i' },
  10: { label: '10 personnel', note: '4 WR, 1 RB', align: 'gun' },
}
export const DEFENSE_LOOKS = {
  base: { label: 'Base', note: 'base alignment' },
  nickel: { label: 'Nickel', note: '5 DBs: a slot corner in for a linebacker' },
  dime: { label: 'Dime', note: '6 DBs' },
}

// depth lists by slot: from `depth`, or the expected players by playing time
function lists(team) {
  const by = (pos) => team.players.filter((p) => p.pos === pos).sort((a, b) => (b.snap ?? 0) - (a.snap ?? 0)).map(idOf)
  const [ol, wr, ed, di, lb, cb, s] = ['OL', 'WR', 'ED', 'DI', 'LB', 'CB', 'S'].map(by)
  const one = (list, i) => [list[i], ...list.filter((_, j) => j !== i)].filter(Boolean)
  return {
    QB: by('QB'), RB: by('RB'), TE: by('TE'), WR1: one(wr, 0), WR2: one(wr, 1), WR3: one(wr, 2),
    LT: one(ol, 0), LG: one(ol, 1), C: one(ol, 2), RG: one(ol, 3), RT: one(ol, 4),
    LDE: one(ed, 1), RDE: one(ed, 0), LDT: one(di, 0), RDT: one(di, 1), WLB: one(lb, 1), MLB: one(lb, 0), SLB: one(lb, 2),
    LCB: one(cb, 1), RCB: one(cb, 0), NB: one(cb, 2), FS: one(s, 0), SS: one(s, 1),
    ...team.depth?.offense, ...team.depth?.defense, front: team.depth?.front,
  }
}

const slot = (name, ids = [], start = 0) => ({ slot: name, ids: [...ids.slice(start), ...ids.slice(0, start)] })

// the slots of one look, in the order a lineup reads: line first, then the rest
export function offenseSlots(team, look = '11') {
  const L = lists(team)
  const line = ['LT', 'LG', 'C', 'RG', 'RT'].map((s) => slot(s, L[s]))
  const wr4 = [...(L.WR1 ?? []).slice(1), ...(L.WR2 ?? []).slice(1), ...(L.WR3 ?? []).slice(1)]
  return {
    11: [...line, slot('Y', L.TE), slot('X', L.WR1), slot('SLOT', L.WR3), slot('Z', L.WR2), slot('QB', L.QB), slot('HB', L.RB)],
    12: [...line, slot('Y', L.TE), slot('TE2', L.TE, 1), slot('X', L.WR1), slot('Z', L.WR2), slot('QB', L.QB), slot('HB', L.RB)],
    21: [...line, slot('Y', L.TE), slot('X', L.WR1), slot('Z', L.WR2), slot('QB', L.QB), slot('FB', L.FB ?? L.RB, L.FB ? 0 : 1), slot('HB', L.RB)],
    10: [...line, slot('X', L.WR1), slot('SLOT', L.WR3), slot('SLOT2', wr4), slot('Z', L.WR2), slot('QB', L.QB), slot('HB', L.RB)],
  }[look]
}

export function defenseSlots(team, look = 'base') {
  const L = lists(team)
  const threeFour = L.front === '3-4'
  const front = threeFour
    ? [slot('LOLB', L.SLB), slot('DE', L.LDE), slot('NT', L.NT), slot('DE2', L.RDE), slot('ROLB', L.WLB), slot('ILB', L.LILB), slot('ILB2', L.RILB)]
    : [slot('LE', L.LDE), slot('DT', L.LDT), slot('DT2', L.RDT), slot('RE', L.RDE), slot('WILL', L.WLB), slot('MIKE', L.MLB), slot('SAM', L.SLB)]
  const back = [slot('LCB', L.LCB), slot('FS', L.FS), slot('SS', L.SS), slot('RCB', L.RCB)]
  const out = { base: [], nickel: [threeFour ? 'ILB2' : 'SAM'], dime: threeFour ? ['ILB2', 'NT'] : ['SAM', 'MIKE'] }[look]
  const extra = { base: [], nickel: [slot('NB', L.NB)], dime: [slot('NB', L.NB), slot('DC', [...(L.LCB ?? []).slice(1), ...(L.FS ?? []).slice(1), ...(L.SS ?? []).slice(1)])] }[look]
  return [...front.filter((s) => !out.includes(s.slot)), ...back, ...extra]
}

export function specialSlots(team) {
  if (team.depth?.special) return Object.entries(team.depth.special).map(([name, ids]) => slot(name, ids))
  return ['K', 'P', 'LS'].map((pos) => slot(pos, team.players.filter((p) => p.pos === pos).map(idOf)))
}

export const isLine = (s) => ['LT', 'LG', 'C', 'RG', 'RT', 'Y', 'TE2'].includes(s)
export const isBack = (s) => ['LCB', 'RCB', 'FS', 'SS', 'NB', 'DC'].includes(s)

// The injury report's players who may not play: questionable and doubtful, plus anyone the practice report lists
export function onReport(team) {
  const hurt = (team.injuries ?? []).filter((p) => ['Questionable', 'Doubtful'].includes(p.status)).map((p) => [p.id, p.status])
  const practice = Object.entries(team.practice ?? {}).filter(([, s]) => ['DNP', 'LP'].includes(s))
  return new Map([...practice, ...hurt])
}

const outIds = (team) => new Set([...(team.reserve ?? []), ...(team.injuries ?? []).filter((p) => ['Out', 'Inactive'].includes(p.status))].map((p) => p.id))

// Who fills each slot. `sit` and `play` are sets of ids the reader moved; `allSit` sits everyone on the report;
// `over` maps a slot to a player dragged into it
export function fill(team, slots, { sit = new Set(), play = new Set(), allSit = false, over = {} } = {}) {
  const out = outIds(team)
  const report = onReport(team)
  const roster = new Set([...team.players, ...(team.lineup_players ?? [])].map(idOf))
  const can = (id) => roster.has(id) && !out.has(id) && !sit.has(id) && (play.has(id) || !(allSit && report.has(id)))
  const placed = new Map()
  for (const s of slots) {
    const id = over[s.slot]
    if (can(id) && !placed.has(id)) placed.set(id, s.slot)
  }
  const used = new Set()
  return slots.map((s) => {
    const dragged = over[s.slot]
    const id = placed.get(dragged) === s.slot ? dragged : s.ids.find((x) => can(x) && !used.has(x) && !placed.has(x))
    if (id) used.add(id)
    return { ...s, id: id ?? null, starter: s.ids[0] ?? null, sub: id != null && id !== s.ids[0] }
  })
}

// the average rating of whoever fills the slots
export function averageRating(filled, find) {
  const values = filled.map((f) => f.id && find(f.id)?.rating).filter((v) => v != null)
  return values.length ? values.reduce((a, v) => a + v, 0) / values.length : null
}
