import Stripe from 'stripe'

// Stripe client — initialized server-side only (API routes)
// process.env.STRIPE_SECRET_KEY is set in Vercel environment variables
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  // Runtime API version stays 2024-04-10 (what production uses). stripe-node 14
  // types only list 2023-10-16, so the cast keeps the type check clean without
  // changing which API version Stripe receives.
  apiVersion: '2024-04-10' as Stripe.LatestApiVersion,
  typescript: true,
})
