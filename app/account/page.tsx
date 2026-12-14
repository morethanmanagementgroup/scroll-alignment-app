'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import { authFetch } from '@/lib/clientAuth'
import DeleteAccount from '@/components/account/DeleteAccount'

const ENT_LABEL: Record<string, string> = {
  scroll_membership: 'Scroll Alignment membership',
  scroll_reading: 'Full birth-code reading',
  brainz365_digital: 'Brainz 365 digital journal',
  brainz365_physical: 'Brainz 365 printed journal',
  meditations_bonus: 'Bonus meditation content',
}
const money = (c: number) => `$${(c / 100).toFixed(2)}`
const date = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

interface Ent { entitlement: string; status: string; expires_at: string | null }
interface Order {
  id: string; created_at: string; status: string; amount_total: number; fulfillment_status: string
  tracking_url: string | null; order_items?: { name: string; quantity: number }[]
}
interface Account {
  firstName: string | null
  membership: { isPaid: boolean; plan: string }
  entitlements: Ent[]
  orders: Order[]
}

export default function AccountPage() {
  const [acct, setAcct] = useState<Account | null>(null)
  const [state, setState] = useState<'loading' | 'signed-out' | 'ready' | 'error'>('loading')
  const [portalMsg, setPortalMsg] = useState('')

  useEffect(() => {
    authFetch('/api/me/account').then(async r => {
      if (r.status === 401) return setState('signed-out')
      if (!r.ok) return setState('error')
      setAcct(await r.json())
      setState('ready')
    }).catch(() => setState('error'))
  }, [])

  const [dlMsg, setDlMsg] = useState('')
  async function download(ent: string) {
    setDlMsg('Preparing your download…')
    const r = await authFetch(`/api/me/downloads/${ent}`)
    const d = await r.json().catch(() => ({}))
    if (d.url) { setDlMsg(''); window.location.href = d.url }
    else setDlMsg(d.error || 'Download is unavailable right now.')
  }

  async function openPortal() {
    setPortalMsg('Opening…')
    const r = await authFetch('/api/billing/portal', { method: 'POST' })
    const d = await r.json().catch(() => ({}))
    if (d.url) window.location.href = d.url
    else setPortalMsg(d.error || 'Billing portal is unavailable right now.')
  }

  return (
    <div className="min-h-screen bg-scroll-ink text-scroll-bone">
      <SiteHeader />
      <main id="main" className="px-5 pb-24 pt-32 md:px-8 md:pt-44">
        <div className="mx-auto max-w-4xl">
          <p className="eyebrow text-scroll-gold">Account</p>
          <h1 className="mt-6 font-display text-5xl font-light">{acct?.firstName ? `Welcome, ${acct.firstName}.` : 'Your account'}</h1>

          {state === 'loading' && <p className="mt-10 text-scroll-bone-dim">Loading…</p>}
          {state === 'error' && <p className="mt-10 text-scroll-bone-dim">We couldn’t load your account. Please try again shortly.</p>}
          {state === 'signed-out' && (
            <div className="mt-10">
              <p className="text-scroll-bone-dim">Sign in to see your membership, purchases and orders.</p>
              <Link href="/signin" className="btn-gold mt-8">Sign in</Link>
            </div>
          )}

          {state === 'ready' && acct && (
            <>
              <section className="mt-14 grid gap-px bg-scroll-border md:grid-cols-3">
                <Link href="/dashboard" className="bg-scroll-ink p-6 hover:bg-scroll-charcoal"><p className="font-display text-2xl">Daily Alignment</p><p className="mt-1 text-[13px] text-scroll-bone-dim">Today’s page</p></Link>
                <Link href="/map" className="bg-scroll-ink p-6 hover:bg-scroll-charcoal"><p className="font-display text-2xl">My Map</p><p className="mt-1 text-[13px] text-scroll-bone-dim">Astrocartography</p></Link>
                <Link href="/journal" className="bg-scroll-ink p-6 hover:bg-scroll-charcoal"><p className="font-display text-2xl">Journal</p><p className="mt-1 text-[13px] text-scroll-bone-dim">Private check-ins</p></Link>
              </section>

              <section className="mt-16">
                <h2 className="font-display text-3xl">Membership &amp; access</h2>
                <p className="mt-3 text-[14px] text-scroll-bone-dim">
                  Scroll Alignment: {acct.membership.isPaid ? (acct.membership.plan === 'annual' ? 'annual member' : 'full reading unlocked') : 'free'}
                </p>
                {acct.entitlements.length > 0 && (
                  <ul className="mt-6 divide-y divide-scroll-border border-y border-scroll-border">
                    {acct.entitlements.map((e, i) => (
                      <li key={i} className="flex flex-wrap justify-between gap-2 py-4 text-[14px]">
                        <span>{ENT_LABEL[e.entitlement] ?? e.entitlement}</span>
                        <span className="flex items-center gap-4 text-scroll-bone-dim">
                          {e.status}{e.expires_at ? ` · until ${date(e.expires_at)}` : ''}
                          {e.entitlement === 'brainz365_digital' && e.status === 'active' && (
                            <button onClick={() => download(e.entitlement)} className="text-scroll-gold underline-offset-4 hover:underline">Download PDF</button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {dlMsg && <p className="mt-3 text-[13px] text-scroll-bone-dim">{dlMsg}</p>}
                <button onClick={openPortal} className="btn-ghost mt-8">Manage billing &amp; subscription</button>
                {portalMsg && <p className="mt-3 text-[13px] text-scroll-bone-dim">{portalMsg}</p>}
              </section>

              <section className="mt-16">
                <h2 className="font-display text-3xl">Orders</h2>
                {acct.orders.length === 0 ? (
                  <p className="mt-4 text-[14px] text-scroll-bone-dim">No orders yet.</p>
                ) : (
                  <ul className="mt-6 divide-y divide-scroll-border border-y border-scroll-border">
                    {acct.orders.map(o => (
                      <li key={o.id} className="py-5 text-[14px]">
                        <div className="flex flex-wrap justify-between gap-2">
                          <span>{date(o.created_at)} · {(o.order_items ?? []).map(i => `${i.name}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(', ')}</span>
                          <span>{money(o.amount_total)}</span>
                        </div>
                        <p className="mt-1 text-[12px] text-scroll-bone-dim">
                          {o.status}{o.fulfillment_status !== 'not_required' ? ` · ${o.fulfillment_status}` : ''}
                          {o.tracking_url && <> · <a href={o.tracking_url} className="underline" target="_blank" rel="noopener">Track shipment</a></>}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <DeleteAccount />
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
