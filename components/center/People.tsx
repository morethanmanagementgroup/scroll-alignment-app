'use client'
import { useEffect, useMemo, useState } from 'react'
import type { Person, PersonStatus } from '@/lib/center/types'
import { day, exact, Loading, Note, useCenter, useSave, useShell } from './ui'

const TONE: Record<PersonStatus, string> = { Paid: 'on', 'Free access': 'gift', 'Payment failed': 'warn', Free: '', Ended: '' }
const FILTERS = ['All', 'Paid', 'Free', 'Free access', 'Payment failed', 'Ended'] as const
const PAGE = 50
const keyOf = (p: Person) => p.id ?? `guest:${p.email}`

export default function People() {
  const { arg, go } = useShell()
  const { data, error, reload } = useCenter<{ people: Person[] }>('people')
  const { busy, note, save, setNote } = useSave()
  const [filter, setFilter] = useState<string>('All')
  const [q, setQ] = useState('')
  const [show, setShow] = useState(PAGE)
  const [sel, setSel] = useState('')

  // Opened from another screen: a filter name or someone's email.
  useEffect(() => {
    if ((FILTERS as readonly string[]).includes(arg)) { setFilter(arg); setQ('') } else if (arg) { setFilter('All'); setQ(arg) }
  }, [arg])

  const people = data?.people
  const found = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (people ?? []).filter(p => (filter === 'All' || p.status === filter) && (!s || `${p.name} ${p.email}`.toLowerCase().includes(s)))
  }, [people, filter, q])
  if (!people) return <><h1>People</h1><Loading error={error} reload={reload} /></>
  const p = found.find(x => keyOf(x) === sel) ?? found[0]

  const access = async (action: 'give' | 'remove', what: string, label: string) => {
    if (!p?.id) return
    if (!window.confirm(action === 'give' ? `Give ${p.name} the ${label} for free? It lasts until you remove it.` : `Remove the free ${label} from ${p.name}?`)) return
    if (await save('people', { action, id: p.id, access: what }, action === 'give' ? `${p.name} now has the ${label}.` : `The free ${label} was removed.`)) reload()
  }
  const owns = (name: string) => p?.has.includes(name)

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3"><h1>People</h1><span className="dim">{people.length} in total</span></div>
      <div className="wrap">
        <input className="field" style={{ flex: '1 1 220px', maxWidth: 320 }} aria-label="Search by name or email" placeholder="Search name or email" value={q} onChange={e => { setQ(e.target.value); setShow(PAGE) }} />
        {FILTERS.map(f => <button key={f} className="pick" aria-pressed={filter === f} onClick={() => { setFilter(f); setShow(PAGE) }}>{f}</button>)}
      </div>
      <div className="two">
        <section className="panel" style={{ flex: '3 1 480px' }}>
          {found.length === 0 ? <p className="dim">{people.length ? 'No one matches. Try another name or filter.' : 'No one has signed up yet.'}</p> : (
            <div className="scroll"><table style={{ minWidth: 560 }}><thead><tr><th scope="col">Person</th><th scope="col">Status</th><th scope="col">Has</th><th scope="col">Came from</th><th scope="col">Joined</th></tr></thead><tbody>
              {found.slice(0, show).map(x => (
                <tr key={keyOf(x)}>
                  <th scope="row"><button aria-pressed={x === p} className={x === p ? 'goldtext' : ''} style={{ padding: '4px 0' }} onClick={() => { setSel(keyOf(x)); setNote({ text: '', bad: false }) }}>{x.name}<span className="sm dim block">{x.email}</span></button></th>
                  <td><span className={`chip ${TONE[x.status]}`}>{x.status}</span></td><td>{x.has.join(', ') || (x.spent > 0 ? 'Order only' : 'Snapshot')}</td><td>{x.source}</td><td>{day(x.joined)}</td>
                </tr>
              ))}
            </tbody></table></div>
          )}
          {found.length > show && <button className="line" style={{ marginTop: 12 }} onClick={() => setShow(show + PAGE)}>Show more ({found.length - show} left)</button>}
        </section>
        {p && (
          <section className="solid" style={{ flex: '2 1 290px' }} aria-label={`About ${p.name}`}>
            <h2>{p.name}</h2><p className="sm dim" style={{ overflowWrap: 'anywhere' }}>{p.email}</p>
            <dl style={{ margin: '18px 0', display: 'grid', gridTemplateColumns: '110px minmax(0, 1fr)', gap: '9px 12px' }}>
              {([['Spent', p.spent ? exact(p.spent) : 'Nothing yet'], ['Paid with', p.paidWith || 'Not applicable'], ['Code used', p.code || 'None'], ['Has', p.has.join(', ') || 'Free snapshot'], ['Last active', p.id ? day(p.lastActive) || 'Unknown' : 'No account'], ['Daily email', p.dailyEmail ? 'On' : 'Off']] as const)
                .map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt className="dim">{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <div className="wrap">
              <button className="gold" onClick={() => go('codes', p.name)}>Make them a code</button>
              {p.id && !owns('Reading') && <button className="line" disabled={busy} onClick={() => access('give', 'scroll_reading', 'reading')}>Give reading</button>}
              {p.id && !owns('Membership') && <button className="line" disabled={busy} onClick={() => access('give', 'scroll_membership', 'membership')}>Give membership</button>}
              {p.comped.map(c => <button key={c} className="line" disabled={busy} onClick={() => access('remove', c, c === 'scroll_reading' ? 'reading' : 'membership')}>Remove free {c === 'scroll_reading' ? 'reading' : 'membership'}</button>)}
            </div>
            <Note note={note} />
          </section>
        )}
      </div>
    </>
  )
}
