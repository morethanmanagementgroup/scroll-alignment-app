// ============================================================
// SCROLL ALIGNMENT — Server-side identity and entitlement checks
// Use these in every API route that returns paid content or costs
// money. Never trust isPaid/plan sent from the browser.
//
// Entitlement is read from user_profiles.profile with the service
// role. The protect_profile_fields trigger (supabase/migrations/
// 20261022_phase0_access_control.sql) stops browsers from changing
// isPaid / plan / stripeSessionId / birthChart, so this value is
// only trustworthy once that migration has been applied.
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? 'morethanmanagementgroup@gmail.com').toLowerCase()

let adminClient: SupabaseClient | null = null

/** Service-role client. Bypasses RLS — server use only. */
export function getAdminClient(): SupabaseClient {
  if (adminClient) return adminClient
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase server credentials are not configured')
  adminClient = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    // Next.js 14 caches fetch() GETs on the server for up to a year by default.
    // Database reads and token checks must always be live.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  })
  return adminClient
}

export interface AuthUser { id: string; email: string }

/**
 * Two separate products (Dec 14, 2026):
 *   hasReading    — the one-time Complete Scroll Alignment (18-section report)
 *   hasMembership — the annual membership (Daily Alignment, journal, routines,
 *                   streak, calendar, library, My Map, daily email)
 * The membership does NOT include the full reading. isPaid = either one.
 */
export interface Entitlement {
  isPaid: boolean
  hasReading: boolean
  hasMembership: boolean
  plan: 'free' | 'reading' | 'annual'
  isAdmin: boolean
}

export type Need = 'any' | 'reading' | 'membership'

export function meets(e: Entitlement, need: Need): boolean {
  if (need === 'reading') return e.hasReading
  if (need === 'membership') return e.hasMembership
  return e.isPaid
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ProfileJson = Record<string, any>

function bearer(req: NextRequest): string | null {
  const h = req.headers.get('authorization') ?? ''
  return h.startsWith('Bearer ') ? h.slice(7).trim() || null : null
}

/** The signed-in Supabase user behind the request's bearer token, or null. */
export async function getAuthUser(req: NextRequest): Promise<AuthUser | null> {
  const token = bearer(req)
  if (!token) return null
  try {
    const { data, error } = await getAdminClient().auth.getUser(token)
    if (error || !data.user) return null
    return { id: data.user.id, email: (data.user.email ?? '').toLowerCase() }
  } catch {
    return null
  }
}

export async function getProfile(userId: string): Promise<ProfileJson | null> {
  const { data, error } = await getAdminClient()
    .from('user_profiles').select('profile').eq('id', userId).maybeSingle()
  if (error || !data) return null
  return (data.profile ?? null) as ProfileJson | null
}

/**
 * Decide access from the server-owned profile flags plus active rows in the
 * entitlements table (written by the Stripe webhook). Pass `rows` whenever you
 * have them: the profile alone only knows one plan at a time.
 */
export function entitlementOf(
  profile: ProfileJson | null,
  email: string,
  rows: { entitlement: string; status: string }[] = [],
): Entitlement {
  const isAdmin = email === ADMIN_EMAIL
  const active = new Set(rows.filter(r => r.status === 'active' || r.status === 'past_due').map(r => r.entitlement))
  const paid = profile?.isPaid === true
  const hasMembership = isAdmin || active.has('scroll_membership') || (paid && profile?.plan === 'annual')
  const hasReading = isAdmin || active.has('scroll_reading') || (paid && profile?.plan === 'reading')
  const plan = hasMembership ? 'annual' : hasReading ? 'reading' : 'free'
  return { isPaid: hasMembership || hasReading, hasReading, hasMembership, plan, isAdmin }
}

/** Active Scroll entitlement rows for a user (empty if the table doesn't exist yet). */
export async function getEntitlementRows(userId: string): Promise<{ entitlement: string; status: string }[]> {
  try {
    const { data, error } = await getAdminClient()
      .from('entitlements').select('entitlement, status').eq('user_id', userId)
      .in('entitlement', ['scroll_reading', 'scroll_membership'])
    return error || !data ? [] : data
  } catch {
    return []
  }
}

export async function getEntitlement(user: AuthUser): Promise<{ profile: ProfileJson | null; entitlement: Entitlement }> {
  const [profile, rows] = await Promise.all([getProfile(user.id), getEntitlementRows(user.id)])
  return { profile, entitlement: entitlementOf(profile, user.email, rows) }
}

type Fail = { ok: false; response: NextResponse }

export async function requireUser(req: NextRequest): Promise<{ ok: true; user: AuthUser } | Fail> {
  const user = await getAuthUser(req)
  if (!user) {
    return { ok: false, response: NextResponse.json({ error: 'Sign in required' }, { status: 401 }) }
  }
  return { ok: true, user }
}

export async function requirePaidUser(req: NextRequest, need: Need = 'any'): Promise<
  { ok: true; user: AuthUser; profile: ProfileJson | null; entitlement: Entitlement } | Fail
> {
  const auth = await requireUser(req)
  if (!auth.ok) return auth
  const { profile, entitlement } = await getEntitlement(auth.user)
  if (!meets(entitlement, need)) {
    const error = need === 'reading' ? 'The Complete Scroll Alignment reading is required' : 'Membership required'
    return { ok: false, response: NextResponse.json({ error, need }, { status: 403 }) }
  }
  return { ok: true, user: auth.user, profile, entitlement }
}

/**
 * Write server-owned keys into a profile (service role). Merges into
 * the existing JSON so client-owned keys are left untouched.
 */
export async function updateServerFields(userId: string, fields: ProfileJson): Promise<ProfileJson> {
  const db = getAdminClient()
  const current = (await getProfile(userId)) ?? {}
  const profile = { ...current, ...fields }
  const { error } = await db.from('user_profiles')
    .update({ profile, updated_at: new Date().toISOString() }).eq('id', userId)
  if (error) throw new Error(`Profile update failed: ${error.message}`)
  return profile
}
