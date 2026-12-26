// Command center server helpers. Everything here is for the owner only.
import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_EMAIL, getAdminClient, getAuthUser } from '@/lib/server/auth'
import { paymentMode } from '@/lib/commerce/server'
import { buildPeople } from './metrics'
import type { EntitlementRow, OrderRow, ProfileRow } from './types'

/**
 * The owner's own login, and nobody else's. Unlike requireAdmin, roles in the
 * admin_users table are ignored here on purpose, including 'owner'.
 */
async function requireOwner(req: NextRequest): Promise<NextResponse | null> {
  const user = await getAuthUser(req)
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  if (user.email !== ADMIN_EMAIL) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  return null
}

/** An error whose message is safe and useful to show the owner. */
export class Problem extends Error {
  constructor(message: string, readonly status = 400) { super(message) }
}

/** Wrap a route so it always checks the owner first and never leaks a raw error. */
export function ownerRoute(handler: (req: NextRequest) => Promise<unknown>) {
  return async (req: NextRequest) => {
    const denied = await requireOwner(req)
    if (denied) return denied
    try {
      return NextResponse.json(await handler(req), { headers: { 'Cache-Control': 'no-store' } })
    } catch (e) {
      if (e instanceof Problem) return NextResponse.json({ error: e.message }, { status: e.status })
      const msg = e instanceof Error ? e.message : String(e)
      console.error('[center]', req.nextUrl.pathname, msg)
      if (/does not exist|schema cache/i.test(msg)) return NextResponse.json({ error: 'The database update for the command center has not been run here yet.' }, { status: 503 })
      return NextResponse.json({ error: 'That did not work. Please try again.' }, { status: 500 })
    }
  }
}

type Page = PromiseLike<{ data: unknown; error: { message: string } | null }>
/** Read every row. The database returns at most 1,000 at a time, so counts need all the pages. */
export async function all<T>(page: (from: number, to: number) => Page): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999)
    if (error) throw new Error(error.message)
    const rows = (data ?? []) as T[]
    out.push(...rows)
    if (rows.length < 1000) return out
  }
}

/** Throw on a database error, otherwise hand back the rows. */
export function must<T>(r: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (r.error) throw new Error(r.error.message)
  return r.data as NonNullable<T>
}

// Birth details, readings and journals are never selected here.
const PROFILE_COLS = 'id, email, updated_at, first_name:profile->>firstName, profile_email:profile->>email, joined:profile->>createdAt, is_paid:profile->>isPaid, plan:profile->>plan, stripe_session:profile->>stripeSessionId, daily_email:profile->>dailyEmail, referral_count:profile->>referralCount, utm_source:profile->attribution->>utm_source, utm_campaign:profile->attribution->>utm_campaign, utm_content:profile->attribution->>utm_content'

export const loadProfiles = () => all<ProfileRow>((a, b) => getAdminClient().from('user_profiles').select(PROFILE_COLS).order('id').range(a, b))

/** Test payments and real payments are never mixed: previews show test ones, the live site shows real ones. */
export const isTestMode = () => paymentMode().testMode

export const loadOrders = () => all<OrderRow>((a, b) => getAdminClient().from('orders')
  .select('id, created_at, user_id, email, status, amount_subtotal, amount_discount, amount_tax, amount_shipping, amount_total, amount_refunded, utm_source, utm_campaign, utm_content, payment_method, payment_wallet, card_brand, card_last4, promo_code, order_items(sku, name, quantity, amount_total)')
  .eq('is_test', isTestMode()).order('id').range(a, b))

export const loadEntitlements = () => all<EntitlementRow>((a, b) => getAdminClient().from('entitlements').select('user_id, email, entitlement, status, source').order('id').range(a, b))

export async function loadEverything() {
  const [profiles, orders, ents] = await Promise.all([loadProfiles(), loadOrders(), loadEntitlements()])
  return { profiles, orders, people: buildPeople(profiles, orders, ents, ADMIN_EMAIL) }
}

export async function audit(action: string, detail: Record<string, unknown>) {
  const { error } = await getAdminClient().from('cc_audit').insert({ actor: ADMIN_EMAIL, action, detail })
  if (error) console.error('[center] audit', action, error.message)
}

// ── Reading request bodies ───────────────────────────────────
export async function readBody(req: NextRequest): Promise<Record<string, unknown>> {
  const b = await req.json().catch(() => null)
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Problem('Invalid request')
  return b as Record<string, unknown>
}
export function text(v: unknown, max: number): string | null {
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null
}
export function dateOnly(v: unknown): string | null {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null
  const t = Date.parse(`${v}T00:00:00Z`)
  return Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== v ? null : v
}
export function whole(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN
  return Number.isInteger(n) && n >= 0 && n <= 2_000_000_000 ? n : null
}
export function oneOf<K extends string>(v: unknown, options: Record<K, unknown> | readonly K[]): K | null {
  const keys = (Array.isArray(options) ? options : Object.keys(options)) as string[]
  return typeof v === 'string' && keys.includes(v) ? (v as K) : null
}
export function uuid(v: unknown): string {
  if (typeof v !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v)) throw new Problem('Not found', 404)
  return v
}
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
