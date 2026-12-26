'use client'
// Self-serve account deletion. Cancels any active membership, removes personal
// data and the login, then signs the browser out. Orders are kept, detached,
// for tax records (see the Privacy Policy).
import { useState } from 'react'
import { authFetch } from '@/lib/clientAuth'
import { supabase } from '@/lib/supabase'
import { storage } from '@/lib/storage'
import { forgetDays } from '@/lib/member/store'

export default function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async () => {
    setBusy(true); setError(null)
    try {
      const res = await authFetch('/api/me/delete', { method: 'POST', body: JSON.stringify({ confirm: typed.trim() }) })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) { setError(d.error ?? 'Deletion failed. Please contact support.'); setBusy(false); return }
      await supabase.auth.signOut().catch(() => {})
      storage.clearAll()
      forgetDays()
      window.location.href = '/?account=deleted'
    } catch {
      setError('Deletion failed. Please contact support.'); setBusy(false)
    }
  }

  return (
    <section className="mt-16 border border-red-900/40 p-6">
      <h2 className="font-display text-2xl">Delete account</h2>
      <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-scroll-bone-dim">
        Permanently deletes your login, profile, readings, journal data and saved map data, and cancels any active membership
        so you are not charged again. Past payments are not refunded automatically. Order records are kept for tax purposes.
      </p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="mt-6 border border-red-900/50 px-4 py-2 text-[13px] text-red-300/80 hover:border-red-400/70 hover:text-red-300">
          Delete my account
        </button>
      ) : (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="text-[13px] text-scroll-bone-dim" htmlFor="del-confirm">Type DELETE to confirm</label>
          <input id="del-confirm" value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off"
            className="border border-scroll-border bg-transparent px-3 py-2 text-[14px] text-scroll-bone" />
          <button type="button" disabled={typed.trim() !== 'DELETE' || busy} onClick={run}
            className="border border-red-700 px-4 py-2 text-[13px] text-red-200 disabled:opacity-40">
            {busy ? 'Deleting…' : 'Permanently delete'}
          </button>
        </div>
      )}
      {error && <p role="alert" className="mt-4 text-[13px] text-red-300">{error}</p>}
    </section>
  )
}
