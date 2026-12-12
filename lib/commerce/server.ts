// Server-only catalog loader and payment-mode guard.
import 'server-only'
import { unstable_cache } from 'next/cache'
import { DEFAULT_PRODUCTS, Product, ProductStatus, Approval, isPurchasable } from './catalog'
import { DOWNLOAD_FILES, deliveryFileReady } from './delivery'
import { getAdminClient } from '@/lib/server/auth'

const STATUSES: ProductStatus[] = ['hidden', 'coming_soon', 'waitlist', 'preorder', 'live']

/**
 * Catalog with admin overrides from the `products` table applied.
 * Falls back to the defaults if the table does not exist yet.
 */
async function loadCatalog(): Promise<Product[]> {
  let rows: { sku: string; price_cents: number | null; status: string | null; approval: string | null; name: string | null; summary: string | null; inventory?: number | null }[] = []
  try {
    const { data, error } = await getAdminClient()
      .from('products')
      .select('sku, price_cents, status, approval, name, summary, inventory')
    if (!error && data) rows = data
    else if (error) {
      // Before the Dec 4 migration the inventory column doesn't exist yet.
      const r = await getAdminClient().from('products').select('sku, price_cents, status, approval, name, summary')
      if (!r.error && r.data) rows = r.data
    }
  } catch {
    // No server credentials or table yet: defaults only.
  }
  const bySku = new Map(rows.map(r => [r.sku, r]))
  return DEFAULT_PRODUCTS.map(p => {
    const o = bySku.get(p.sku)
    if (!o) return p
    return {
      ...p,
      priceCents: typeof o.price_cents === 'number' && o.price_cents > 0 ? o.price_cents : p.priceCents,
      status: STATUSES.includes(o.status as ProductStatus) ? (o.status as ProductStatus) : p.status,
      approval: o.approval === 'approved' || o.approval === 'proposed' ? (o.approval as Approval) : p.approval,
      name: o.name || p.name,
      summary: o.summary || p.summary,
      inventory: typeof o.inventory === 'number' ? o.inventory : null,
    }
  })
}

/** Cached for 60s; admin price changes call revalidateTag('catalog'). */
export const getCatalog = unstable_cache(loadCatalog, ['catalog-v1'], { revalidate: 60, tags: ['catalog'] })

/** Uncached, for checkout: always charge the current price. */
export const getCatalogFresh = loadCatalog

export async function getProduct(slugOrSku: string): Promise<Product | undefined> {
  const all = await getCatalog()
  return all.find(p => p.slug === slugOrSku || p.sku === slugOrSku)
}

/**
 * Stripe mode. The store only charges with a TEST key unless live
 * sales are explicitly switched on with LIVE_SALES_ENABLED=true,
 * which should happen only after founder approval.
 */
export function paymentMode(): { testMode: boolean; allowed: boolean; reason?: string } {
  const key = process.env.STRIPE_SECRET_KEY || ''
  if (!key) return { testMode: false, allowed: false, reason: 'Payments are not configured.' }
  const testMode = key.startsWith('sk_test_') || key.startsWith('rk_test_')
  if (testMode) return { testMode, allowed: true }
  if (process.env.LIVE_SALES_ENABLED === 'true') return { testMode, allowed: true }
  return { testMode, allowed: false, reason: 'Store checkout opens at launch. Join the waitlist to hear first.' }
}

// ── Stripe Price IDs and purchase readiness ──────────────────

export interface PriceCheck {
  env: string
  priceId: string | null
  ok: boolean
  /** Amount on the Stripe Price, in cents. */
  stripeAmount?: number | null
  problem?: string
}

/**
 * Look up the Stripe Price configured for a product and check it matches the
 * catalog: same amount, USD, one-time vs recurring, and test vs live mode
 * matching the secret key. Products without stripePriceEnv return null.
 */
export async function checkStripePrice(p: Product): Promise<PriceCheck | null> {
  if (!p.stripePriceEnv) return null
  const env = p.stripePriceEnv
  const priceId = process.env[env]?.trim() || null
  if (!priceId) return { env, priceId, ok: false, problem: `${env} is not set` }
  try {
    const { stripe } = await import('@/lib/stripe')
    const price = await stripe.prices.retrieve(priceId)
    const mode = paymentMode()
    const problems: string[] = []
    if (!price.active) problems.push('price is archived')
    if (price.currency !== 'usd') problems.push(`currency is ${price.currency}`)
    if (price.unit_amount !== p.priceCents) problems.push(`Stripe amount ${price.unit_amount} ≠ catalog ${p.priceCents}`)
    const wantRecurring = p.billing === 'annual'
    if ((price.type === 'recurring') !== wantRecurring) problems.push(`price type is ${price.type}`)
    if (price.livemode === mode.testMode) problems.push(price.livemode ? 'live-mode price with a test key' : 'test-mode price with a live key')
    return { env, priceId, ok: problems.length === 0, stripeAmount: price.unit_amount, problem: problems.join('; ') || undefined }
  } catch (err) {
    return { env, priceId, ok: false, problem: err instanceof Error ? err.message : 'price lookup failed' }
  }
}

/**
 * Whether a product can be bought right now, including the checks that need
 * the server: a matching Stripe Price (when the product uses one) and, for
 * downloadable products, a delivery file that actually exists.
 */
export async function purchaseReadiness(p: Product): Promise<{ purchasable: boolean; reason?: string; price?: PriceCheck | null }> {
  const mode = paymentMode()
  if (!mode.allowed) return { purchasable: false, reason: mode.reason }
  if (!isPurchasable(p, { testMode: mode.testMode })) return { purchasable: false, reason: 'not available to buy yet' }
  for (const e of p.entitlements) {
    if (DOWNLOAD_FILES[e] && !(await deliveryFileReady(e))) {
      return { purchasable: false, reason: 'the download file is not in storage yet' }
    }
  }
  const price = await checkStripePrice(p)
  if (price && !price.ok) return { purchasable: false, reason: `Stripe price check failed: ${price.problem}`, price }
  return { purchasable: true, price }
}

export async function purchasableMap(products: Product[]): Promise<Record<string, boolean>> {
  const out: Record<string, boolean> = {}
  await Promise.all(products.map(async p => { out[p.sku] = (await purchaseReadiness(p)).purchasable }))
  return out
}
