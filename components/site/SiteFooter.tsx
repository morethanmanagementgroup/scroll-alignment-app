import Link from 'next/link'
import { SOCIAL_LINKS } from '@/lib/launch/config'

const LEGAL = [
  ['Terms', '/legal/terms'],
  ['Privacy', '/legal/privacy'],
  ['Subscriptions', '/legal/subscriptions'],
  ['Refunds', '/legal/refunds'],
  ['Digital products', '/legal/digital-products'],
  ['Shipping & returns', '/legal/shipping-returns'],
  ['Preorders', '/legal/preorders'],
  ['Wellness disclaimer', '/legal/disclaimer'],
]

export default function SiteFooter({ variant = 'scroll' }: { variant?: 'scroll' | 'brainz' }) {
  const b = variant === 'brainz'
  const head = b ? 'font-mono text-[11px] uppercase tracking-[0.2em] text-brainz-sand/70 mb-4' : 'eyebrow text-scroll-gold/70 mb-4'
  const link = b ? 'font-mono text-[12px] text-brainz-sand hover:text-brainz-bone' : 'text-[13px] text-scroll-bone-dim hover:text-scroll-bone'
  return (
    <footer className={b ? 'border-t border-brainz-sand/10 bg-brainz-void' : 'border-t border-scroll-border bg-scroll-ink'}>
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-4 md:px-8">
        <div>
          {b ? (
            <p className="font-mono text-[12px] uppercase tracking-[0.34em] text-brainz-bone">Beyond the Brainz</p>
          ) : (
            <p className="font-display text-2xl tracking-[0.28em] text-scroll-bone">SCROLL</p>
          )}
          <p className={b ? 'mt-4 font-mono text-[12px] leading-relaxed text-brainz-sand/80' : 'mt-4 text-[13px] leading-relaxed text-scroll-bone-dim/80'}>
            {b ? 'In partnership with Scroll Alignment.' : 'Remember who you are.'}
          </p>
        </div>
        <div>
          <p className={head}>Explore</p>
          <ul className="space-y-2.5">
            <li><Link className={link} href="/">Scroll Alignment</Link></li>
            <li><Link className={link} href="/brainz">Beyond the Brainz</Link></li>
            <li><Link className={link} href="/brainz365">Brainz 365</Link></li>
            <li><Link className={link} href="/shop">Shop</Link></li>
            <li><Link className={link} href="/onboarding">Discover your birth code</Link></li>
            <li><Link className={link} href="/signin">Sign in</Link></li>
            <li><Link className={link} href="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className={head}>Policies</p>
          <ul className="space-y-2.5">
            {LEGAL.map(([l, h]) => <li key={h}><Link className={link} href={h}>{l}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className={head}>Community</p>
          {SOCIAL_LINKS.length > 0 ? (
            <ul className="space-y-2.5">
              {SOCIAL_LINKS.map(s => <li key={s.href}><a className={link} href={s.href} rel="noopener" target="_blank">{s.label}</a></li>)}
            </ul>
          ) : (
            <p className={link}>Official channels are announced soon.</p>
          )}
        </div>
      </div>
      <div className={`mx-auto max-w-7xl px-5 pb-10 md:px-8 ${b ? 'font-mono text-[11px] text-brainz-sand/60' : 'text-[12px] text-scroll-bone-dim/60'}`}>
        <p>Spiritual and wellness content is for reflection and personal growth. It is not medical, psychological, financial or legal advice.</p>
        <p className="mt-2">© {new Date().getFullYear()} Scroll Alignment. Beyond the Brainz and Brainz are creative properties in partnership with Scroll Alignment.</p>
      </div>
    </footer>
  )
}
