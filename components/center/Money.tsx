'use client'
import { useState } from 'react'
import type { Payment } from '@/lib/center/types'
import { Bars, day, exact, Loading, plural, useCenter } from './ui'

interface Data {
  summary: { kept: number; payments: number; refunds: number; products: { name: string; count: number; amount: number }[]; discount: number; refunded: number; tax: number; shipping: number; adjustment: number; methods: [string, number][] }
  payments: Payment[]; total: number
}
const PERIODS = [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['all', 'All time']] as const

export default function Money() {
  const [period, setPeriod] = useState('30')
  const { data, error, reload } = useCenter<Data>(`money?period=${period}`)
  const picks = <div className="wrap" role="group" aria-label="Period">{PERIODS.map(([k, l]) => <button key={k} className="pick" aria-pressed={k === period} onClick={() => setPeriod(k)}>{l}</button>)}</div>
  if (!data) return <><h1>Money</h1>{picks}<Loading error={error} reload={reload} /></>
  const s = data.summary
  const extra: [string, number][] = [['Shipping', s.shipping], ['Tax', s.tax], ['Price differences', s.adjustment], ['Discount codes and referrals', -s.discount], [`Refunds (${s.refunds})`, -s.refunded]]
  return (
    <>
      <h1>Money</h1>{picks}
      {error && <p className="bad" role="alert">{error}</p>}
      <div className="two">
        <section className="panel" style={{ flex: '3 1 420px' }}><h2>{exact(s.kept)} kept</h2>
          <div style={{ marginTop: 12 }}>
            {s.products.length === 0 && <p className="dim">No sales in this period.</p>}
            {s.products.map(p => <div className="row" key={p.name}><span>{p.count} × {p.name}</span><span>{exact(p.amount)}</span></div>)}
            {extra.filter(e => e[1]).map(([l, n]) => <div className="row" key={l}><span className="dim">{l}</span><span>{exact(n)}</span></div>)}
          </div>
          <p className="sm dim">Before Stripe fees. Yearly renewals show in Stripe only for now.</p>
        </section>
        <section className="panel" style={{ flex: '2 1 290px' }}><h2>How they paid</h2>
          {s.methods.length ? <Bars gold rows={s.methods} of={s.methods.reduce((n, m) => n + m[1], 0)} /> : <p className="dim" style={{ marginTop: 10 }}>Nothing to show yet.</p>}
        </section>
      </div>
      <section className="panel"><h2>Latest payments</h2>
        {data.payments.length === 0 ? <p className="dim" style={{ marginTop: 10 }}>Payments appear here as soon as someone buys.</p> : (
          <div className="scroll" style={{ marginTop: 8 }}><table style={{ minWidth: 760 }}><thead><tr><th scope="col">Who</th><th scope="col">Bought</th><th scope="col">Amount</th><th scope="col">Paid with</th><th scope="col">Code</th><th scope="col">Status</th></tr></thead><tbody>
            {data.payments.map(p => <tr key={p.id}><th scope="row">{p.name}<span className="sm dim block">{p.email}</span></th><td>{p.items.join(', ')}</td><td>{exact(p.total)}</td><td>{p.paidWith}</td><td>{p.code || 'None'}</td><td>{p.status} {day(p.at)}{p.refunded > 0 && p.refunded < p.total ? `, ${exact(p.refunded)} back` : ''}</td></tr>)}
          </tbody></table></div>
        )}
        {data.total > data.payments.length && <p className="sm dim">{`Showing the latest ${plural(data.payments.length, 'payment')} of ${data.total}.`}</p>}
      </section>
    </>
  )
}
