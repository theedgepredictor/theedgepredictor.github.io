'use client'

import { createContext, useContext } from 'react'
import { useParams } from 'next/navigation'

export const DetailParams = createContext(null)

export function useRouteParams() {
  const detail = useContext(DetailParams)
  const params = useParams()
  return detail ?? params
}