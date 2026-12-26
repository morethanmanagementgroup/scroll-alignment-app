'use client'
import type { SummaryProps } from './Today'
import { Bars, day, Loading, useShell } from './ui'

export default function Members({ data: s, error, reload }: SummaryProps) {
  const { go } = useShell()
  if (!s) return <Loading error={error} reload={reload} />
  const m = s.members
  return (
    <>
      <h1>Members</h1>
      <section className="panel"><h2>This week</h2>
        <div className="stats">
          <div><div className="big goldtext">{m.active}</div><div style={{ marginTop: 6 }}>Used the app</div></div>
          <div><div className="big">{m.paying}</div><div style={{ marginTop: 6 }}>Have paid or free access</div></div>
          <div><div className="big">{m.quietCount}</div><div style={{ marginTop: 6 }}>Of those, gone quiet</div></div>
          <div><div className="big">{m.invited}</div><div style={{ marginTop: 6 }}>Friends who bought by referral</div></div>
        </div>
      </section>
      <div className="two">
        <section className="panel" style={{ flex: '1 1 380px' }}><h2>What people use</h2>
          <Bars of={m.accounts} rows={m.usage} />
          <p className="sm dim" style={{ marginTop: 18 }}>Out of {m.accounts} accounts. Journals stay private: you see counts, never what someone wrote.</p>
        </section>
        <section className="panel" style={{ flex: '1 1 380px' }}><h2>Going quiet</h2>
          {m.quiet.length === 0 && <p className="dim" style={{ marginTop: 10 }}>Every paying member was here this week.</p>}
          <div style={{ marginTop: 6 }}>
            {m.quiet.map(p => <button key={p.id} className="row" onClick={() => go('people', p.email)}><span>{p.name}<span className="sm dim block">{p.has.join(', ')}</span></span><span className="sm shrink-0">{p.lastActive ? `Last here ${day(p.lastActive)}` : 'Not opened yet'}</span></button>)}
          </div>
          {m.quietCount > m.quiet.length && <p className="sm dim">Showing {m.quiet.length} of {m.quietCount}.</p>}
        </section>
      </div>
    </>
  )
}
