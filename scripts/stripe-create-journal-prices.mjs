#!/usr/bin/env node
// Creates (or finds) the Brainz 365 journal Prices in Stripe TEST mode and
// prints the env vars to paste into Vercel's Preview environment.
//
//   STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-create-journal-prices.mjs
//
// Refuses to run with a live key. Safe to re-run: Prices are found by lookup_key.
import Stripe from 'stripe'

const key = process.env.STRIPE_SECRET_KEY || ''
if (!key.startsWith('sk_test_') && !key.startsWith('rk_test_')) {
  console.error('Refusing to run: STRIPE_SECRET_KEY must be a TEST key (sk_test_…).')
  process.exit(1)
}
const stripe = new Stripe(key, { apiVersion: '2024-04-10' })

const JOURNALS = [
  { env: 'STRIPE_PRICE_B365_DIGITAL', sku: 'B365-DIGITAL', lookup: 'b365_digital_one_time_3333', name: 'Brainz 365 — Digital Journal', amount: 3333 },
  { env: 'STRIPE_PRICE_B365_PHYSICAL', sku: 'B365-PHYSICAL', lookup: 'b365_physical_one_time_5555', name: 'Brainz 365 — Printed Journal', amount: 5555 },
]

for (const j of JOURNALS) {
  const found = await stripe.prices.list({ lookup_keys: [j.lookup], active: true, limit: 1 })
  let price = found.data[0]
  if (!price) {
    const product = await stripe.products.create({ name: j.name, metadata: { sku: j.sku } })
    price = await stripe.prices.create({ product: product.id, currency: 'usd', unit_amount: j.amount, lookup_key: j.lookup, metadata: { sku: j.sku } })
  }
  if (price.unit_amount !== j.amount || price.type !== 'one_time' || price.currency !== 'usd') {
    console.error(`${j.sku}: existing price ${price.id} does not match (${price.unit_amount} ${price.currency} ${price.type}).`)
    process.exit(1)
  }
  console.log(`${j.env}=${price.id}`)
}
