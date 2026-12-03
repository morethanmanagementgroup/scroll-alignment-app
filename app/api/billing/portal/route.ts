// POST /api/billing/portal — opens the Stripe customer portal for the signed-in member
// (update card, view invoices, cancel membership).
import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { getAdminClient, getProfile, requireUser } from '@/lib/server/auth'
import { APP_URL } from '@/lib/siteConfig'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const auth = await requireUser(req)
  if (!auth.ok) return auth.response
  const { user } = auth

  try {
    let customerId: string | undefined
    const { data } = await getAdminClient().from('billing_customers').select('stripe_customer_id').eq('user_id', user.id).maybeSingle()
    customerId = data?.stripe_customer_id
    if (!customerId) {
      const profile = await getProfile(user.id)
      customerId = typeof profile?.stripeCustomerId === 'string' ? profile.stripeCustomerId : undefined
    }
    if (!customerId && user.email) {
      const found = await stripe.customers.list({ email: user.email, limit: 1 })
      customerId = found.data[0]?.id
    }
    if (!customerId) return NextResponse.json({ error: 'No billing account found for this email yet.' }, { status: 404 })

    const portal = await stripe.billingPortal.sessions.create({ customer: customerId, return_url: `${APP_URL}/account` })
    return NextResponse.json({ url: portal.url })
  } catch (err) {
    console.error('[billing-portal]', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Billing portal is unavailable right now.' }, { status: 500 })
  }
}
