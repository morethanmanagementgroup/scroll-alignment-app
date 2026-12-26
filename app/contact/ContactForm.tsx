'use client'
import { FormEvent, useState } from 'react'
import { TOPICS } from '@/lib/center/types'

const input = 'mt-2 w-full rounded-md border border-scroll-bone/25 bg-scroll-deep px-3 py-3 text-[16px] text-scroll-bone outline-none focus:border-scroll-gold'
const label = 'block text-[14px] text-scroll-bone-dim'

export default function ContactForm() {
  const [f, setF] = useState({ name: '', email: '', topic: 'support', message: '', company: '' })
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [note, setNote] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (state === 'sending') return
    setState('sending'); setNote('')
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error)
      setNote(d.message); setState('done')
    } catch (err) {
      setNote((err instanceof Error && err.message !== 'Failed to fetch' && err.message) || 'We could not send that. Please try again.')
      setState('idle')
    }
  }

  if (state === 'done') return <p role="status" className="mt-12 font-display text-3xl">{note}</p>
  return (
    <form onSubmit={submit} className="relative mt-12 space-y-6">
      <label className={label}>Your name (optional)<input className={input} value={f.name} onChange={set('name')} autoComplete="name" maxLength={80} /></label>
      <label className={label}>Email<input className={input} type="email" required value={f.email} onChange={set('email')} autoComplete="email" maxLength={200} /></label>
      <label className={label}>What is it about?<select className={input} value={f.topic} onChange={set('topic')}>{Object.entries(TOPICS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label className={label}>Message<textarea className={input} rows={7} required minLength={5} maxLength={5000} value={f.message} onChange={set('message')} /></label>
      {/* Honeypot: hidden from people, tempting to bots */}
      <input tabIndex={-1} aria-hidden="true" autoComplete="off" name="company" value={f.company} onChange={set('company')} className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <button className="btn-gold" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message'}</button>
      {note && <p role="alert" className="text-sm text-red-300">{note}</p>}
      <p className="text-[12px] text-scroll-bone-dim/70">See our <a href="/legal/privacy" className="underline underline-offset-2">Privacy Policy</a>.</p>
    </form>
  )
}
