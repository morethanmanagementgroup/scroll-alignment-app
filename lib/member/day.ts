// ============================================================
// One member day: check-in, the day's move, journal sessions and rituals.
// Pure functions shared by the browser store and /api/me/days.
// Each part carries its own time, so edits from two devices merge part by
// part and the newest version of each part wins.
// ============================================================
import type { JournalSession, RoutineItem } from '../types'

export type SessionKey = 'morning' | 'afternoon' | 'evening'
export const SESSION_KEYS: SessionKey[] = ['morning', 'afternoon', 'evening']

export interface DayRoutine {
  morning: RoutineItem[]
  evening: RoutineItem[]
  morningCompleted: boolean
  eveningCompleted: boolean
  at: string
}

export interface DayEntry {
  /** How the member arrived, 1 to 5. */
  arrive?: { energy: number; at: string }
  /** The day's one move, and whether they did it. */
  move?: { status: 'done' | 'skipped'; text: string; at: string }
  journal?: Partial<Record<SessionKey, JournalSession>>
  routine?: DayRoutine
  /** Joined (or left, when start is null) the 33-day alignment on this day. */
  begin?: { start: string | null; at: string }
  /** The day's 33-day practice. */
  practice?: { done: boolean; at: string }
}

export const MAX_TEXT = 20000
const MAX_ITEMS = 40

export function isDateString(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(v + 'T00:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v
}

const newer = <T extends { at: string }>(a?: T, b?: T): T | undefined => (!a ? b : !b ? a : b.at > a.at ? b : a)

/** Combine two versions of the same day. Never drops a part only one side has. */
export function mergeEntry(a: DayEntry, b: DayEntry): DayEntry {
  const out: DayEntry = {}
  const arrive = newer(a.arrive, b.arrive); if (arrive) out.arrive = arrive
  const move = newer(a.move, b.move); if (move) out.move = move
  const routine = newer(a.routine, b.routine); if (routine) out.routine = routine
  const begin = newer(a.begin, b.begin); if (begin) out.begin = begin
  const practice = newer(a.practice, b.practice); if (practice) out.practice = practice
  const journal: DayEntry['journal'] = {}
  for (const k of SESSION_KEYS) {
    const x = a.journal?.[k], y = b.journal?.[k]
    const s = !x ? y : !y ? x : y.completedAt > x.completedAt ? y : x
    if (s) journal[k] = s
  }
  if (Object.keys(journal).length) out.journal = journal
  return out
}

/** A day is lit when the member did something, not only checked in. */
export function isLit(e: DayEntry | undefined | null): boolean {
  if (!e) return false
  return e.move?.status === 'done'
    || !!e.practice?.done
    || SESSION_KEYS.some(k => !!e.journal?.[k]?.completedAt)
    || !!e.routine?.morningCompleted
    || !!e.routine?.eveningCompleted
}

/** Energy for the day: the check-in, else the average of the journal ratings. */
export function energyOf(e: DayEntry | undefined | null): number | null {
  if (!e) return null
  if (e.arrive) return e.arrive.energy
  const r = SESSION_KEYS.map(k => e.journal?.[k]?.energyRating).filter((n): n is number => typeof n === 'number')
  return r.length ? Math.max(1, Math.min(5, Math.round(r.reduce((s, n) => s + n, 0) / r.length))) : null
}

export type Step = 'arrive' | 'move' | 'reflect' | 'done'
export function stepOf(e: DayEntry | undefined | null): Step {
  if (e?.journal?.evening?.completedAt) return 'done'
  if (e?.move) return 'reflect'
  return e?.arrive ? 'move' : 'arrive'
}

// ── Validation of what a browser sends ───────────────────────
type Obj = Record<string, unknown>
const obj = (v: unknown): Obj | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null)
const text = (v: unknown, max = MAX_TEXT) => (typeof v === 'string' ? v.slice(0, max) : '')
const rating = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(1, Math.min(5, Math.round(v))) : null)
/** ISO time, never in the future: a wrong device clock must not win every later merge. */
function time(v: unknown, now: number): string {
  const t = typeof v === 'string' ? Date.parse(v) : NaN
  return new Date(Number.isNaN(t) ? 0 : Math.min(t, now)).toISOString()
}
const items = (v: unknown): RoutineItem[] => (Array.isArray(v) ? v : []).slice(0, MAX_ITEMS).flatMap((x, i) => {
  const o = obj(x)
  return o && typeof o.label === 'string' ? [{ id: text(o.id, 80) || `item-${i}`, label: text(o.label, 300), completed: o.completed === true, order: i }] : []
})

export function sanitizeEntry(input: unknown, now = Date.now()): DayEntry {
  const o = obj(input) ?? {}
  const out: DayEntry = {}
  const a = obj(o.arrive), energy = rating(a?.energy)
  if (a && energy) out.arrive = { energy, at: time(a.at, now) }
  const m = obj(o.move)
  if (m && (m.status === 'done' || m.status === 'skipped')) out.move = { status: m.status, text: text(m.text, 500), at: time(m.at, now) }
  const b = obj(o.begin)
  if (b && (b.start === null || isDateString(b.start))) out.begin = { start: b.start as string | null, at: time(b.at, now) }
  const p = obj(o.practice)
  if (p) out.practice = { done: p.done === true, at: time(p.at, now) }
  const j = obj(o.journal)
  if (j) {
    const journal: DayEntry['journal'] = {}
    for (const k of SESSION_KEYS) {
      const s = obj(j[k])
      if (s && s.completedAt) journal[k] = { energyRating: rating(s.energyRating) ?? 3, response: text(s.response), completedAt: time(s.completedAt, now) }
    }
    if (Object.keys(journal).length) out.journal = journal
  }
  const r = obj(o.routine)
  if (r) out.routine = {
    morning: items(r.morning), evening: items(r.evening),
    morningCompleted: r.morningCompleted === true, eveningCompleted: r.eveningCompleted === true, at: time(r.at, now),
  }
  return out
}
