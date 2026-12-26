// Two Scrolls: two life paths side by side, and the number they make together.
// Computed on the device. The other person's name and birthday are never
// sent or stored.
import { calculateLifePathNumber, reduceNumber } from '../numerology'
import { isDateString } from './day'

const TOGETHER: Record<number, { title: string; line: string }> = {
  1: { title: 'two people who begin things', line: 'You give each other the nerve to go first. Agree on who leads this time, and let it change.' },
  2: { title: 'a listening pair', line: 'You soften each other. The honest sentence matters more here, because both of you will feel it coming.' },
  3: { title: 'a lively pair', line: 'Ideas arrive quickly and so does laughter. Pick one of the ideas and finish it together.' },
  4: { title: 'a building pair', line: 'You make things that last. Leave room in the plan for a day with no plan.' },
  5: { title: 'a restless pair', line: 'You bring each other movement. Choose one thing that stays the same, so everything else can change.' },
  6: { title: 'a home-making pair', line: 'Care comes easily between you. Ask before helping, and let yourselves be helped.' },
  7: { title: 'a quiet, deep pair', line: 'You can sit in silence and mean it. Say out loud what you assume the other already knows.' },
  8: { title: 'a powerful pair', line: 'You raise each other’s ambition. Decide together what enough looks like.' },
  9: { title: 'a generous pair', line: 'You make room for other people. Keep some of that room for the two of you.' },
  11: { title: 'an intuitive pair', line: 'You pick up on each other quickly. Check what you sensed before you act on it.' },
  22: { title: 'a pair that builds at scale', line: 'You could make something large together. Start with the part you can finish this month.' },
  33: { title: 'a teaching pair', line: 'People learn from watching the two of you. Be as patient with each other as you are with them.' },
}

export function pairOf(mine: number, theirBirthday: string, today: string) {
  if (!isDateString(theirBirthday) || theirBirthday > today || theirBirthday < '1900-01-01') return null
  const theirs = calculateLifePathNumber(theirBirthday)
  const together = reduceNumber(mine + theirs)
  return { mine, theirs, together, ...TOGETHER[together] }
}
