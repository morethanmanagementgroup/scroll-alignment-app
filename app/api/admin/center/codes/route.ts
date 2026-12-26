// Discount and free-access codes. Stripe holds the code and enforces the limits.
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { getAdminClient } from '@/lib/server/auth'
import { codeProblem } from '@/lib/center/metrics'
import { SCOPED_CODES } from '@/lib/center/flags'
import { nyLocalToISO } from '@/lib/time/ny'
import { assertCodesAllowed, scopeProducts, stripeProductFor } from '@/lib/center/stripe'
import { audit, dateOnly, isTestMode, must, oneOf, ownerRoute, Problem, readBody, text, uuid, whole } from '@/lib/center/server'
import { SCOPES } from '@/lib/center/types'

export const dynamic = 'force-dynamic'

export const GET = ownerRoute(async () => {
  const rows = must(await getAdminClient().from('cc_codes').select('*').eq('is_test', isTestMode()).order('created_at', { ascending: false }).limit(500))
  // Stripe knows how often each code was used.
  let live: Map<string, Stripe.PromotionCode> | null = null
  if (rows.length) {
    try {
      live = new Map()
      for await (const p of stripe.promotionCodes.list({ limit: 100 })) { live.set(p.id, p); if (live.size >= 1000) break }
    } catch (e) {
      console.error('[center] codes list', e instanceof Error ? e.message : e)
      live = null
    }
  }
  return {
    scoped: SCOPED_CODES,
    test: isTestMode(),
    codes: rows.map(r => {
      const p = live?.get(r.stripe_promo_id)
      return { id: r.id, code: r.code, kind: r.kind, amount: r.amount, scope: r.scope, max: r.max_uses, madeFor: r.made_for, expires: r.expires_at, active: p ? p.active : r.active, used: p ? p.times_redeemed : null }
    }),
  }
})

export const POST = ownerRoute(async req => {
  const b = await readBody(req)
  assertCodesAllowed()
  const db = getAdminClient()

  if (b.action === 'stop') {
    const row = must(await db.from('cc_codes').select('id, code, stripe_promo_id').eq('id', uuid(b.id)).eq('is_test', isTestMode()).limit(1))[0]
    if (!row) throw new Problem('Not found', 404)
    await stripe.promotionCodes.update(row.stripe_promo_id, { active: false })
    must(await db.from('cc_codes').update({ active: false }).eq('id', row.id).select('id'))
    await audit('code.stopped', { code: row.code })
    return { ok: true }
  }

  const code = (text(b.code, 40) ?? '').toUpperCase().replace(/\s+/g, '')
  const kind = oneOf(b.kind, ['free', 'percent', 'amount'] as const)
  const scope = oneOf(b.scope, SCOPES)
  if (!kind || !scope) throw new Problem('Choose what the code gives.')
  if (scope !== 'everything' && !SCOPED_CODES) throw new Problem('Codes for one product switch on with the next checkout update. Choose Everything for now.')
  const maxUses = whole(b.maxUses) ?? 0
  const amount = kind === 'free' ? 100 : kind === 'percent' ? Number(b.amount) : Math.round(Number(b.amount) * 100)
  const products = await scopeProducts(scope)
  const problem = codeProblem({ code, kind, amount, maxUses }, products.map(p => p.priceCents))
  if (problem) throw new Problem(problem)

  let expires: string | null = null
  if (text(b.expires, 20)) {
    const d = dateOnly(b.expires)
    expires = d ? nyLocalToISO(`${d}T23:59`) : null
    if (!expires || Date.parse(expires) <= Date.now()) throw new Problem('Choose an end date in the future.')
  }

  const appliesTo = scope === 'everything' ? null : await Promise.all(products.map(stripeProductFor))
  const coupon = await stripe.coupons.create({
    name: code.slice(0, 40),
    // A free or discounted membership covers the first year only.
    duration: 'once',
    ...(kind === 'amount' ? { amount_off: amount, currency: 'usd' } : { percent_off: amount }),
    ...(appliesTo ? { applies_to: { products: appliesTo } } : {}),
    metadata: { made_in: 'command_center', scope },
  })
  let promo: Stripe.PromotionCode
  try {
    promo = await stripe.promotionCodes.create({
      coupon: coupon.id, code, max_redemptions: maxUses,
      ...(expires ? { expires_at: Math.floor(Date.parse(expires) / 1000) } : {}),
      metadata: { made_in: 'command_center' },
    })
  } catch (e) {
    await stripe.coupons.del(coupon.id).catch(() => {})
    const msg = e instanceof Error ? e.message : ''
    if (/already exists/i.test(msg)) throw new Problem(`${code} already exists in Stripe. Try another name.`)
    throw e
  }
  const saved = await db.from('cc_codes').insert({ code, stripe_promo_id: promo.id, kind, amount: kind === 'free' ? null : amount, scope, max_uses: maxUses, made_for: text(b.madeFor, 120), expires_at: expires, is_test: isTestMode() })
  if (saved.error) {
    // Never leave a working code that the owner can't see.
    await stripe.promotionCodes.update(promo.id, { active: false }).catch(() => {})
    if (/duplicate/i.test(saved.error.message)) throw new Problem(`${code} was used before. Try another name.`)
    throw new Error(saved.error.message)
  }
  await audit('code.made', { code, kind, amount, scope, maxUses })
  return { ok: true, code }
})
