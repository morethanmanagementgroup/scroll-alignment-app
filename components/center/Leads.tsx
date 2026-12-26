'use client'
import { FormEvent, useState } from 'react'
import { STAGES } from '@/lib/center/types'
import { calDay, Loading, money, Note, useCenter, useSave } from './ui'

interface Lead { id: string; name: string; email: string | null; about: string | null; source: string | null; stage: string; value_cents: number; next_step: string | null; next_on: string | null }
const MOVE: Record<string, [string, string]> = { new: ['talking', 'Start talking'], talking: ['offer', 'Offer sent'], offer: ['won', 'Mark won'] }

export default function Leads() {
  const { data, error, reload } = useCenter<{ leads: Lead[] }>('leads')
  const { busy, note, save } = useSave()
  const [editing, setEditing] = useState('')
  if (!data) return <><h1>Leads</h1><Loading error={error} reload={reload} /></>
  const open = data.leads.filter(l => l.stage !== 'won').reduce((n, l) => n + l.value_cents, 0)
  const move = async (l: Lead) => { const [stage] = MOVE[l.stage]; if (await save('leads', { id: l.id, stage, ...(stage === 'won' ? { next_step: '', next_on: '' } : {}) })) reload() }
  const saved = () => { setEditing(''); reload() }
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3"><h1>Leads</h1><span className="dim">{money(open)} still open</span></div>
      {editing === 'new' ? <LeadForm done={saved} cancel={() => setEditing('')} /> : <div><button className="gold" onClick={() => setEditing('new')}>Add a lead</button></div>}
      <Note note={note} />
      <div className="cards">
        {STAGES.map(([k, l]) => {
          const items = data.leads.filter(x => x.stage === k)
          return (
            <section key={k} className="panel col"><h2>{l} <span className="dim">{items.length}</span></h2>
              {items.length === 0 && <p className="sm dim">Nobody here.</p>}
              {items.map(x => editing === x.id ? <LeadForm key={x.id} lead={x} done={saved} cancel={() => setEditing('')} /> : (
                <div className="card" key={x.id}>
                  <span style={{ fontWeight: 600 }}>{x.name}</span>
                  {(x.about || x.source) && <span className="sm dim">{[x.about, x.source].filter(Boolean).join('. ')}</span>}
                  {x.email && <span className="sm">{x.email}</span>}
                  {(x.next_step || x.next_on) && <span className="sm">{x.next_step || 'Follow up'}{x.next_on ? `, ${calDay(x.next_on)}` : ''}</span>}
                  <span className="goldtext" style={{ fontWeight: 600 }}>{x.value_cents ? money(x.value_cents) : 'No value yet'}</span>
                  <div className="wrap" style={{ marginTop: 4 }}>{MOVE[k] && <button className="line" disabled={busy} onClick={() => move(x)}>{MOVE[k][1]}</button>}<button className="line" onClick={() => setEditing(x.id)}>Edit</button></div>
                </div>
              ))}
            </section>
          )
        })}
      </div>
    </>
  )
}

function LeadForm({ lead, done, cancel }: { lead?: Lead; done: () => void; cancel: () => void }) {
  const { busy, note, save } = useSave()
  const [f, setF] = useState({ name: lead?.name ?? '', email: lead?.email ?? '', about: lead?.about ?? '', source: lead?.source ?? '', value: lead?.value_cents ? String(lead.value_cents / 100) : '', next_step: lead?.next_step ?? '', next_on: lead?.next_on ?? '' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: FormEvent) => { e.preventDefault(); if (await save('leads', { ...(lead ? { id: lead.id } : {}), ...f })) done() }
  const lose = async () => { if (window.confirm(`Move ${lead!.name} out of your leads?`) && await save('leads', { id: lead!.id, stage: 'lost' })) done() }
  return (
    <form className="card" onSubmit={submit} style={{ gap: 12, maxWidth: 520 }}>
      <label>Name<input className="field" required maxLength={120} value={f.name} onChange={set('name')} /></label>
      <label>What they want<input className="field" maxLength={1000} value={f.about} onChange={set('about')} /></label>
      <label>Email<input className="field" type="email" value={f.email} onChange={set('email')} /></label>
      <label>Where they came from<input className="field" maxLength={120} value={f.source} onChange={set('source')} /></label>
      <label>Worth, in dollars<input className="field" inputMode="decimal" value={f.value} onChange={set('value')} /></label>
      <label>Next step<input className="field" maxLength={200} value={f.next_step} onChange={set('next_step')} /></label>
      <label>By<input className="field" type="date" value={f.next_on} onChange={set('next_on')} /></label>
      <div className="wrap"><button className="gold" disabled={busy}>Save</button><button type="button" className="line" onClick={cancel}>Cancel</button>{lead && <button type="button" className="line" disabled={busy} onClick={lose}>Not going ahead</button>}</div>
      <Note note={note} />
    </form>
  )
}
