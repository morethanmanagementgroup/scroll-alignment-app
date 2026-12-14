// POST /api/store/checkout — unified cart checkout for both brands.
// Prices come from the server catalog; the browser only sends SKUs and quantities.
import { NextRequest, NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { getAuthUser, getAdminClient } from '@/lib/server/auth'
import { getCatalogFresh, paymentMode, purchaseReadiness } from '@/lib/commerce/server'
import { Product } from '@/lib/commerce/catalog'
import { APP_URL } from '@/lib/siteConfig'

export const dynamic = 'force-dynamic'

const REFERRAL_COUPON_ID = 'SCROLL_REF_10'
async function ensureReferralCoupon() {
  try { await stripe.coupons.retrieve(REFERRAL_COUPON_ID) }
  catch { await stripe.coupons.create({ id: REFERRAL_COUPON_ID, percent_off: 10, duration: 'once', name: 'Scroll Referral — 10% off' }) }
}

function attributionMeta(raw: unknown): Record<string, string> {
  const a = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const out: Record<string, string> = {}
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
    if (typeof a[k] === 'string' && a[k]) out[k] = String(a[k]).slice(0, 120)
  }
  return out
}

export async function POST(req: NextRequest) {
  const mode = paymentMode()
  if (!mode.allowed) return NextResponse.json({ error: mode.reason }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const raw: unknown[] = Array.isArray(body?.lines) ? body.lines.slice(0, 20) : []
  const catalog = await getCatalogFresh()

  const merged = new Map<string, number>()
  for (const l of raw as { sku?: unknown; qty?: unknown }[]) {
    if (typeof l?.sku !== 'string') continue
    const qty = Math.floor(Number(l.qty))
    if (!Number.isFinite(qty) || qty < 1) continue
    merged.set(l.sku, Math.min(10, (merged.get(l.sku) ?? 0) + qty))
  }
  if (merged.size === 0) return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 })

  const items: { p: Product; qty: number; priceId: string | null }[] = []
  for (const [sku, qty] of Array.from(merged.entries())) {
    const p = catalog.find(x => x.sku === sku)
    const ready = p ? await purchaseReadiness(p) : null
    if (!p || !ready?.purchasable) {
      if (ready?.reason) console.warn('[store-checkout] blocked', sku, ready.reason)
      return NextResponse.json({ error: `${p?.name ?? sku} isn’t available to buy yet.` }, { status: 400 })
    }
    if (p.purchasePath) {
      return NextResponse.json({ error: `${p.name} is set up from your Scroll Alignment account. Start at ${p.purchasePath}.` }, { status: 400 })
    }
    if (p.requiresShipping && typeof p.inventory === 'number' && p.inventory < qty) {
      return NextResponse.json({ error: p.inventory === 0 ? `${p.name} is sold out.` : `Only ${p.inventory} of ${p.name} left.` }, { status: 409 })
    }
    items.push({ p, qty: p.billing === 'annual' ? 1 : qty, priceId: ready.price?.priceId ?? null })
  }
  const annual = items.filter(i => i.p.billing === 'annual')
  if (annual.length > 1) return NextResponse.json({ error: 'Only one membership or bundle per order.' }, { status: 400 })

  const user = await getAuthUser(req)

  // Referral: a valid member code gives 10% off this order (the code owner is credited by the webhook).
  let referralCode = ''
  const refRaw = typeof body?.referralCode === 'string' ? body.referralCode.trim().toUpperCase() : ''
  if (/^SCR[A-Z0-9]{6}$/.test(refRaw)) {
    try {
      const { data } = await getAdminClient().from('user_profiles').select('id').filter('profile->>referralCode', 'eq', refRaw).limit(1)
      if (data?.[0] && data[0].id !== user?.id) referralCode = refRaw
    } catch { /* unknown code: no discount */ }
  }
  if (referralCode) await ensureReferralCoupon()

  const member = catalog.find(p => p.sku === 'SA-MEMBER-ANNUAL')!

  const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = []
  let subscription_data: Stripe.Checkout.SessionCreateParams.SubscriptionData | undefined
  for (const { p, qty, priceId } of items) {
    if (priceId) {
      // Product wired to a Stripe Price; purchaseReadiness already checked its amount matches the catalog.
      line_items.push({ quantity: qty, price: priceId })
    } else if (p.kind === 'bundle' && p.includes?.includes('SA-MEMBER-ANNUAL')) {
      // Bundle: pay the bundle price today; membership renews at the membership price after the first year.
      line_items.push({ quantity: 1, price_data: { currency: 'usd', unit_amount: p.priceCents, product_data: { name: p.name, description: p.summary, metadata: { sku: p.sku } } } })
      line_items.push({ quantity: 1, price_data: { currency: 'usd', unit_amount: member.priceCents, recurring: { interval: 'year' }, product_data: { name: `${member.name} (renewal)`, metadata: { sku: member.sku } } } })
      subscription_data = { trial_period_days: 365, metadata: { userId: user?.id ?? '', sku: p.sku } }
    } else if (p.billing === 'annual') {
      line_items.push({ quantity: 1, price_data: { currency: 'usd', unit_amount: p.priceCents, recurring: { interval: 'year' }, product_data: { name: p.name, description: p.summary, metadata: { sku: p.sku } } } })
      subscription_data = { metadata: { userId: user?.id ?? '', sku: p.sku } }
    } else {
      line_items.push({ quantity: qty, price_data: { currency: 'usd', unit_amount: p.priceCents, product_data: { name: p.name, description: p.summary, metadata: { sku: p.sku } } } })
    }
  }

  const needsShipping = items.some(i => i.p.requiresShipping)
  const isSubscription = !!subscription_data
  const metadata = {
    source: 'store',
    userId: user?.id ?? '',
    lines: items.map(i => `${i.p.sku}:${i.qty}`).join(','),
    referralCode,
    ...attributionMeta(body?.attribution),
  }

  let customer: string | undefined
  if (user) {
    const { data } = await getAdminClient().from('billing_customers').select('stripe_customer_id').eq('user_id', user.id).maybeSingle()
    customer = data?.stripe_customer_id ?? undefined
  }

  const countries = (process.env.SHIP_COUNTRIES || 'US').split(',').map(s => s.trim().toUpperCase()).filter(Boolean) as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[]

  try {
    const session = await stripe.checkout.sessions.create({
      mode: isSubscription ? 'subscription' : 'payment',
      line_items,
      metadata,
      client_reference_id: user?.id,
      ...(customer ? { customer } : { customer_email: user?.email || undefined }),
      ...(!isSubscription && !customer ? { customer_creation: 'always' as const } : {}),
      ...(isSubscription ? { subscription_data } : { payment_intent_data: { metadata } }),
      // Stripe allows either a fixed discount or the promo-code box, not both.
      ...(referralCode ? { discounts: [{ coupon: REFERRAL_COUPON_ID }] } : { allow_promotion_codes: true }),
      billing_address_collection: 'auto',
      ...(needsShipping ? { shipping_address_collection: { allowed_countries: countries } } : {}),
      ...(needsShipping && process.env.STRIPE_SHIPPING_RATE_ID ? { shipping_options: [{ shipping_rate: process.env.STRIPE_SHIPPING_RATE_ID }] } : {}),
      ...(process.env.STRIPE_AUTOMATIC_TAX === 'true' ? { automatic_tax: { enabled: true } } : {}),
      consent_collection: { terms_of_service: process.env.STRIPE_REQUIRE_TOS === 'true' ? 'required' : 'none' },
      success_url: `${APP_URL}/order/complete?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${APP_URL}/cart`,
    })
    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('[store-checkout]', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Checkout could not be started. Please try again.' }, { status: 500 })
  }
}
