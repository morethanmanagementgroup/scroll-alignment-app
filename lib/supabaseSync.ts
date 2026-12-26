// ============================================================
// SCROLL ALIGNMENT — Supabase Sync Layer
// Bridges the synchronous localStorage adapter with Supabase.
// All functions are async and non-blocking (fire-and-forget safe).
// ============================================================

import { supabase } from './supabase'
import { storage } from './storage'
import type { JournalEntry, DailyScroll, FullScrollReport, User } from './types'

const SERVER_OWNED_KEYS = ['birthChart', 'aiReportLog', 'emailSendLog'] as const

// ─── Save all local data to Supabase ─────────────────────────
export async function saveToCloud(userId: string): Promise<boolean> {
  try {
    const user = storage.getUser()
    const snapshot = storage.getSnapshot()
    const report = storage.getFullReport()
    const journals = storage.getJournalEntries()

    // Keys written only by the server (birth chart, usage logs) are kept
    // from the cloud copy so a stale local profile can't erase them.
    // The database trigger enforces this too once its migration is applied.
    let profile: unknown = user
    if (user) {
      const { data: existing } = await supabase
        .from('user_profiles').select('profile').eq('id', userId).maybeSingle()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cloud = (existing?.profile ?? {}) as Record<string, any>
      const merged: Record<string, unknown> = { ...user }
      for (const k of SERVER_OWNED_KEYS) {
        if (k in cloud) merged[k] = cloud[k]
      }
      profile = merged
    }

    // Parts this browser doesn't have are left out, so an empty browser
    // can't blank what the account already holds.
    const { error } = await supabase.from('user_profiles').upsert(
      {
        id: userId,
        email: user?.email ?? '',
        ...(profile ? { profile } : {}),
        ...(snapshot ? { snapshot: snapshot as unknown } : {}),
        ...(report ? { report: report as unknown } : {}),
        ...(journals.length ? { journals: journals as unknown } : {}),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
    if (error) console.error('[sync] profile save failed:', error.message)
    return !error
  } catch (_e) {
    // Never block the UI
    return false
  }
}

/**
 * Change only these profile fields in the account and on this device.
 * Everything else keeps its account value, so an old browser copy can't undo
 * something changed elsewhere (such as an email unsubscribe).
 */
export async function saveProfileFields(fields: Partial<User>): Promise<boolean> {
  const local = storage.getUser()
  if (local) storage.saveUser({ ...local, ...fields })
  try {
    const id = await getCloudUserId()
    if (!id) return false
    const { data, error } = await supabase.from('user_profiles').select('profile').eq('id', id).maybeSingle()
    if (error || !data) return false
    const { data: rows, error: err } = await supabase.from('user_profiles')
      .update({ profile: { ...(data.profile ?? {}), ...fields }, updated_at: new Date().toISOString() })
      .eq('id', id).select('id')
    return !err && !!rows?.length
  } catch { return false }
}

/** The account's copy of the profile, or null when it can't be read. */
export async function fetchCloudProfile(): Promise<User | null> {
  try {
    const id = await getCloudUserId()
    if (!id) return null
    const { data } = await supabase.from('user_profiles').select('profile').eq('id', id).maybeSingle()
    return (data?.profile as User) ?? null
  } catch { return null }
}

export async function saveReportToCloud(report: FullScrollReport): Promise<boolean> {
  try {
    const id = await getCloudUserId()
    if (!id) return false
    const { error } = await supabase.from('user_profiles')
      .update({ report: report as unknown, updated_at: new Date().toISOString() }).eq('id', id)
    return !error
  } catch { return false }
}

// ─── Restore localStorage from Supabase on sign-in ───────────
/** 'none' means the account has no Scroll yet; 'error' means we couldn't ask. */
export async function restoreFromCloud(userId: string): Promise<'ok' | 'none' | 'error'> {
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) return 'error'

    // Cast to any for flexible property access (no typed schema)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const row = data as any
    // A login can exist before its Scroll does.
    if (!row?.profile?.birthDate) return 'none'

    storage.saveUser({ ...row.profile, id: userId })
    if (row.snapshot) storage.saveSnapshot(row.snapshot)
    if (row.report) storage.saveFullReport(row.report)

    if (Array.isArray(row.journals)) {
      const journals = row.journals as JournalEntry[]
      journals.forEach(j => storage.saveJournalEntry(j))
    }

    if (row.daily_scrolls && typeof row.daily_scrolls === 'object') {
      const scrolls = row.daily_scrolls as Record<string, DailyScroll>
      Object.values(scrolls).forEach(s => storage.saveDailyScroll(s))
    }

    return 'ok'
  } catch (_e) {
    return 'error'
  }
}

// ─── Get current Supabase session user ID ─────────────────────
export async function getCloudUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  return data.session?.user?.id ?? null
}
