import { useEffect, useState } from 'react'
import { api } from '../data'
import { DEFAULT_OPEN_DAYS } from './openDays'

export function useOpenDays() {
  const [days, setDays] = useState<number[]>(DEFAULT_OPEN_DAYS)
  useEffect(() => { api.getOpenDays().then(setDays) }, [])
  return days
}
