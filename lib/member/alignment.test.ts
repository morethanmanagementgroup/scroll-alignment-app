import test from 'node:test'
import assert from 'node:assert/strict'
import { closing, LENGTH, partOf, PRACTICES, progress, startIfJoined, startOf } from './alignment'
import { isLit, mergeEntry, sanitizeEntry, type DayEntry } from './day'
import { addDays, type Days } from './year'

const at = '2026-12-28T09:00:00.000Z'

test('33 different practices, eleven in each part', () => {
  assert.equal(PRACTICES.length, LENGTH)
  assert.equal(new Set(PRACTICES.map(p => p.title)).size, LENGTH)
  assert.deepEqual([1, 11, 12, 22, 23, 33].map(partOf), [0, 0, 1, 1, 2, 2])
})

test('joining early waits for January 1; joining later starts that day and runs 33 days', () => {
  assert.equal(startIfJoined('2026-12-28'), '2027-01-01')
  assert.equal(startIfJoined('2027-01-10'), '2027-01-10')
  const days: Days = { '2026-12-28': { begin: { start: '2027-01-01', at } } }
  assert.equal(progress(days, '2026-12-31')?.state, 'before')
  assert.equal(progress(days, '2027-01-01')?.day, 1)
  assert.equal(progress(days, '2027-02-02')?.day, 33)
  assert.equal(progress(days, '2027-02-02')?.state, 'during')
  assert.equal(progress(days, '2027-02-03')?.state, 'after')
  assert.equal(progress(days, '2027-01-05')?.end, '2027-02-02')
})

test('stopping and starting again follows the latest choice', () => {
  const days: Days = { '2026-12-28': { begin: { start: '2027-01-01', at } }, '2027-01-04': { begin: { start: null, at: '2027-01-04T09:00:00.000Z' } } }
  assert.equal(startOf(days), null)
  days['2027-01-09'] = { begin: { start: '2027-01-09', at: '2027-01-09T09:00:00.000Z' } }
  assert.equal(startOf(days), '2027-01-09')
})

test('a kept practice lights the day, joining does not, and both survive saving and merging', () => {
  const now = Date.parse('2027-02-01T00:00:00Z')
  const e = sanitizeEntry({ begin: { start: '2027-01-01', at }, practice: { done: true, at } }, now)
  assert.equal(isLit(e), true)
  assert.equal(isLit({ begin: e.begin }), false)
  assert.equal(sanitizeEntry({ begin: { start: 'soon', at } }, now).begin, undefined)
  const undone = mergeEntry(e, { practice: { done: false, at: '2026-12-28T10:00:00.000Z' } })
  assert.equal(undone.practice?.done, false)
  assert.equal(undone.begin?.start, '2027-01-01')
})

test('the closing reading only says what the days support', () => {
  const start = '2027-01-01'
  assert.deepEqual(closing({}, start), { kept: 0, strongest: null, energy: null, words: [], opening: null, ending: null })
  const days: Days = {}
  for (let n = 1; n <= 33; n++) {
    const d = addDays(start, n - 1)
    const e: DayEntry = { arrive: { energy: n <= 11 ? 2 : 4, at: d + 'T08:00:00.000Z' }, practice: { done: n > 22 || n < 5, at: d + 'T08:00:00.000Z' } }
    if (n === 1 || n === 33) e.journal = { evening: { response: n === 1 ? 'heavy' : 'lighter', energyRating: 3, completedAt: d + 'T20:00:00.000Z' } }
    days[d] = e
  }
  const c = closing(days, start)
  assert.equal(c.kept, 15)
  assert.equal(c.strongest, 2)
  assert.deepEqual(c.energy, { first: 2, last: 4 })
  assert.deepEqual([c.opening, c.ending], ['heavy', 'lighter'])
})
