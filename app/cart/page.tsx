'use client'
import { track } from '@vercel/analytics'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import { cart, useCart } from '@/lib/commerce/cart'
import { authFetch } from '@/lib/clientAuth'
import { getStoredReferralCode } from '@/lib/referral'
import { readAttribution } from '@/components/site/AttributionCapture'

interface Info { sku: string; slug: string; name: string; priceCents: number; billing: string; kind: string; requiresShipping: boolean; purchasable: boolean }
const money = (c: number) => `$${(c / 100).toFixed(2)}`

export default function CartPage() {
  const lines = useCart()
  const [info, setInfo] = useState<Record<string, Info>>({})
  const [meta, setMeta] = useState<{ testMode: boolean; checkoutOpen: boolean; reason: string | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/store/catalog').then(r => r.json()).then(d => {
      setInfo(Object.fromEntries(d.products.map((p: Info) => [p.sku, p])))
      setMeta({ testMode: d.testMode, checkoutOpen: d.checkoutOpen, reason: d.reason })
    }).catch(() => setError('Could not load product details.'))
  }, [])

  const rows = lines.map(l => ({ ...l, p: info[l.sku] })).filter(r => r.p)
  const subtotal = rows.reduce((n, r) => n + r.p.priceCents * r.qty, 0)
  const unavailable = rows.filter(r => !r.p.purchasable)
  const shipping = rows.some(r => r.p.requiresShipping)

  async function checkout() {
    setBusy(true); setError('')
    try {
      const res = await authFetch('/api/store/checkout', { method: 'POST', body: JSON.stringify({ lines, referralCode: getStoredReferralCode() ?? readAttribution()?.ref ?? undefined, attribution: readAttribution() ?? undefined }) })
      const d = await res.json()
      if (!res.ok || !d.url) throw new Error(d.error || 'Checkout could not be started.')
      track('checkout_start', { items: lines.length })
      window.location.href = d.url
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Checkout could not be started.')
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-scroll-ink text-scroll-bone">
      <SiteHeader />
      <main id="main" className="px-5 pb-24 pt-32 md:px-8 md:pt-44">
        <div className="mx-auto max-w-3xl">
          <h1 className="font-display text-5xl font-light">Your cart</h1>
          {meta?.testMode && (
            <p className="mt-6 border border-dashed border-scroll-gold/40 px-4 py-3 text-[12px] uppercase tracking-[0.16em] text-scroll-gold">Stripe test mode · no real charges · test card 4242 4242 4242 4242</p>
          )}
          {rows.length === 0 ? (
            <div className="mt-12">
              <p className="text-scroll-bone-dim">Your cart is empty.</p>
              <Link href="/shop" className="btn-ghost mt-8">Visit the shop</Link>
            </div>
          ) : (
            <>
              <ul className="mt-12 divide-y divide-scroll-border border-y border-scroll-border">
                {rows.map(r => (
                  <li key={r.sku} className="flex flex-wrap items-center justify-between gap-4 py-6">
                    <div>
                      <Link href={`/shop/product/${r.p.slug}`} className="font-display text-2xl hover:text-scroll-gold">{r.p.name}</Link>
                      <p className="mt-1 text-[13px] text-scroll-bone-dim">{money(r.p.priceCents)}{r.p.billing === 'annual' ? ' per year' : ''}{!r.p.purchasable ? ' · not available yet' : ''}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      {r.p.billing !== 'annual' && (
                        <label className="text-[13px] text-scroll-bone-dim">
                          <span className="sr-only">Quantity</span>
                          <select value={r.qty} onChange={e => cart.set(r.sku, Number(e.target.value))} className="border border-scroll-border bg-scroll-ink px-2 py-1">
                            {Array.from({ length: 10 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                          </select>
                        </label>
                      )}
                      <button onClick={() => cart.remove(r.sku)} className="text-[13px] text-scroll-bone-dim underline underline-offset-2 hover:text-scroll-bone">Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex items-baseline justify-between">
                <span className="text-scroll-bone-dim">Subtotal</span>
                <span className="font-display text-3xl">{money(subtotal)}</span>
              </div>
              <p className="mt-2 text-right text-[12px] text-scroll-bone-dim/80">
                {shipping ? 'Shipping and taxes calculated at checkout.' : 'Taxes calculated at checkout where applicable.'} Discount codes can be entered at checkout.
              </p>
              {error && <p role="alert" className="mt-6 text-sm text-red-300">{error}</p>}
              {meta && !meta.checkoutOpen ? (
                <p className="mt-8 text-[14px] text-scroll-bone-dim">{meta.reason}</p>
              ) : (
                <button onClick={checkout} disabled={busy || unavailable.length > 0} className="btn-gold mt-8 w-full disabled:opacity-50">
                  {busy ? 'Opening secure checkout…' : 'Checkout'}
                </button>
              )}
              {unavailable.length > 0 && <p className="mt-3 text-[13px] text-scroll-bone-dim">Remove items that aren’t available yet to continue.</p>}
              <p className="mt-6 text-[12px] text-scroll-bone-dim/70">Payments are processed securely by Stripe. By purchasing you agree to our <Link href="/legal/terms" className="underline">Terms</Link> and <Link href="/legal/refunds" className="underline">Refund Policy</Link>.</p>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
