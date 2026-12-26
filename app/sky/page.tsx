'use client'
import { useMemo, useState } from 'react'
import PaidGate from '@/components/auth/PaidGate'
import MemberShell from '@/components/member/MemberShell'
import Stars from '@/components/member/Stars'
import { energyOf, isLit, SESSION_KEYS } from '@/lib/member/day'
import { useDays, useNow, useTheme } from '@/lib/member/hooks'
import { ENERGY_WORDS } from '@/lib/member/moves'
import { addDays, energyPattern, litCount, returningWords, weekdayEnergy, yearWindow } from '@/lib/member/year'
import { generateDailyScroll } from '@/lib/scrollEngine'
import { formatDate, storage } from '@/lib/storage'

const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const SESSION = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' } as const

function SkyPage() {
  const { today } = useNow()
  const days = useDays()
  const first = Object.keys(days).filter(d => d <= today).sort()[0] ?? today
  const current = yearWindow(first, today)
  const [back, setBack] = useState(0)
  const [picked, setPicked] = useState<string>()
  const year = useMemo(() => {
    let y = yearWindow(first, today)
    for (let i = 0; i < back; i++) y = yearWindow(first, addDays(y.start, -1))
    return y
  }, [first, today, back])
  const end = addDays(year.start, year.length - 1)
  const last = end < today ? end : today
  const date = picked && picked >= year.start && picked <= last ? picked : last
  const lit = litCount(days, year.start, last)
  const week = useMemo(() => weekdayEnergy(days), [days])
  const pattern = energyPattern(week)
  const words = useMemo(() => returningWords(days), [days])
  const checkIns = week.reduce((s, w) => s + w.count, 0)

  return (
    <MemberShell>
      <section className="m-band">
        <div className="m-in m-two">
          <svg className="m-wheel" viewBox="0 0 640 640" role="img" aria-label={`${lit} stars lit in this year of your sky. Use the day buttons to read each one.`}>
            <Stars days={days} start={year.start} length={year.length} today={today} cx={320} cy={320} inner={42} gap={24.5} scale={1.15} selected={date} onSelect={setPicked} />
          </svg>
          <div>
            <h1 className="m-h1">Your sky</h1>
            <p className="m-soft mb-6 mt-3.5 text-[17px]">
              Every ring is about a month. Every day you show up lights one star, brighter when you arrived with more. A missed day stays dark and costs you nothing.
            </p>
            <div className="m-big">{lit}</div>
            <p>{lit === 1 ? 'star' : 'stars'} lit since {formatDate(year.start).split(', ').slice(1).join(', ')}</p>
            {current.index > 0 && (
              <div className="mt-4 flex flex-wrap gap-2.5">
                <button className="m-btn" disabled={back >= current.index} onClick={() => { setBack(b => b + 1); setPicked(undefined) }}>Earlier year</button>
                <button className="m-btn" disabled={back === 0} onClick={() => { setBack(b => b - 1); setPicked(undefined) }}>Later year</button>
              </div>
            )}
            <DayDetail date={date} today={today} />
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button className="m-btn" disabled={date <= year.start} onClick={() => setPicked(addDays(date, -1))}>Previous day</button>
              <button className="m-btn" disabled={date >= last} onClick={() => setPicked(addDays(date, 1))}>Next day</button>
            </div>
          </div>
        </div>
      </section>

      <section className="m-band bg-[#1c2e5a]">
        <div className="m-in m-cols">
          <div>
            <h2 className="m-h2">{pattern ? `You arrive lowest on ${DAY[pattern.low]}s and highest on ${DAY[pattern.high]}s` : 'How your week feels'}</h2>
            {checkIns > 0 ? (
              <>
                <div className="m-bars">
                  {week.map(w => (
                    <div key={w.weekday} className={pattern && (w.weekday === pattern.high || w.weekday === pattern.low) ? 'hi' : ''}>
                      <span>{DAY[w.weekday].slice(0, 3)}</span>
                      <i style={{ width: `${((w.average ?? 0) / 5) * 100}%` }} />
                      <b>{w.average === null ? '' : w.average.toFixed(1)}</b>
                    </div>
                  ))}
                </div>
                <p className="mt-3.5 text-[15px]">
                  Average energy, 1 to 5, from your own check-ins.{pattern ? '' : ' A pattern needs at least two of every weekday, so give it a couple of weeks.'}
                </p>
              </>
            ) : <p className="mt-4">Each time you arrive on Today, your energy is added here. After about two weeks, the shape of your week starts to show.</p>}
          </div>
          <div>
            <h2 className="m-h2">Words you keep returning to</h2>
            {words.length ? (
              <>
                <p className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 font-display leading-tight">
                  {words.map(w => <span key={w.word} style={{ fontSize: 24 + Math.round((w.days / words[0].days) * 22) }}>{w.word}</span>)}
                </p>
                <p className="mt-4 text-[15px]">Each of these appears on three or more different days. They are counted on this device, from your own pages.</p>
              </>
            ) : <p className="mt-4">When a word appears in your writing on three different days, it will surface here. The counting happens on this device.</p>}
          </div>
        </div>
      </section>
    </MemberShell>
  )
}

function DayDetail({ date, today }: { date: string; today: string }) {
  const entry = useDays()[date]
  const theme = useTheme(date)
  const [user] = useState(() => storage.getUser()!)
  const energy = energyOf(entry)
  const pages = SESSION_KEYS.filter(k => entry?.journal?.[k]?.completedAt)
  const message = theme === undefined ? '' : generateDailyScroll(user, date, theme, theme ? 'admin-curated' : 'template').theme

  return (
    <div className="m-item mt-7" aria-live="polite">
      <h3 className="m-h3 mb-1">{formatDate(date)}</h3>
      <p className="m-soft min-h-[26px]">{message}</p>
      {energy !== null && <p className="mt-2">You arrived {ENERGY_WORDS[energy - 1].toLowerCase()}.</p>}
      {entry?.move && <p className="mt-2">{entry.move.status === 'done' ? 'You did your move: ' : 'You set this one down: '}{entry.move.text}</p>}
      {entry?.practice?.done && <p className="mt-2">You kept your 33-day practice.</p>}
      {(entry?.routine?.morningCompleted || entry?.routine?.eveningCompleted) && (
        <p className="mt-2">{entry.routine.morningCompleted && entry.routine.eveningCompleted ? 'Both rituals complete.' : `${entry.routine.morningCompleted ? 'Morning' : 'Evening'} ritual complete.`}</p>
      )}
      {pages.map(k => entry!.journal![k]!.response && (
        <div key={k} className="mt-4"><p className="m-soft text-[15px]">{SESSION[k]}</p><p className="whitespace-pre-line break-words">{entry!.journal![k]!.response}</p></div>
      ))}
      {!isLit(entry) && <p className="mt-2">{date === today ? 'Today is still open.' : 'A dark day. Nothing was lost.'}</p>}
    </div>
  )
}

export default function SkyPageGated() {
  return <PaidGate need="membership"><SkyPage /></PaidGate>
}
