'use client'
// Paid pages render only after the SERVER confirms the signed-in user's
// membership. The browser's stored user (localStorage) is never trusted for
// access: editing it can no longer unlock a paid page.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { fetchEntitlement, type ServerEntitlement } from '@/lib/clientAuth'
import { prepareMember } from '@/lib/member/prepare'
import { MEMBER_KEY } from '@/lib/member/store'
import { startSync } from '@/lib/member/sync'
import { storage } from '@/lib/storage'
import { supabase } from '@/lib/supabase'
import { restoreFromCloud } from '@/lib/supabaseSync'

const EntitlementContext = createContext<ServerEntitlement | null>(null)
/** What the server says this person owns. Only inside a PaidGate. */
export function useEntitlement(): ServerEntitlement {
  const e = useContext(EntitlementContext)
  if (!e) throw new Error('useEntitlement needs a PaidGate')
  return e
}

/** need: 'reading' (full report), 'membership' (member tools) or 'any' paid product. */
export default function PaidGate({ children, need = 'any' }: { children: ReactNode; need?: 'any' | 'reading' | 'membership' }) {
  const router = useRouter()
  const pathname = usePathname()
  const [ent, setEnt] = useState<ServerEntitlement | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    let stopSync: (() => void) | undefined
    setFailed(false)
    ;(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const e = session ? await fetchEntitlement() : null
      if (cancelled) return
      if (session && !e?.authenticated) { setFailed(true); return }
      if (!session || !e) {
        router.replace(`/signin?redirect=${encodeURIComponent(pathname || '/dashboard')}`)
        return
      }
      // A new device, or one last used by someone else: bring this member's Scroll back.
      if (!prepareMember(session.user.id, session.user.email)) {
        const restored = await restoreFromCloud(session.user.id)
        if (cancelled) return
        if (restored === 'error') { setFailed(true); return }
        if (restored === 'none') { router.replace('/onboarding'); return }
        prepareMember(session.user.id, session.user.email)
      }
      const local = storage.getUser()
      if (!local) { router.replace('/onboarding'); return }
      // Keep the local copy in line with the server so the rest of the app agrees.
      if (local.isPaid !== e.isPaid || local.plan !== e.plan) {
        storage.saveUser({ ...local, isPaid: e.isPaid, plan: e.plan })
      }
      const allowed = need === 'reading' ? e.hasReading : need === 'membership' ? e.hasMembership : e.isPaid
      if (!allowed) { router.replace(`/unlock${need === 'any' ? '' : `?need=${need}`}`); return }
      if (e.hasMembership) stopSync = startSync()
      setEnt(e)
    })().catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true; stopSync?.() }
  }, [router, pathname, need, attempt])

  // Signed out, or signed in as someone else, in another tab: start over here too.
  useEffect(() => {
    const other = (e: StorageEvent) => { if (e.key === MEMBER_KEY && e.oldValue && e.newValue !== e.oldValue) window.location.reload() }
    window.addEventListener('storage', other)
    return () => window.removeEventListener('storage', other)
  }, [])

  if (!ent) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-scroll-black px-6 text-center" aria-busy={!failed}>
        {failed ? (
          <>
            <p className="font-serif text-2xl text-scroll-bone">We couldn’t reach your account.</p>
            <p className="max-w-sm text-scroll-bone-dim">Nothing is lost. Check your connection and try again.</p>
            <button className="btn-gold" onClick={() => setAttempt(n => n + 1)}>Try again</button>
            <button className="text-sm text-scroll-bone-dim underline underline-offset-4"
              onClick={() => supabase.auth.signOut({ scope: 'local' }).catch(() => {}).then(() => router.replace(`/signin?redirect=${encodeURIComponent(pathname || '/dashboard')}`))}>
              Sign in again
            </button>
          </>
        ) : <p className="font-serif text-xl text-scroll-bone-dim">Opening your Scroll…</p>}
      </div>
    )
  }
  return <EntitlementContext.Provider value={ent}>{children}</EntitlementContext.Provider>
}
