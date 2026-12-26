'use client'
import { useEffect, useState } from 'react'
import { authFetch } from '../clientAuth'
import { getTodayString } from '../storage'
import type { AdminDailyTheme } from '../types'
import { loadDays, subscribeDays } from './store'
import { subscribeSync, syncState, type SyncState } from './sync'
import type { Days } from './year'

/** The member's days, kept current as they change here or arrive from the account. */
export function useDays(): Days {
  const [days, setDays] = useState<Days>(() => loadDays())
  useEffect(() => {
    const update = () => setDays(loadDays())
    update()
    window.addEventListener('storage', update)
    const stop = subscribeDays(update)
    return () => { stop(); window.removeEventListener('storage', update) }
  }, [])
  return days
}

export function useSyncState(): SyncState {
  const [s, set] = useState<SyncState>(syncState)
  useEffect(() => { set(syncState()); return subscribeSync(() => set(syncState())) }, [])
  return s
}

/** Local date and hour. Moves on when a tab left open overnight is seen again. */
export function useNow(): { today: string; hour: number } {
  const [now, setNow] = useState(() => ({ today: getTodayString(), hour: new Date().getHours() }))
  useEffect(() => {
    const tick = () => setNow(p => {
      const n = { today: getTodayString(), hour: new Date().getHours() }
      return n.today === p.today && n.hour === p.hour ? p : n
    })
    const id = setInterval(tick, 60_000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [])
  return now
}

const cache = new Map<string, AdminDailyTheme | null>()
/** The message written for this date. `undefined` while loading, null when none was written. */
export function useTheme(date: string): AdminDailyTheme | null | undefined {
  const [got, setGot] = useState<{ date: string; theme: AdminDailyTheme | null }>()
  useEffect(() => {
    let on = true
    const hit = cache.get(date)
    if (hit !== undefined) { setGot({ date, theme: hit }); return }
    const stop = new AbortController()
    // A slow connection still gets a day: the built-in message for that date.
    const timer = setTimeout(() => stop.abort(), 6000)
    authFetch(`/api/me/theme?date=${date}`, { signal: stop.signal })
      .then(async r => {
        if (!r.ok) throw new Error(String(r.status))
        const { theme } = (await r.json()) as { theme: AdminDailyTheme | null }
        if (theme) cache.set(date, theme)
        if (on) setGot({ date, theme })
      })
      .catch(() => { if (on) setGot({ date, theme: null }) })
      .finally(() => clearTimeout(timer))
    return () => { on = false }
  }, [date])
  return got?.date === date ? got.theme : undefined
}
