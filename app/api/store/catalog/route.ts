// GET /api/store/catalog — public product info for the cart (display only).
import { NextResponse } from 'next/server'
import { getCatalog, paymentMode, purchaseReadiness } from '@/lib/commerce/server'
import { isVisible } from '@/lib/commerce/catalog'
import { SHOW_PROPOSED } from '@/lib/launch/config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const mode = paymentMode()
  const visible = (await getCatalog()).filter(p => isVisible(p, SHOW_PROPOSED))
  const products = await Promise.all(visible.map(async p => {
    const r = await purchaseReadiness(p)
    return {
      sku: p.sku, slug: p.slug, name: p.name, priceCents: p.priceCents, billing: p.billing, kind: p.kind, status: p.status,
      requiresShipping: p.requiresShipping, purchasable: r.purchasable && !p.purchasePath,
      // Stripe Price wiring (IDs are not secret). Lets a release check confirm each button's Price.
      ...(r.price !== undefined && p.stripePriceEnv ? { stripePrice: r.price ? { id: r.price.priceId, ok: r.price.ok, amount: r.price.stripeAmount ?? null, problem: r.price.problem ?? null } : null } : {}),
      ...(!r.purchasable && mode.allowed ? { blockedBecause: r.reason } : {}),
    }
  }))
  return NextResponse.json({ products, testMode: mode.testMode, checkoutOpen: mode.allowed, reason: mode.reason ?? null })
}
