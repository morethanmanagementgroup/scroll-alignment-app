'use client'
// Shared pieces for the command center screens.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authFetch } from '@/lib/clientAuth'

export type Tab = 'today' | 'leads' | 'people' | 'money' | 'codes' | 'inbox' | 'marketing' | 'members'
export interface Shell { go: (tab: Tab, arg?: string) => void; arg: string; onDenied: (status: number) => void; refresh: () => void }
export const ShellContext = createContext<Shell>({ go: () => {}, arg: '', onDenied: () => {}, refresh: () => {} })
export const useShell = () => useContext(ShellContext)

const BASE = '/api/admin/center/'

async function call<T>(path: string, body?: unknown): Promise<{ status: number; data: T & { error?: string } }> {
  const r = await authFetch(BASE + path, body ? { method: 'POST', body: JSON.stringify(body) } : {})
  return { status: r.status, data: await r.json().catch(() => ({ error: 'That did not work. Please try again.' })) }
}

/** Load a screen's data and keep it until reload() is called. */
export function useCenter<T>(path: string) {
  const { onDenied } = useShell()
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const reload = useCallback(async () => {
    try {
      const r = await call<T>(path)
      if (r.status === 401 || r.status === 403) return onDenied(r.status)
      if (r.status !== 200) return setError(r.data.error || 'Could not load this.')
      setData(r.data); setError('')
    } catch { setError('You seem to be offline. Please try again.') }
  }, [path, onDenied])
  useEffect(() => { reload() }, [reload])
  return { data, error, reload }
}

/** Save something. `busy` blocks double clicks; `note` is what to tell the owner. */
export function useSave() {
  const { refresh } = useShell()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ text: string; bad: boolean }>({ text: '', bad: false })
  async function save<T = Record<string, unknown>>(path: string, body: unknown, done = ''): Promise<T | null> {
    if (busy) return null
    setBusy(true); setNote({ text: '', bad: false })
    try {
      const r = await call<T>(path, body)
      if (r.status !== 200) { setNote({ text: r.data.error || 'That did not work. Please try again.', bad: true }); return null }
      setNote({ text: done, bad: false })
      refresh()
      return r.data
    } catch {
      setNote({ text: 'You seem to be offline. Nothing was saved.', bad: true })
      return null
    } finally { setBusy(false) }
  }
  return { busy, note, save, setNote }
}

export function Note({ note }: { note: { text: string; bad: boolean } }) {
  return <p className={`sm ${note.bad ? 'bad' : ''}`} aria-live="polite">{note.text}</p>
}

export function Loading({ error, reload }: { error: string; reload: () => void }) {
  return error
    ? <div className="col" role="alert"><p>{error}</p><div><button className="line" onClick={reload}>Try again</button></div></div>
    : <p className="dim" role="status">Loading…</p>
}

export function Bars({ rows, of, gold }: { rows: [string, number][]; of: number; gold?: boolean }) {
  return (
    <div className="col" style={{ marginTop: 18 }}>
      {rows.map(([l, n]) => (
        <div key={l}>
          <div className="flex justify-between gap-3"><span>{l}</span><span>{n}</span></div>
          <div className={`track ${gold ? 'g' : ''}`}><div style={{ width: `${of ? Math.min(100, (n / of) * 100) : 0}%` }} /></div>
        </div>
      ))}
    </div>
  )
}

export const money = (cents: number) => `${cents < 0 ? '−' : ''}$${(Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`
export const exact = (cents: number) => `${cents < 0 ? '−' : ''}$${(Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

const NY = 'America/New_York'
/** A moment, shown as a New York date. */
export const day = (iso: string | null) => (iso && !Number.isNaN(Date.parse(iso)) ? new Date(iso).toLocaleDateString('en-US', { timeZone: NY, month: 'short', day: 'numeric', ...(new Date(iso).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }) : '')
export const dayTime = (iso: string) => new Date(iso).toLocaleString('en-US', { timeZone: NY, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
/** A calendar date such as 2026-12-28, which has no time zone. */
export const calDay = (d: string, long = false) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: long ? 'long' : 'short', month: long ? 'long' : 'short', day: 'numeric' })
export const due = (d: string, today: string) => {
  if (d === today) return 'Today'
  const n = Math.round((Date.parse(d) - Date.parse(today)) / 86400_000)
  return n === 1 ? 'Tomorrow' : n < 0 ? (n === -1 ? '1 day late' : `${-n} days late`) : calDay(d)
}
