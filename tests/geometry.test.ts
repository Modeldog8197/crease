import test from 'node:test'
import assert from 'node:assert/strict'
import { bounce, shotPoint, stumpPoint, center, zoneCell } from '../src/geometry.ts'
import type { Ball } from '../src/model.ts'
test('off side to left, straight down the ground, clamp beyond rope', () => {
  const left = shotPoint({ angle: 270, distance: 1, direction: 'cover' } as Ball)!
  assert.ok(left.x < center.x)
  assert.ok(shotPoint({ angle: 180, distance: 1, direction: 'mid on' } as Ball)!.y > center.y)
  assert.equal(shotPoint({ angle: null } as Ball), null)
})
test('no measured point from a category, full toss, or missing value', () => {
  const b = { line: 'on the stumps', length: 'full', bx: null, by: null, sz: null, sy: null } as Ball
  assert.deepEqual(zoneCell(b), { col: 2, row: 1 })
  assert.equal(bounce(b), null)
  assert.equal(stumpPoint(b), null)
  assert.equal(bounce({ ...b, bx: -0.1, by: 0 }), null)
})
test('left-arm side normalization depends on striker hand', () => {
  const pt = (hand: string) => bounce({ bx: 4, by: 0.4, bat: { hand } } as Ball)!
  assert.ok(pt('left').x < 229 && pt('right').x > 229)
})
