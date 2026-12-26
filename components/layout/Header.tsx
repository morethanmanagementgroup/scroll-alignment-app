'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { FREE_NAV, MEMBER_MORE, MEMBER_TABS, READING_MORE, READING_TABS } from '@/lib/member/nav'
import { signOutSafely } from '@/lib/member/sync'
import { storage } from '@/lib/storage'
import MobileNav from './MobileNav'

interface HeaderProps {
  isPaid?: boolean
}

export default function Header({ isPaid = false }: HeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const isLanding = pathname === '/'
  const [plan, setPlan] = useState<string | null>(null)
  useEffect(() => { setPlan(storage.getUser()?.plan ?? null) }, [])
  const nav = !isPaid ? FREE_NAV : plan === 'reading' ? [...READING_TABS, ...READING_MORE] : [...MEMBER_TABS, ...MEMBER_MORE]

  const handleSignOut = async () => {
    if (await signOutSafely()) router.push('/')
  }

  if (isLanding) {
    return (
      <header className="fixed top-0 left-0 right-0 z-50 bg-scroll-black/80 backdrop-blur-md border-b border-scroll-border">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="font-serif text-xl gold-text tracking-widest">
            SCROLL
          </Link>
          {/* Desktop CTA */}
          <div className="hidden sm:flex items-center gap-4">
            <Link href="/signin" className="text-scroll-bone-dim text-sm hover:text-scroll-bone transition-colors">
              Sign In
            </Link>
            <Link
              href="/onboarding"
              className="bg-gold-gradient text-scroll-black px-5 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Create My Scroll
            </Link>
          </div>
          {/* Mobile CTA — just the button */}
          <div className="flex sm:hidden items-center gap-3">
            <Link href="/signin" className="text-scroll-bone-dim text-xs hover:text-scroll-bone transition-colors">
              Sign In
            </Link>
            <Link
              href="/onboarding"
              className="bg-gold-gradient text-scroll-black px-4 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              Start
            </Link>
          </div>
        </div>
      </header>
    )
  }

  return (
    <header className="sticky top-0 z-50 bg-scroll-charcoal/90 backdrop-blur-md border-b border-scroll-border">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href={nav[0].href} className="font-serif text-xl gold-text tracking-widest">
          SCROLL
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm">
          {nav.map(i => <NavLink key={i.href} href={i.href} label={i.label} current={pathname} />)}
          <button onClick={handleSignOut} className="text-scroll-bone-dim/50 hover:text-scroll-bone-dim transition-colors text-sm">
            Sign out
          </button>
        </nav>

        {/* Mobile hamburger — renders its own drawer */}
        <MobileNav isPaid={isPaid} nav={nav} />
      </div>
    </header>
  )
}

function NavLink({ href, label, current }: { href: string; label: string; current: string }) {
  const active = current.startsWith(href)
  return (
    <Link
      href={href}
      className={`transition-colors ${active ? 'text-scroll-gold' : 'text-scroll-bone-dim hover:text-scroll-bone'}`}
    >
      {label}
    </Link>
  )
}
