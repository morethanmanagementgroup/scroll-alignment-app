'use client'
import { useState } from 'react'
import PaidGate from '@/components/auth/PaidGate'
import { PracticeButton } from '@/components/member/AlignmentCard'
import MemberShell from '@/components/member/MemberShell'
import SaveNote from '@/components/member/SaveNote'
import { closing, LENGTH, OPENS, partOf, PARTS, PRACTICES, progress, startIfJoined } from '@/lib/member/alignment'
import { useDays, useNow } from '@/lib/member/hooks'
import { putDays } from '@/lib/member/store'
import { addDays, type Days } from '@/lib/member/year'
import { formatDate } from '@/lib/storage'

const short = (d: string) => formatDate(d).split(', ')[1]

function AlignmentPage() {
  const { today } = useNow()
  const days = useDays()
  const p = progress(days, today)
  const [leaving, setLeaving] = useState(false)
  const begin = (start: string | null) => {
    putDays({ [today]: { begin: { start, at: new Date().toISOString() } } }, { unsent: true })
    setLeaving(false)
  }
  const start = p?.start ?? startIfJoined(today)
  const practice = p?.state === 'during' ? PRACTICES[p.day - 1] : null

  return (
    <MemberShell>
      <section className="m-step">
        <div className="m-in m-two py-6">
          <div>
            {!p && (
              <>
                <h1 className="m-h1">The 33-day alignment</h1>
                <p className="mb-6 mt-4 max-w-[52ch] text-[17px]">
                  {today <= OPENS ? 'It opens January 1.' : 'Your 33 days start the day you join.'} One small practice a day, and a closing reading made from your own days. Miss a day and carry on.
                </p>
                <button className="m-btn m-btn-gold" onClick={() => begin(startIfJoined(today))}>{today < OPENS ? 'Join the 33 days' : 'Begin today'}</button>
              </>
            )}
            {p?.state === 'before' && (
              <>
                <h1 className="m-h1">You are in</h1>
                <p className="mt-4 text-[17px]">Your 33 days run from {short(p.start)} to {short(p.end)}. The first practice opens on day one.</p>
              </>
            )}
            {p && practice && (
              <>
                <p>Day {p.day} of {LENGTH}, {PARTS[partOf(p.day)].name.toLowerCase()}</p>
                <h1 className="m-h1 mt-1.5">{practice.title}</h1>
                <p className="mb-6 mt-4 max-w-[52ch] text-[17px]">{practice.how}</p>
                <PracticeButton done={!!days[today]?.practice?.done} today={today} />
              </>
            )}
            {p?.state === 'after' && (
              <>
                <h1 className="m-h1">You closed the circle</h1>
                <p className="mb-6 mt-4 text-[17px]">{short(p.start)} to {short(p.end)}. Your closing reading is below.</p>
                <button className="m-btn" onClick={() => begin(today)}>Begin another 33 days</button>
              </>
            )}
            {p && <SaveNote className="mt-5 text-[15px]" />}
          </div>
          <Dots start={start} today={today} done={p?.done ?? []} day={p?.day ?? 0} />
        </div>
      </section>

      {p?.state === 'after' && <ClosingReading days={days} start={p.start} />}

      <section className="m-band">
        <div className="m-in m-cols">
          {PARTS.map((part, i) => (
            <div key={part.name} className="m-item">
              <h2 className="m-h3 mb-1">{part.name}</h2>
              <p className="m-soft mb-4">{part.line}</p>
              <ol className="space-y-2">
                {PRACTICES.slice(i * 11, i * 11 + 11).map((x, k) => {
                  const n = i * 11 + k + 1
                  const open = !!p && n <= p.day
                  return (
                    <li key={n} className="flex gap-3">
                      <span className="w-6 shrink-0 text-right text-scroll-gold">{n}</span>
                      <span className={open ? '' : 'm-soft'}>
                        {open ? x.title : `Opens ${short(addDays(start, n - 1))}`}{p?.done.includes(n) ? ', kept' : ''}
                      </span>
                    </li>
                  )
                })}
              </ol>
            </div>
          ))}
        </div>
        {p && p.state !== 'after' && (
          <div className="m-in mt-10">
            {leaving ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="mr-2">Your stars and your writing stay. Only the 33-day count stops.</p>
                <button className="m-btn" onClick={() => begin(null)}>Stop the 33 days</button>
                <button className="m-btn" onClick={() => setLeaving(false)}>Keep going</button>
              </div>
            ) : <button className="m-soft min-h-[44px] underline underline-offset-4" onClick={() => setLeaving(true)}>Stop the 33 days</button>}
          </div>
        )}
      </section>
    </MemberShell>
  )
}

function Dots({ start, today, done, day }: { start: string; today: string; done: number[]; day: number }) {
  return (
    <div className="grid max-w-[440px] grid-cols-11 gap-2" role="img" aria-label={day > 0 ? `${done.length} of ${LENGTH} practices kept` : `${LENGTH} days in three parts of eleven`}>
      {Array.from({ length: LENGTH }, (_, i) => {
        const kept = done.includes(i + 1), now = addDays(start, i) === today && day > 0
        return (
          <span key={i} className={`grid aspect-square place-items-center rounded-full border-[1.5px] border-[#0b0a08] text-[13px] ${kept ? 'bg-[#0b0a08] text-[#f7f1e4]' : ''} ${now ? 'outline outline-2 outline-offset-2 outline-[#0b0a08]' : ''}`}>{i + 1}</span>
        )
      })}
    </div>
  )
}

function ClosingReading({ days, start }: { days: Days; start: string }) {
  const c = closing(days, start)
  const shift = c.energy ? c.energy.last - c.energy.first : 0
  return (
    <section className="m-band bg-[#1c2e5a]">
      <div className="m-in">
        <h2 className="m-h2">What your 33 days show</h2>
        <div className="mt-7 m-cols">
          <div className="m-item">
            <div className="m-big">{c.kept}</div>
            <p className="mt-2">{c.kept === 1 ? 'practice' : 'practices'} kept out of {LENGTH}. {c.kept === 0 ? 'The door is still open, whenever you want it.' : c.strongest !== null ? `You showed up most for ${PARTS[c.strongest].name.toLowerCase()}.` : ''}</p>
          </div>
          <div className="m-item">
            <h3 className="m-h3 mb-2">{!c.energy ? 'How you arrived' : shift >= 0.3 ? 'You arrived with more at the end' : shift <= -0.3 ? 'You arrived with less at the end' : 'You arrived about the same'}</h3>
            <p>{c.energy ? `Your average energy was ${c.energy.first.toFixed(1)} in the first eleven days and ${c.energy.last.toFixed(1)} in the last eleven, out of 5.${shift <= -0.3 ? ' That is worth some rest, not a verdict.' : ''}`
              : 'There were too few check-ins at the start and end to compare. Your next 33 days can show it.'}</p>
          </div>
          <div className="m-item">
            <h3 className="m-h3 mb-2">Words you returned to</h3>
            <p>{c.words.length ? c.words.join(', ') : 'No single word came back on three different days.'}</p>
          </div>
        </div>
        {c.opening && c.ending && (
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            <div><p className="mb-2">The first thing you wrote</p><p className="m-say break-words">{c.opening}</p></div>
            <div><p className="mb-2">The last thing you wrote</p><p className="m-say break-words">{c.ending}</p></div>
          </div>
        )}
      </div>
    </section>
  )
}

export default function AlignmentPageGated() {
  return <PaidGate need="membership"><AlignmentPage /></PaidGate>
}
