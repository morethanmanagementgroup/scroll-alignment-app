'use client'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ShellContext, Tab, useCenter } from './ui'
import Today, { Summary } from './Today'
import Members from './Members'
import People from './People'
import Money from './Money'
import Codes from './Codes'
import Inbox from './Inbox'
import Leads from './Leads'
import Marketing from './Marketing'
import './center.css'

const TABS: [Tab, string][] = [['today', 'Today'], ['leads', 'Leads'], ['people', 'People'], ['money', 'Money'], ['codes', 'Codes'], ['inbox', 'Inbox'], ['marketing', 'Marketing'], ['members', 'Members']]

export default function Center() {
  const [tab, setTab] = useState<Tab>('today')
  const [arg, setArg] = useState('')
  const [denied, setDenied] = useState(0)
  const [version, setVersion] = useState(0)

  // The screen lives in the address, so refresh and the back button work.
  useEffect(() => {
    const read = () => {
      const [t, a = ''] = decodeURIComponent(window.location.hash.slice(1)).split(':')
      setTab(TABS.some(x => x[0] === t) ? (t as Tab) : 'today'); setArg(a)
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  const go = useCallback((t: Tab, a = '') => { window.location.hash = a ? `${t}:${a}` : t; window.scrollTo(0, 0) }, [])
  const onDenied = useCallback((s: number) => setDenied(s), [])
  const refresh = useCallback(() => setVersion(v => v + 1), [])
  const shell = useMemo(() => ({ go, arg, onDenied, refresh }), [go, arg, onDenied, refresh])

  if (denied) return (
    <div className="cc"><main>
      <h1>This area is private</h1>
      {denied === 401
        ? <p>Sign in with the owner account to open it. <Link href="/signin?redirect=/admin/center">Sign in</Link></p>
        : <p>It only opens for the owner of Scroll Alignment. <Link href="/dashboard">Go to your Scroll</Link></p>}
    </main></div>
  )
  return <ShellContext.Provider value={shell}><Frame tab={tab} go={go} version={version} /></ShellContext.Provider>
}

function Frame({ tab, go, version }: { tab: Tab; go: (t: Tab, a?: string) => void; version: number }) {
  const summary = useCenter<Summary>('summary')
  const { reload } = summary
  // Anything saved on another screen can change what Today says.
  useEffect(() => { if (version) reload() }, [version, reload])
  const s = summary.data
  const counts: Partial<Record<Tab, number>> = s ? { leads: s.leads.open, inbox: s.waiting } : {}

  return (
    <div className="cc">
      <header className="top">
        <span className="serif goldtext" style={{ fontSize: 25 }}>Beyond the Brainz</span>
        <nav aria-label="Command center" className="flex flex-wrap">
          {TABS.map(([t, l]) => (
            <button key={t} className="nav" aria-current={t === tab ? 'page' : undefined} onClick={() => go(t)}>{l}{counts[t] ? <span className="sm">{counts[t]}</span> : null}</button>
          ))}
          <Link className="nav" href="/dashboard">My Scroll</Link>
        </nav>
      </header>
      {s?.test && <p className="sm" style={{ padding: '10px var(--pad)', background: '#161624' }}>Practice mode: payments shown here are Stripe test payments.</p>}
      {tab === 'today' && <Today {...summary} />}
      {tab !== 'today' && (
        <main>
          {tab === 'leads' && <Leads />}
          {tab === 'people' && <People />}
          {tab === 'money' && <Money />}
          {tab === 'codes' && <Codes />}
          {tab === 'inbox' && <Inbox />}
          {tab === 'marketing' && <Marketing />}
          {tab === 'members' && <Members {...summary} />}
        </main>
      )}
      <footer className="sm dim" style={{ padding: '18px var(--pad) 40px', borderTop: '1px solid #232338' }}>
        Only your login opens this. For orders and shipping, products and prices, media and launch emails, open <Link href="/admin/hq">Operations</Link>.
      </footer>
    </div>
  )
}
