'use client'
import { track } from '@vercel/analytics'
import { useState } from 'react'
import { readAttribution } from './AttributionCapture'

export type WaitlistList = 'scroll' | 'brainz' | 'brainz365' | 'brainz-merch'

interface Props {
  list: WaitlistList
  tone?: 'scroll' | 'brainz'
  cta?: string
  /** What the person is signing up to hear about, shown under the field. */
  promise?: string
  compact?: boolean
}

export default function WaitlistForm({ list, tone = 'scroll', cta = 'Join the waitlist', promise, compact }: Props) {
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [marketing, setMarketing] = useState(false)
  const [company, setCompany] = useState('') // honeypot
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const b = tone === 'brainz'
  const input = b
    ? 'w-full bg-transparent border-b border-brainz-sand/40 focus:border-brainz-bone py-3 text-brainz-bone placeholder:text-brainz-sand/60 outline-none font-mono text-sm tracking-wide'
    : 'w-full bg-transparent border-b border-scroll-bone/25 focus:border-scroll-gold py-3 text-scroll-bone placeholder:text-scroll-bone-dim/60 outline-none text-[15px]'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (state === 'sending') return
    setState('sending')
    setMessage('')
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          firstName,
          list,
          marketingConsent: marketing,
          company,
          sourcePath: typeof window !== 'undefined' ? window.location.pathname : '',
          attribution: readAttribution(),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
      track('waitlist_signup', { list })
      setState('done')
      setMessage(data.message || 'You’re on the list.')
    } catch (err) {
      setState('error')
      setMessage(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    }
  }

  if (state === 'done') {
    return (
      <div role="status" className={b ? 'font-mono text-sm text-brainz-bone' : 'text-scroll-bone'}>
        <p className={b ? 'uppercase tracking-[0.2em] text-brainz-sand text-[11px] mb-2' : 'eyebrow text-scroll-gold mb-2'}>Confirmed</p>
        <p className={b ? '' : 'font-serif text-2xl'}>{message}</p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="w-full" noValidate={false}>
      <div className={compact ? 'flex flex-col sm:flex-row gap-4 sm:items-end' : 'grid gap-5 sm:grid-cols-2'}>
        {!compact && (
          <label className="block">
            <span className="sr-only">First name (optional)</span>
            <input className={input} value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="First name (optional)" autoComplete="given-name" maxLength={60} />
          </label>
        )}
        <label className="block flex-1">
          <span className="sr-only">Email address</span>
          <input className={input} type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Email address" autoComplete="email" maxLength={200} />
        </label>
        {compact && (
          <button type="submit" disabled={state === 'sending'} className={b ? 'btn-brainz shrink-0' : 'btn-gold shrink-0'}>
            {state === 'sending' ? 'Sending…' : cta}
          </button>
        )}
      </div>
      {/* Honeypot: hidden from people, tempting to bots */}
      <input tabIndex={-1} aria-hidden="true" autoComplete="off" value={company} onChange={e => setCompany(e.target.value)} name="company" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <label className={`mt-5 flex items-start gap-3 cursor-pointer ${b ? 'text-brainz-sand font-mono text-[12px] leading-relaxed' : 'text-scroll-bone-dim text-[13px] leading-relaxed'}`}>
        <input type="checkbox" checked={marketing} onChange={e => setMarketing(e.target.checked)} className={`mt-1 h-4 w-4 shrink-0 ${b ? 'accent-brainz-sapphire' : 'accent-scroll-gold'}`} />
        <span>Also send me occasional updates, product news and offers. Unsubscribe any time.</span>
      </label>
      {!compact && (
        <button type="submit" disabled={state === 'sending'} className={`mt-7 ${b ? 'btn-brainz' : 'btn-gold'}`}>
          {state === 'sending' ? 'Sending…' : cta}
        </button>
      )}
      <p className={`mt-4 ${b ? 'font-mono text-[11px] text-brainz-sand/70' : 'text-[12px] text-scroll-bone-dim/70'}`}>
        {promise ?? 'We’ll email you when it opens.'} See our <a href="/legal/privacy" className="underline underline-offset-2">Privacy Policy</a>.
      </p>
      {state === 'error' && (
        <p role="alert" className={`mt-3 text-sm ${b ? 'text-brainz-amber font-mono' : 'text-red-300'}`}>{message}</p>
      )}
    </form>
  )
}
