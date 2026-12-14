// Executive overview: revenue by brand and category, refunds, waitlist growth.
// Test-mode orders are reported separately and never mixed into live revenue.
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/auth'
import { requireAdmin } from '@/lib/server/admin'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const a = await requireAdmin(req, 'admin')
  if (!a.ok) return a.response
  const db = getAdminClient()
  const notes: string[] = []

  const { data: orders, error: oErr } = await db.from('orders')
    .select('id, is_test, status, amount_total, amount_refunded, amount_tax, amount_shipping, fulfillment_status, created_at, order_items(brand, revenue_category, amount_total)')
    .order('created_at', { ascending: false }).limit(5000)
  if (oErr) notes.push(`Orders unavailable: ${oErr.message}`)

  const sum = (test: boolean) => {
    const os = (orders ?? []).filter(o => o.is_test === test)
    const byCategory: Record<string, number> = {}
    const byBrand: Record<string, number> = {}
    for (const o of os) for (const i of (o.order_items ?? []) as { brand: string; revenue_category: string; amount_total: number }[]) {
      byCategory[i.revenue_category] = (byCategory[i.revenue_category] ?? 0) + i.amount_total
      byBrand[i.brand] = (byBrand[i.brand] ?? 0) + i.amount_total
    }
    return {
      orders: os.length,
      gross: os.reduce((n, o) => n + (o.amount_total ?? 0), 0),
      refunded: os.reduce((n, o) => n + (o.amount_refunded ?? 0), 0),
      tax: os.reduce((n, o) => n + (o.amount_tax ?? 0), 0),
      shipping: os.reduce((n, o) => n + (o.amount_shipping ?? 0), 0),
      toFulfil: os.filter(o => o.fulfillment_status === 'unfulfilled' || o.fulfillment_status === 'preorder').length,
      byCategory,
      byBrand,
    }
  }

  const { data: wl, error: wErr } = await db.from('waitlist_signups').select('list, marketing_consent, unsubscribed_at, created_at, utm_source').limit(50000)
  if (wErr) notes.push(`Waitlist unavailable: ${wErr.message}`)
  const weekAgo = Date.now() - 7 * 86400_000
  const waitlist: Record<string, { total: number; last7: number; marketing: number }> = {}
  const sources: Record<string, number> = {}
  for (const w of wl ?? []) {
    if (w.unsubscribed_at) continue
    const r = (waitlist[w.list] ??= { total: 0, last7: 0, marketing: 0 })
    r.total++
    if (Date.parse(w.created_at) > weekAgo) r.last7++
    if (w.marketing_consent) r.marketing++
    const s = w.utm_source || '(direct)'
    sources[s] = (sources[s] ?? 0) + 1
  }

  const { count: members } = await db.from('user_profiles').select('id', { count: 'exact', head: true })

  // Campaign attribution: sign-ups and live revenue by first-touch utm_source.
  const signupSources: Record<string, number> = {}
  const { data: profs } = await db.from('user_profiles').select('src:profile->attribution->>utm_source').limit(50000)
  for (const p of (profs ?? []) as { src: string | null }[]) {
    const s = p.src || '(direct)'
    signupSources[s] = (signupSources[s] ?? 0) + 1
  }
  const revenueSources: Record<string, number> = {}
  const { data: attributed, error: aErr } = await db.from('orders').select('utm_source, amount_total, amount_refunded, is_test').eq('is_test', false).limit(5000)
  if (aErr) notes.push('Revenue by source needs the Dec 14 migration.')
  for (const o of attributed ?? []) {
    const s = o.utm_source || '(direct)'
    revenueSources[s] = (revenueSources[s] ?? 0) + (o.amount_total ?? 0) - (o.amount_refunded ?? 0)
  }

  return NextResponse.json({ live: sum(false), test: sum(true), waitlist, sources, signupSources, revenueSources, accounts: members ?? null, notes })
}
