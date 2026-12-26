'use client'
import { useRef, useState } from 'react'
import { TOPICS } from '@/lib/center/types'
import { dayTime, Loading, Note, useCenter, useSave } from './ui'

interface Message { id: string; name: string | null; email: string; topic: keyof typeof TOPICS; body: string; status: 'waiting' | 'replied' | 'closed'; created_at: string; cc_replies: { id: string; body: string; created_at: string }[] }
interface Data { messages: Message[]; lists: Record<string, { total: number; agreed: number }>; left: number; replyFrom: string }
const LISTS: Record<string, string> = { scroll: 'Scroll Alignment waitlist', brainz: 'Beyond the Brainz updates', brainz365: 'Brainz 365 waitlist', 'brainz-merch': 'Brainz merchandise' }
const STATE = { waiting: ['Waiting', 'on'], replied: ['Replied', ''], closed: ['Closed', ''] } as const

export default function Inbox() {
  const { data, error, reload } = useCenter<Data>('inbox')
  const { busy, note, save, setNote } = useSave()
  const [sel, setSel] = useState('')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const keys = useRef<Record<string, string>>({})
  if (!data) return <><h1>Inbox</h1><Loading error={error} reload={reload} /></>
  const m = data.messages.find(x => x.id === sel) ?? data.messages[0]
  const draft = m ? drafts[m.id] ?? '' : ''

  const send = async () => {
    // One key per draft, so a retry after a lost connection can't email the person twice.
    const key = (keys.current[m.id] ??= crypto.randomUUID())
    if (await save('inbox', { action: 'reply', id: m.id, body: draft, key }, 'Reply sent.')) { delete keys.current[m.id]; setSel(m.id); setDrafts({ ...drafts, [m.id]: '' }); reload() }
  }
  const act = async (body: Record<string, unknown>, done: string) => { if (await save('inbox', { id: m.id, ...body }, done)) { setSel(m.id); reload() } }

  return (
    <>
      <h1>Inbox</h1>
      {!m ? <p className="dim">No messages yet. Anything sent from the contact page lands here.</p> : (
        <div className="two">
          <section className="panel" style={{ flex: '2 1 290px', maxHeight: 620, overflowY: 'auto' }} aria-label="Messages">
            {data.messages.map(x => (
              <button key={x.id} className="row" aria-pressed={x.id === m.id} onClick={() => { setSel(x.id); setNote({ text: '', bad: false }) }}>
                <span><span className={x.id === m.id ? 'goldtext' : ''} style={{ fontWeight: 600 }}>{x.name || x.email}</span><span className="block">{x.body.length > 70 ? `${x.body.slice(0, 70)}…` : x.body}</span><span className="sm dim">{TOPICS[x.topic]}, {dayTime(x.created_at)}</span></span>
                <span className={`chip ${STATE[x.status][1]}`}>{STATE[x.status][0]}</span>
              </button>
            ))}
          </section>
          <section className="solid col" style={{ flex: '3 1 380px' }}>
            <div><h2>{m.name || m.email}</h2><p className="sm dim" style={{ overflowWrap: 'anywhere' }}>{m.email}, {dayTime(m.created_at)}</p></div>
            <p style={{ maxWidth: '60ch', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.body}</p>
            {[...m.cc_replies].sort((a, b) => a.created_at.localeCompare(b.created_at)).map(r => <div key={r.id} style={{ borderTop: '1px solid #C9BFAE', paddingTop: 12 }}><p className="sm dim">You replied {dayTime(r.created_at)}</p><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{r.body}</p></div>)}
            <label>Reply by email<textarea className="field" rows={5} maxLength={10000} value={draft} onChange={e => { delete keys.current[m.id]; setDrafts({ ...drafts, [m.id]: e.target.value }) }} /></label>
            <div className="wrap">
              <button className="gold" disabled={busy || !draft.trim()} onClick={send}>{busy ? 'Working…' : 'Send reply'}</button>
              <button className="line" disabled={busy} onClick={() => act({ action: 'lead' }, 'Added to your leads.')}>Make this a lead</button>
              {m.status === 'waiting' ? <button className="line" disabled={busy} onClick={() => act({ action: 'status', status: 'closed' }, 'Closed.')}>Close without a reply</button> : <button className="line" disabled={busy} onClick={() => act({ action: 'status', status: 'waiting' }, 'Back in waiting.')}>Reopen</button>}
            </div>
            <Note note={note} />
            <p className="sm dim">{data.replyFrom ? `If they answer, it goes to ${data.replyFrom}, not to this inbox.` : 'If they want to answer, the email points them to the contact page.'}</p>
          </section>
        </div>
      )}
      <section className="panel"><h2>Who asked for email</h2>
        <div className="stats">
          {Object.entries(data.lists).map(([k, v]) => <div key={k}><div className="big">{v.total}</div><div className="dim" style={{ marginTop: 6 }}>{LISTS[k] ?? k}</div><div className="sm dim">{v.agreed} agreed to marketing</div></div>)}
          <div><div className="big">{data.left}</div><div className="dim" style={{ marginTop: 6 }}>Unsubscribed</div></div>
        </div>
      </section>
    </>
  )
}
