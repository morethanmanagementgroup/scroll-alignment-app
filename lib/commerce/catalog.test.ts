import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_PRODUCTS, isPurchasable, isVisible, formatPrice } from './catalog'

const bySku = (s: string) => DEFAULT_PRODUCTS.find(p => p.sku === s)!

test('journal prices: digital $33.33, printed $55.55, both one-time', () => {
  assert.equal(formatPrice(bySku('B365-DIGITAL').priceCents), '$33.33')
  assert.equal(formatPrice(bySku('B365-PHYSICAL').priceCents), '$55.55')
  assert.equal(bySku('B365-DIGITAL').billing, 'one_time')
  assert.equal(bySku('B365-PHYSICAL').billing, 'one_time')
})

test('membership and reading keep their prices and intervals', () => {
  assert.equal(bySku('SA-MEMBER-ANNUAL').priceCents, 3300)
  assert.equal(bySku('SA-MEMBER-ANNUAL').billing, 'annual')
  assert.equal(bySku('SA-READING').priceCents, 333)
  assert.equal(bySku('SA-READING').billing, 'one_time')
})

test('printed journal is coming soon and never purchasable, even in test mode', () => {
  const p = bySku('B365-PHYSICAL')
  assert.equal(p.status, 'coming_soon')
  assert.equal(isPurchasable(p, { testMode: true }), false)
  assert.equal(isPurchasable(p, { testMode: false }), false)
})

test('digital journal: test-purchasable on previews only, not with a live key', () => {
  const p = bySku('B365-DIGITAL')
  assert.equal(isPurchasable(p, { testMode: true }), true)
  assert.equal(isPurchasable(p, { testMode: false }), false)
})

test('journals are wired to Stripe Price ID env vars', () => {
  assert.equal(bySku('B365-DIGITAL').stripePriceEnv, 'STRIPE_PRICE_B365_DIGITAL')
  assert.equal(bySku('B365-PHYSICAL').stripePriceEnv, 'STRIPE_PRICE_B365_PHYSICAL')
})

test('proposed bundles are never purchasable', () => {
  for (const p of DEFAULT_PRODUCTS.filter(x => x.approval === 'proposed')) {
    assert.equal(isPurchasable(p, { testMode: true }), false, p.sku)
  }
})

import { PRICE_PLANS, planPrice } from './pricing'

test('current price plan matches production; proposed plan is the Dec 14 founder proposal', () => {
  assert.equal(planPrice('SA-READING', 'current'), 333)
  assert.equal(planPrice('SA-READING', 'proposed'), 3300)
  for (const plan of ['current', 'proposed'] as const) {
    assert.equal(PRICE_PLANS[plan]['SA-MEMBER-ANNUAL'], 3300, plan)
    assert.equal(PRICE_PLANS[plan]['B365-DIGITAL'], 3333, plan)
    assert.equal(PRICE_PLANS[plan]['B365-PHYSICAL'], 5555, plan)
    assert.equal(PRICE_PLANS[plan]['B365-COMPLETE'], 7777, plan)
  }
})

test('every catalog product has a price in both plans', () => {
  for (const p of DEFAULT_PRODUCTS) {
    assert.equal(typeof PRICE_PLANS.current[p.sku], 'number', p.sku)
    assert.equal(typeof PRICE_PLANS.proposed[p.sku], 'number', p.sku)
  }
})

test('Brainz 365 Complete: digital + printed, $11.11 saving, proposed and never purchasable', () => {
  const c = bySku('B365-COMPLETE')
  assert.deepEqual(c.includes, ['B365-DIGITAL', 'B365-PHYSICAL'])
  assert.equal(bySku('B365-DIGITAL').priceCents + bySku('B365-PHYSICAL').priceCents - c.priceCents, 1111)
  assert.equal(c.approval, 'proposed')
  assert.equal(isPurchasable(c, { testMode: true }), false)
  assert.equal(c.billing, 'one_time')
})

test('earlier membership bundles are kept but hidden', () => {
  for (const s of ['BUNDLE-DIGITAL', 'BUNDLE-PHYSICAL', 'BUNDLE-COMPLETE']) {
    assert.equal(bySku(s).status, 'hidden', s)
    assert.equal(isVisible(bySku(s), true), false, s)
  }
})
