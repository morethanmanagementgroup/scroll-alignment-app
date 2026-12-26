import { storage } from '../storage'
import { importOld, setMemberId } from './store'

/**
 * Point this browser at the signed-in member. If the copy on the device
 * belongs to someone else, it is cleared (their unsent days stay filed under
 * their own id). Returns false when the profile must be restored.
 */
export function prepareMember(uid: string, email?: string | null): boolean {
  const local = storage.getUser()
  const mine = !!local && (local.id === uid || (!!email && local.email?.toLowerCase() === email.toLowerCase()))
  // Entries written before accounts kept them belong to whoever was here last.
  importOld(local && !mine ? local.id : uid, storage.getJournalEntries())
  if (local && !mine) storage.clearAll()
  setMemberId(uid)
  return mine
}
