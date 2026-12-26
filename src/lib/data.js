'use client'

import { useEffect, useState } from 'react'

export async function readData(path, signal) {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/data/${path}`, { signal, cache: 'no-cache' })
  if (!response.ok) throw new Error(response.status)
  return response.json()
}

// Reads a file from public/data. Shape: docs/data-shape.md
export function useData(path) {
  const [state, setState] = useState({ path })
  useEffect(() => {
    if (!path) return
    const request = new AbortController()
    readData(path, request.signal)
      .then((data) => !request.signal.aborted && setState({ path, data }))
      .catch((error) => !request.signal.aborted && setState({ path, error }))
    return () => request.abort()
  }, [path])
  return state.path === path ? state : { path }
}
