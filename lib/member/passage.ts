// The complete reading as chapters, and which passage to bring into a day.
import type { FullScrollReport } from '../types'

export type ReadingNotes = Record<string, 'y' | 'n'>

export const TEXT_CHAPTERS = [
  ['openingMessage', 'The opening'],
  ['lifePathBreakdown', 'Your life path'],
  ['chineseZodiacBreakdown', 'Your year sign'],
  ['strengthPattern', 'Your strength'],
  ['shadowPattern', 'Your shadow'],
  ['businessPattern', 'Work'],
  ['moneyPattern', 'Money'],
  ['relationshipPattern', 'Love'],
  ['bodyDisciplinePattern', 'Body'],
  ['currentSeason', 'Your season now'],
  ['spiritualAssignment', 'Your assignment'],
] as const
export type ChapterKey = (typeof TEXT_CHAPTERS)[number][0]

/** Opening sentences up to about 220 characters, always whole sentences. */
export function excerpt(text: string, max = 220): string {
  const s = text.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["”’]?|[^.!?]+$/g) ?? []
  let out = ''
  for (const x of s) {
    if (out && (out + x).length > max) break
    out += x
  }
  return out.trim()
}

/** Chapters marked "That's me" come first; "Not quite" chapters stay out. */
export function passageFor(report: FullScrollReport, notes: ReadingNotes, dayNumber: number): { title: string; text: string } | null {
  const has = TEXT_CHAPTERS.filter(([k]) => typeof report[k] === 'string' && report[k].trim())
  const yes = has.filter(([k]) => notes[k] === 'y')
  const pool = yes.length ? yes : has.filter(([k]) => notes[k] !== 'n')
  if (!pool.length) return null
  const [key, title] = pool[((dayNumber % pool.length) + pool.length) % pool.length]
  return { title, text: excerpt(report[key]) }
}
