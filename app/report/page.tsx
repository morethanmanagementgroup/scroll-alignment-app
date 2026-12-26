'use client'
import PaidGate, { useEntitlement } from '@/components/auth/PaidGate'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import MemberShell from '@/components/member/MemberShell'
import { defaultPrice } from '@/lib/commerce/catalog'
import { getPersonalYear } from '@/lib/numerology'
import { TEXT_CHAPTERS, type ReadingNotes } from '@/lib/member/passage'
import { storage } from '@/lib/storage'
import { generateFullReport } from '@/lib/scrollEngine'
import { getArchetype } from '@/lib/archetypes'
import { saveProfileFields, saveReportToCloud } from '@/lib/supabaseSync'
import { authFetch } from '@/lib/clientAuth'
import type { User, FullScrollReport } from '@/lib/types'

// ── Cinematic loading stages ──────────────────────────────────
const LOADING_STAGES = [
  { message: 'Reading your birth code…',        sub: 'Life path · Chinese zodiac · Personal year' },
  { message: 'Mapping your life path…',          sub: `Calculating your core frequency` },
  { message: 'Cross-referencing your season…',  sub: 'Personal year against current focus' },
  { message: 'Decoding your archetype…',         sub: 'The pattern your numbers reveal' },
  { message: 'Writing your shadow work…',        sub: 'The patterns that cost you the most' },
  { message: 'Building your 30-day plan…',       sub: 'Four weeks. Four movements.' },
  { message: 'Finalizing your scroll…',          sub: 'Almost there' },
]

// ── Loading screen ────────────────────────────────────────────
function GeneratingScreen({ stage }: { stage: number }) {
  const current = LOADING_STAGES[Math.min(stage, LOADING_STAGES.length - 1)]
  return (
    <div className="bg-scroll-black min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-sm">
        {/* Orb animation */}
        <div className="relative w-20 h-20 mx-auto mb-10">
          <div className="absolute inset-0 rounded-full bg-scroll-gold/10 animate-ping" />
          <div className="absolute inset-2 rounded-full bg-scroll-gold/20 animate-pulse" />
          <div className="absolute inset-4 rounded-full bg-scroll-gold/30" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-scroll-gold text-2xl">✦</span>
          </div>
        </div>

        {/* Stage message */}
        <p className="font-serif text-scroll-gold text-2xl mb-2 transition-all duration-500">
          {current.message}
        </p>
        <p className="text-scroll-bone-dim/50 text-sm mb-10">{current.sub}</p>

        {/* Stage dots */}
        <div className="flex justify-center gap-2">
          {LOADING_STAGES.map((_, i) => (
            <div
              key={i}
              className={`rounded-full transition-all duration-300 ${
                i <= stage
                  ? 'w-2 h-2 bg-scroll-gold'
                  : 'w-1.5 h-1.5 bg-scroll-border'
              }`}
            />
          ))}
        </div>

        <p className="text-scroll-bone-dim/30 text-xs mt-8">
          Your reading is being written for you. This takes about 20 seconds.
        </p>
      </div>
    </div>
  )
}

// ── Error screen ──────────────────────────────────────────────
function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="bg-scroll-black min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-sm">
        <p className="font-serif text-scroll-gold text-2xl mb-3">Generation failed.</p>
        <p className="text-scroll-bone-dim text-sm mb-6 leading-relaxed">
          Something went wrong building your scroll. This is usually a temporary issue.
          Your payment is safe — click below to try again.
        </p>
        <button
          onClick={onRetry}
          className="bg-gold-gradient text-scroll-black font-semibold px-8 py-3 rounded-xl text-sm hover:opacity-90 transition-opacity"
        >
          Retry Generation →
        </button>
      </div>
    </div>
  )
}

// ── Main report page ──────────────────────────────────────────
function ReportPage() {
  const router = useRouter()
  const { hasReading } = useEntitlement()
  const [user, setUser] = useState<User | null>(null)
  const [report, setReport] = useState<FullScrollReport | null>(null)
  const [status, setStatus] = useState<'loading' | 'generating' | 'ready' | 'error'>('loading')
  const [stage, setStage] = useState(0)

  // A failed rewrite must never replace the reading they already have.
  const keepOrTemplate = (u: User) => {
    const kept = storage.getFullReport() ?? generateFullReport(u)
    storage.saveFullReport(kept)
    setReport(kept)
  }

  const generateWithAI = async (u: User) => {
    setStatus('generating')
    setStage(0)

    // Advance loading stages while waiting
    const interval = setInterval(() => {
      setStage(prev => Math.min(prev + 1, LOADING_STAGES.length - 1))
    }, 2800)

    try {
      // The server builds the prompt from your stored profile and checks
      // membership itself; signed-out devices fall back to the template.
      const res = await authFetch('/api/generate-report', { method: 'POST', body: '{}' })

      clearInterval(interval)

      if (!res.ok) {
        console.error('[report] generation failed', await res.text())
        keepOrTemplate(u)
        setStatus('ready')
        return
      }

      const { report: aiReport } = await res.json()
      storage.saveFullReport(aiReport)
      setReport(aiReport)

      // Sync to cloud
      void saveReportToCloud(aiReport)

      setStatus('ready')
    } catch (err) {
      clearInterval(interval)
      console.error('[report] fetch error', err)
      keepOrTemplate(u)
      setStatus('ready')
    }
  }

  const init = async () => {
    setStatus('loading')
    const u = storage.getUser()
    if (!u) { router.push('/onboarding'); return }
    setUser(u)
    // Members without the reading get its opening chapter, from the template.
    if (!hasReading) { setReport(generateFullReport(u)); setStatus('ready'); return }

    const existing = storage.getFullReport()
    if (existing) {
      setReport(existing)
      setStatus('ready')
      return
    }

    // No report yet — generate with AI
    await generateWithAI(u)
  }

  useEffect(() => { init() }, [router])

  if (status === 'loading') return (
    <div className="bg-scroll-black min-h-screen flex items-center justify-center">
      <div className="animate-pulse text-scroll-gold/40 text-sm">Loading…</div>
    </div>
  )

  if (status === 'generating') return <GeneratingScreen stage={stage} />
  if (status === 'error') return <ErrorScreen onRetry={() => user && generateWithAI(user)} />
  if (!user || !report) return null

  return <Book user={user} report={report} owned={hasReading} onRewrite={() => generateWithAI(user)} />
}

// ── The reading, as chapters ──────────────────────────────────
type Note = 'y' | 'n'

function Book({ user, report, owned, onRewrite }: { user: User; report: FullScrollReport; owned: boolean; onRewrite: () => void }) {
  const [at, setAt] = useState(0)
  const [notes, setNotes] = useState<ReadingNotes>(user.readingNotes ?? {})
  const [unsaved, setUnsaved] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  const chapters: { key: string; title: string; body: ReactNode; answers: boolean }[] = [
    ...TEXT_CHAPTERS.map(([key, title]) => ({ key: key as string, title: title as string, body: <p className="m-prose">{owned || key === 'openingMessage' ? report[key] : ''}</p>, answers: true })),
    { key: 'practice', title: 'Your practice', body: owned && <Practice report={report} />, answers: false },
    { key: 'plan', title: 'Your 30 days', body: owned && <Plan report={report} />, answers: false },
  ]
  const c = chapters[at]
  const open = owned || at === 0
  const note = notes[c.key]

  const go = (i: number) => { setAt(i); requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView({ block: 'nearest' }) }) }
  const answer = async (v: Note) => {
    const next = { ...notes }
    if (next[c.key] === v) delete next[c.key]
    else next[c.key] = v
    setNotes(next)
    setUnsaved(!(await saveProfileFields({ readingNotes: next })))
  }

  return (
    <MemberShell>
      <section className="m-band bg-[#241a14]">
        <div className="m-in">
          <h1 className="m-h1">{getArchetype(user.lifePathNumber).name}</h1>
          <p className="mt-3 text-lg">{owned ? `${user.firstName}’s complete Scroll.` : `Your first chapter is open. The other ${chapters.length - 1} come with the complete reading.`}</p>
          <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4">
            {([['Life path', user.lifePathNumber], ['Year sign', `${user.chineseElement} ${user.chineseZodiac}`], [`Personal year, ${new Date().getFullYear()}`, getPersonalYear(user.birthDate, new Date().getFullYear())]] as const).map(([k, v]) => (
              <div key={k} className="flex flex-col-reverse"><dt>{k}</dt><dd className="font-display text-[40px] font-medium leading-tight text-scroll-gold-light">{v}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="m-band">
        <div className="m-in m-book">
          <nav className="m-toc" aria-label="Chapters">
            {chapters.map((x, i) => (
              <button key={x.key} onClick={() => go(i)} aria-current={i === at ? 'true' : undefined}>
                <span>{x.title}</span>
                <span className="text-sm">{!owned && i ? 'Locked' : notes[x.key] === 'y' ? 'Me' : notes[x.key] === 'n' ? 'Not quite' : ''}</span>
              </button>
            ))}
          </nav>
          <div className="min-h-[420px]">
            <h2 ref={heading} tabIndex={-1} className="m-h2 mb-5 outline-none">{c.title}</h2>
            {open ? (
              <>
                {c.body}
                <div className="mt-7 flex flex-wrap gap-2.5">
                  {owned && c.answers && (
                    <>
                      <button className="m-btn" aria-pressed={note === 'y'} onClick={() => answer('y')}>That’s me</button>
                      <button className="m-btn" aria-pressed={note === 'n'} onClick={() => answer('n')}>Not quite</button>
                    </>
                  )}
                  {at < chapters.length - 1 && <button className={owned && c.answers ? 'm-btn' : 'm-btn m-btn-gold'} onClick={() => go(at + 1)}>Next chapter</button>}
                </div>
                {owned && c.answers && (
                  <p className="m-soft mt-5 text-[15px]" role="status">
                    {unsaved ? 'Your answer is kept on this device, but it did not reach your account. Tap it again when you are back online.'
                      : note === 'y' ? 'Noted. This chapter will come back to you in your days ahead.'
                        : note === 'n' ? 'Noted. This chapter will stay out of your days.'
                          : 'Your answer decides which parts of your Scroll come back to you on Today.'}
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="max-w-[60ch] text-lg">Your membership gives you the daily practice. The complete reading is a separate, one-time purchase, with every chapter yours to keep.</p>
                <Link href="/unlock?need=reading" className="m-btn m-btn-gold mt-6">Open my complete reading, {defaultPrice('SA-READING')} once</Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="m-band pt-0">
        <div className="m-in m-soft text-[15px]">
          {owned && <button className="m-btn mb-6" onClick={onRewrite}>Write my reading again</button>}
          <p className="max-w-[70ch]">
            This reading uses numerology, astrology and other spiritual frameworks as tools for reflection. It is interpretive,
            not a scientific prediction. Trust your own judgment on important decisions.{' '}
            <a href="/legal/disclaimer" className="underline underline-offset-2">Wellness disclaimer</a>
          </p>
        </div>
      </section>
    </MemberShell>
  )
}

function Practice({ report }: { report: FullScrollReport }) {
  const list = (items: string[]) => <ol className="m-soft list-decimal space-y-2.5 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ol>
  return (
    <div className="m-cols">
      <div className="m-item"><h3 className="m-h3 mb-3">Morning</h3>{list(report.morningRoutine)}</div>
      <div className="m-item"><h3 className="m-h3 mb-3">Evening</h3>{list(report.eveningRoutine)}</div>
      <div className="m-item"><h3 className="m-h3 mb-3">Colors</h3><p className="m-soft">{report.recommendedColors.join(', ')}</p></div>
      <div className="m-item"><h3 className="m-h3 mb-3">Frequency</h3><p className="m-soft">{report.recommendedFrequency}</p></div>
    </div>
  )
}

function Plan({ report }: { report: FullScrollReport }) {
  return (
    <>
      <div className="space-y-7">
        {report.thirtyDayPlan.map(w => (
          <div key={w.week} className="m-item max-w-[66ch]">
            <h3 className="m-h3 mb-2">Week {w.week}: {w.theme}</h3>
            <p>{w.focus}</p>
            <p className="m-soft mt-2">{w.practice}</p>
          </div>
        ))}
      </div>
      <p className="m-prose mt-10">“{report.closingAffirmation}”</p>
    </>
  )
}

export default function ReportPageGated() {
  return <PaidGate><ReportPage /></PaidGate>
}
