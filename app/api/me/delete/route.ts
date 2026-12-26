// POST /api/me/delete { confirm: "DELETE" } — self-serve account deletion.
//
// What happens, in order:
//   1. Active Stripe subscriptions for this customer are cancelled now, so no
//      future renewal is charged. Past payments are not refunded here.
//   2. Entitlements, saved natal data, billing link and waitlist entries for the
//      account's email are deleted.
//   3. Orders are KEPT for tax and accounting records but detached from the
//      account (user_id set to null). This is stated in the Privacy Policy.
//   4. The Supabase login is deleted, which also deletes the profile row.
// A hashed email and the time are logged in account_deletions for support.
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { getAdminClient, requireUser } from '@/lib/server/auth'
import { stripe } from '@/lib/stripe'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const auth = await requireUser(req)
  if (!auth.ok) return auth.response
  const body = await req.json().catch(() => ({}))
  if (body?.confirm !== 'DELETE') {
    return NextResponse.json({ error: 'Type DELETE to confirm.' }, { status: 400 })
  }
  const { id: userId, email } = auth.user
  const db = getAdminClient()
  const problems: string[] = []

  // 1. Stop future billing.
  let cancelled = 0
  try {
    const customers = new Set<string>()
    const { data: bc } = await db.from('billing_customers').select('stripe_customer_id').eq('user_id', userId)
    for (const r of bc ?? []) if (r.stripe_customer_id) customers.add(r.stripe_customer_id)
    const { data: os } = await db.from('orders').select('stripe_customer_id').eq('user_id', userId).not('stripe_customer_id', 'is', null)
    for (const r of os ?? []) if (r.stripe_customer_id) customers.add(r.stripe_customer_id)
    for (const customer of Array.from(customers)) {
      const subs = await stripe.subscriptions.list({ customer, status: 'all', limit: 100 })
      for (const s of subs.data) {
        if (['active', 'trialing', 'past_due', 'unpaid', 'incomplete'].includes(s.status)) {
          await stripe.subscriptions.cancel(s.id)
          cancelled++
        }
      }
    }
  } catch (err) {
    console.error('[me/delete] subscription cancel', err instanceof Error ? err.message : err)
    // Do not delete the login if billing could not be stopped: the customer could keep being charged.
    return NextResponse.json({ error: 'We could not cancel your membership automatically. Please contact support and we will delete your account.' }, { status: 502 })
  }

  // 2–3. Remove personal data; keep detached order records.
  const steps: [string, PromiseLike<{ error: { message: string } | null }>][] = [
    ['entitlements', db.from('entitlements').delete().eq('user_id', userId)],
    ['natal cache', db.from('astro_natal_cache').delete().eq('user_id', userId)],
    ['billing link', db.from('billing_customers').delete().eq('user_id', userId)],
    ['orders', db.from('orders').update({ user_id: null }).eq('user_id', userId)],
  ]
  if (email) steps.push(['waitlist', db.from('waitlist_signups').delete().eq('email', email)])
  if (email) steps.push(['messages', db.from('cc_messages').delete().eq('email', email)], ['leads', db.from('cc_leads').delete().eq('email', email)])
  for (const [name, p] of steps) {
    const { error } = await p
    if (error) problems.push(`${name}: ${error.message}`)
  }

  await db.from('account_deletions').insert({
    user_id: userId,
    email_sha256: email ? createHash('sha256').update(email).digest('hex') : null,
    subscriptions_cancelled: cancelled,
  }).then(({ error }) => { if (error) problems.push(`log: ${error.message}`) })

  // 4. Delete the login (the profile row cascades).
  const { error: delErr } = await db.auth.admin.deleteUser(userId)
  if (delErr) {
    console.error('[me/delete] auth delete', delErr.message, problems)
    return NextResponse.json({ error: 'Your data was removed but the login could not be deleted. Please contact support.' }, { status: 500 })
  }
  if (problems.length) console.warn('[me/delete] partial cleanup', problems)
  return NextResponse.json({ deleted: true, subscriptionsCancelled: cancelled })
}
