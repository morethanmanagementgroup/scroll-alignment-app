import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { APP_URL } from '@/lib/siteConfig'
import { getCatalogFresh } from '@/lib/commerce/server'
import { getAuthUser } from '@/lib/server/auth'
import { stripeProductFor } from '@/lib/center/stripe'

const REFERRAL_COUPON_ID = 'SCROLL_REF_10'

/** Ensure the 10% referral coupon exists in Stripe */
async function ensureReferralCoupon() {
  try {
    await stripe.coupons.retrieve(REFERRAL_COUPON_ID)
  } catch {
    await stripe.coupons.create({
      id: REFERRAL_COUPON_ID,
      percent_off: 10,
      duration: 'once',
      name: 'Scroll Referral — 10% off',
    })
  }
}

export async function POST(req: NextRequest) {
  // Vercel previews must never charge real cards. Preview environments need sk_test_ keys.
  const key = process.env.STRIPE_SECRET_KEY || ''
  if (process.env.VERCEL_ENV === 'preview' && key.startsWith('sk_live_')) {
    return NextResponse.json({ error: 'This preview uses a live Stripe key, so checkout is disabled here. Add Stripe test keys to the Preview environment.' }, { status: 403 })
  }
  try {
    const body = await req.json()
    const { email, userId, plan, referralCode } = body

    if (!email || !plan) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const isAnnual    = plan === 'annual'
    // Prices come from the shared catalog (lib/commerce/pricing.ts + Admin → Products),
    // never from the browser and never hard-coded here.
    const catalog = await getCatalogFresh()
    const product = catalog.find(p => p.sku === (isAnnual ? 'SA-MEMBER-ANNUAL' : 'SA-READING'))
    if (!product || product.status !== 'live' || product.approval !== 'approved') {
      return NextResponse.json({ error: 'This product is not available right now.' }, { status: 400 })
    }
    // A signed-in caller's own id wins over any id sent by the browser.
    const authUser = await getAuthUser(req)
    const buyerId = authUser?.id || userId || ''
    const hasReferral = !!referralCode
    const attribution = body.attribution && typeof body.attribution === 'object' ? body.attribution : {}
    const utm = (k: string) => (typeof attribution[k] === 'string' ? String(attribution[k]).slice(0, 120) : '')
    const metadata    = {
      userId: buyerId, plan, email, referralCode: referralCode || '', sku: product.sku,
      utm_source: utm('utm_source'), utm_medium: utm('utm_medium'), utm_campaign: utm('utm_campaign'), utm_content: utm('utm_content'),
    }
    const success_url = `${APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`
    const cancel_url  = `${APP_URL}/unlock`

    // If referred, apply 10% coupon (mutually exclusive with allow_promotion_codes)
    let discounts: { coupon: string }[] | undefined
    let allowPromoCodes = true
    if (hasReferral) {
      await ensureReferralCoupon()
      discounts = [{ coupon: REFERRAL_COUPON_ID }]
      allowPromoCodes = false
    }

    // A fixed Stripe product, so a code can be limited to the reading or the membership.
    const stripeProduct = await stripeProductFor(product)

    let session

    if (isAnnual) {
      session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        customer_email: email,
        mode: 'subscription',
        // A code that makes the first year free asks for no card, so it can't turn into a surprise charge.
        payment_method_collection: 'if_required',
        ...(allowPromoCodes ? { allow_promotion_codes: true } : { discounts }),
        billing_address_collection: 'auto',
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product: stripeProduct,
              unit_amount: product.priceCents,
              recurring: { interval: 'year' },
            },
            quantity: 1,
          },
        ],
        metadata,
        client_reference_id: buyerId || undefined,
        // Lets the webhook find the member when this subscription renews, fails or is cancelled.
        subscription_data: { metadata: { userId: buyerId, sku: 'SA-MEMBER-ANNUAL' } },
        success_url,
        cancel_url,
      })
    } else {
      session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        customer_email: email,
        mode: 'payment',
        ...(allowPromoCodes ? { allow_promotion_codes: true } : { discounts }),
        billing_address_collection: 'auto',
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product: stripeProduct,
              unit_amount: product.priceCents,
            },
            quantity: 1,
          },
        ],
        metadata,
        success_url,
        cancel_url,
      })
    }

    return NextResponse.json({ url: session.url })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Checkout failed'
    console.error('[checkout]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
