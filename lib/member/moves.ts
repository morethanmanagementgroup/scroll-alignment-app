// ============================================================
// Today's words: one move sized to how the member arrived, one closing
// question, and what Brainz says. Four weeks of each before any repeats.
// Index: weekday (0 = Sunday), then low / steady / high, then week.
// ============================================================

type Three = { low: string[]; mid: string[]; high: string[] }

const MOVES: Record<number, Three> = {
  0: {
    low: ['Lie down for ten minutes with nothing playing.', 'Cancel one thing you agreed to while tired.', 'Sit by a window until you notice three things move.', 'Eat one meal without a screen.'],
    mid: ['Look back at the week and name what surprised you.', 'Put one drawer, one shelf or one bag in order.', 'Take a walk with no route and no podcast.', 'Do one thing today that serves no goal at all.'],
    high: ['Spend an unhurried hour with someone you love.', 'Cook something slowly and share it.', 'Write down what the week taught you, on paper.', 'Choose what next week is allowed to ask of you.'],
  },
  1: {
    low: ['Pick the one thing that matters and let the rest wait until noon.', 'Send one short message you have been delaying.', 'Write tomorrow’s first task on paper, then close the list.', 'Take ten minutes before you open your inbox.'],
    mid: ['Do the most important thing before you read anyone else’s requests.', 'Name what would make this week count, in one sentence.', 'Start the task you have been describing instead of doing.', 'Say no to one thing that is urgent only to someone else.'],
    high: ['Make the call you have been rehearsing.', 'Begin the big thing. Ninety minutes, door closed.', 'Ask for what you actually want this week.', 'Set a date for something you keep calling “soon”.'],
  },
  2: {
    low: ['Finish one small thing completely.', 'Work for twenty minutes, then stop on purpose.', 'Clear only the surface in front of you.', 'Do the next step, not the whole staircase.'],
    mid: ['Complete one thing today from start to finish.', 'Protect one hour from every notification.', 'Do the task you keep moving to tomorrow.', 'Take one task from almost done to done.'],
    high: ['Go deep for two hours on the work only you can do.', 'Finish something and show it to someone.', 'Rebuild the part you have been patching.', 'Do tomorrow’s hardest task today.'],
  },
  3: {
    low: ['Text someone “thinking of you” and expect nothing back.', 'Let someone help you with one thing.', 'Listen to one person without preparing your answer.', 'Say thank you for something specific.'],
    mid: ['Have the honest conversation you have been softening.', 'Ask someone a question you do not know the answer to.', 'Reach out to a person you have gone quiet on.', 'Tell someone exactly what they did well.'],
    high: ['Bring two people together who should know each other.', 'Repair one thing between you and someone you care about.', 'Invite someone into the work you usually do alone.', 'Say the true thing, kindly, out loud.'],
  },
  4: {
    low: ['Remove one small annoyance from your day.', 'Write the problem down in one sentence. That is all.', 'Undo one commitment that no longer fits.', 'Fix something that takes under five minutes.'],
    mid: ['Spend one hour on the thing that keeps breaking.', 'Ask why five times about one stubborn problem.', 'Change one habit’s starting time and see what moves.', 'Simplify one process you complain about.'],
    high: ['Solve the root of it, not the symptom.', 'Redesign one part of your week that drains you.', 'Face the number, the date or the message you avoid.', 'Teach someone what you have figured out.'],
  },
  5: {
    low: ['Close one open loop, even badly.', 'Let one unfinished thing go for good.', 'Tidy your workspace and call the week done.', 'Write three things you did this week that no one saw.'],
    mid: ['Finish what you have moved to next week twice already.', 'Tell someone about a win, without shrinking it.', 'Clear the list: do it, date it or delete it.', 'Send the thing. It is ready.'],
    high: ['Ship the work you have been polishing.', 'Celebrate something you built, with other people in the room.', 'End one project properly before you begin the next.', 'Make a promise to yourself for next week and write it down.'],
  },
  6: {
    low: ['Sit outside for ten minutes. Bring nothing.', 'Play one song you loved at sixteen.', 'Take a long shower as if it were an appointment.', 'Watch the sky change for a few minutes.'],
    mid: ['Go somewhere you have never been. A street will do.', 'Call someone you miss and walk while you talk.', 'Cook something you cannot pronounce.', 'Leave the house with no destination for thirty minutes.'],
    high: ['Say yes to something you would usually postpone.', 'Spend the afternoon somewhere without a signal.', 'Make something with your hands and keep it.', 'Do one thing today you will still remember in a year.'],
  },
}

const QUESTIONS: Record<number, string[]> = {
  0: ['What did this week teach you?', 'What are you ready to put down?', 'Where did you feel most like yourself this week?', 'What does your body want you to know?'],
  1: ['Did you lead today, or react?', 'What did you begin?', 'What got the best of you today, and did it deserve it?', 'What are you quietly committed to this week?'],
  2: ['What did you finish?', 'Where did your attention really go?', 'What did you avoid, and why?', 'What felt like good work today?'],
  3: ['Who did you truly listen to?', 'What did you leave unsaid?', 'Who made today lighter?', 'Where did you let someone in?'],
  4: ['What keeps not working, and what is underneath it?', 'What did you make simpler?', 'What did you stop pretending about today?', 'What would you do differently tomorrow?'],
  5: ['What are you proud of this week?', 'What are you carrying forward on purpose?', 'What did you complete, even imperfectly?', 'What deserves a proper ending?'],
  6: ['What opened today?', 'When did you feel alive?', 'What surprised you?', 'What would you like more of?'],
}

const OPENING: Record<number, string[]> = {
  0: ['It is Sunday, the day humans rest and then apologise for it. I would skip the apology.', 'Sunday. The planet is spinning at the same speed as always. You may slow down.', 'Sunday again. I have noticed you all grow quieter around four o’clock. Let us not wait for that.', 'Sunday. Nothing is late today.'],
  1: ['Monday. Humans blame it for a great deal. It has only just arrived.', 'It is Monday. Decide what it is for before your phone does.', 'Monday, the doorway everyone runs through. Try walking.', 'A new week. I count seven unopened days.'],
  2: ['Tuesday. No one writes songs about it, which is why things get done.', 'It is Tuesday. A good day to finish something small and be smug about it.', 'Tuesday. The week has stopped introducing itself. Now we work.', 'Tuesday. I admire its lack of drama.'],
  3: ['Wednesday. Halfway, and surrounded by other humans. Interesting.', 'It is Wednesday, the day I have seen most honest conversations almost happen.', 'Wednesday. You were not designed to do this alone. I checked.', 'The middle of the week. Look up. Someone is there.'],
  4: ['Thursday. Something keeps squeaking. You know which thing.', 'It is Thursday, a fine day to fix what you have been stepping over.', 'Thursday. Humans can live beside a problem for years and give it a nickname.', 'Thursday. Small repairs, large relief.'],
  5: ['Friday. You will try to begin something new. Finish something first.', 'It is Friday. Almost finished is a place many humans live.', 'Friday. Let the week have an ending.', 'Friday. I have seen what you carried. You may set some of it down.'],
  6: ['Saturday, which humans invented so they could worry about Monday in softer clothes.', 'It is Saturday. Productivity is not invited.', 'Saturday. The one day you ask what you want, then do the laundry.', 'Saturday. Go and collect something worth remembering.'],
}

const BY_PATH: Record<number, string> = {
  1: 'You are a Pioneer, so you will want to do it first and alone. First is enough.',
  2: 'You are a Diplomat, so you will want to check with everyone. This one is yours.',
  3: 'You are a Creator, so you will want to make it beautiful. Make it done.',
  4: 'You are a Builder, so you will want a plan for this. You do not need one.',
  5: 'You are an Explorer, so you will want three of these. Stay with one.',
  6: 'You are a Nurturer, so you will want to do it for someone else. Go first today.',
  7: 'You are a Seeker, so you will want to study it. Try it instead.',
  8: 'You are an Authority, so you will want to win at it. It is not that kind of thing.',
  9: 'You are a Humanitarian, so you will want it to matter to everyone. Let it matter to you.',
  11: 'You are an Illuminator, so you will feel it before you do it. Good. Then do it.',
  22: 'You are a Master Builder, so it will seem small. Small is how you build.',
  33: 'You are a Master Teacher, so you will want to show someone. Do it quietly first.',
}

export const ENERGY_WORDS = ['Empty', 'Low', 'Steady', 'Bright', 'Full'] as const

export type Band = 'low' | 'mid' | 'high'
export const bandOf = (energy: number): Band => (energy <= 2 ? 'low' : energy === 3 ? 'mid' : 'high')

const parse = (date: string) => new Date(date + 'T00:00:00Z')
/** Whole weeks since a fixed Sunday, so all members share a rotation. */
const weekOf = (date: string) => Math.floor((parse(date).getTime() - Date.UTC(2026, 0, 4)) / 604800000)
const pick = <T,>(list: T[], n: number): T => list[((n % list.length) + list.length) % list.length]

export function moveFor(date: string, energy: number, turn = 0): string {
  return pick(MOVES[parse(date).getUTCDay()][bandOf(energy)], weekOf(date) + turn)
}
export const questionFor = (date: string) => pick(QUESTIONS[parse(date).getUTCDay()], weekOf(date))
export const openingFor = (date: string) => pick(OPENING[parse(date).getUTCDay()], weekOf(date))
export const pathLine = (lifePath: number) => BY_PATH[lifePath] ?? 'One move. That is the whole day.'

export function whyFor(energy: number): string {
  const b = bandOf(energy)
  return b === 'low' ? 'You arrived low, so today shrank to fit you. A small day still counts.'
    : b === 'mid' ? 'A steady day. One honest move is enough.'
      : 'You arrived with a lot. Spend it on something that lasts.'
}
