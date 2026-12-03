import type { Metadata } from 'next'
import Link from 'next/link'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import ProductTile from '@/components/shop/ProductTile'
import { getCatalog } from '@/lib/commerce/server'
import { COLLECTIONS, isVisible, productsIn } from '@/lib/commerce/catalog'
import { SHOW_PROPOSED } from '@/lib/launch/config'

export const revalidate = 300
export const metadata: Metadata = { title: 'Shop', description: 'Readings, membership, Brainz 365 and Beyond the Brainz collections.' }

export default async function ShopPage() {
  const all = (await getCatalog()).filter(p => isVisible(p, SHOW_PROPOSED))
  const sections = ['scroll', 'collab'] as const
  return (
    <div className="min-h-screen bg-scroll-ink text-scroll-bone">
      <SiteHeader variant="scroll" />
      <main id="main" className="px-5 pb-24 pt-32 md:px-8 md:pt-44">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-scroll-gold">Shop</p>
          <h1 className="mt-6 font-display text-5xl font-light md:text-7xl">Two houses. One shop.</h1>
          <nav aria-label="Collections" className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-b border-scroll-border pb-6 text-[13px]">
            <Link href="/shop/scroll" className="text-scroll-bone-dim hover:text-scroll-bone">Scroll Alignment</Link>
            <Link href="/shop/brainz" className="text-scroll-bone-dim hover:text-scroll-bone">Beyond the Brainz</Link>
            <Link href="/shop/collab" className="text-scroll-bone-dim hover:text-scroll-bone">Brainz × Scroll Alignment</Link>
            <Link href="/shop/journals" className="text-scroll-bone-dim hover:text-scroll-bone">Journals</Link>
            <Link href="/shop/digital" className="text-scroll-bone-dim hover:text-scroll-bone">Digital</Link>
          </nav>
          {sections.map(c => {
            const items = productsIn(all, c)
            if (!items.length) return null
            return (
              <section key={c} className="mt-20">
                <div className="flex items-end justify-between gap-4">
                  <h2 className="font-display text-3xl md:text-4xl">{COLLECTIONS[c].title}</h2>
                  <Link href={`/shop/${c}`} className="text-[13px] text-scroll-bone-dim hover:text-scroll-bone">View all →</Link>
                </div>
                <div className="mt-8 grid gap-px bg-scroll-border sm:grid-cols-2 lg:grid-cols-3">
                  {items.map(p => <ProductTile key={p.sku} p={p} />)}
                </div>
              </section>
            )
          })}
          <section className="brainz-scope mt-24 bg-brainz-espresso p-8 text-brainz-bone md:p-14">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">Beyond the Brainz</p>
            <h2 className="mt-4 font-brainz text-4xl md:text-6xl">The first Brainz collection is in development.</h2>
            <Link href="/shop/brainz" className="btn-brainz mt-8">Visit the Brainz shop</Link>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
