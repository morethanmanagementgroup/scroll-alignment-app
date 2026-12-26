// Adds how an order was paid, and with which code, to the order row.
import 'server-only'
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { getAdminClient } from '@/lib/server/auth'

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === 'string' ? v : v?.id ?? null)

/** Never throws: an order must be recorded and delivered even if this lookup fails. */
export async function recordPaymentDetails(orderId: string, session: Stripe.Checkout.Session): Promise<void> {
  const row: Record<string, string | null> = {}
  try {
    let intentId = idOf(session.payment_intent)
    if (!intentId && session.invoice) {
      // Memberships are paid through their first invoice.
      const invoice = await stripe.invoices.retrieve(idOf(session.invoice)!)
      intentId = idOf(invoice.payment_intent)
    }
    if (intentId) {
      const intent = await stripe.paymentIntents.retrieve(intentId, { expand: ['latest_charge'] })
      const details = (intent.latest_charge as Stripe.Charge | null)?.payment_method_details
      if (details) Object.assign(row, {
        payment_method: details.type,
        payment_wallet: details.card?.wallet?.type ?? null,
        card_brand: details.card?.brand ?? null,
        card_last4: details.card?.last4 ?? null,
      })
    }
  } catch (e) { console.warn('[payment-details] method', orderId, e instanceof Error ? e.message : e) }

  try {
    if ((session.total_details?.amount_discount ?? 0) > 0) {
      const full = await stripe.checkout.sessions.retrieve(session.id, { expand: ['total_details.breakdown'] })
      const discount = full.total_details?.breakdown?.discounts[0]?.discount
      const promo = idOf(discount?.promotion_code)
      if (promo) row.promo_code = (await stripe.promotionCodes.retrieve(promo)).code
      else if (session.metadata?.referralCode) row.promo_code = 'Referral'
    }
  } catch (e) { console.warn('[payment-details] code', orderId, e instanceof Error ? e.message : e) }

  if (!Object.keys(row).length) return
  try {
    const { error } = await getAdminClient().from('orders').update(row).eq('id', orderId)
    if (error) console.warn('[payment-details] save', orderId, error.message)
  } catch (e) { console.warn('[payment-details] save', orderId, e instanceof Error ? e.message : e) }
}
