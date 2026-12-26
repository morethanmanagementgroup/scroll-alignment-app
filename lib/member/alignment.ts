// ============================================================
// The 33-day alignment: eleven days of clearing, eleven of building,
// eleven of keeping. It opens January 1, 2027; anyone who joins later
// starts on the day they join. A missed day is simply passed.
// The closing reading is computed on the member's device.
// ============================================================
import { energyOf, SESSION_KEYS } from './day'
import { addDays, daysBetween, returningWords, type Days } from './year'

export const OPENS = '2027-01-01'
export const LENGTH = 33

export const PARTS = [
  { name: 'Clearing', line: 'Eleven days of setting things down.' },
  { name: 'Building', line: 'Eleven days of putting something in the space.' },
  { name: 'Keeping', line: 'Eleven days of making it yours.' },
] as const

export const PRACTICES: { title: string; how: string }[] = [
  // Clearing
  { title: 'Name what you are leaving', how: 'Write one sentence that begins “I am done carrying”. Keep it somewhere you can find on day 33.' },
  { title: 'Empty one small space', how: 'A drawer, a bag, a corner. Finish it today, however small it has to be.' },
  { title: 'Take ten quiet minutes', how: 'Sit without a phone, music or a goal. Let it be boring.' },
  { title: 'Release one promise', how: 'Find something you said yes to and no longer mean. Tell the person kindly.' },
  { title: 'Clear the noise', how: 'Mute, unfollow or unsubscribe from five things that leave you feeling smaller.' },
  { title: 'Answer the one you avoid', how: 'A message, a bill, a call. Open it today. You only have to begin.' },
  { title: 'Put down an old story', how: 'Write the sentence you repeat about yourself. Then write one time it was not true.' },
  { title: 'Spend an hour unreachable', how: 'Pick the hour, tell whoever needs to know, and put the phone in another room.' },
  { title: 'Forgive something small', how: 'Not the big one. Choose something light enough to set down today.' },
  { title: 'Give one thing away', how: 'Something useful, to someone who will use it.' },
  { title: 'Look at the cleared ground', how: 'Name three things that feel lighter than they did eleven days ago.' },
  // Building
  { title: 'Choose one thing to build', how: 'One habit, project or relationship. Say in a sentence what it would look like by day 33.' },
  { title: 'Make it ten minutes long', how: 'Shrink the thing you chose until it fits in ten minutes. Then do those ten minutes.' },
  { title: 'Give it a place', how: 'Decide where it happens. Set that place up tonight so tomorrow is easy.' },
  { title: 'Give it an hour', how: 'Attach it to something you already do every day, just before or just after.' },
  { title: 'Do it badly', how: 'Ten minutes, no fixing. Today only counts if you let it be rough.' },
  { title: 'Tell one person', how: 'Someone who will ask you about it next week.' },
  { title: 'Remove one obstacle', how: 'Notice what stopped you most this week. Change one thing about it.' },
  { title: 'Stay ten minutes longer', how: 'Only if it feels good. If it does not, ten minutes is still the whole practice.' },
  { title: 'Ask for help', how: 'One clear question, to one person who knows more than you.' },
  { title: 'Rest on purpose', how: 'No building today. Rest because you planned it, not because you ran out.' },
  { title: 'Show what you have', how: 'Let someone see it unfinished. Listen, and say thank you.' },
  // Keeping
  { title: 'Decide what stays', how: 'Look back at the last 22 days. Pick the one practice you would miss.' },
  { title: 'Find your smallest version', how: 'Write down what you will still do on your worst day.' },
  { title: 'Protect the hour', how: 'Put it on your calendar for the next four weeks, like any other appointment.' },
  { title: 'Plan the missed day', how: 'You will miss one. Write the sentence you will say to yourself when you return.' },
  { title: 'Thank your body', how: 'Give it one thing it has been asking for: sleep, water, a walk, a stretch.' },
  { title: 'Thank a person', how: 'Tell someone exactly what they made easier this month.' },
  { title: 'Teach it', how: 'Explain what has helped you to one person, in a few plain sentences.' },
  { title: 'Return to a hard day', how: 'Find a low day in your sky and read what you wrote. Answer it kindly.' },
  { title: 'Say who you are now', how: 'Finish this sentence three times: “I am someone who”.' },
  { title: 'Write to yourself in summer', how: 'Four lines to the person you will be six months from now.' },
  { title: 'Close the circle', how: 'Go back to the sentence you wrote on day 1. Read it aloud, then write what is true today.' },
]

export const partOf = (n: number) => Math.min(2, Math.floor((n - 1) / 11))

/** The date this member's 33 days began or will begin; null when not joined. */
export function startOf(days: Days): string | null {
  let latest: { start: string | null; at: string } | undefined
  for (const e of Object.values(days)) if (e.begin && (!latest || e.begin.at > latest.at)) latest = e.begin
  return latest?.start ?? null
}
export const startIfJoined = (today: string) => (today < OPENS ? OPENS : today)

export interface Progress { start: string; end: string; day: number; state: 'before' | 'during' | 'after'; done: number[] }

export function progress(days: Days, today: string): Progress | null {
  const start = startOf(days)
  if (!start) return null
  const day = daysBetween(start, today) + 1
  const done: number[] = []
  for (let n = 1; n <= LENGTH; n++) if (days[addDays(start, n - 1)]?.practice?.done) done.push(n)
  return { start, end: addDays(start, LENGTH - 1), day, state: day < 1 ? 'before' : day > LENGTH ? 'after' : 'during', done }
}

export interface Closing {
  kept: number
  strongest: number | null
  energy: { first: number; last: number } | null
  words: string[]
  opening: string | null
  ending: string | null
}

/** What the 33 days show. Each part is left out when there is too little to say. */
export function closing(days: Days, start: string): Closing {
  const at = (n: number) => days[addDays(start, n - 1)]
  const all = Array.from({ length: LENGTH }, (_, i) => i + 1)
  const parts = [0, 1, 2].map(p => all.filter(n => partOf(n) === p))
  const kept = parts.map(p => p.filter(n => at(n)?.practice?.done).length)
  const top = Math.max(...kept)
  const average = (p: number[]) => {
    const v = p.map(n => energyOf(at(n))).filter((e): e is number => e !== null)
    return v.length >= 4 ? v.reduce((s, e) => s + e, 0) / v.length : null
  }
  const first = average(parts[0]), last = average(parts[2])
  const during: Days = {}
  for (const n of all) if (at(n)) during[addDays(start, n - 1)] = at(n)
  const written = all.flatMap(n => SESSION_KEYS.map(k => at(n)?.journal?.[k]?.response?.trim()).filter((t): t is string => !!t))
  return {
    kept: kept.reduce((s, k) => s + k, 0),
    strongest: top > 0 && kept.filter(k => k === top).length === 1 ? kept.indexOf(top) : null,
    energy: first !== null && last !== null ? { first, last } : null,
    words: returningWords(during, 3, 5).map(w => w.word),
    opening: written.length > 1 ? written[0] : null,
    ending: written.length > 1 ? written[written.length - 1] : null,
  }
}
