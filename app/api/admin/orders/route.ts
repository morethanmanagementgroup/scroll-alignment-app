// Admin order management: list orders, update fulfilment and tracking.
// Marking an order "shipped" emails the customer their tracking link once.
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/auth'
import { requireAdmin } from '@/lib/server/admin'
import { escapeHtml, sendEmail } from '@/lib/server/email'
import { APP_URL } from '@/lib/siteConfig'

export const dynamic = 'force-dynamic'

const FULFILMENT = ['not_required', 'unfulfilled', 'preorder', 'fulfilled', 'shipped', 'delivered', 'returned'] as const

export async function GET(req: NextRequest) {
  const a = await requireAdmin(req, 'support')
  if (!a.ok) return a.response
  const status = req.nextUrl.searchParams.get('fulfillment')
  let q = getAdminClient().from('orders')
    .select('id, created_at, email, status, is_test, amount_total, amount_refunded, fulfillment_status, tracking_number, tracking_url, shipping, order_items(sku, name, quantity, brand)')
    .order('created_at', { ascending: false }).limit(300)
  if (status && (FULFILMENT as readonly string[]).includes(status)) q = q.eq('fulfillment_status', status)
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ orders: data })
}

export async function PATCH(req: NextRequest) {
  const a = await requireAdmin(req, 'support')
  if (!a.ok) return a.response
  const b = await req.json().catch(() => ({}))
  if (typeof b.id !== 'string') return NextResponse.json({ error: 'id required' }, { status: 400 })
  const db = getAdminClient()
  const { data: order } = await db.from('orders').select('id, email, fulfillment_status, tracking_url').eq('id', b.id).maybeSingle()
  if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (b.fulfillment_status !== undefined) {
    if (!(FULFILMENT as readonly string[]).includes(b.fulfillment_status)) return NextResponse.json({ error: 'Bad status' }, { status: 400 })
    update.fulfillment_status = b.fulfillment_status
  }
  if (b.tracking_number !== undefined) update.tracking_number = String(b.tracking_number).slice(0, 100) || null
  if (b.tracking_url !== undefined) {
    const u = String(b.tracking_url).trim()
    if (u && !/^https:\/\//.test(u)) return NextResponse.json({ error: 'Tracking link must start with https://' }, { status: 400 })
    update.tracking_url = u || null
  }
  const { data, error } = await db.from('orders').update(update).eq('id', b.id).select('*').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let emailed = false
  if (update.fulfillment_status === 'shipped' && order.fulfillment_status !== 'shipped' && order.email) {
    const link = (data.tracking_url as string | null) ?? null
    emailed = await sendEmail({
      to: order.email,
      subject: 'Your order has shipped',
      tags: [{ name: 'type', value: 'shipping' }],
      html: `<!doctype html><html><body style="margin:0;background:#07070C;padding:40px 20px;font-family:Georgia,serif;color:#F0EBE1">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto"><tr><td>
<p style="letter-spacing:.3em;font-size:11px;color:#C9A96E;margin:0 0 28px">SCROLL ALIGNMENT</p>
<p style="font-size:16px;line-height:1.7">Your order is on its way.</p>
${data.tracking_number ? `<p style="font-size:15px;line-height:1.7;color:#B8B0A4">Tracking number: ${escapeHtml(String(data.tracking_number))}</p>` : ''}
${link ? `<p><a href="${escapeHtml(link)}" style="color:#C9A96E">Track your shipment</a></p>` : ''}
<p style="font-size:14px;line-height:1.7;color:#B8B0A4">You can also see your orders any time in <a href="${APP_URL}/account" style="color:#C9A96E">your account</a>.</p>
</td></tr></table></body></html>`,
    })
  }
  return NextResponse.json({ order: data, emailed })
}
