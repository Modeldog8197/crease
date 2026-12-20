import test from 'node:test'
import assert from 'node:assert/strict'
import { zoneGroups, zoneSurface, zoneX, zoneEdges, outcomeGroups } from '../src/geometry.ts'
import { type Ball, type Player, preferredRole } from '../src/model.ts'

test('line and length heat accounts only for recorded bounce categories', () => {
  const a = { line: 'outside offstump', length: 'good length' } as Ball
  const b = { ...a, length: 'full toss' }
  const cells = zoneGroups([a, a, b, { ...a, line: '' }, { ...a, length: '' }])
  assert.equal(cells.flat(2).length, 2)
  assert.equal(cells[2][1].length, 2)
  const heat = zoneSurface(cells)
  const y = Math.round((zoneEdges[2] + zoneEdges[3]) / 2)
  assert.ok(heat[500 * y + Math.round(zoneX(1.5, y))] > 1.99)
  assert.equal(heat[500 * y + 50], 0)
  assert.ok(heat[500 * y + Math.round(zoneX(4.5, y))] < 0.01)
  assert.ok(zoneSurface(zoneGroups([b])).every((v) => v === 0))
})
test('a heatmap with no pitch data counts every delivery once, ordered by phase', () => {
  const b = { phase: 'Powerplay', runs: 0, faced: 1, legal: 1, extras: 0 } as Ball
  const { phases, rows } = outcomeGroups(
    [
      { ...b, phase: 'Death', kind: 'caught' },
      b,
      { ...b, runs: 6, boundary: 1 },
      { ...b, phase: 'Middle', extras: 1, legal: 0 },
    ],
    'bowl',
  )
  assert.deepEqual(phases, ['Powerplay', 'Middle', 'Death'])
  assert.equal(rows.flat(2).length, 4)
  for (const [r, c] of [
    [0, 0],
    [0, 5],
    [1, 7],
    [2, 6],
  ])
    assert.equal(rows[r][c].length, 1)
})
test('choose the role with pitch coverage for initial player searches', () => {
  const p = { bat: 10, bowl: 6, role: 'allrounder', bat_map: 0, bowl_map: 1 } as Player
  assert.equal(preferredRole(p), 'bowl')
  assert.equal(preferredRole({ ...p, bat_map: 1 }), 'bat')
})
