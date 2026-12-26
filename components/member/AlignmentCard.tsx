'use client'
import Link from 'next/link'
import { LENGTH, partOf, PARTS, PRACTICES, progress } from '@/lib/member/alignment'
import { putDays } from '@/lib/member/store'
import { addDays, type Days } from '@/lib/member/year'
import { formatDateShort } from '@/lib/storage'

/** The 33 days on Today: an invitation, today's practice, or the closing reading. */
export default function AlignmentCard({ days, today }: { days: Days; today: string }) {
  const p = progress(days, today)
  // Finished a while ago: the page is still under More.
  if (p?.state === 'after' && today > addDays(p.end, 7)) return null
  const done = !!days[today]?.practice?.done
  const now = p?.state === 'during' ? PRACTICES[p.day - 1] : null
  return (
    <section className="m-band bg-[#3a2a20]">
      <div className="m-in m-two">
        <div>
          <h2 className="m-h2">
            {now ? now.title : p?.state === 'after' ? 'Your 33 days are complete' : p ? `Your 33 days begin ${formatDateShort(p.start)}` : 'The 33-day alignment'}
          </h2>
          <p className="mt-3 text-[17px]">
            {now ? now.how : p?.state === 'after' ? 'Your closing reading is ready, made from your own days.'
              : p ? 'You are in. Your first practice will be waiting here.' : 'One small practice a day: eleven of clearing, eleven of building, eleven of keeping. Miss a day and carry on.'}
          </p>
        </div>
        <div>
          {now && p && <p className="mb-4">Day {p.day} of {LENGTH}, {PARTS[partOf(p.day)].name.toLowerCase()}</p>}
          <div className="flex flex-wrap gap-2.5">
            {now && <PracticeButton done={done} today={today} />}
            <Link href="/alignment" className={`m-btn ${now ? '' : 'm-btn-gold'}`}>{p?.state === 'after' ? 'Read it' : 'See the 33 days'}</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export function PracticeButton({ done, today }: { done: boolean; today: string }) {
  return (
    <button className="m-btn m-btn-gold" aria-pressed={done}
      onClick={() => putDays({ [today]: { practice: { done: !done, at: new Date().toISOString() } } }, { unsent: true })}>
      {done ? 'Kept. Tap to undo' : 'I kept today’s practice'}
    </button>
  )
}
