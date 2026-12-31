'use client'

import { useEffect, useState } from 'react'

const DEFAULT_SOURCE = 'https://raw.githubusercontent.com/theedgepredictor/nfl-feature-store/main/data/website'
const source = process.env.NEXT_PUBLIC_WEBSITE_DATA ?? (process.env.NODE_ENV === 'test' ? '' : DEFAULT_SOURCE)

export function selectedWeek(search = typeof window === 'undefined' ? '' : window.location.search) {
  const query = new URLSearchParams(search)
  const season = query.get('season')
  const week = query.get('week')
  return /^\d{4}$/.test(season ?? '') && /^(?:[1-9]|[12]\d)$/.test(week ?? '') ? { season: Number(season), week: Number(week) } : null
}

export function dataHref(href, fields = {}) {
  const query = new URLSearchParams({ ...selectedWeek(), ...fields })
  return query.size ? href + '?' + query : href
}

async function json(url, options = {}) {
  const response = await fetch(url, { cache: 'no-cache', ...options })
  if (!response.ok) throw new Error(String(response.status))
  return response.json()
}

// Multiple views in one document share the published snapshots.
const reads = new Map()
const refreshEvery = 5 * 60 * 1000
function shared(url, maxAge = Infinity) {
  const previous = reads.get(url)
  if (previous?.expires > Date.now()) return previous.value
  const entry = {
    expires: Date.now() + maxAge,
    value: json(url).catch((error) => {
      if (previous) return previous.value
      if (reads.get(url) === entry) reads.delete(url)
      throw error
    }),
  }
  reads.set(url, entry)
  return entry.value
}

function weeklyFile(path) {
  if (path === 'week.json') return ['games', (file) => file]
  const team = /^teams\/([A-Z0-9]+)\.json$/.exec(path)
  if (team) return ['teams', (file) => file.teams?.[team[1]]]
  if (path === 'teams.json') return ['teams', (file) => file]
  const key = /^(props|bets|metrics|season)\.json$/.exec(path)?.[1]
  return key ? ['edge', (file) => file[key]] : null
}

function overlayTeam(team, changes, made) {
  if (!changes) return team
  const updated = [...(team.injuries ?? [])]
  for (const incoming of changes.injuries ?? []) {
    const i = incoming.id ? updated.findIndex((row) => row.id === incoming.id) : -1
    if (i >= 0) updated[i] = { ...updated[i], ...incoming }
    else updated.push(incoming)
  }
  return { ...team, injuries: updated, practice: { ...team.practice, ...changes.practice }, live_made: made }
}

function overlay(kind, file, delta) {
  if (kind === 'games') return {
    ...file,
    live_made: delta.made,
    games: file.games.map((game) => {
      const observation = delta.games?.[game.id]
      if (!observation || game.status !== 'upcoming') return game
      return { ...game, market: observation.market, live_weather: observation.weather, live_made: delta.made }
    }),
  }
  return {
    ...file,
    teams: Object.fromEntries(Object.entries(file.teams).map(([code, team]) => [code, overlayTeam(team, delta.teams?.[code], delta.made)])),
  }
}

export async function websiteData(base, path, selection = null) {
  const prefix = base.replace(/\/$/, '')
  if (path === 'index.json') return shared(prefix + '/index.json', refreshEvery)
  if (path === 'game_reviews/index.json') return shared(prefix + '/reviews/index.json')
  const review = /^game_reviews\/(\d{4})_(\d+)\.json$/.exec(path)
  if (review) return shared(prefix + '/reviews/' + review[1] + '/' + Number(review[2]) + '.json')
  const route = weeklyFile(path)
  if (!route) throw new Error('Unknown website data file')
  const [kind, read] = route
  const index = await shared(prefix + '/index.json', refreshEvery)
  const { season, week } = selection ?? index
  if (!Number.isInteger(season) || !Number.isInteger(week)) throw new Error('Invalid website week')
  if (selection && !(index.weeks ?? []).some((item) => item.season === season && item.week === week)) throw new Error('Website week is unavailable')
  const revision = index.weeks?.find((item) => item.season === season && item.week === week)?.revision
    ?? (selection ? null : index.revision)
  const query = revision ? '?v=' + encodeURIComponent(revision) : ''
  const file = await shared(prefix + '/' + kind + '/' + season + '/' + week + '.json' + query)
  if ((typeof file.season === 'number' && file.season !== season) || (file.week != null && file.week !== week)) throw new Error('Website week does not match')
  let snapshot = file
  if (kind !== 'edge' && season === index.season && week === index.week) {
    const delta = await shared(prefix + '/live/' + season + '/' + week + '.json', refreshEvery).catch(() => null)
    if (delta?.season === season && delta.week === week && delta.made) snapshot = overlay(kind, file, delta)
  }
  const data = read(snapshot)
  if (data == null) throw new Error('Website data is unavailable')
  return data
}

export async function readData(path, signal) {
  const [, file] = /^football\/nfl\/(.+)$/.exec(path) ?? []
  if (source && file) {
    const selection = selectedWeek()
    try {
      return await websiteData(source, file, selection)
    } catch (error) {
      // During migration the current legacy snapshot remains available. Historical weeks require their own snapshot.
      if (selection || file === 'index.json' || file === 'teams.json') throw error
    }
  }
  return json((process.env.NEXT_PUBLIC_BASE_PATH ?? '') + '/data/' + path, { signal })
}

export function useData(path) {
  const [state, setState] = useState({ path })
  useEffect(() => {
    if (!path) return
    const request = new AbortController()
    const load = () => readData(path, request.signal)
      .then((data) => !request.signal.aborted && setState({ path, data }))
      .catch((error) => !request.signal.aborted && setState((current) =>
        current.path === path && current.data ? current : { path, error }))
    load()
    const poll = source && path.startsWith('football/nfl/') && !path.includes('/game_reviews/')
      ? setInterval(load, refreshEvery) : null
    return () => {
      request.abort()
      if (poll) clearInterval(poll)
    }
  }, [path])
  return state.path === path ? state : { path }
}
