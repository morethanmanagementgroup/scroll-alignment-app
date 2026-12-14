'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useCart } from '@/lib/commerce/cart'
import { supabase } from '@/lib/supabase'

type Variant = 'scroll' | 'brainz'

// Public navigation (approved Dec 14): Discover Your Scroll · Beyond the Brainz ·
// Brainz 365 · Shop · Account. Member features (Daily Alignment, My Map, Journal)
// live in the signed-in dashboard; "Account" is rendered separately below.
const SCROLL_LINKS = [
  { href: '/onboarding', label: 'Discover Your Scroll' },
  { href: '/brainz', label: 'Beyond the Brainz' },
  { href: '/brainz365', label: 'Brainz 365' },
  { href: '/shop', label: 'Shop' },
]

const BRAINZ_LINKS = [
  { href: '/brainz#meet', label: 'Meet Brainz' },
  { href: '/brainz#transmissions', label: 'Transmissions' },
  { href: '/brainz365', label: 'Brainz 365' },
  { href: '/onboarding?utm_source=brainz&utm_medium=site&utm_campaign=nav', label: 'Discover Your Scroll' },
  { href: '/shop', label: 'Shop' },
]

export default function SiteHeader({ variant = 'scroll' }: { variant?: Variant }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const lines = useCart()
  const count = lines.reduce((n, l) => n + l.qty, 0)
  const b = variant === 'brainz'
  const links = b ? BRAINZ_LINKS : SCROLL_LINKS

  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session)).catch(() => {})
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(!!session))
    return () => sub.subscription.unsubscribe()
  }, [])
  const acctHref = signedIn ? '/account' : '/signin'
  const acctLabel = signedIn ? 'Account' : 'Sign in'

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const bar = b
    ? `${scrolled || open ? 'bg-brainz-void/90 backdrop-blur-md border-b border-brainz-sand/10' : 'bg-gradient-to-b from-black/60 to-transparent'}`
    : `${scrolled || open ? 'bg-scroll-ink/85 backdrop-blur-md border-b border-scroll-border/70' : 'bg-gradient-to-b from-black/60 to-transparent'}`
  const linkCls = b
    ? 'font-mono text-[11px] uppercase tracking-[0.18em] text-brainz-bone/80 hover:text-brainz-bone transition-colors'
    : 'text-[13px] tracking-wide text-scroll-bone/80 hover:text-scroll-bone transition-colors'

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${bar}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:bg-black focus:px-3 focus:py-2 focus:text-white">Skip to content</a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-20 md:px-8">
        {b ? (
          <Link href="/brainz" className="font-mono text-[12px] uppercase tracking-[0.34em] text-brainz-bone" aria-label="Beyond the Brainz home">
            Beyond the Brainz
          </Link>
        ) : (
          <Link href="/" className="flex items-baseline gap-2 text-scroll-bone" aria-label="Scroll Alignment home">
            <span className="font-display text-[22px] tracking-[0.28em]">SCROLL</span>
            <span className="hidden sm:inline text-[10px] tracking-[0.4em] text-scroll-gold/80">ALIGNMENT</span>
          </Link>
        )}

        <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
          {links.map(l => (
            <Link key={l.href} href={l.href} className={linkCls}>{l.label}</Link>
          ))}
          {b ? (
            <Link href="/" className={`${linkCls} border-l border-brainz-sand/20 pl-8`}>Scroll Alignment</Link>
          ) : (
            <Link href="/brainz" className={`${linkCls} border-l border-scroll-border pl-8`}>Beyond the Brainz</Link>
          )}
        </nav>

        <div className="flex items-center gap-5">
          <Link href={acctHref} className={`${linkCls} hidden sm:inline`}>{acctLabel}</Link>
          <Link href="/cart" className={`${linkCls} relative`} aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>
            Cart{count > 0 && <span className={b ? 'ml-1 text-brainz-sapphire' : 'ml-1 text-scroll-gold'}>({count})</span>}
          </Link>
          <button
            type="button"
            className="lg:hidden -mr-2 p-2"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(o => !o)}
          >
            <span className={`block h-px w-6 transition-transform ${b ? 'bg-brainz-bone' : 'bg-scroll-bone'} ${open ? 'translate-y-[3.5px] rotate-45' : ''}`} />
            <span className={`mt-1.5 block h-px w-6 transition-transform ${b ? 'bg-brainz-bone' : 'bg-scroll-bone'} ${open ? '-translate-y-[3.5px] -rotate-45' : ''}`} />
          </button>
        </div>
      </div>

      {open && (
        <div id="site-menu" className={`lg:hidden h-[calc(100dvh-4rem)] overflow-y-auto px-6 pb-10 pt-6 ${b ? 'bg-brainz-void' : 'bg-scroll-ink'}`}>
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map(l => (
              <Link key={l.href} href={l.href} className={b ? 'border-b border-brainz-sand/10 py-4 font-brainz text-3xl text-brainz-bone' : 'border-b border-scroll-border py-4 font-display text-3xl text-scroll-bone'}>
                {l.label}
              </Link>
            ))}
            <Link href={b ? '/' : '/brainz'} className={b ? 'py-4 font-mono text-xs uppercase tracking-[0.2em] text-brainz-sand' : 'py-4 text-xs uppercase tracking-[0.3em] text-scroll-gold'}>
              {b ? 'Scroll Alignment →' : 'Beyond the Brainz →'}
            </Link>
            <Link href={acctHref} className={b ? 'py-2 font-mono text-xs uppercase tracking-[0.2em] text-brainz-sand' : 'py-2 text-xs uppercase tracking-[0.3em] text-scroll-bone-dim'}>{acctLabel}</Link>
          </nav>
        </div>
      )}
    </header>
  )
}
