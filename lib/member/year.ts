// ============================================================
// The member's year as a sky: 12 rings of about 30 days, one star per day.
// Also the patterns shown on My Sky. All computed on the member's device.
// ============================================================
import { energyOf, isLit, SESSION_KEYS, type DayEntry } from './day'

export type Days = Record<string, DayEntry>

const DAY = 86400000
const utc = (d: string) => Date.parse(d + 'T00:00:00Z')
export const addDays = (d: string, n: number) => new Date(utc(d) + n * DAY).toISOString().slice(0, 10)
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / DAY)

/** Same calendar day `n` years on (Feb 29 becomes Mar 1). */
function addYears(d: string, n: number): string {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(Date.UTC(y + n, m - 1, day)).toISOString().slice(0, 10)
}

/** The membership year that contains `today`, counted from the first day. */
export function yearWindow(start: string, today: string): { start: string; length: number; index: number } {
  let n = 0
  while (addYears(start, n + 1) <= today) n++
  const s = addYears(start, n)
  return { start: s, length: daysBetween(s, addYears(start, n + 1)), index: n }
}

/** Where star `i` sits: ring 0 to 11 and an angle in radians (0 at the top, clockwise). */
export function starPosition(i: number): { ring: number; angle: number } {
  const per = 30.42
  const ring = Math.min(11, Math.floor(i / per))
  const slot = i - Math.ceil(ring * per)
  return { ring, angle: ((slot + ring * 2.3) / 32) * Math.PI * 2 }
}

export function litCount(days: Days, from?: string, to?: string): number {
  return Object.entries(days).filter(([d, e]) => isLit(e) && (!from || d >= from) && (!to || d <= to)).length
}

export interface WeekdayEnergy { weekday: number; average: number | null; count: number }

export function weekdayEnergy(days: Days): WeekdayEnergy[] {
  const sum = Array(7).fill(0), n = Array(7).fill(0)
  for (const [d, e] of Object.entries(days)) {
    const v = energyOf(e)
    if (v === null) continue
    const w = new Date(d + 'T00:00:00Z').getUTCDay()
    sum[w] += v; n[w]++
  }
  return [1, 2, 3, 4, 5, 6, 0].map(w => ({ weekday: w, average: n[w] ? sum[w] / n[w] : null, count: n[w] }))
}

/**
 * Highest and lowest weekday, only when there is enough to say so: every
 * weekday checked in at least twice, and a gap of half a point or more.
 */
export function energyPattern(rows: WeekdayEnergy[]): { high: number; low: number } | null {
  if (rows.some(r => r.count < 2 || r.average === null)) return null
  const s = [...rows].sort((a, b) => a.average! - b.average!)
  const low = s[0], high = s[s.length - 1]
  return high.average! - low.average! >= 0.5 ? { high: high.weekday, low: low.weekday } : null
}

const WORD = new RegExp('\\p{L}{4,}', 'gu')
const STOP = new Set(('about above after again against almost already also although always another anything around away back because been before being below better between both cannot could didn does doesn doing done down during each else enough even ever every everyone everything feel feeling feels felt first from further gave getting give going gone good have having here hers herself himself into itself just keep know last later less like little made make making many maybe might more most much must myself need never next nothing only other ourselves over really same seem should since some someone something still such sure take than that their them themselves then there these they thing things think this those though through time today together tomorrow tonight took toward under until upon very want wanted wants was wasn well went were what when where which while will with within without would yesterday your yours yourself').split(' '))

/** Words written on at least three different days, most frequent first. */
export function returningWords(days: Days, min = 3, max = 10): { word: string; days: number }[] {
  const count = new Map<string, number>()
  for (const e of Object.values(days)) {
    const seen = new Set<string>()
    for (const k of SESSION_KEYS) {
      for (const w of (e.journal?.[k]?.response ?? '').toLowerCase().match(WORD) ?? []) if (!STOP.has(w)) seen.add(w)
    }
    seen.forEach(w => count.set(w, (count.get(w) ?? 0) + 1))
  }
  return Array.from(count, ([word, n]) => ({ word, days: n })).filter(x => x.days >= min)
    .sort((a, b) => b.days - a.days || a.word.localeCompare(b.word)).slice(0, max)
}

/** Moon phase from the mean synodic month: lit fraction 0 to 1, and whether it is growing. */
export function moonPhase(at: Date): { fraction: number; waxing: boolean } {
  const p = ((((at.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / DAY) % 29.530588) + 29.530588) % 29.530588 / 29.530588
  return { fraction: (1 - Math.cos(2 * Math.PI * p)) / 2, waxing: p < 0.5 }
}
