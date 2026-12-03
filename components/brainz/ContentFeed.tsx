import { ContentItem, categoryLabel } from '@/lib/content/types'

function fmt(d: string | null) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function ContentFeed({ items, layout = 'row' }: { items: ContentItem[]; layout?: 'row' | 'editorial' }) {
  return (
    <div className={layout === 'row' ? 'grid gap-px bg-brainz-sand/10 sm:grid-cols-2 lg:grid-cols-3' : 'grid gap-10 md:grid-cols-2'}>
      {items.map(item => (
        <article key={item.id} className="bg-brainz-void">
          {item.media_url && (
            <div className={`relative overflow-hidden ${item.media_type === 'video' ? 'aspect-video' : 'aspect-[4/5]'}`}>
              {item.media_type === 'video' ? (
                <video src={item.media_url} controls playsInline preload="metadata" className="h-full w-full object-cover" aria-label={item.alt_text ?? item.title} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.media_url} alt={item.alt_text ?? ''} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              )}
            </div>
          )}
          <div className="p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brainz-sand/70">
              {categoryLabel(item.category)} · {fmt(item.publish_at)}
            </p>
            <h3 className="mt-3 font-brainz text-2xl text-brainz-bone">{item.title}</h3>
            {item.caption && <p className="mt-3 text-[14px] leading-relaxed text-brainz-sand">{item.caption}</p>}
          </div>
        </article>
      ))}
    </div>
  )
}
