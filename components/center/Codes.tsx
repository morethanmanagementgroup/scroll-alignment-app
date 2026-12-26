'use client'
import { FormEvent, useEffect, useState } from 'react'
import { SCOPES } from '@/lib/center/types'
import { day, Loading, money, Note, useCenter, useSave, useShell } from './ui'

interface Code { id: string; code: string; kind: 'free' | 'percent' | 'amount'; amount: number | null; scope: keyof typeof SCOPES; max: number; madeFor: string | null; expires: string | null; active: boolean; used: number | null }
const gives = (c: Code) => `${c.kind === 'free' ? 'Free' : c.kind === 'percent' ? `${c.amount}% off` : `${money(c.amount ?? 0)} off`} ${c.scope === 'everything' ? 'everything' : SCOPES[c.scope].toLowerCase()}`
const BLANK = { code: '', kind: 'free', amount: '', scope: 'everything', maxUses: '1', madeFor: '', expires: '' }

export default function Codes() {
  const { arg } = useShell()
  const { data, error, reload } = useCenter<{ codes: Code[]; scoped: boolean }>('codes')
  const { busy, note, save, setNote } = useSave()
  const [f, setF] = useState(BLANK)
  const set = (k: keyof typeof BLANK) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  // Arrived from someone's profile: start a one-use code for them.
  useEffect(() => { if (arg) setF({ ...BLANK, madeFor: arg, code: `${arg.split(' ')[0].toUpperCase().replace(/[^A-Z0-9]/g, '') || 'FRIEND'}-GIFT` }) }, [arg])

  const create = async (e: FormEvent) => {
    e.preventDefault()
    const r = await save<{ code: string }>('codes', { action: 'create', ...f })
    if (r) { setF(BLANK); setNote({ text: `${r.code} is ready to share.`, bad: false }); reload() }
  }
  const stop = async (c: Code) => { if (window.confirm(`Stop ${c.code}? Nobody can use it after this.`) && await save('codes', { action: 'stop', id: c.id }, `${c.code} is stopped.`)) reload() }
  const copy = (c: Code) => navigator.clipboard.writeText(c.code).then(() => setNote({ text: `${c.code} copied.`, bad: false }), () => setNote({ text: `Copy it by hand: ${c.code}`, bad: false }))

  return (
    <>
      <h1>Codes</h1>
      <div className="two">
        <form className="panel col" style={{ flex: '2 1 320px' }} onSubmit={create}>
          <h2>Create a code</h2>
          <div className="wrap" role="group" aria-label="Kind of code">{([['free', 'Free access'], ['percent', 'Percent off'], ['amount', 'Dollars off']] as const).map(([k, l]) => <button type="button" key={k} className="pick" aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k })}>{l}</button>)}</div>
          <label>Code<input className="field" value={f.code} onChange={set('code')} placeholder="FOUNDING33" maxLength={30} autoCapitalize="characters" required /></label>
          {f.kind !== 'free' && <label>{f.kind === 'percent' ? 'Percent off' : 'Dollars off'}<input className="field" inputMode="decimal" value={f.amount} onChange={set('amount')} required /></label>}
          <label>Works on<select className="field" value={f.scope} onChange={set('scope')}>{Object.entries(SCOPES).filter(([k]) => data?.scoped || k === 'everything').map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label>How many people can use it<input className="field" inputMode="numeric" value={f.maxUses} onChange={set('maxUses')} required /></label>
          <label>Who it is for<input className="field" value={f.madeFor} onChange={set('madeFor')} placeholder="A person, creator or campaign" maxLength={120} /></label>
          <label>Last day to use it (optional)<input className="field" type="date" value={f.expires} onChange={set('expires')} /></label>
          <button className="gold" disabled={busy}>{busy ? 'Working…' : 'Create code'}</button>
          <Note note={note} />
          <p className="sm dim">People enter the code on the payment page. On a membership it covers the first year.</p>
        </form>
        <section className="panel" style={{ flex: '3 1 440px' }}><h2>Your codes</h2>
          {!data ? <Loading error={error} reload={reload} /> : data.codes.length === 0 ? <p className="dim" style={{ marginTop: 10 }}>You have not made any codes yet.</p> : (
            <div className="scroll" style={{ marginTop: 8 }}><table style={{ minWidth: 600 }}><thead><tr><th scope="col">Code</th><th scope="col">Gives</th><th scope="col">For</th><th scope="col">Used</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead><tbody>
              {data.codes.map(c => {
                const ended = !c.active || (!!c.expires && Date.parse(c.expires) < Date.now())
                return <tr key={c.id}><th scope="row" className={ended ? 'dim' : ''}>{c.code}<span className="sm dim block">{ended ? 'Ended' : c.expires ? `Until ${day(c.expires)}` : 'No end date'}</span></th><td>{gives(c)}</td><td>{c.madeFor || 'Anyone'}</td><td>{c.used === null ? `Up to ${c.max}` : `${c.used} of ${c.max}`}</td>
                  <td>{!ended && <span className="wrap" style={{ flexWrap: 'nowrap' }}><button className="line" onClick={() => copy(c)}>Copy</button><button className="line" disabled={busy} onClick={() => stop(c)}>Stop</button></span>}</td></tr>
              })}
            </tbody></table></div>
          )}
        </section>
      </div>
    </>
  )
}
