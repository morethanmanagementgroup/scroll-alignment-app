import Link from 'next/link'
import MediaSlot from '@/components/media/MediaSlot'
import { Product, formatPrice, billingLabel } from '@/lib/commerce/catalog'

const STATUS_LABEL: Record<string, string> = {
  live: 'Available now', preorder: 'Preorder', waitlist: 'Join the waitlist', coming_soon: 'Coming soon', hidden: '',
}

export default function ProductTile({ p, tone = 'scroll' }: { p: Product; tone?: 'scroll' | 'brainz' }) {
  const b = tone === 'brainz'
  return (
    <Link href={`/shop/product/${p.slug}`} className={`group block border ${b ? "border-brainz-umber/40 bg-brainz-void" : "border-scroll-border bg-scroll-ink"} p-5 transition-colors hover:border-scroll-gold/50`}>
      <MediaSlot slot={p.imageSlot ?? `product.${p.sku}`} tone={b ? 'brainz' : 'scroll'} sizes="(min-width:1024px) 30vw, 100vw" />
      <div className="mt-5 flex items-start justify-between gap-4">
        <div>
          <p className={b ? 'font-mono text-[10px] uppercase tracking-[0.2em] text-brainz-sand/70' : 'eyebrow text-scroll-bone-dim/70'}>
            {p.approval === 'proposed' ? 'Proposed · not for sale' : STATUS_LABEL[p.status]}
          </p>
          <h3 className={b ? 'mt-2 font-brainz text-2xl text-brainz-bone' : 'mt-2 font-display text-2xl group-hover:text-scroll-gold'}>{p.name}</h3>
        </div>
        <p className={b ? 'shrink-0 font-mono text-[13px] text-brainz-bone' : 'shrink-0 text-[14px] text-scroll-bone'}>
          {formatPrice(p.priceCents)}<span className="block text-right text-[11px] opacity-60">{billingLabel(p)}</span>
        </p>
      </div>
    </Link>
  )
}
