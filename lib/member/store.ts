// ============================================================
// The member's days on this device. One record per day, stored under the
// signed-in member's id so two people sharing a browser never mix.
// Every change is marked "unsent" until /api/me/days confirms it
// (see lib/member/sync.ts), so nothing depends on this browser alone.
// ============================================================
import type { DailyJournal, JournalEntry, Routine } from '../types'
import { isDateString, mergeEntry, SESSION_KEYS, type DayEntry } from './day'
import type { Days } from './year'

/** Whose days this browser is showing. */
export const MEMBER_KEY = 'sa_member_uid'
const daysKey = (uid: string) => `sa_days:${uid}`
const unsentKey = (uid: string) => `sa_days_unsent:${uid}`
// Browser-only formats used before December 2026.
const OLD_JOURNAL = 'sa_daily_journal'
const OLD_ROUTINES = 'sa_routines'

const listeners = new Set<() => void>()
export function subscribeDays(fn: () => void): () => void {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
const changed = () => listeners.forEach(fn => fn())

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch { return fallback }
}
/** False when the browser refuses to store it (full, or private mode). */
function write(key: string, value: unknown): boolean {
  try { localStorage.setItem(key, JSON.stringify(value)); return true } catch { return false }
}

export function memberId(): string {
  try { return localStorage.getItem(MEMBER_KEY) ?? 'local' } catch { return 'local' }
}
export function setMemberId(uid: string): void {
  try { localStorage.setItem(MEMBER_KEY, uid) } catch { /* private mode */ }
  changed()
}

export const loadDays = (uid = memberId()): Days => read<Days>(daysKey(uid), {})
/** Day -> change number. The number tells sync whether a day changed while it was being sent. */
export const loadUnsent = (uid = memberId()) => read<Record<string, number>>(unsentKey(uid), {})
export const hasUnsent = () => Object.keys(loadUnsent()).length > 0

let onUnsent: (() => void) | null = null
/** Called after each local change; sync registers itself here. */
export function setUnsentHandler(fn: () => void): void { onUnsent = fn }

/** Merge changes into this device's copy. `unsent` marks them for sending. */
export function putDays(next: Days, opts: { unsent: boolean; uid?: string }): boolean {
  const uid = opts.uid ?? memberId()
  const all = loadDays(uid)
  const unsent = loadUnsent(uid)
  for (const [date, entry] of Object.entries(next)) {
    all[date] = mergeEntry(all[date] ?? {}, entry)
    if (opts.unsent) unsent[date] = (unsent[date] ?? 0) + 1
  }
  const ok = write(daysKey(uid), all) && (!opts.unsent || write(unsentKey(uid), unsent))
  changed()
  if (opts.unsent) onUnsent?.()
  return ok
}

/** Clear the unsent mark for days that did not change while they were being sent. */
export function markSent(sent: Record<string, number>, uid = memberId()): void {
  const unsent = loadUnsent(uid)
  for (const [date, n] of Object.entries(sent)) if (unsent[date] === n) delete unsent[date]
  write(unsentKey(uid), unsent)
  changed()
}

export function forgetDays(uid = memberId()): void {
  try {
    [daysKey(uid), unsentKey(uid), MEMBER_KEY].forEach(k => localStorage.removeItem(k))
  } catch { /* private mode */ }
  changed()
}

// ── Journal and rituals in the shapes their pages use ────────
export function journalOf(date: string, e: DayEntry | undefined): DailyJournal | null {
  return e?.journal && Object.keys(e.journal).length ? { date, ...e.journal } : null
}
export function saveJournal(j: DailyJournal): boolean {
  const journal: NonNullable<DayEntry['journal']> = {}
  for (const k of SESSION_KEYS) if (j[k]) journal[k] = j[k]
  return putDays({ [j.date]: { journal } }, { unsent: true })
}
export function routineOf(date: string, e: DayEntry | undefined): Routine | null {
  if (!e?.routine) return null
  const { at: _at, ...r } = e.routine
  return { userId: memberId(), date, ...r }
}
export function saveRoutine(r: Routine): boolean {
  const { morning, evening } = r
  const done = (l: Routine['morning']) => l.length > 0 && l.every(i => i.completed)
  return putDays({
    [r.date]: { routine: { morning, evening, morningCompleted: done(morning), eveningCompleted: done(evening), at: new Date().toISOString() } },
  }, { unsent: true })
}

// ── Older entries ────────────────────────────────────────────
const LEGACY_FIELDS: [keyof JournalEntry, string][] = [
  ['mood', 'Mood'], ['learned', 'What I learned'], ['avoided', 'What I avoided'],
  ['grateful', 'Grateful for'], ['tomorrowIntention', 'Tomorrow'], ['freeWrite', ''],
]

/** The first journal format, as evening sessions. Entries on the same day are joined. */
export function daysFromLegacy(entries: JournalEntry[]): Days {
  const out: Days = {}
  for (const e of [...entries].sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))) {
    if (!e?.date) continue
    const response = LEGACY_FIELDS
      .filter(([k]) => typeof e[k] === 'string' && (e[k] as string).trim())
      .map(([k, label]) => (label ? `${label}: ${e[k]}` : `${e[k]}`)).join('\n')
    const prev = out[e.date]?.journal?.evening
    out[e.date] = {
      journal: {
        evening: {
          response: prev ? `${prev.response}\n\n${response}` : response,
          energyRating: Math.max(1, Math.min(5, Math.ceil((e.energyLevel || 6) / 2))),
          completedAt: e.createdAt || `${e.date}T20:00:00.000Z`,
        },
      },
    }
  }
  return out
}

/**
 * Bring earlier browser-only entries into the member's days. The old copies
 * are removed only after the new ones are safely stored. Safe to repeat.
 */
export function importOld(uid: string, legacy: JournalEntry[]): void {
  const incoming: Days = {}
  const add = (d: Days) => { for (const [k, e] of Object.entries(d)) incoming[k] = mergeEntry(incoming[k] ?? {}, e) }
  add(daysFromLegacy(legacy))
  for (const [date, { date: _d, ...journal }] of Object.entries(read<Record<string, DailyJournal>>(OLD_JOURNAL, {}))) add({ [date]: { journal } })
  for (const [date, r] of Object.entries(read<Record<string, Routine>>(OLD_ROUTINES, {}))) {
    add({ [date]: { routine: { morning: r.morning ?? [], evening: r.evening ?? [], morningCompleted: !!r.morningCompleted, eveningCompleted: !!r.eveningCompleted, at: `${date}T12:00:00.000Z` } } })
  }
  // Only what is new here, so opening the app does not resend everything.
  const have = loadDays(uid)
  const fresh = Object.fromEntries(Object.entries(incoming).filter(([d, e]) => isDateString(d) &&
    (!have[d] || JSON.stringify(mergeEntry(have[d], e)) !== JSON.stringify(mergeEntry(have[d], {})))))
  if (Object.keys(fresh).length && !putDays(fresh, { unsent: true, uid })) return
  try { [OLD_JOURNAL, OLD_ROUTINES].forEach(k => localStorage.removeItem(k)) } catch { /* private mode */ }
}
