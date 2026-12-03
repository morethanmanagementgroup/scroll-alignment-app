import Link from 'next/link'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import ClearCart from '@/components/shop/ClearCart'
import { stripe } from '@/lib/stripe'

export const dynamic = 'force-dynamic'

// Confirmation only. Access is granted by the verified Stripe webhook, not by this page.
export default async function OrderComplete({ searchParams }: { searchParams: { session_id?: string } }) {
  let paid = false
  try {
    if (searchParams.session_id?.startsWith('cs_')) {
      const s = await stripe.checkout.sessions.retrieve(searchParams.session_id)
      paid = s.payment_status === 'paid' || s.payment_status === 'no_payment_required'
    }
  } catch { /* show generic message */ }

  return (
    <div className="min-h-screen bg-scroll-ink text-scroll-bone">
      <SiteHeader />
      <main id="main" className="px-5 pb-24 pt-40 md:px-8">
        <div className="mx-auto max-w-xl text-center">
          {paid && <ClearCart />}
          <p className="eyebrow text-scroll-gold">{paid ? 'Order confirmed' : 'Order received'}</p>
          <h1 className="mt-6 font-display text-5xl font-light">Thank you.</h1>
          <p className="mt-6 text-[15px] leading-relaxed text-scroll-bone-dim">
            {paid
              ? 'Your payment went through. Digital access appears in your account shortly, and physical orders are tracked there too.'
              : 'We’re confirming your payment with Stripe. You’ll receive an email once it’s complete.'}
          </p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/account" className="btn-gold">Go to my account</Link>
            <Link href="/shop" className="btn-ghost">Continue shopping</Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
