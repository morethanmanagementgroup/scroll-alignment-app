'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { storage } from '@/lib/storage'
import MobileNav from './MobileNav'

interface HeaderProps {
  isPaid?: boolean
  /** The page also renders <Sidebar>, so the top bar is only needed below md. */
  withSidebar?: boolean
}

export default function Header({ isPaid = false, withSidebar = false }: HeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const isLanding = pathname === '/'

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    storage.clearAll()
    router.push('/')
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
    <header className={`sticky top-0 z-50 ${withSidebar ? 'md:hidden ' : ''}bg-scroll-charcoal/90 backdrop-blur-md border-b border-scroll-border`}>
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href={isPaid ? '/dashboard' : '/snapshot'} className="font-serif text-xl gold-text tracking-widest">
          SCROLL
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm">
          {isPaid ? (
            <>
              <NavLink href="/dashboard" label="Daily Alignment" current={pathname} />
              <NavLink href="/journal" label="Journal" current={pathname} />
              <NavLink href="/routine" label="Routine" current={pathname} />
              <NavLink href="/streak" label="Streak" current={pathname} />
              <NavLink href="/calendar" label="Calendar" current={pathname} />
              <NavLink href="/map" label="My Map" current={pathname} />
              <NavLink href="/library" label="Library" current={pathname} />
              <NavLink href="/settings" label="Settings" current={pathname} />
              <NavLink href="/account" label="Account" current={pathname} />
              <button
                onClick={handleSignOut}
                className="text-scroll-bone-dim/50 hover:text-scroll-bone-dim transition-colors text-sm"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <NavLink href="/snapshot" label="My Snapshot" current={pathname} />
              <NavLink href="/unlock" label="Unlock Full Scroll" current={pathname} />
              <NavLink href="/settings" label="Settings" current={pathname} />
              <NavLink href="/account" label="Account" current={pathname} />
              <button
                onClick={handleSignOut}
                className="text-scroll-bone-dim/50 hover:text-scroll-bone-dim transition-colors text-sm"
              >
                Sign Out
              </button>
            </>
          )}
        </nav>

        {/* Mobile hamburger — renders its own drawer */}
        <MobileNav isPaid={isPaid} />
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
