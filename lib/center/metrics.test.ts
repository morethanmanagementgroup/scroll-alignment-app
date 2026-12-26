import test from 'node:test'
import assert from 'node:assert/strict'
import { addDays, buildPeople, byTag, codeProblem, growth, moneySummary, nyDate, paidWith, slug, toPayments } from './metrics'
import type { EntitlementRow, OrderRow, ProfileRow } from './types'

const profile = (id: string, o: Partial<ProfileRow> = {}): ProfileRow => ({
  id, email: `${id}@example.com`, updated_at: '2026-12-25T12:00:00Z', first_name: id, profile_email: null, joined: '2026-12-25T15:00:00Z',
  is_paid: 'false', plan: 'free', stripe_session: null, daily_email: null, referral_count: null, utm_source: null, utm_campaign: null, utm_content: null, ...o,
})
const order = (id: string, o: Partial<OrderRow> = {}): OrderRow => ({
  id, created_at: '2026-12-25T16:00:00Z', user_id: null, email: null, status: 'paid', amount_subtotal: 3300, amount_discount: 0, amount_tax: 0,
  amount_shipping: 0, amount_total: 3300, amount_refunded: 0, utm_source: null, utm_campaign: null, utm_content: null, payment_method: 'card',
  payment_wallet: null, card_brand: 'visa', card_last4: '4242', promo_code: null,
  order_items: [{ sku: 'SA-READING', name: 'Reading', quantity: 1, amount_total: 3300 }], ...o,
})
const ent = (user_id: string, o: Partial<EntitlementRow> = {}): EntitlementRow => ({ user_id, email: null, entitlement: 'scroll_reading', status: 'active', source: null, ...o })
const OWNER = 'owner@example.com'

test('each kind of person gets the right status', () => {
  const people = buildPeople(
    [profile('paid'), profile('free'), profile('comp'), profile('late'), profile('gone'), profile('old', { is_paid: 'true', plan: 'annual', stripe_session: 'cs_1' }), profile('own', { email: OWNER })],
    [order('1', { user_id: 'paid' }), order('2', { user_id: 'late' }), order('3', { user_id: 'gone', status: 'refunded', amount_refunded: 3300 })],
    [ent('paid'), ent('comp', { source: 'comp' }), ent('late', { status: 'past_due', entitlement: 'scroll_membership' }), ent('gone', { status: 'revoked' })],
    OWNER)
  const s = Object.fromEntries(people.map(p => [p.name, p.status]))
  assert.deepEqual(s, { paid: 'Paid', free: 'Free', comp: 'Free access', late: 'Payment failed', gone: 'Ended', old: 'Paid' })
  assert.deepEqual(people.find(p => p.name === 'comp')!.comped, ['scroll_reading'])
})

test('orders match by email, and guests are listed without an account', () => {
  const people = buildPeople([profile('ann')], [order('1', { email: 'Ann@Example.com' }), order('2', { email: 'guest@example.com' })], [], OWNER)
  assert.equal(people.length, 2)
  assert.equal(people.find(p => p.name === 'ann')!.spent, 3300)
  assert.equal(people.find(p => p.email === 'guest@example.com')!.id, null)
  assert.equal(toPayments([order('1', { email: 'Ann@Example.com' })], people)[0].name, 'ann')
})

test('how someone paid reads plainly', () => {
  assert.equal(paidWith(order('1')), 'Card, Visa 4242')
  assert.equal(paidWith(order('1', { payment_wallet: 'apple_pay' })), 'Apple Pay, Visa 4242')
  assert.equal(paidWith(order('1', { payment_method: null })), 'Not recorded')
  assert.equal(paidWith(order('1', { amount_total: 0, payment_method: null })), 'Nothing to pay')
})

test('money lines add up to what was kept', () => {
  const m = moneySummary([
    order('1'), order('2', { amount_discount: 330, amount_total: 2970 }), order('3', { amount_refunded: 3300, status: 'refunded' }),
    order('4', { amount_subtotal: 5555, amount_shipping: 600, amount_tax: 300, amount_total: 6455, order_items: [{ sku: 'P', name: 'Journal', quantity: 1, amount_total: 5555 }] }),
    order('old', { created_at: '2026-01-01T00:00:00Z' }),
  ], Date.parse('2026-12-01'))
  assert.equal(m.kept, 3300 + 2970 + 0 + 6455)
  assert.equal(m.products.reduce((n, p) => n + p.amount, 0) + m.adjustment + m.tax + m.shipping - m.discount - m.refunded, m.kept)
  assert.equal(m.payments, 4)
})

test('sign-ups are counted by New York day', () => {
  const now = Date.parse('2026-12-26T12:00:00Z')
  // 03:00 UTC on the 26th is still the 25th in New York.
  const g = growth(buildPeople([profile('a', { joined: '2026-12-26T03:00:00Z', utm_source: 'ig' }), profile('b', { joined: '2026-10-01T00:00:00Z' })], [], [], OWNER), now, 30)
  assert.equal(g.yesterday, 1)
  assert.equal(g.signups, 1)
  assert.equal(g.accounts, 2)
  assert.equal(g.perDay.length, 14)
  assert.deepEqual(g.sources, [{ source: 'Instagram', signups: 1, paid: 0 }])
  assert.equal(nyDate('2027-01-01T04:59:00Z'), '2026-12-31')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
})

test('tags count one buyer once and keep money after refunds', () => {
  const r = byTag([profile('a', { utm_campaign: 'Launch' })], [order('1', { user_id: 'a', utm_campaign: 'launch' }), order('2', { user_id: 'a', utm_campaign: 'launch', amount_refunded: 3300 }), order('3', { utm_campaign: 'launch', amount_total: 0 })], 'utm_campaign')
  assert.deepEqual(r, { launch: { signups: 1, paid: 1, kept: 3300 } })
})

test('codes are checked before Stripe sees them', () => {
  const c = { code: 'FOUNDING33', kind: 'percent' as const, amount: 33, maxUses: 10 }
  assert.equal(codeProblem(c, [3300]), null)
  assert.match(codeProblem({ ...c, code: 'NO SPACES' }, [3300])!, /letters/)
  assert.match(codeProblem({ ...c, code: 'SCRAB12CD' }, [3300])!, /referral/)
  assert.match(codeProblem({ ...c, amount: 99 }, [3300])!, /0\.33/)
  assert.match(codeProblem({ ...c, amount: 101 }, [3300])!, /percent/)
  assert.equal(codeProblem({ ...c, kind: 'amount', amount: 3300 }, [3300]), null)
  assert.equal(codeProblem({ ...c, kind: 'free', amount: 0 }, [333]), null)
  assert.match(codeProblem({ ...c, maxUses: 0 }, [])!, /how many/)
  assert.equal(slug('Your birth code is a pattern!'), 'your-birth-code-is-a-pattern')
})
