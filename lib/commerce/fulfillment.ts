// ============================================================
// Order recording, entitlements and access sync — driven ONLY by
// verified Stripe webhooks (never by the browser).
// ============================================================
import 'server-only'
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { getAdminClient, updateServerFields, getProfile } from '@/lib/server/auth'
import { DEFAULT_PRODUCTS, Entitlement, Product } from './catalog'
import { getCatalogFresh as getCatalog } from './server'
import { emailShell, escapeHtml, sendEmail } from '@/lib/server/email'
import { APP_URL } from '@/lib/siteConfig'
import { recordPaymentDetails } from '@/lib/center/payment'

const LEGACY_PLAN_SKU: Record<string, string> = { annual: 'SA-MEMBER-ANNUAL', reading: 'SA-READING' }

/** "SKU:qty,SKU:qty" in metadata → lines. Metadata is written by our server at checkout. */
export function parseLines(meta: Stripe.Metadata | null | undefined): { sku: string; qty: number }[] {
  const raw = meta?.lines
  if (raw) {
    return raw.split(',').map(s => {
      const [sku, q] = s.split(':')
      return { sku, qty: Math.max(1, parseInt(q || '1', 10) || 1) }
    }).filter(l => DEFAULT_PRODUCTS.some(p => p.sku === l.sku))
  }
  // Sessions from the original /api/checkout route (reading / annual).
  const legacy = meta?.plan ? LEGACY_PLAN_SKU[meta.plan] : undefined
  return legacy ? [{ sku: legacy, qty: 1 }] : []
}

async function findUserId(opts: { metaUserId?: string; customerId?: string | null; email?: string | null }): Promise<string | null> {
  const db = getAdminClient()
  if (opts.metaUserId) {
    const { data } = await db.from('user_profiles').select('id').eq('id', opts.metaUserId).maybeSingle()
    if (data) return data.id
  }
  if (opts.customerId) {
    const { data } = await db.from('billing_customers').select('user_id').eq('stripe_customer_id', opts.customerId).maybeSingle()
    if (data) return data.user_id
  }
  if (opts.email) {
    const { data } = await db.from('user_profiles').select('id').ilike('email', opts.email).limit(1)
    if (data && data[0]) return data[0].id
  }
  return null
}

/** Bring the existing app's profile flags (isPaid / plan) in line with entitlements. */
export async function syncLegacyProfile(userId: string, extra: Record<string, unknown> = {}) {
  const db = getAdminClient()
  const { data: rows } = await db.from('entitlements').select('entitlement, status').eq('user_id', userId)
  if (!rows || rows.length === 0) {
    if (Object.keys(extra).length) await updateServerFields(userId, extra)
    return
  }
  const active = new Set(rows.filter(r => r.status === 'active' || r.status === 'past_due').map(r => r.entitlement as Entitlement))
  const fields: Record<string, unknown> = { ...extra }
  if (active.has('scroll_membership')) Object.assign(fields, { isPaid: true, plan: 'annual' })
  else if (active.has('scroll_reading')) Object.assign(fields, { isPaid: true, plan: 'reading' })
  else if (rows.some(r => r.entitlement === 'scroll_membership' || r.entitlement === 'scroll_reading')) {
    // We granted Scroll access before and it has now ended (refund, cancellation, failed renewal).
    Object.assign(fields, { isPaid: false, plan: 'free' })
  }
  if (Object.keys(fields).length) await updateServerFields(userId, fields)
}

export async function handleCheckoutCompleted(session: Stripe.Checkout.Session, livemode: boolean) {
  if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') return
  const db = getAdminClient()
  const lines = parseLines(session.metadata)
  if (lines.length === 0) return

  const catalog = await getCatalog()
  const products = lines.map(l => ({ line: l, product: catalog.find(p => p.sku === l.sku) as Product })).filter(x => x.product)

  const email = (session.customer_details?.email || session.customer_email || session.metadata?.email || '').toLowerCase() || null
  const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id ?? null
  const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id ?? null
  const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null
  const userId = await findUserId({ metaUserId: session.metadata?.userId, customerId, email })

  const needsShipping = products.some(x => x.product.requiresShipping)
  const isPreorder = products.some(x => x.product.requiresShipping && x.product.status !== 'live')

  // Idempotent on stripe_session_id.
  const { data: existing } = await db.from('orders').select('id').eq('stripe_session_id', session.id).maybeSingle()
  let orderId = existing?.id as string | undefined
  const isNewOrder = !orderId
  if (!orderId) {
    const row: Record<string, unknown> = {
      stripe_session_id: session.id,
      stripe_payment_intent: paymentIntent,
      stripe_subscription_id: subscriptionId,
      stripe_customer_id: customerId,
      user_id: userId,
      email,
      currency: session.currency ?? 'usd',
      amount_subtotal: session.amount_subtotal ?? 0,
      amount_discount: session.total_details?.amount_discount ?? 0,
      amount_tax: session.total_details?.amount_tax ?? 0,
      amount_shipping: session.total_details?.amount_shipping ?? 0,
      amount_total: session.amount_total ?? 0,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      shipping: (session as any).shipping_details ?? null,
      fulfillment_status: needsShipping ? (isPreorder ? 'preorder' : 'unfulfilled') : 'not_required',
      utm_source: session.metadata?.utm_source || null,
      utm_medium: session.metadata?.utm_medium || null,
      utm_campaign: session.metadata?.utm_campaign || null,
      utm_content: session.metadata?.utm_content || null,
      is_test: !livemode,
    }
    let { data: order, error } = await db.from('orders').insert(row).select('id').single()
    if (error && /utm_/.test(error.message)) {
      // Before the Dec 14 migration the utm columns don't exist: record the order without them.
      for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) delete row[k]
      ;({ data: order, error } = await db.from('orders').insert(row).select('id').single())
    }
    if (error || !order) throw new Error(`order insert: ${error?.message ?? 'no row returned'}`)
    orderId = order.id

    const items = products.map(({ line, product }) => ({
      order_id: orderId,
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      kind: product.kind,
      revenue_category: product.revenueCategory,
      quantity: line.qty,
      unit_amount: product.priceCents,
      amount_total: product.priceCents * line.qty,
    }))
    const { error: itemErr } = await db.from('order_items').insert(items)
    if (itemErr) throw new Error(`order items: ${itemErr.message}`)
  }

  // Entitlements: unique per (order, entitlement), so replays don't duplicate.
  let periodEnd: string | null = null
  if (subscriptionId) {
    const sub = await stripe.subscriptions.retrieve(subscriptionId)
    periodEnd = new Date(sub.current_period_end * 1000).toISOString()
  }
  const ents = new Set<Entitlement>()
  products.forEach(({ product }) => product.entitlements.forEach(e => ents.add(e)))
  const entRows = Array.from(ents).map(e => ({
    user_id: userId,
    email,
    entitlement: e,
    source_order_id: orderId,
    stripe_subscription_id: e === 'scroll_membership' ? subscriptionId : null,
    status: 'active',
    expires_at: e === 'scroll_membership' ? periodEnd : null,
  }))
  if (entRows.length) {
    const { error } = await db.from('entitlements').upsert(entRows, { onConflict: 'source_order_id,entitlement', ignoreDuplicates: true })
    if (error) throw new Error(`entitlements: ${error.message}`)
  }

  if (userId && customerId) {
    await db.from('billing_customers').upsert({ user_id: userId, email, stripe_customer_id: customerId }, { onConflict: 'user_id' })
  }
  if (userId) {
    await syncLegacyProfile(userId, {
      ...(customerId ? { stripeCustomerId: customerId } : {}),
      ...(subscriptionId ? { stripeSubscriptionId: subscriptionId } : {}),
    })
  }

  // One-time side effects, only the first time this order is recorded.
  if (!isNewOrder) return
  await recordPaymentDetails(orderId!, session)
  for (const { line, product } of products) {
    if (product.requiresShipping) {
      const { error } = await db.rpc('decrement_inventory', { p_sku: product.sku, p_qty: line.qty })
      if (error) console.warn('[inventory]', product.sku, error.message)
    }
  }
  const ref = session.metadata?.referralCode
  if (ref) await recordReferral(ref, session.id, email, session.amount_total ?? 0)
  if (email) {
    await sendOrderConfirmation(email, {
      lines: products.map(({ line, product }) => ({ name: product.name, qty: line.qty, amount: product.priceCents * line.qty })),
      total: session.amount_total ?? 0,
      discount: session.total_details?.amount_discount ?? 0,
      shipping: session.total_details?.amount_shipping ?? 0,
      ships: needsShipping,
      preorder: isPreorder,
      digital: products.some(x => x.product.entitlements.includes('brainz365_digital')),
      isTest: !livemode,
    })
  }
}

const usd = (c: number) => `$${(c / 100).toFixed(2)}`

async function sendOrderConfirmation(to: string, o: {
  lines: { name: string; qty: number; amount: number }[]; total: number; discount: number; shipping: number
  ships: boolean; preorder: boolean; digital: boolean; isTest: boolean
}) {
  const rows = o.lines.map(l => `<tr><td style="padding:8px 0;color:#F0EBE1">${escapeHtml(l.name)}${l.qty > 1 ? ` × ${l.qty}` : ''}</td><td align="right" style="padding:8px 0;color:#B8B0A4">${usd(l.amount)}</td></tr>`).join('')
  const extra = [
    o.discount ? `<tr><td style="padding:4px 0;color:#B8B0A4">Discount</td><td align="right" style="color:#B8B0A4">−${usd(o.discount)}</td></tr>` : '',
    o.shipping ? `<tr><td style="padding:4px 0;color:#B8B0A4">Shipping</td><td align="right" style="color:#B8B0A4">${usd(o.shipping)}</td></tr>` : '',
  ].join('')
  const notes = [
    o.digital ? `<p style="font-size:15px;line-height:1.7">Your digital journal is ready in <a href="${APP_URL}/account" style="color:#C9A96E">your account</a>.</p>` : '',
    o.ships && o.preorder ? `<p style="font-size:15px;line-height:1.7">This is a preorder. We’ll email you tracking as soon as it ships.</p>` : '',
    o.ships && !o.preorder ? `<p style="font-size:15px;line-height:1.7">We’ll email you tracking as soon as it ships.</p>` : '',
  ].join('')
  await sendEmail({
    to,
    subject: `${o.isTest ? '[TEST] ' : ''}Your order is confirmed`,
    tags: [{ name: 'type', value: 'order_confirmation' }],
    html: emailShell(`<p style="font-size:16px;line-height:1.7">Thank you. Your order is confirmed.</p>
<table role="presentation" width="100%" style="border-top:1px solid #2A2A35;border-bottom:1px solid #2A2A35;margin:20px 0;font-size:15px">${rows}${extra}
<tr><td style="padding:10px 0;color:#F0EBE1;border-top:1px solid #2A2A35">Total</td><td align="right" style="padding:10px 0;color:#C9A96E;border-top:1px solid #2A2A35">${usd(o.total)}</td></tr></table>
${notes}
<p style="font-size:14px;line-height:1.7;color:#B8B0A4">Receipts, orders and billing are always in <a href="${APP_URL}/account" style="color:#C9A96E">your account</a>.</p>`),
  })
}

/** Credit the referrer (10% of the amount paid) once per checkout session. */
async function recordReferral(code: string, sessionId: string, email: string | null, amountCents: number) {
  if (!/^SCR[A-Z0-9]{6}$/.test(code)) return
  const db = getAdminClient()
  try {
    const { data: dup } = await db.from('referrals').select('id').eq('stripe_session_id', sessionId).maybeSingle()
    if (dup) return
    const earned = Math.round(amountCents * 0.10) / 100
    const { data: rows } = await db.from('user_profiles').select('id, profile').filter('profile->>referralCode', 'eq', code).limit(1)
    const referrer = rows?.[0]
    await db.from('referrals').insert({ referrer_code: code, referrer_user_id: referrer?.id ?? null, referred_email: email ?? '', stripe_session_id: sessionId, amount_earned: earned })
    if (referrer) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const p = referrer.profile as any
      await db.from('user_profiles').update({
        profile: { ...p, referralBalance: Number(((p.referralBalance ?? 0) + earned).toFixed(2)), referralCount: (p.referralCount ?? 0) + 1 },
        updated_at: new Date().toISOString(),
      }).eq('id', referrer.id)
    }
  } catch (e) {
    console.warn('[referral]', e instanceof Error ? e.message : e)
  }
}

export async function handleSubscriptionChange(sub: Stripe.Subscription) {
  const db = getAdminClient()
  const status =
    sub.status === 'active' || sub.status === 'trialing' ? 'active'
    : sub.status === 'past_due' ? 'past_due'
    : sub.status === 'canceled' || sub.status === 'incomplete_expired' ? 'expired'
    : sub.status === 'unpaid' ? 'revoked'
    : null
  if (!status) return
  const expires = new Date(sub.current_period_end * 1000).toISOString()

  const { data: rows } = await db.from('entitlements').select('id, user_id').eq('stripe_subscription_id', sub.id)
  if (rows && rows.length > 0) {
    await db.from('entitlements').update({
      status,
      expires_at: expires,
      revoked_reason: status === 'expired' ? 'subscription_ended' : status === 'revoked' ? 'renewal_unpaid' : null,
      updated_at: new Date().toISOString(),
    }).eq('stripe_subscription_id', sub.id)
    const users = Array.from(new Set(rows.map(r => r.user_id).filter(Boolean))) as string[]
    for (const u of users) await syncLegacyProfile(u)
    return
  }

  // Subscriptions sold before the webhook existed: no entitlement rows.
  // Match the member by Stripe customer email and end access when the subscription ends.
  if (status === 'expired' || status === 'revoked') {
    const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
    const customer = await stripe.customers.retrieve(customerId)
    const email = 'deleted' in customer && customer.deleted ? null : (customer as Stripe.Customer).email
    const userId = await findUserId({ metaUserId: sub.metadata?.userId, customerId, email })
    if (!userId) return
    const profile = await getProfile(userId)
    if (profile?.plan === 'annual' && (!profile.stripeSubscriptionId || profile.stripeSubscriptionId === sub.id)) {
      await updateServerFields(userId, { isPaid: false, plan: 'free', membershipEndedAt: new Date().toISOString() })
    }
  }
}

export async function handleChargeRefunded(charge: Stripe.Charge) {
  const db = getAdminClient()
  const pi = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const invoiceId = typeof (charge as any).invoice === 'string' ? (charge as any).invoice as string : null

  let order: { id: string; user_id: string | null; amount_total: number } | null = null
  if (pi) {
    const { data } = await db.from('orders').select('id, user_id, amount_total').eq('stripe_payment_intent', pi).maybeSingle()
    order = data
  }
  if (!order && invoiceId) {
    const inv = await stripe.invoices.retrieve(invoiceId)
    const subId = typeof inv.subscription === 'string' ? inv.subscription : inv.subscription?.id
    if (subId) {
      const { data } = await db.from('orders').select('id, user_id, amount_total').eq('stripe_subscription_id', subId).order('created_at', { ascending: false }).limit(1)
      order = data?.[0] ?? null
    }
  }
  if (!order) return

  const full = charge.refunded || charge.amount_refunded >= charge.amount
  await db.from('orders').update({
    amount_refunded: charge.amount_refunded,
    status: full ? 'refunded' : 'partially_refunded',
    updated_at: new Date().toISOString(),
  }).eq('id', order.id)

  if (full) {
    await db.from('entitlements').update({ status: 'revoked', revoked_reason: 'refunded', updated_at: new Date().toISOString() }).eq('source_order_id', order.id)
    if (order.user_id) await syncLegacyProfile(order.user_id)
  }
}

export async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  const subId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id
  if (!subId) return
  // Access continues through Stripe's retry window; the subscription
  // update/delete events decide when it actually ends.
  await getAdminClient().from('entitlements').update({ status: 'past_due', updated_at: new Date().toISOString() })
    .eq('stripe_subscription_id', subId).eq('status', 'active')
}
