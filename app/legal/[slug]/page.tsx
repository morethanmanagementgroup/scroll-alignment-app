import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import { LEGAL_DOCS, LEGAL_UPDATED } from '@/lib/legal/content'

export function generateStaticParams() {
  return LEGAL_DOCS.map(d => ({ slug: d.slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const d = LEGAL_DOCS.find(x => x.slug === params.slug)
  return d ? { title: d.title, description: d.summary, robots: process.env.LEGAL_REVIEWED === 'true' ? undefined : { index: false } } : {}
}

export default function LegalPage({ params }: { params: { slug: string } }) {
  const doc = LEGAL_DOCS.find(d => d.slug === params.slug)
  if (!doc) notFound()
  const reviewed = process.env.LEGAL_REVIEWED === 'true'
  return (
    <div className="min-h-screen bg-scroll-ink text-scroll-bone">
      <SiteHeader />
      <main id="main" className="px-5 pb-24 pt-32 md:px-8 md:pt-44">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <p className="eyebrow text-scroll-gold">Policies</p>
            <ul className="mt-6 space-y-2 text-[13px]">
              {LEGAL_DOCS.map(d => (
                <li key={d.slug}><Link href={`/legal/${d.slug}`} className={d.slug === doc.slug ? 'text-scroll-gold' : 'text-scroll-bone-dim hover:text-scroll-bone'}>{d.title}</Link></li>
              ))}
            </ul>
          </aside>
          <article className="prose-legal lg:col-span-8 lg:col-start-5">
            {!reviewed && (
              <p className="mb-8 border border-dashed border-scroll-gold/50 px-4 py-3 text-[12px] uppercase tracking-[0.14em] text-scroll-gold" style={{ margin: 0 }}>
                Draft pending legal review. Not yet in effect.
              </p>
            )}
            <h1 className="mt-8 font-display text-5xl font-light">{doc.title}</h1>
            <p className="text-[13px]">Last updated {LEGAL_UPDATED}</p>
            {doc.sections.map(s => (
              <section key={s.h}>
                <h2>{s.h}</h2>
                {s.p.map((para, i) => Array.isArray(para)
                  ? <ul key={i}>{para.map(li => <li key={li}>{li}</li>)}</ul>
                  : <p key={i}>{para}</p>)}
              </section>
            ))}
          </article>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
