// Everyone who signed up or bought, and giving or taking back free access.
import { getAdminClient, getEntitlementRows, getProfile } from '@/lib/server/auth'
import { syncLegacyProfile } from '@/lib/commerce/fulfillment'
import { audit, isTestMode, loadEverything, must, oneOf, ownerRoute, Problem, readBody, uuid } from '@/lib/center/server'

export const dynamic = 'force-dynamic'

export const GET = ownerRoute(async () => ({ people: (await loadEverything()).people, test: isTestMode() }))

const ACCESS = { scroll_reading: 'reading', scroll_membership: 'membership' } as const

export const POST = ownerRoute(async req => {
  const b = await readBody(req)
  const id = uuid(b.id)
  const what = oneOf(b.access, ACCESS)
  if (!what) throw new Problem('Choose what to give.')
  const db = getAdminClient()
  const profile = await getProfile(id)
  if (!profile) throw new Problem('That person no longer has an account.', 404)

  if (b.action === 'give') {
    const rows = await getEntitlementRows(id)
    const live = (e: string) => rows.some(r => r.entitlement === e && (r.status === 'active' || r.status === 'past_due'))
    // Someone who paid before orders were recorded only has a flag on their profile.
    // Write it down first, so changing free access can never remove what they bought.
    const bought = profile.isPaid === true ? (profile.plan === 'annual' ? 'scroll_membership' : profile.plan === 'reading' ? 'scroll_reading' : null) : null
    if (live(what) || bought === what) throw new Problem('They already have that.')
    const email = typeof profile.email === 'string' ? profile.email.toLowerCase() : null
    const add: Record<string, unknown>[] = [{ user_id: id, email, entitlement: what, status: 'active', source: 'comp' }]
    if (bought && !rows.some(r => r.entitlement === bought)) add.push({ user_id: id, email, entitlement: bought, status: 'active', source: 'legacy' })
    must(await db.from('entitlements').insert(add).select('id'))
  } else if (b.action === 'remove') {
    // Only access given for free can be taken back here. Anything paid for goes through Stripe.
    const gone = must(await db.from('entitlements').update({ status: 'revoked', revoked_reason: 'removed_by_owner', updated_at: new Date().toISOString() })
      .eq('user_id', id).eq('entitlement', what).eq('source', 'comp').eq('status', 'active').select('id'))
    if (!gone.length) throw new Problem('They have no free access to remove.')
  } else throw new Problem('Unknown action')

  await syncLegacyProfile(id)
  await audit(b.action === 'give' ? 'access.given' : 'access.removed', { user_id: id, access: ACCESS[what] })
  return { ok: true }
})
