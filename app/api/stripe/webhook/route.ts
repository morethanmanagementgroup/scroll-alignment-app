// POST /api/stripe/webhook — the source of truth for payments.
// Signature-verified, idempotent (stripe_events), and safe to replay.
//
// Subscribe the Stripe endpoint to:
//   checkout.session.completed, checkout.session.async_payment_succeeded,
//   customer.subscription.updated, customer.subscription.deleted,
//   invoice.payment_failed, charge.refunded
import { NextRequest, NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { getAdminClient } from '@/lib/server/auth'
import { handleChargeRefunded, handleCheckoutCompleted, handleInvoicePaymentFailed, handleSubscriptionChange } from '@/lib/commerce/fulfillment'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) {
    console.error('[stripe-webhook] STRIPE_WEBHOOK_SECRET is not set')
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 })
  }
  const sig = req.headers.get('stripe-signature')
  const raw = await req.text()
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(raw, sig ?? '', secret)
  } catch (err) {
    console.warn('[stripe-webhook] bad signature', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const db = getAdminClient()
  const { data: seen } = await db.from('stripe_events').select('processed_at').eq('id', event.id).maybeSingle()
  if (seen?.processed_at) return NextResponse.json({ received: true, duplicate: true })
  if (!seen) {
    const { error } = await db.from('stripe_events').insert({ id: event.id, type: event.type })
    if (error && !/duplicate/i.test(error.message)) {
      console.error('[stripe-webhook] event log', error.message)
      return NextResponse.json({ error: 'Storage unavailable' }, { status: 500 })
    }
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session, event.livemode)
        break
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await handleSubscriptionChange(event.data.object as Stripe.Subscription)
        break
      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object as Stripe.Invoice)
        break
      case 'charge.refunded':
        await handleChargeRefunded(event.data.object as Stripe.Charge)
        break
      default:
        break
    }
  } catch (err) {
    // Leave processed_at empty so Stripe's retry processes it again.
    console.error(`[stripe-webhook] ${event.type} ${event.id}`, err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 })
  }

  await db.from('stripe_events').update({ processed_at: new Date().toISOString() }).eq('id', event.id)
  return NextResponse.json({ received: true })
}
