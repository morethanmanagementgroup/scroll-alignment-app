'use client'
// Paid pages render only after the SERVER confirms the signed-in user's
// membership. The browser's stored user (localStorage) is never trusted for
// access: editing it can no longer unlock a paid page.
import { useEffect, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { fetchEntitlement } from '@/lib/clientAuth'
import { storage } from '@/lib/storage'

export default function PaidGate({ children }: { children: ReactNode }) {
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
      if (!ent.isPaid) {
        // Correct a stale or edited local flag so the rest of the app agrees with the server.
        if (local?.isPaid) storage.saveUser({ ...local, isPaid: false, plan: 'free' })
        router.replace(local ? '/unlock' : '/onboarding')
        return
      }
      if (!local) { router.replace('/onboarding'); return }
      if (!local.isPaid || local.plan !== ent.plan) storage.saveUser({ ...local, isPaid: true, plan: ent.plan })
      setOk(true)
    })()
    return () => { cancelled = true }
  }, [router, pathname])

  if (!ok) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-scroll-black" aria-busy="true">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-scroll-bone-dim">Checking your membership…</p>
      </div>
    )
  }
  return <>{children}</>
}
