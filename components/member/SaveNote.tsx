'use client'
import { useSyncState } from '@/lib/member/hooks'

/** Tells the member where their writing is. */
export default function SaveNote({ className = '' }: { className?: string }) {
  const s = useSyncState()
  return (
    <p role="status" className={className}>
      {s === 'saved' ? 'Saved to your account. It is never shown to anyone else.'
        : s === 'saving' ? 'Saving to your account…'
          : 'Saved on this device. We’ll send it to your account when the connection returns.'}
    </p>
  )
}
