import { back, chance } from '../lib/props'

// Signal or noise: what a stat's past picks say. With 19 stats tried, one looking good is expected, so passing takes more than a profit
export function verdict(record) {
  if (record?.edge) return 'Edge'
  if (record?.profit == null) return 'Too few picks'
  if (record.profit <= 0) return 'No edge'
  return record.passed ? 'Passed, not proven' : 'Short of the bar'
}

export function Record({ of: record }) {
  if (record?.profit == null) return 'Past test: too few picks to say'
  return `Past test: ${back(record.profit)} on ${record.picks.toLocaleString('en-US')} picks, ${chance(record.luck)} chance of luck. ${verdict(record)}.`
}
