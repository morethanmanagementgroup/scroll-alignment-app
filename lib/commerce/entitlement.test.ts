import { test } from 'node:test'
import assert from 'node:assert/strict'
import { entitlementOf, meets } from '../server/auth'

const row = (entitlement: string, status = 'active') => ({ entitlement, status })

test('reading and membership are separate', () => {
  const reading = entitlementOf({ isPaid: true, plan: 'reading' }, 'a@example.com')
  assert.equal(meets(reading, 'reading'), true)
  assert.equal(meets(reading, 'membership'), false)
  const member = entitlementOf({ isPaid: true, plan: 'annual' }, 'a@example.com')
  assert.equal(meets(member, 'membership'), true)
  assert.equal(meets(member, 'reading'), false)
})

test('owning both through entitlement rows', () => {
  const e = entitlementOf({ isPaid: true, plan: 'annual' }, 'a@example.com', [row('scroll_reading')])
  assert.equal(e.hasReading && e.hasMembership, true)
  assert.equal(e.plan, 'annual')
})

test('ended entitlements and free profiles grant nothing', () => {
  const e = entitlementOf({ isPaid: false, plan: 'free' }, 'a@example.com', [row('scroll_membership', 'expired')])
  assert.equal(e.isPaid, false)
  assert.equal(meets(e, 'any'), false)
})

test('a browser-edited profile without isPaid does not unlock', () => {
  const e = entitlementOf({ plan: 'annual' }, 'a@example.com')
  assert.equal(e.hasMembership, false)
})
