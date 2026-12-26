import test from 'node:test'
import assert from 'node:assert/strict'
import { energyOf, isDateString, isLit, mergeEntry, sanitizeEntry, stepOf, MAX_TEXT } from './day'
import { addDays, energyPattern, litCount, moonPhase, returningWords, starPosition, weekdayEnergy, yearWindow, type Days } from './year'
import { moveFor, openingFor, questionFor } from './moves'
import { excerpt, passageFor } from './passage'
import { generateFullReport } from '../scrollEngine'

const s = (response: string, completedAt: string, energyRating = 3) => ({ response, completedAt, energyRating })

test('merging two devices keeps every part and the newest version of each', () => {
  const phone = { arrive: { energy: 2, at: '2026-12-26T08:00:00.000Z' }, journal: { morning: s('phone', '2026-12-26T08:05:00.000Z') } }
  const laptop = { arrive: { energy: 4, at: '2026-12-26T09:00:00.000Z' }, journal: { morning: s('older', '2026-12-26T07:00:00.000Z'), evening: s('night', '2026-12-26T21:00:00.000Z') } }
  for (const m of [mergeEntry(phone, laptop), mergeEntry(laptop, phone)]) {
    assert.equal(m.arrive?.energy, 4)
    assert.equal(m.journal?.morning?.response, 'phone')
    assert.equal(m.journal?.evening?.response, 'night')
  }
})

test('checking in alone does not light a star; doing something does', () => {
  const at = '2026-12-26T08:00:00.000Z'
  assert.equal(isLit({ arrive: { energy: 5, at } }), false)
  assert.equal(isLit({ move: { status: 'skipped', text: 'x', at } }), false)
  assert.equal(isLit({ move: { status: 'done', text: 'x', at } }), true)
  assert.equal(isLit({ journal: { afternoon: s('', at) } }), true)
})

test('steps run arrive, move, reflect, done', () => {
  const at = '2026-12-26T08:00:00.000Z'
  assert.equal(stepOf(undefined), 'arrive')
  assert.equal(stepOf({ arrive: { energy: 3, at } }), 'move')
  assert.equal(stepOf({ arrive: { energy: 3, at }, move: { status: 'skipped', text: '', at } }), 'reflect')
  assert.equal(stepOf({ journal: { evening: s('x', at) } }), 'done')
})

test('sanitize drops junk, clamps ratings, caps text and future times', () => {
  const now = Date.parse('2026-12-26T12:00:00Z')
  const e = sanitizeEntry({ evil: 1, arrive: { energy: 99, at: '2099-01-01T00:00:00Z' }, move: { status: 'hacked' }, journal: { morning: { response: 'a'.repeat(MAX_TEXT + 5), completedAt: 'nonsense', energyRating: 'x' }, night: {} } }, now)
  assert.deepEqual(Object.keys(e).sort(), ['arrive', 'journal'])
  assert.deepEqual(e.arrive, { energy: 5, at: '2026-12-26T12:00:00.000Z' })
  assert.equal(e.journal?.morning?.response.length, MAX_TEXT)
  assert.equal(e.journal?.morning?.energyRating, 3)
  assert.deepEqual(sanitizeEntry(null), {})
  assert.equal(isDateString('2026-02-30'), false)
  assert.equal(isDateString('2028-02-29'), true)
})

test('membership year rolls over on the anniversary, including Feb 29', () => {
  assert.deepEqual(yearWindow('2026-11-09', '2026-12-26'), { start: '2026-11-09', length: 365, index: 0 })
  assert.equal(yearWindow('2026-11-09', '2027-11-08').index, 0)
  assert.equal(yearWindow('2026-11-09', '2027-11-09').index, 1)
  assert.equal(yearWindow('2028-02-29', '2029-03-01').start, '2029-03-01')
})

test('all stars of a year have separate places', () => {
  const seen = new Set<string>()
  for (let i = 0; i < 366; i++) {
    const { ring, angle } = starPosition(i)
    assert.ok(ring >= 0 && ring < 12)
    seen.add(ring + ':' + (((angle * 32) / (Math.PI * 2)) % 32).toFixed(2))
  }
  assert.equal(seen.size, 366)
})

test('patterns wait for enough check-ins', () => {
  const days: Days = {}
  for (let i = 0; i < 14; i++) {
    const d = addDays('2026-12-07', i) // a Monday
    const wd = new Date(d + 'T00:00:00Z').getUTCDay()
    days[d] = { arrive: { energy: wd === 1 ? 1 : wd === 6 ? 5 : 3, at: d + 'T08:00:00.000Z' }, journal: { evening: s(i < 3 ? 'The garden again, and today' : 'Fine', d + 'T20:00:00.000Z') } }
  }
  assert.deepEqual(energyPattern(weekdayEnergy(days)), { high: 6, low: 1 })
  const { ['2026-12-07']: _gone, ...less } = days
  assert.equal(energyPattern(weekdayEnergy(less)), null)
  assert.deepEqual(returningWords(days), [{ word: 'fine', days: 11 }, { word: 'garden', days: 3 }])
  assert.equal(litCount(days, '2026-12-08', '2026-12-10'), 3)
  assert.equal(energyOf({ journal: { morning: s('', 'x', 2), evening: s('', 'x', 4) } }), 3)
})

test('moves and words do not repeat within four weeks', () => {
  for (let w = 0; w < 7; w++) for (const energy of [1, 3, 5]) {
    const dates = [0, 7, 14, 21].map(n => addDays('2027-01-01', w + n))
    assert.equal(new Set(dates.map(d => moveFor(d, energy))).size, 4)
    assert.equal(new Set(dates.map(questionFor)).size, 4)
    assert.equal(new Set(dates.map(openingFor)).size, 4)
  }
  assert.notEqual(moveFor('2026-12-26', 3), moveFor('2026-12-26', 3, 1))
})

test('the moon was full on Dec 24, 2026 and new on Jan 7, 2027', () => {
  assert.ok(moonPhase(new Date('2026-12-24T01:28:00Z')).fraction > 0.97)
  assert.ok(moonPhase(new Date('2027-01-07T20:24:00Z')).fraction < 0.03)
  assert.equal(moonPhase(new Date('2026-12-27T00:00:00Z')).waxing, false)
})

test('reading passages follow "That’s me" and leave out "Not quite"', () => {
  const report = generateFullReport({ id: 'x', firstName: 'Avery', birthDate: '1990-06-15', lifePathNumber: 4, chineseZodiac: 'Horse', chineseElement: 'Metal', currentFocus: 'Purpose', currentIntention: '' } as never)
  for (let i = 0; i < 20; i++) {
    assert.equal(passageFor(report, { moneyPattern: 'y' }, i)?.title, 'Money')
    assert.notEqual(passageFor(report, { shadowPattern: 'n' }, i)?.title, 'Your shadow')
  }
  assert.equal(excerpt('One. Two! Three?', 9), 'One. Two!')
})
