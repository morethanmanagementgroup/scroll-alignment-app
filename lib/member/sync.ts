// ============================================================
// Keeps this device's days and the member's account in step.
// Pull on open, send after each change, retry when back online.
// ============================================================
import { authFetch } from '../clientAuth'
import { supabase } from '../supabase'
import { storage } from '../storage'
import { forgetDays, hasUnsent, loadDays, loadUnsent, markSent, memberId, putDays, setUnsentHandler } from './store'
import { addDays, type Days } from './year'

export type SyncState = 'saved' | 'saving' | 'waiting'
let state: SyncState = 'saved'
const listeners = new Set<() => void>()
const set = (s: SyncState) => { if (s !== state) { state = s; listeners.forEach(fn => fn()) } }
export const syncState = () => state
export function subscribeSync(fn: () => void): () => void {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

const BATCH = 20
let pulled = { uid: '', at: 0 }
let running: Promise<boolean> | null = null

async function sendAll(): Promise<boolean> {
  const uid = memberId()
  for (;;) {
    // A wrong device clock can file a day in the future. It waits here
    // instead of holding up the rest.
    const last = addDays(new Date().toISOString().slice(0, 10), 1)
    const waiting = Object.entries(loadUnsent(uid))
    const unsent = waiting.filter(([d]) => d >= '2020-01-01' && d <= last).slice(0, BATCH)
    if (!unsent.length) return !waiting.length
    const all = loadDays(uid)
    const days: Days = {}
    for (const [d] of unsent) if (all[d]) days[d] = all[d]
    const res = await authFetch('/api/me/days', { method: 'PUT', body: JSON.stringify({ days }) })
    if (!res.ok) return false
    const body = (await res.json()) as { days: Days }
    if (memberId() !== uid) return false
    putDays(body.days, { unsent: false, uid })
    markSent(Object.fromEntries(unsent), uid)
  }
}

/** Send every unsent day. True when the account has everything. */
export function flushDays(): Promise<boolean> {
  if (!running) {
    if (!hasUnsent()) { set('saved'); return Promise.resolve(true) }
    set('saving')
    running = sendAll().catch(() => false).then(ok => {
      running = null
      set(ok && !hasUnsent() ? 'saved' : 'waiting')
      return ok
    })
  }
  return running
}

/** Bring in what other devices wrote, then send what this one still holds. */
export async function pullDays(): Promise<boolean> {
  const uid = memberId()
  // Moving between pages doesn't need a fresh copy each time.
  if (pulled.uid === uid && Date.now() - pulled.at < 60_000) return flushDays()
  try {
    const res = await authFetch('/api/me/days')
    if (!res.ok) return false
    const body = (await res.json()) as { days: Days }
    if (memberId() !== uid) return false
    putDays(body.days, { unsent: false, uid })
    pulled = { uid, at: Date.now() }
  } catch { return false }
  return flushDays()
}

let timer: ReturnType<typeof setTimeout> | null = null
export function startSync(): () => void {
  setUnsentHandler(() => {
    set('saving')
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => { void flushDays() }, 400)
  })
  const retry = () => { if (hasUnsent()) void flushDays() }
  const visible = () => { if (document.visibilityState === 'visible') void pullDays(); else retry() }
  window.addEventListener('online', retry)
  document.addEventListener('visibilitychange', visible)
  void pullDays()
  return () => {
    window.removeEventListener('online', retry)
    document.removeEventListener('visibilitychange', visible)
  }
}

/** Sign out without losing writing. False when the member chose to stay. */
export async function signOutSafely(): Promise<boolean> {
  // A send already under way may miss the last change, so check twice.
  let saved = await flushDays()
  if (saved && hasUnsent()) saved = await flushDays()
  if (!saved && !window.confirm('Your latest entries have not reached your account yet. If you sign out now, this device will erase them. Sign out anyway?')) return false
  await supabase.auth.signOut().catch(() => {})
  storage.clearAll()
  forgetDays()
  pulled = { uid: '', at: 0 }
  return true
}
