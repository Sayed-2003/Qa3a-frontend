import { useState, useEffect } from 'react'
import { getAvailability } from '../services/classroomService'
import { loadPageData } from './requestControl'
import { campusNowMinutes, campusToday } from './campusTime'

export function useCampusMinute() {
  const [, update] = useState(0)
  useEffect(() => {
    function tick() {
      if (!document.hidden) update((n) => n + 1)
    }
    const timer = setInterval(tick, 15000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return campusNowMinutes()
}

export function useSchedule(id, date) {
  const [result, setResult] = useState(null)
  const [version, refresh] = useState(0)
  const now = useCampusMinute()
  useEffect(() => {
    if (!date) return
    return loadPageData(() => getAvailability(id, date), {
      onData: (data) => setResult({ id, date, data }),
      setError: (error) => {
        if (error) setResult({ id, date, error })
      },
      fallback: 'Unable to check this schedule.',
    })
  }, [date, id, version])
  const current = result?.date === date && result?.id === id ? result : null
  const today = campusToday()
  return {
    ...current,
    earliest: date === today ? now + 1 : date < today ? 1440 : 0,
    retry: () => {
      setResult(null)
      refresh((v) => v + 1)
    },
  }
}
