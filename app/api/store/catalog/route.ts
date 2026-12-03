// GET /api/store/catalog — public product info for the cart (display only).
import { NextResponse } from 'next/server'
import { getCatalog, paymentMode } from '@/lib/commerce/server'
import { isPurchasable, isVisible } from '@/lib/commerce/catalog'
import { SHOW_PROPOSED } from '@/lib/launch/config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const mode = paymentMode()
  const products = (await getCatalog())
    .filter(p => isVisible(p, SHOW_PROPOSED))
    .map(p => ({
      sku: p.sku, slug: p.slug, name: p.name, priceCents: p.priceCents, billing: p.billing, kind: p.kind,
      requiresShipping: p.requiresShipping, purchasable: mode.allowed && isPurchasable(p, { testMode: mode.testMode }) && !p.purchasePath,
    }))
  return NextResponse.json({ products, testMode: mode.testMode, checkoutOpen: mode.allowed, reason: mode.reason ?? null })
}
