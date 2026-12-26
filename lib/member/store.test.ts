import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'

const mem = new Map<string, string>()
let full = false
const fake = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { if (full) throw new Error('QuotaExceededError'); mem.set(k, v) },
  removeItem: (k: string) => { mem.delete(k) },
}
Object.assign(globalThis, { window: globalThis, localStorage: fake })
// Loaded after the fake browser exists.
/* eslint-disable @typescript-eslint/no-require-imports */
const store = require('./store') as typeof import('./store')
const { prepareMember } = require('./prepare') as typeof import('./prepare')
const { storage } = require('../storage') as typeof import('../storage')

beforeEach(() => { mem.clear(); full = false })
const page = (response: string, completedAt = '2026-12-20T09:00:00.000Z') => ({ response, energyRating: 4, completedAt })
const user = (id: string, email: string) => ({ id, email, firstName: 'A', birthDate: '1990-06-15' }) as never

test('a journal page is stored, marked unsent, and cleared only if unchanged since sending', () => {
  store.setMemberId('u1')
  storage.saveDailyJournal({ date: '2026-12-20', morning: page('one') })
  const sent = store.loadUnsent()
  storage.saveDailyJournal({ date: '2026-12-20', evening: page('two') })
  store.markSent(sent)
  assert.equal(store.hasUnsent(), true)
  store.markSent(store.loadUnsent())
  assert.equal(store.hasUnsent(), false)
  assert.equal(storage.getDailyJournal('2026-12-20')?.morning?.response, 'one')
  assert.equal(storage.getDailyJournal('2026-12-20')?.evening?.response, 'two')
})

test('old browser-only journals, rituals and first-format entries are carried over once', () => {
  mem.set('sa_daily_journal', JSON.stringify({ '2026-12-01': { date: '2026-12-01', morning: page('old morning') } }))
  mem.set('sa_routines', JSON.stringify({ '2026-12-02': { userId: 'x', date: '2026-12-02', morning: [], evening: [], morningCompleted: true, eveningCompleted: false } }))
  const legacy = [
    { id: '1', date: '2026-06-01', learned: 'patience', energyLevel: 8, createdAt: '2026-06-01T20:00:00.000Z' },
    { id: '2', date: '2026-06-01', freeWrite: 'and rest', energyLevel: 8, createdAt: '2026-06-01T21:00:00.000Z' },
  ] as never
  store.importOld('u1', legacy)
  const days = store.loadDays('u1')
  assert.deepEqual(Object.keys(days).sort(), ['2026-06-01', '2026-12-01', '2026-12-02'])
  assert.equal(days['2026-06-01'].journal?.evening?.response, 'What I learned: patience\n\nand rest')
  assert.equal(mem.has('sa_daily_journal'), false)
  store.markSent(store.loadUnsent('u1'), 'u1')
  store.importOld('u1', legacy)
  assert.deepEqual(store.loadUnsent('u1'), {})
})

test('when the browser is full, old entries stay where they were', () => {
  mem.set('sa_daily_journal', JSON.stringify({ '2026-12-01': { date: '2026-12-01', morning: page('keep me') } }))
  full = true
  store.importOld('u1', [])
  assert.equal(mem.has('sa_daily_journal'), true)
})

test('a second person on the same browser never sees or receives the first one’s days', () => {
  storage.saveUser(user('u1', 'a@x.com'))
  mem.set('sa_daily_journal', JSON.stringify({ '2026-12-01': { date: '2026-12-01', morning: page('private') } }))
  assert.equal(prepareMember('u2', 'b@x.com'), false)
  assert.deepEqual(store.loadDays(), {})
  assert.equal(store.hasUnsent(), false)
  assert.equal(storage.getUser(), null)
  assert.equal(store.loadDays('u1')['2026-12-01'].journal?.morning?.response, 'private')
})

test('a ritual list counts as complete only when every step is ticked', () => {
  store.setMemberId('u1')
  const i = (completed: boolean) => ({ id: 'a' + completed, label: 'x', completed, order: 0 })
  store.saveRoutine({ userId: 'u1', date: '2026-12-20', morning: [i(true)], evening: [], morningCompleted: false, eveningCompleted: true })
  const r = storage.getRoutine('2026-12-20')
  assert.equal(r?.morningCompleted, true)
  assert.equal(r?.eveningCompleted, false)
})
