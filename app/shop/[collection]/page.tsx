import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import ProductTile from '@/components/shop/ProductTile'
import WaitlistForm from '@/components/site/WaitlistForm'
import { getCatalog } from '@/lib/commerce/server'
import { COLLECTIONS, isVisible, productsIn } from '@/lib/commerce/catalog'
import { SHOW_PROPOSED } from '@/lib/launch/config'

export const revalidate = 300

export function generateMetadata({ params }: { params: { collection: string } }): Metadata {
  const c = COLLECTIONS[params.collection]
  return c ? { title: `${c.title} · Shop` } : {}
}

export default async function CollectionPage({ params }: { params: { collection: string } }) {
  const c = COLLECTIONS[params.collection]
  if (!c) notFound()
  const items = productsIn((await getCatalog()).filter(p => isVisible(p, SHOW_PROPOSED)), params.collection)
  const b = params.collection === 'brainz'

  return (
    <div className={`min-h-screen ${b ? 'brainz-scope bg-brainz-void text-brainz-bone' : 'bg-scroll-ink text-scroll-bone'}`}>
      <SiteHeader variant={b ? 'brainz' : 'scroll'} />
      <main id="main" className="px-5 pb-24 pt-32 md:px-8 md:pt-44">
        <div className="mx-auto max-w-7xl">
          <p className={b ? 'font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand' : 'eyebrow text-scroll-gold'}>Shop</p>
          <h1 className={b ? 'mt-6 font-brainz text-5xl md:text-8xl' : 'mt-6 font-display text-5xl font-light md:text-7xl'}>{c.title}</h1>
          <p className={b ? 'mt-6 max-w-xl text-[15px] text-brainz-sand' : 'mt-6 max-w-xl text-[15px] text-scroll-bone-dim'}>{c.blurb}</p>
          {items.length > 0 ? (
            <div className={`mt-14 grid gap-px sm:grid-cols-2 lg:grid-cols-3 ${b ? 'bg-brainz-sand/10' : 'bg-scroll-border'}`}>
              {items.map(p => <ProductTile key={p.sku} p={p} tone={b ? 'brainz' : 'scroll'} />)}
            </div>
          ) : (
            <div className={`mt-14 max-w-xl border border-dashed p-8 ${b ? 'border-brainz-sand/20' : 'border-scroll-border'}`}>
              <p className={b ? 'font-brainz text-3xl' : 'font-display text-3xl'}>Nothing here yet.</p>
              <p className={b ? 'mt-3 font-mono text-[12px] text-brainz-sand' : 'mt-3 text-[14px] text-scroll-bone-dim'}>Be the first to know when this collection is released.</p>
              <div className="mt-8">
                <WaitlistForm list={b ? 'brainz-merch' : 'scroll'} tone={b ? 'brainz' : 'scroll'} compact cta="Notify me" promise="We’ll email you when it’s released." />
              </div>
            </div>
          )}
        </div>
      </main>
      <SiteFooter variant={b ? 'brainz' : 'scroll'} />
    </div>
  )
}
