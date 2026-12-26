'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import PaidGate, { useEntitlement } from '@/components/auth/PaidGate'
import MemberShell from '@/components/member/MemberShell'
import AlignmentCard from '@/components/member/AlignmentCard'
import SaveNote from '@/components/member/SaveNote'
import SkyScene, { lightAt } from '@/components/member/SkyScene'
import ReferralWidget from '@/components/dashboard/ReferralWidget'
import ShareableScrollCard from '@/components/ui/ShareableScrollCard'
import { energyOf, isLit, stepOf } from '@/lib/member/day'
import { useDays, useNow, useTheme } from '@/lib/member/hooks'
import { ENERGY_WORDS, moveFor, openingFor, pathLine, questionFor, whyFor } from '@/lib/member/moves'
import { passageFor } from '@/lib/member/passage'
import { putDays } from '@/lib/member/store'
import { daysBetween, litCount, yearWindow } from '@/lib/member/year'
import { generateReferralCode } from '@/lib/referral'
import { generateDailyScroll, generateFullReport } from '@/lib/scrollEngine'
import { formatDate, storage } from '@/lib/storage'
import { saveProfileFields } from '@/lib/supabaseSync'
import portrait from '@/public/images/brainz/BTB_WEB_MeetBrainzPortrait_2026-12-03_V1.jpg'

const STEPS = ['Arrive', 'Move', 'Reflect'] as const

function TodayPage() {
  const ent = useEntitlement()
  const { today, hour } = useNow()
  const days = useDays()
  const theme = useTheme(today)
  const [user, setUser] = useState(() => storage.getUser()!)
  const [turn, setTurn] = useState(0)
  const [note, setNote] = useState('')
  const [born, setBorn] = useState(false)
  const [full, setFull] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)

  // Members from before referral codes existed get one now.
  useEffect(() => {
    if (user.referralCode) return
    const referralCode = generateReferralCode()
    setUser({ ...user, referralCode })
    void saveProfileFields({ referralCode })
  }, [user])
  useEffect(() => { setTurn(0); setNote(''); setBorn(false) }, [today])

  const entry = days[today]
  const step = stepOf(entry)
  // After a step, move focus to the new question for keyboard and screen readers.
  useEffect(() => { if (moved.current) heading.current?.focus() }, [step])

  const first = Object.keys(days).filter(d => d <= today).sort()[0] ?? today
  const year = yearWindow(first, today)
  const stars = litCount(days)
  const light = lightAt(hour)
  const weekday = new Date(today + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' })
  const energy = entry?.arrive?.energy ?? energyOf(entry) ?? 3

  const scroll = useMemo(
    () => (theme === undefined ? null : generateDailyScroll(user, today, theme, theme ? 'admin-curated' : 'template')),
    [user, today, theme],
  )
  // The day's written move is for days with some energy; low days get a smaller one.
  const written = energy >= 3 && turn === 0 ? theme?.powerMove?.trim() : ''
  const move = entry?.move?.text || written || moveFor(today, energy, turn)
  const question = theme?.journalPrompt?.trim() || questionFor(today)
  const report = ent.hasReading ? storage.getFullReport() ?? generateFullReport(user) : null
  const passage = report ? passageFor(report, user.readingNotes ?? {}, daysBetween('2026-01-01', today)) : null

  const save = (part: Parameters<typeof putDays>[0][string]) => {
    const wasLit = isLit(entry)
    moved.current = true
    setFull(!putDays({ [today]: part }, { unsent: true }))
    if (!wasLit && isLit(part)) setBorn(true)
  }
  const at = () => new Date().toISOString()
  const reflect = () => save({ journal: { evening: { response: note.trim(), energyRating: energy, completedAt: at() } } })

  const say = step === 'done'
    ? `That is star number ${stars}. It stays lit, even if tomorrow gets away from you.\nI have been told humans call this “showing up”. I like it.`
    : step === 'reflect'
      ? (light === 'evening' ? 'The light is going. This is the part where most humans pick up the small glowing rectangle.\nGive me two honest lines first.'
        : 'Noted. The sun is still up, so there is no rush to be wise about it.\nCome back this evening, or tell me now.')
      : step === 'move' ? `${ENERGY_WORDS[energy - 1]}. Thank you for not saying “fine”. I have shaped the day around that.\n${pathLine(user.lifePathNumber)}`
        : `${openingFor(today)}\nTell me how you are arriving, and I will size the day to fit.`

  const index = STEPS.indexOf(step === 'arrive' ? 'Arrive' : step === 'move' ? 'Move' : 'Reflect') + (step === 'done' ? 1 : 0)

  return (
    <MemberShell>
      <section className="m-sky">
        <SkyScene light={light} days={days} start={year.start} length={year.length} today={today} dayIndex={daysBetween(year.start, today)} born={born} />
        <div className="m-sky-t">
          <h1 className="m-h1 max-w-[11ch]">Good {light === 'morning' ? 'morning' : light === 'midday' ? 'afternoon' : 'evening'}, {user.firstName}</h1>
          <p className="mt-3 max-w-[34ch] text-[17px]">{formatDate(today)}. {isLit(entry) ? 'Today is part of your sky.' : 'One star is waiting for today.'}</p>
        </div>
        <Link href="/sky" className="m-sky-c"><b>{stars}</b>{stars === 1 ? 'star lit' : 'stars lit'} since {formatDate(first).split(', ').slice(1, 2)}</Link>
      </section>

      <section className="m-deck">
        <div className="m-guide">
          <div className="m-guide-img">
            <Image src={portrait} alt="Brainz, your guide" fill sizes="(max-width: 900px) 36vw, 18vw" className="object-cover object-[50%_20%]" />
          </div>
          <div className="m-guide-p"><p className="m-say">{say}</p></div>
        </div>

        <div className="m-step">
          <ol className="m-prog">
            {STEPS.map((s, i) => <li key={s} className={i <= index ? 'on' : ''} aria-current={i === index ? 'step' : undefined}>{s}{i < index ? ', done' : ''}</li>)}
          </ol>

          {step === 'arrive' && (
            <>
              <p>Do this now, ten seconds</p>
              <h2 ref={heading} tabIndex={-1} className="m-h2 mt-1.5 outline-none">How are you arriving today?</h2>
              <div className="m-energy">
                {ENERGY_WORDS.map((w, i) => <button key={w} className="m-btn" onClick={() => save({ arrive: { energy: i + 1, at: at() } })}><b>{i + 1}</b>{w}</button>)}
              </div>
              <p>Your answer changes what Brainz asks of you next.</p>
            </>
          )}
          {step === 'move' && (theme === undefined ? <p>Bringing you today’s move…</p> : (
            <>
              <p>Your one move for {weekday}</p>
              <h2 ref={heading} tabIndex={-1} className="m-h2 mb-3 mt-1.5 outline-none">{move}</h2>
              <p>{turn ? 'Same intention, different door.' : whyFor(energy)}</p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <button className="m-btn m-btn-gold" onClick={() => save({ move: { status: 'done', text: move, at: at() } })}>I did it</button>
                <button className="m-btn" onClick={() => setTurn(t => t + 1)}>Give me another</button>
                <button className="m-btn" onClick={() => save({ move: { status: 'skipped', text: move, at: at() } })}>Not today</button>
              </div>
            </>
          ))}
          {step === 'reflect' && (
            <>
              <p>{entry?.move?.status === 'done' ? 'Your star is lit. One question before the day closes' : 'Before the day closes'}</p>
              <h2 ref={heading} tabIndex={-1} id="reflect-q" className="m-h2 mb-4 mt-1.5 outline-none">{question}</h2>
              <textarea rows={3} maxLength={20000} aria-labelledby="reflect-q" placeholder="Two honest lines. No one else is shown this." value={note} onChange={e => setNote(e.target.value)} />
              <div className="mt-3.5"><button className="m-btn m-btn-gold" disabled={!note.trim()} onClick={reflect}>{isLit(entry) ? 'Close the day' : 'Light today’s star'}</button></div>
            </>
          )}
          {step === 'done' && (
            <>
              <p>{weekday} is complete</p>
              <h2 ref={heading} tabIndex={-1} className="m-h2 mb-3 mt-1.5 outline-none">Your star is lit.</h2>
              {entry?.journal?.evening?.response && <p className="whitespace-pre-line">“{entry.journal.evening.response}”</p>}
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link href="/sky" className="m-btn m-btn-gold">See it in your sky</Link>
                <Link href="/journal" className="m-btn">Open the journal</Link>
              </div>
            </>
          )}
          {step !== 'arrive' && (full
            ? <p role="alert" className="mt-5 font-semibold">This browser is out of storage, so your last answer may not be kept. Copy your words before you leave.</p>
            : <SaveNote className="mt-5 text-[15px]" />)}
        </div>
      </section>

      <AlignmentCard days={days} today={today} />

      <section className="m-band">
        <div className="m-in">
          <h2 className="m-h2">The rest of today</h2>
          {scroll ? (
            <>
              <p className="m-soft mt-2">{scroll.theme}</p>
              <div className="m-cols mt-7">
                {([
                  ['The energy', scroll.energy], ['Spirit', scroll.spiritualAssignment], ['Work', scroll.businessAssignment],
                  ['Body', scroll.bodyAssignment], ['Watch for', scroll.shadowToWatch], ['Best hours', scroll.actionWindow],
                  ['Frequency', scroll.frequency], ['Say it once', scroll.affirmation],
                ] as const).map(([h, t]) => <div key={h} className="m-item"><h3 className="m-h3 mb-2">{h}</h3><p className="m-soft">{t}</p></div>)}
              </div>
            </>
          ) : <p className="m-soft mt-4">Opening today’s message…</p>}
        </div>
      </section>

      {passage && (
        <section className="m-band bg-[#1c2e5a]">
          <div className="m-in m-two">
            <div><h2 className="m-h2">From your Scroll</h2><p className="mt-3">{passage.title}</p><Link href="/report" className="m-btn mt-6">Open my reading</Link></div>
            <p className="m-say">{passage.text}</p>
          </div>
        </section>
      )}

      <section className="m-band">
        <div className="m-in m-cols">
          <div className="m-item">
            <h3 className="m-h3 mb-2">Journal</h3>
            <p className="m-soft mb-5">Morning, afternoon and evening pages, for the days that need more room.</p>
            <Link href="/journal" className="m-btn">Write in my journal</Link>
          </div>
          <div className="m-item">
            <h3 className="m-h3 mb-2">Rituals</h3>
            <p className="m-soft mb-5">{entry?.routine?.morningCompleted && entry?.routine?.eveningCompleted ? 'Both of today’s rituals are complete.'
              : entry?.routine?.morningCompleted ? 'Morning is complete. Evening is waiting for you.' : 'Your morning and evening steps, in your own order.'}</p>
            <Link href="/routine" className="m-btn">Open my rituals</Link>
          </div>
        </div>
      </section>

      <section className="m-band pt-0">
        <div className="m-in grid gap-6 md:grid-cols-2">
          {scroll && <ShareableScrollCard scroll={{ ...scroll, powerMove: move }} user={user} />}
          <ReferralWidget user={user} />
        </div>
      </section>
    </MemberShell>
  )
}

export default function TodayPageGated() {
  return <PaidGate need="membership"><TodayPage /></PaidGate>
}
