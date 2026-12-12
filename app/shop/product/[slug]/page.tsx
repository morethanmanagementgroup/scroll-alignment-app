import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import MediaSlot from '@/components/media/MediaSlot'
import AddToCart from '@/components/shop/AddToCart'
import WaitlistForm from '@/components/site/WaitlistForm'
import { getCatalog, paymentMode, purchaseReadiness } from '@/lib/commerce/server'
import { billingLabel, formatPrice, isVisible } from '@/lib/commerce/catalog'
import { SHOW_PROPOSED } from '@/lib/launch/config'

export const revalidate = 300

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = (await getCatalog()).find(x => x.slug === params.slug)
  return p ? { title: p.name, description: p.summary } : {}
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const catalog = await getCatalog()
  const p = catalog.find(x => x.slug === params.slug)
  if (!p || !isVisible(p, SHOW_PROPOSED)) notFound()
  const mode = paymentMode()
  const b = p.brand === 'brainz'
  const buyable = (await purchaseReadiness(p)).purchasable
  const member = catalog.find(x => x.sku === 'SA-MEMBER-ANNUAL')!

  return (
    <div className={`min-h-screen ${b ? 'brainz-scope bg-brainz-void text-brainz-bone' : 'bg-scroll-ink text-scroll-bone'}`}>
      <SiteHeader variant={b ? 'brainz' : 'scroll'} />
      <main id="main" className="px-5 pb-24 pt-28 md:px-8 md:pt-40">
        <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-12">
          <div className="lg:col-span-6"><MediaSlot slot={p.imageSlot ?? `product.${p.sku}`} tone={b ? 'brainz' : 'scroll'} priority sizes="(min-width:1024px) 50vw, 100vw" /></div>
          <div className="lg:col-span-5 lg:col-start-8">
            <Link href={`/shop/${p.collections[0]}`} className="eyebrow text-scroll-gold/80">← {p.collections[0] === 'collab' ? 'Brainz × Scroll Alignment' : 'Shop'}</Link>
            {p.approval === 'proposed' && (
              <p className="mt-6 border border-dashed border-scroll-gold/40 px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-scroll-gold">Proposed offer · pending founder approval · not for sale</p>
            )}
            <h1 className="mt-6 font-display text-5xl font-light leading-tight">{p.name}</h1>
            <p className="mt-4 text-2xl">{formatPrice(p.priceCents)}{p.status === 'coming_soon' && <span className="text-scroll-gold"> · Coming soon</span>} <span className="text-[14px] text-scroll-bone-dim">{billingLabel(p)}</span></p>
            <p className="mt-6 text-[15px] leading-relaxed text-scroll-bone-dim">{p.summary}</p>
            <ul className="mt-8 space-y-3 border-t border-scroll-border pt-8 text-[14px] text-scroll-bone-dim">
              {p.details.map(d => <li key={d}>— {d}</li>)}
            </ul>
            <div className="mt-10">
              {p.purchasePath ? (
                <Link href={p.purchasePath} className="btn-gold">{p.kind === 'membership' ? 'Become a member' : 'Start my reading'}</Link>
              ) : buyable ? (
                <AddToCart sku={p.sku} testMode={mode.testMode} label={p.status === 'preorder' ? 'Preorder' : 'Add to cart'} />
              ) : p.status === 'coming_soon' ? (
                <div className="flex flex-col gap-4">
                  <button type="button" disabled aria-disabled="true" className="btn-ghost cursor-not-allowed opacity-50">Coming soon</button>
                  <WaitlistForm list={p.collections.includes('journals') ? 'brainz365' : b ? 'brainz-merch' : 'scroll'} compact cta="Notify me" promise="We’ll email you when it’s available." />
                </div>
              ) : (
                <WaitlistForm list={p.collections.includes('journals') ? 'brainz365' : b ? 'brainz-merch' : 'scroll'} compact cta="Notify me" promise="We’ll email you when it’s available." />
              )}
            </div>
            <div className="mt-10 space-y-2 text-[12px] leading-relaxed text-scroll-bone-dim/80">
              {p.billing === 'annual' && (
                <p>
                  {p.kind === 'bundle'
                    ? `Includes one year of membership. It renews at ${formatPrice(member.priceCents)}/year after the first year unless you cancel.`
                    : 'Renews automatically each year until you cancel.'}{' '}
                  Cancel any time from your account. <Link href="/legal/subscriptions" className="underline">Subscription terms</Link>.
                </p>
              )}
              {p.requiresShipping && <p>Shipping and applicable taxes are calculated at checkout. <Link href="/legal/shipping-returns" className="underline">Shipping &amp; returns</Link>.</p>}
              {p.status === 'preorder' && <p>Preorder: ships when ready. <Link href="/legal/preorders" className="underline">Preorder policy</Link>.</p>}
              {p.kind === 'digital' && <p><Link href="/legal/digital-products" className="underline">Digital product policy</Link>.</p>}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter variant={b ? 'brainz' : 'scroll'} />
    </div>
  )
}
