// ============================================================
// Unified product catalog — Scroll Alignment, Beyond the Brainz
// and their collaborations share one catalog, cart and checkout.
//
// These are the DEFAULTS. Prices, status and approval are
// overridden per SKU by the `products` table (admin → Products),
// so pricing changes never need a code change. The server always
// prices a checkout from this catalog, never from the browser.
// ============================================================

import { planPrice } from './pricing'

export type Brand = 'scroll' | 'brainz' | 'collab'
export type ProductKind = 'service' | 'membership' | 'digital' | 'physical' | 'bundle' | 'merch'
export type Billing = 'one_time' | 'annual'
/** hidden: not shown · coming_soon: shown, no signup · waitlist: shown with waitlist
 *  preorder: purchasable, ships later · live: purchasable now */
export type ProductStatus = 'hidden' | 'coming_soon' | 'waitlist' | 'preorder' | 'live'
/** Proposed offers need founder approval and can never be sold while proposed. */
export type Approval = 'approved' | 'proposed'

export type Entitlement =
  | 'scroll_reading'
  | 'scroll_membership'
  | 'brainz365_digital'
  | 'brainz365_physical'
  | 'meditations_bonus'

export interface Product {
  sku: string
  slug: string
  name: string
  brand: Brand
  collections: string[]
  kind: ProductKind
  billing: Billing
  priceCents: number
  status: ProductStatus
  approval: Approval
  summary: string
  details: string[]
  /** For bundles: the SKUs it contains. */
  includes?: string[]
  entitlements: Entitlement[]
  requiresShipping: boolean
  /** Revenue reporting bucket, by brand and category. */
  revenueCategory: string
  /** Where the purchase actually happens when it isn't a plain cart item. */
  purchasePath?: string
  imageSlot?: string
  /** Units in stock for physical items. null/undefined = not tracked. */
  inventory?: number | null
  /** Object path of the downloadable file in the private "products" bucket. */
  downloadPath?: string
  /**
   * Name of the env var holding this product's Stripe Price ID. When set on a
   * product, checkout charges that Price (after checking its amount matches
   * priceCents) and refuses to sell the product if the Price is missing.
   */
  stripePriceEnv?: string
}

export const COLLECTIONS: Record<string, { title: string; brand: Brand | 'all'; blurb: string }> = {
  scroll: { title: 'Scroll Alignment', brand: 'scroll', blurb: 'Readings, membership and the tools of a daily practice.' },
  brainz: { title: 'Beyond the Brainz', brand: 'brainz', blurb: 'Lifestyle pieces from Brainz’s universe. The first collection is in development.' },
  collab: { title: 'Brainz × Scroll Alignment', brand: 'collab', blurb: 'Collaborative products from both houses.' },
  journals: { title: 'Journals', brand: 'all', blurb: 'Brainz 365 and future journals.' },
  digital: { title: 'Digital products', brand: 'all', blurb: 'Instant-access readings, journals and media.' },
  meditations: { title: 'Guided meditations', brand: 'all', blurb: 'Coming after launch.' },
  apparel: { title: 'Apparel', brand: 'all', blurb: 'Coming after launch.' },
  accessories: { title: 'Accessories', brand: 'all', blurb: 'Coming after launch.' },
}

export const DEFAULT_PRODUCTS: Product[] = [
  {
    sku: 'SA-READING',
    slug: 'birth-code-reading',
    name: 'Complete Personalized Scroll Alignment',
    brand: 'scroll',
    collections: ['scroll', 'digital'],
    kind: 'service',
    billing: 'one_time',
    priceCents: planPrice('SA-READING'),
    status: 'live',
    approval: 'approved',
    summary: 'Your foundational 18-section self-discovery reading, built from your birth code and current season. Yours to keep.',
    details: [
      'Life path, Chinese zodiac, elemental nature and core archetype',
      'Strength, shadow, relationship, money and body patterns',
      'Personal morning and evening routines and a 30-day plan',
    ],
    entitlements: ['scroll_reading'],
    requiresShipping: false,
    revenueCategory: 'scroll:readings',
    purchasePath: '/onboarding',
  },
  {
    sku: 'SA-MEMBER-ANNUAL',
    slug: 'scroll-alignment-membership',
    name: 'Scroll Alignment Membership',
    brand: 'scroll',
    collections: ['scroll', 'digital'],
    kind: 'membership',
    billing: 'annual',
    priceCents: planPrice('SA-MEMBER-ANNUAL'),
    status: 'live',
    approval: 'approved',
    summary: 'A year of your Daily Alignment, journal, My Map and member features. Renews yearly; cancel any time.',
    details: [
      'Personalized Daily Alignment every morning, in the app and by email',
      'Journal, rituals and My Sky: a star for every day you show up',
      'My Map astrocartography',
      'Renews at the same price each year until you cancel',
    ],
    // Separate from the one-time reading (Dec 14): membership does not include it.
    entitlements: ['scroll_membership'],
    requiresShipping: false,
    revenueCategory: 'scroll:membership',
    purchasePath: '/onboarding',
  },
  {
    sku: 'B365-DIGITAL',
    slug: 'brainz-365-digital',
    name: 'Brainz 365 — Digital Journal',
    brand: 'collab',
    collections: ['collab', 'journals', 'digital'],
    kind: 'digital',
    billing: 'one_time',
    priceCents: planPrice('B365-DIGITAL'),
    status: 'waitlist',
    stripePriceEnv: 'STRIPE_PRICE_B365_DIGITAL',
    approval: 'approved',
    summary: '365 days of becoming. The digital Brainz 365 journal in your Scroll Alignment account, with links to the guided media that accompany it.',
    details: ['365 daily entries in four phases', 'Available in your Scroll Alignment account', 'Linked guided media as it is released'],
    entitlements: ['brainz365_digital'],
    requiresShipping: false,
    revenueCategory: 'collab:journal-digital',
    imageSlot: 'brainz365.cover',
  },
  {
    sku: 'B365-PHYSICAL',
    slug: 'brainz-365-physical',
    name: 'Brainz 365 — Printed Journal',
    brand: 'collab',
    collections: ['collab', 'journals'],
    kind: 'physical',
    billing: 'one_time',
    priceCents: planPrice('B365-PHYSICAL'),
    // Final artwork and fulfilment are still pending: shown as "Coming soon", never purchasable.
    status: 'coming_soon',
    stripePriceEnv: 'STRIPE_PRICE_B365_PHYSICAL',
    approval: 'approved',
    summary: '365 days of becoming, in print. Shipping is calculated at checkout.',
    details: ['365 daily entries in four phases', 'Printed pages link to guided media by QR code', 'Shipping and taxes calculated at checkout'],
    entitlements: ['brainz365_physical'],
    requiresShipping: true,
    revenueCategory: 'collab:journal-physical',
    imageSlot: 'brainz365.cover',
  },
  // ── Brainz 365 Complete: PROPOSED (Dec 14). Waitlist only until the founder
  //    approves it and printed-journal fulfillment is confirmed. ──
  {
    sku: 'B365-COMPLETE',
    slug: 'brainz-365-complete',
    name: 'Brainz 365 Complete',
    brand: 'collab',
    collections: ['collab', 'journals'],
    kind: 'bundle',
    billing: 'one_time',
    priceCents: planPrice('B365-COMPLETE'),
    status: 'waitlist',
    approval: 'proposed',
    summary: 'The digital and printed Brainz 365 journals together. Save $11.11.',
    details: ['Brainz 365 digital journal, in your account', 'Brainz 365 printed journal, shipped', 'Shipping and taxes calculated at checkout'],
    includes: ['B365-DIGITAL', 'B365-PHYSICAL'],
    entitlements: ['brainz365_digital', 'brainz365_physical'],
    requiresShipping: true,
    revenueCategory: 'collab:bundle',
    imageSlot: 'brainz365.cover',
  },
  // ── Bundles: PROPOSED. Not sellable until approved in admin. ──
  {
    sku: 'BUNDLE-DIGITAL',
    slug: 'digital-alignment-bundle',
    name: 'Digital Alignment Bundle',
    brand: 'collab',
    collections: ['collab', 'journals'],
    kind: 'bundle',
    billing: 'annual',
    priceCents: planPrice('BUNDLE-DIGITAL'),
    // Kept for internal reference only: hidden from every storefront until the founder approves it.
    status: 'hidden',
    approval: 'proposed',
    summary: 'Brainz 365 digital journal and one year of Scroll Alignment membership.',
    details: ['Brainz 365 digital journal', 'One year of Scroll Alignment membership (includes the full reading)'],
    includes: ['B365-DIGITAL', 'SA-MEMBER-ANNUAL'],
    entitlements: ['brainz365_digital', 'scroll_membership', 'scroll_reading'],
    requiresShipping: false,
    revenueCategory: 'collab:bundle',
  },
  {
    sku: 'BUNDLE-PHYSICAL',
    slug: 'physical-alignment-bundle',
    name: 'Physical Alignment Bundle',
    brand: 'collab',
    collections: ['collab', 'journals'],
    kind: 'bundle',
    billing: 'annual',
    priceCents: planPrice('BUNDLE-PHYSICAL'),
    // Kept for internal reference only: hidden from every storefront until the founder approves it.
    status: 'hidden',
    approval: 'proposed',
    summary: 'Brainz 365 printed journal and one year of Scroll Alignment membership.',
    details: ['Brainz 365 printed journal', 'One year of Scroll Alignment membership (includes the full reading)'],
    includes: ['B365-PHYSICAL', 'SA-MEMBER-ANNUAL'],
    entitlements: ['brainz365_physical', 'scroll_membership', 'scroll_reading'],
    requiresShipping: true,
    revenueCategory: 'collab:bundle',
  },
  {
    sku: 'BUNDLE-COMPLETE',
    slug: 'complete-alignment-bundle',
    name: 'Complete Alignment Bundle',
    brand: 'collab',
    collections: ['collab', 'journals'],
    kind: 'bundle',
    billing: 'annual',
    priceCents: planPrice('BUNDLE-COMPLETE'),
    // Kept for internal reference only: hidden from every storefront until the founder approves it.
    status: 'hidden',
    approval: 'proposed',
    summary: 'Both editions of Brainz 365, a year of membership, and additional meditations as they are released.',
    details: [
      'Brainz 365 printed journal',
      'Brainz 365 digital journal',
      'One year of Scroll Alignment membership (includes the full reading)',
      'Additional meditation content when available',
    ],
    includes: ['B365-PHYSICAL', 'B365-DIGITAL', 'SA-MEMBER-ANNUAL'],
    entitlements: ['brainz365_physical', 'brainz365_digital', 'scroll_membership', 'scroll_reading', 'meditations_bonus'],
    requiresShipping: true,
    revenueCategory: 'collab:bundle',
  },
]

export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

export function billingLabel(p: Pick<Product, 'billing'>): string {
  return p.billing === 'annual' ? 'per year' : 'one time'
}

export function isVisible(p: Product, showProposed: boolean): boolean {
  if (p.status === 'hidden') return false
  if (p.approval === 'proposed' && !showProposed) return false
  return true
}

/** Can this be bought right now? Proposed offers never can. */
export function isPurchasable(p: Product, opts: { testMode: boolean }): boolean {
  if (p.approval !== 'approved' || p.status === 'hidden') return false
  if (p.status === 'live' || p.status === 'preorder') return true
  // In Stripe test mode (previews) waitlist items can be test-purchased end to end.
  // "Coming soon" items are never purchasable, not even in test mode.
  return opts.testMode && p.status === 'waitlist'
}

export function productsIn(products: Product[], collection: string): Product[] {
  return products.filter(p => p.collections.includes(collection))
}

/** Display price from the code catalog (no admin overrides). For light UI hints only;
 *  pages that lead straight to checkout use usePrices() so they show the charged price. */
export function defaultPrice(sku: string): string {
  const p = DEFAULT_PRODUCTS.find(x => x.sku === sku)
  return p ? formatPrice(p.priceCents) : ''
}
