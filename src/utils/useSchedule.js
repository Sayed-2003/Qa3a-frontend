import { useState, useEffect } from 'react'
import { getAvailability } from '../services/classroomService'
import { loadPageData } from './requestControl'
import { campusNowMinutes, campusToday } from './campusTime'
import { commonSlots, weeklyDates } from './bookingSlots'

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

export function useSchedule(id, date, weeks = 1) {
  const [result, setResult] = useState(null)
  const [version, refresh] = useState(0)
  const now = useCampusMinute()
  useEffect(() => {
    if (!date) return
    async function load() {
      if (weeks === 1) return getAvailability(id, date)
      const days = await Promise.all(weeklyDates(date, weeks).map((day) => getAvailability(id, day)))
      return { ...days[0], freeSlots: commonSlots(days.map((day) => day.freeSlots)) }
    }
    return loadPageData(load, {
      onData: (data) => setResult({ id, date, weeks, data }),
      setError: (error) => {
        if (error) setResult({ id, date, weeks, error })
      },
      fallback: 'Unable to check this schedule.',
    })
  }, [date, id, weeks, version])
  const current = result?.date === date && result?.id === id && result?.weeks === weeks ? result : null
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
