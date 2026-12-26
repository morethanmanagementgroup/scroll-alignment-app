import test from 'node:test'
import assert from 'node:assert/strict'
import { pairOf } from './pair'
import { allPositions, gastHours } from '../astro/positions'
import { closestFor, scoreCities, WISHES } from '../astro/wishes'
import { lineLongitudeAt, norm180 } from '../astro/geometry'

test('two life paths make a third, keeping master numbers', () => {
  const p = pairOf(4, '1988-03-02', '2026-12-26')! // 3 + 2 + 8 = 13 -> 4
  assert.deepEqual([p.theirs, p.together], [4, 8])
  assert.equal(pairOf(7, '1988-03-02', '2026-12-26')!.together, 11)
  assert.equal(pairOf(4, '2030-01-01', '2026-12-26'), null)
  assert.equal(pairOf(4, '1988-02-30', '2026-12-26'), null)
})

test('every possible pair has words', () => {
  for (const mine of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]) {
    for (let i = 0; i < 400; i++) {
      const d = new Date(Date.UTC(1975, 0, 1 + i * 37)).toISOString().slice(0, 10)
      const p = pairOf(mine, d, '2026-12-26')!
      assert.ok(p.title && p.line, `${mine} + ${p.theirs} = ${p.together}`)
    }
  }
})

test('wish cities are ranked by real distance to that kind of line', () => {
  const at = new Date('1990-06-15T19:30:00Z')
  const pos = allPositions(at), gast = gastHours(at)
  const t = performance.now()
  const scored = scoreCities(pos, gast)
  assert.ok(performance.now() - t < 3000)
  for (const { angle } of WISHES) {
    const top = closestFor(scored, angle)
    assert.equal(top.length, 5)
    top.forEach((x, i) => { assert.equal(x.lines[angle].angle, angle); if (i) assert.ok(x.lines[angle].km >= top[i - 1].lines[angle].km) })
  }
  // An independent check: meridian lines are due east or west, so distance follows longitude.
  const best = closestFor(scored, 'MC')[0]
  const lon = lineLongitudeAt('MC', pos.find(p => p.body === best.lines.MC.body)!, gast, best.place.lat)!
  const rough = Math.abs(norm180(lon - best.place.lon)) * 111.32 * Math.cos((best.place.lat * Math.PI) / 180)
  assert.ok(Math.abs(rough - best.lines.MC.km) < 30, `${rough} vs ${best.lines.MC.km}`)
})
