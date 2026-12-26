// Stripe side of the command center: fixed products so a code can be limited to one of them.
import 'server-only'
import { stripe } from '@/lib/stripe'
import { getCatalogFresh } from '@/lib/commerce/server'
import type { Product } from '@/lib/commerce/catalog'
import { Problem } from './server'

/** Vercel previews share settings with the live site, so a live key there must never be written to. */
export function assertCodesAllowed() {
  const key = process.env.STRIPE_SECRET_KEY || ''
  if (!key) throw new Problem('Stripe is not connected here.', 503)
  if (process.env.VERCEL_ENV === 'preview' && !/^(sk|rk)_test_/.test(key)) {
    throw new Problem('This preview is connected to live Stripe, so codes are switched off here. Add the Stripe test key to Preview to try them.', 403)
  }
}

const SCOPE_SKUS = {
  reading: ['SA-READING'],
  membership: ['SA-MEMBER-ANNUAL'],
  digital: ['B365-DIGITAL'],
  everything: ['SA-READING', 'SA-MEMBER-ANNUAL', 'B365-DIGITAL'],
} as const
export type Scope = keyof typeof SCOPE_SKUS

export async function scopeProducts(scope: Scope): Promise<Product[]> {
  const catalog = await getCatalogFresh()
  return catalog.filter(p => (SCOPE_SKUS[scope] as readonly string[]).includes(p.sku))
}

const known = new Map<string, string>()
/** The fixed Stripe product for a SKU, created the first time it is needed. */
export async function stripeProductFor(p: Product): Promise<string> {
  if (p.stripePriceEnv) {
    const priceId = process.env[p.stripePriceEnv]?.trim()
    if (!priceId) throw new Problem(`${p.name} is not connected to Stripe yet, so a code can't be limited to it.`)
    const price = await stripe.prices.retrieve(priceId)
    return typeof price.product === 'string' ? price.product : price.product.id
  }
  const id = `scroll_${p.sku.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`
  const label = `${p.name}\n${p.summary}`
  if (known.get(id) === label) return id
  try {
    const cur = await stripe.products.retrieve(id)
    if (cur.name !== p.name || cur.description !== p.summary) await stripe.products.update(id, { name: p.name, description: p.summary })
  } catch (e) {
    if ((e as { code?: string }).code !== 'resource_missing') throw e
    try {
      await stripe.products.create({ id, name: p.name, description: p.summary, metadata: { sku: p.sku } })
    } catch (e2) {
      // Two buyers at the same moment: the other request created it.
      if ((e2 as { code?: string }).code !== 'resource_already_exists') throw e2
    }
  }
  known.set(id, label)
  return id
}
