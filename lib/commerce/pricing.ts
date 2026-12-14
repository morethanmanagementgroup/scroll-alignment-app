// ============================================================
// Price plans — the ONE place product prices are set in code.
//
// `current` is what production charges today. `proposed` is the
// December 14, 2026 founder proposal, staged for confirmation.
//
// Which plan applies:
//   NEXT_PUBLIC_PRICE_PLAN=current | proposed  (explicit setting wins)
//   otherwise: Vercel previews show `proposed` (Stripe test mode only),
//   production and local builds use `current`.
//
// Production switches to `proposed` only when the founder sets
// NEXT_PUBLIC_PRICE_PLAN=proposed for Production. Admin → Products
// overrides (the `products` table) still win over both plans.
// Existing subscriptions are never repriced by this file: Stripe keeps
// each subscriber's price until it is changed in Stripe itself.
// ============================================================

export type PricePlanId = 'current' | 'proposed'

export const PRICE_PLANS: Record<PricePlanId, Record<string, number>> = {
  current: {
    'SA-READING': 333,
    'SA-MEMBER-ANNUAL': 3300,
    'B365-DIGITAL': 3333,
    'B365-PHYSICAL': 5555,
    'B365-COMPLETE': 7777,
    'BUNDLE-DIGITAL': 5555,
    'BUNDLE-PHYSICAL': 7777,
    'BUNDLE-COMPLETE': 9999,
  },
  proposed: {
    'SA-READING': 3300,       // Complete personalized Scroll Alignment, one time
    'SA-MEMBER-ANNUAL': 3300, // unchanged
    'B365-DIGITAL': 3333,
    'B365-PHYSICAL': 5555,
    'B365-COMPLETE': 7777,    // digital + printed journal (saves $11.11)
    'BUNDLE-DIGITAL': 5555,
    'BUNDLE-PHYSICAL': 7777,
    'BUNDLE-COMPLETE': 9999,
  },
}

export function activePricePlan(): PricePlanId {
  const explicit = process.env.NEXT_PUBLIC_PRICE_PLAN
  if (explicit === 'current' || explicit === 'proposed') return explicit
  const env = process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.VERCEL_ENV
  return env === 'preview' ? 'proposed' : 'current'
}

/** Price in cents for a SKU under the active plan (or a named plan). */
export function planPrice(sku: string, plan: PricePlanId = activePricePlan()): number {
  const cents = PRICE_PLANS[plan][sku]
  if (typeof cents !== 'number') throw new Error(`No price for ${sku} in plan ${plan}`)
  return cents
}
