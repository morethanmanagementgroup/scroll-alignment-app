// Server-only catalog loader and payment-mode guard.
import 'server-only'
import { unstable_cache } from 'next/cache'
import { DEFAULT_PRODUCTS, Product, ProductStatus, Approval } from './catalog'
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
