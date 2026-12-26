'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEntitlement } from '@/components/auth/PaidGate'
import { navFor, type NavItem } from '@/lib/member/nav'
import { signOutSafely } from '@/lib/member/sync'
import './member.css'

/** The frame around every signed-in page: tabs on top, or along the bottom on phones. */
export default function MemberShell({ children }: { children: ReactNode }) {
  const ent = useEntitlement()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const { tabs, more } = navFor(ent)
  const here = (i: NavItem) => (pathname === i.href ? 'page' as const : undefined)

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => {
      const t = e.target as Node
      if (!menu.current?.contains(t) && !toggle.current?.contains(t)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', esc) }
  }, [open])

  const signOut = async () => {
    setLeaving(true)
    if (await signOutSafely()) router.push('/')
    else setLeaving(false)
  }

  return (
    <div className="member">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-scroll-gold focus:px-4 focus:py-2 focus:text-scroll-black">Skip to content</a>
      <header className="m-top">
        <Link href={tabs[0].href} className="m-brand">SCROLL</Link>
        <nav className="m-tabs" aria-label="Member app">
          {tabs.map(i => <Link key={i.href} href={i.href} className="m-tab" aria-current={here(i)}>{i.label}</Link>)}
          <button ref={toggle} className="m-tab" aria-expanded={open} aria-controls="m-more" onClick={() => setOpen(o => !o)}>More</button>
        </nav>
      </header>
      {open && (
        <div className="m-more" id="m-more" ref={menu}>
          {more.map(i => <Link key={i.href} href={i.href} aria-current={here(i)}>{i.label}</Link>)}
          {ent.isAdmin && <Link href="/admin">Admin</Link>}
          <button onClick={signOut} disabled={leaving}>{leaving ? 'Saving, then signing out…' : 'Sign out'}</button>
        </div>
      )}
      <main id="main">{children}</main>
      <p className="m-soft border-t border-scroll-border px-[max(4vw,16px)] py-5 text-sm">
        For reflection and personal growth. Not medical, psychological, financial or legal advice.
      </p>
    </div>
  )
}
