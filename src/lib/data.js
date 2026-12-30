'use client'

import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const localRoot = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/data`
const remoteRoot = process.env.NEXT_PUBLIC_NFL_FEED
const pollInterval = 60_000
const staleAfter = 3 * 60 * 60_000

async function json(url, signal, cache) {
  const response = await fetch(url, { signal, cache })
  if (!response.ok) throw new Error(response.status)
  return response.json()
}

const localReader = (path, signal) => json(`${localRoot}/${path}`, signal, 'no-cache')
const Feed = createContext({ read: localReader })

export function useFeed() {
  return useContext(Feed)
}

export function FeedProvider({ children }) {
  if (!remoteRoot) return children
  return createElement(RemoteFeed, null, children)
}

function RemoteFeed({ children }) {
  const [feed, setFeed] = useState({})
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  const { files, error, checkedAt } = feed

  useEffect(() => {
    let request
    let timer
    let stopped = false

    async function refresh() {
      request = new AbortController()
      const timeout = setTimeout(() => request.abort(), 15_000)
      try {
        const manifest = await json(`${remoteRoot}/manifest.json`, request.signal, 'no-store')
        if (manifest.version !== 1 || !Number.isFinite(Date.parse(manifest.checkedAt)) ||
            !manifest.files?.['football/nfl/week.json'] ||
            !Object.values(manifest.files).every((id) => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id))) {
          throw new Error('Invalid NFL data manifest')
        }
        if (stopped) return
        setFeed((previous) => ({
          files: JSON.stringify(previous.files) === JSON.stringify(manifest.files) ? previous.files : manifest.files,
          checkedAt: manifest.checkedAt,
        }))
      } catch (error) {
        if (!stopped) setFeed((previous) => ({ ...previous, error }))
      } finally {
        clearTimeout(timeout)
        if (!stopped) timer = setTimeout(refresh, pollInterval)
      }
    }

    refresh()
    return () => {
      stopped = true
      clearTimeout(timer)
      request?.abort()
    }
  }, [attempt])

  const read = useMemo(() => {
    if (!files) return null
    return (path, signal) => {
      const id = Object.hasOwn(files, path) && files[path]
      if (!id) return Promise.reject(new Error('404'))
      return json(`${remoteRoot}/files/${id}.json`, AbortSignal.any([signal, AbortSignal.timeout(15_000)]), 'default')
    }
  }, [files, attempt])

  const stale = Boolean(files && (error || Date.now() - Date.parse(checkedAt) > staleAfter))
  return createElement(Feed.Provider, { value: { read, error, stale, retry } }, children)
}

export function useData(path) {
  const { read, error } = useFeed()
  const [state, setState] = useState({ path })

  useEffect(() => {
    if (!path || !read) return
    const request = new AbortController()
    read(path, request.signal)
      .then((data) => !request.signal.aborted && setState({ path, read, data }))
      .catch((error) => !request.signal.aborted && setState({ path, read, error }))
    return () => request.abort()
  }, [path, read])

  if (!read) return { path, error }
  return state.path === path && state.read === read ? state : { path }
}