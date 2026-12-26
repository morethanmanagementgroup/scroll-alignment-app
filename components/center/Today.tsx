'use client'
import Image from 'next/image'
import { FormEvent, useState } from 'react'
import { Move, MOVE_AREAS } from '@/lib/center/types'
import { Bars, calDay, due, exact, Loading, money, Note, plural, Tab, useSave, useShell } from './ui'

export interface Summary {
  test: boolean; today: string; launch: string
  moves: Move[]; days: string[]; runway: { area: string; counts: number[] }[]
  growth: { accounts: number; signups: number; paid: number; yesterday: number; perDay: { date: string; count: number }[]; sources: { source: string; signups: number; paid: number }[] }
  kept: number; waiting: number; toApprove: number
  leads: { open: number; value: number }
  members: { active: number; usage: [string, number][]; accounts: number; paying: number; invited: number; quietCount: number; quiet: { id: string | null; name: string; email: string; has: string[]; status: string; lastActive: string | null }[] }
}
export interface SummaryProps { data: Summary | null; error: string; reload: () => void }

const sentence = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)

function headline(s: Summary) {
  const n = Math.round((Date.parse(s.launch) - Date.parse(s.today)) / 86400_000)
  const words = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
  if (n > 0) return `${words[n] ?? n} ${n === 1 ? 'day' : 'days'} to launch`
  return n === 0 ? 'Launch day' : 'Good to see you, Jonathan'
}

function briefing(s: Summary) {
  const todayCount = s.moves.filter(m => m.due <= s.today).length
  return [
    todayCount ? `${plural(todayCount, 'move needs', 'moves need')} you today.` : 'Nothing is due today.',
    s.growth.yesterday ? `${plural(s.growth.yesterday, 'person', 'people')} joined yesterday.` : 'Nobody new joined yesterday.',
    s.waiting ? `${plural(s.waiting, 'message is', 'messages are')} waiting for a reply.` : 'Your inbox is clear.',
    s.leads.value ? `Your open leads are worth ${money(s.leads.value)}.` : '',
  ].filter(Boolean).join(' ')
}

export default function Today({ data: s, error, reload }: SummaryProps) {
  const { go } = useShell()
  const { busy, note, save } = useSave()
  const [adding, setAdding] = useState(false)
  if (!s) return <main><Loading error={error} reload={reload} /></main>

  const [next, ...rest] = s.moves
  const open = (m: Move) => { const [t, a] = m.tab.split(':'); go(t as Tab, a) }
  const act = (m: Move, action: 'done' | 'tomorrow') => save('moves', { action, id: m.id, kind: m.kind })
  const brief = briefing(s)
  const speak = () => {
    const v = window.speechSynthesis
    v.cancel(); v.speak(new SpeechSynthesisUtterance(brief))
  }
  const areas: [string, string, Tab][] = [
    ['Leads', `${s.leads.open} open`, 'leads'], ['People', `${s.growth.accounts} joined`, 'people'], ['Money', money(s.kept), 'money'],
    ['Inbox', s.waiting ? `${s.waiting} waiting` : 'Clear', 'inbox'], ['Marketing', s.toApprove ? `${s.toApprove} to approve` : 'All approved', 'marketing'], ['Members', `${s.members.active} active`, 'members'],
  ]
  const peak = Math.max(1, ...s.growth.perDay.map(d => d.count))

  return (
    <>
      <section className="hero" aria-label="Where everything stands">
        <Image src="/images/brainz/BTB_WEB_HeroArrival_2026-12-03_V1.jpg" alt="" fill priority sizes="100vw" />
        <div style={{ textShadow: '0 1px 12px #07070C' }}>
          <h1 style={{ fontSize: 'clamp(40px, 4.6vw, 62px)' }}>{headline(s)}</h1>
          <p style={{ marginTop: 10 }}>{calDay(s.today, true)}</p>
        </div>
        <div style={{ width: 'min(100%, 580px)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '4px 28px' }}>
          {areas.map(([l, n, t]) => <button key={t} className="area" onClick={() => go(t)}><span className="serif" style={{ fontSize: 21 }}>{l}</span><span className="sm">{n}</span></button>)}
        </div>
      </section>

      <div className="deck">
        <section style={{ background: '#0D0D1A' }}>
          <h2 className="goldtext">Brainz</h2>
          <p className="serif" style={{ fontSize: 23, lineHeight: 1.4, fontWeight: 500, maxWidth: '36em' }}>{brief}</p>
          {typeof window !== 'undefined' && 'speechSynthesis' in window && <div><button className="line" onClick={speak}>Brief me aloud</button></div>}
        </section>
        <section className="next">
          <h2>Do this next</h2>
          {next ? (
            <>
              <p className="serif" style={{ fontSize: 'clamp(28px, 3vw, 38px)', lineHeight: 1.08, overflowWrap: 'anywhere' }}>{next.title}</p>
              <p>{sentence(next.why)} {next.due === s.today ? 'Due today.' : next.due < s.today ? `${sentence(due(next.due, s.today))}.` : `Due ${due(next.due, s.today).replace('Tomorrow', 'tomorrow')}.`}</p>
              <div className="wrap">
                {next.tab && <button className="gold" onClick={() => open(next)}>Open {next.tab.split(':')[0]}</button>}
                {next.kind !== 'auto' && <button className={next.tab ? 'line' : 'gold'} disabled={busy} onClick={() => act(next, 'done')}>Mark done</button>}
                {next.kind !== 'auto' && next.due <= s.today && <button className="line" disabled={busy} onClick={() => act(next, 'tomorrow')}>Move to tomorrow</button>}
              </div>
            </>
          ) : <p className="serif" style={{ fontSize: 34, lineHeight: 1.1 }}>You are clear</p>}
          <Note note={note} />
        </section>
      </div>

      <main>
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3"><h2>Then these</h2><button className="line" aria-expanded={adding} onClick={() => setAdding(!adding)}>{adding ? 'Close' : 'Add a move'}</button></div>
          {adding && <AddMove today={s.today} close={() => setAdding(false)} />}
          {rest.length === 0 && <p className="dim" style={{ marginTop: 10 }}>Nothing else is waiting.</p>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0 52px', marginTop: 8 }}>
            {rest.slice(0, 24).map(m => (
              <div key={m.kind + m.id} className="flex items-center justify-between gap-4" style={{ padding: '8px 0', borderBottom: '1px solid #232338' }}>
                {m.tab
                  ? <button style={{ minHeight: 44, flex: 1 }} onClick={() => open(m)}>{m.title}<span className="sm dim block">{m.kind === 'lead' ? m.why : m.area}</span></button>
                  : <span style={{ flex: 1 }}>{m.title}<span className="sm dim block">{m.kind === 'lead' ? m.why : m.area}</span></span>}
                <span className={`sm shrink-0 ${m.due < s.today ? 'bad' : 'goldtext'}`}>{due(m.due, s.today)}</span>
                {m.kind === 'move' && <button className="line shrink-0" disabled={busy} onClick={() => act(m, 'done')} aria-label={`Mark done: ${m.title}`}>Done</button>}
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>The next four weeks</h2>
          <p className="sm dim" style={{ marginTop: 4 }}>What is planned each day.{s.days.includes(s.launch) ? ` The gold line is launch, ${calDay(s.launch, true).split(', ')[1]}.` : ''}</p>
          <div className="scroll" style={{ marginTop: 16 }} tabIndex={0} role="region" aria-label="The next four weeks">
            <div style={{ minWidth: 900 }}>
              <div className="rail sm dim"><span />{s.days.map(d => <span key={d} style={{ borderLeft: `2px solid ${d === s.launch ? '#C9A96E' : 'transparent'}`, color: d === s.launch ? '#E2C98A' : undefined }}>{Number(d.slice(8))}</span>)}</div>
              {s.runway.map(r => (
                <div className="rail" key={r.area}><span>{r.area}</span>{r.counts.map((n, i) => (
                  <span key={i} title={`${calDay(s.days[i])}, ${r.area}: ${n}`} style={{ borderLeft: `2px solid ${s.days[i] === s.launch ? '#C9A96E' : 'transparent'}` }}>{n > 0 && <span className="dot" style={s.days[i] === s.launch ? { background: '#C9A96E' } : undefined}>{n}</span>}</span>
                ))}</div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel">
          <h2>Last 30 days</h2>
          <div className="stats">
            <div><div className="big goldtext">{exact(s.kept)}</div><div style={{ marginTop: 6 }}>Collected after refunds</div></div>
            <div><div className="big">{s.growth.signups}</div><div style={{ marginTop: 6 }}>New sign-ups</div></div>
            <div><div className="big">{s.growth.paid}</div><div style={{ marginTop: 6 }}>Of those, now paying{s.growth.signups ? ` (${Math.round((s.growth.paid / s.growth.signups) * 100)}%)` : ''}</div></div>
            <div><div className="big">{money(s.leads.value)}</div><div style={{ marginTop: 6 }}>Open leads could bring</div></div>
          </div>
        </section>

        <div className="two">
          <section className="panel" style={{ flex: '3 1 420px' }}>
            <h2>Sign-ups per day</h2>
            <p className="dim sm" style={{ marginTop: 4 }}>The last 14 days</p>
            <div role="img" aria-label={`Sign-ups per day: ${s.growth.perDay.map(d => `${calDay(d.date)}, ${d.count}`).join('; ')}`} style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 210, marginTop: 22 }}>
              {s.growth.perDay.map(d => (
                <div key={d.date} title={`${calDay(d.date)}: ${plural(d.count, 'sign-up')}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', gap: 5, height: '100%' }}>
                  <span className="sm">{d.count === peak && d.count > 0 ? d.count : ''}</span>
                  <div style={{ width: '100%', maxWidth: 26, borderRadius: '4px 4px 0 0', height: d.count ? Math.max(4, (d.count / peak) * 150) : 1, background: d.count ? '#4A78D0' : '#45455F' }} />
                  <span className="sm dim">{Number(d.date.slice(8))}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="panel" style={{ flex: '2 1 320px' }}>
            <h2>Where they came from</h2>
            {s.growth.sources.length === 0 ? <p className="dim" style={{ marginTop: 10 }}>No sign-ups in the last 30 days.</p> : (
              <div className="scroll" style={{ marginTop: 8 }}><table><thead><tr><th scope="col">Source</th><th scope="col">Sign-ups</th><th scope="col">Paying</th></tr></thead><tbody>
                {s.growth.sources.slice(0, 8).map(r => <tr key={r.source}><th scope="row">{r.source}</th><td>{r.signups}</td><td>{r.paid}</td></tr>)}
              </tbody></table></div>
            )}
          </section>
        </div>

        <section className="panel">
          <h2>From sign-up to paying</h2>
          <Bars of={s.members.accounts} rows={[['Signed up', s.members.accounts], ...s.members.usage.filter(u => u[0].includes('snapshot')), ['Has paid or free access', s.members.paying]]} />
        </section>
      </main>
    </>
  )
}

function AddMove({ today, close }: { today: string; close: () => void }) {
  const { busy, note, save } = useSave()
  const [f, setF] = useState({ title: '', area: 'Launch', due: today })
  const submit = async (e: FormEvent) => { e.preventDefault(); if (await save('moves', { action: 'add', ...f })) close() }
  return (
    <form onSubmit={submit} className="wrap" style={{ alignItems: 'flex-end', margin: '14px 0' }}>
      <label style={{ flex: '3 1 260px' }}>What needs doing<input className="field" value={f.title} maxLength={200} required onChange={e => setF({ ...f, title: e.target.value })} /></label>
      <label style={{ flex: '1 1 140px' }}>Area<select className="field" value={f.area} onChange={e => setF({ ...f, area: e.target.value })}>{MOVE_AREAS.map(a => <option key={a}>{a}</option>)}</select></label>
      <label style={{ flex: '1 1 150px' }}>Due<input className="field" type="date" required value={f.due} onChange={e => setF({ ...f, due: e.target.value })} /></label>
      <button className="gold" disabled={busy}>Add</button><Note note={note} />
    </form>
  )
}
