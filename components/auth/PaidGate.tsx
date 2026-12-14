'use client'
// Paid pages render only after the SERVER confirms the signed-in user's
// membership. The browser's stored user (localStorage) is never trusted for
// access: editing it can no longer unlock a paid page.
import { useEffect, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { fetchEntitlement } from '@/lib/clientAuth'
import { storage } from '@/lib/storage'

/** need: 'reading' (full report), 'membership' (member tools) or 'any' paid product. */
export default function PaidGate({ children, need = 'any' }: { children: ReactNode; need?: 'any' | 'reading' | 'membership' }) {
  const router = useRouter()
  const pathname = usePathname()
  const [ok, setOk] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      let ent
      try { ent = await fetchEntitlement() } catch { ent = null }
      if (cancelled) return
      if (!ent || !ent.authenticated) {
        router.replace(`/signin?redirect=${encodeURIComponent(pathname || '/dashboard')}`)
        return
      }
      const local = storage.getUser()
      // Keep the local copy in line with the server so the rest of the app agrees.
      if (local && (local.isPaid !== ent.isPaid || local.plan !== ent.plan)) {
        storage.saveUser({ ...local, isPaid: ent.isPaid, plan: ent.plan })
      }
      const allowed = need === 'reading' ? ent.hasReading : need === 'membership' ? ent.hasMembership : ent.isPaid
      if (!allowed) {
        router.replace(local ? `/unlock${need === 'any' ? '' : `?need=${need}`}` : '/onboarding')
        return
      }
      if (!local) { router.replace('/onboarding'); return }
      setOk(true)
    })()
    return () => { cancelled = true }
  }, [router, pathname, need])

  if (!ok) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-scroll-black" aria-busy="true">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-scroll-bone-dim">Checking your membership…</p>
      </div>
    )
  }
  return <>{children}</>
}
