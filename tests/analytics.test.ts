import { stats, insights, overs } from '../src/analytics.ts'
import { credited, inMode, type Ball } from '../src/model.ts'
import { strict as assert } from 'node:assert'
import test from 'node:test'
const b = {
  runs: 0,
  conceded: 0,
  batter: 'x',
  faced: 1,
  legal: 1,
  extras: 0,
  kind: '',
  m: { format: 'T20' },
  bat: { hand: 'right-hand bat', name: 'Sample', short: 'Sample' },
  bowl: { style: '', name: 'Example', short: 'Example' },
  arm: 'Right-arm',
  family: 'Pace',
} as Ball
test('wides, no-balls, byes, and run outs', () => {
  const data = [
    b,
    { ...b, conceded: 1, extras: 1, legal: 0, faced: 0 },
    { ...b, runs: 4, extras: 1, conceded: 5, legal: 0, boundary: 1 },
    { ...b, extras: 2 },
    { ...b, kind: 'run out', out_id: 'y' },
  ]
  const bat = stats(data, 'bat', 'x'),
    bowl = stats(data, 'bowl')
  assert.equal(bat.balls, 4)
  assert.equal(bat.avg, null)
  assert.equal(bat.rate, 100)
  assert.equal(bat.dot, 75)
  assert.equal(bowl.balls, 3)
  assert.equal(bowl.runs, 6)
  assert.equal(bowl.econ, 12)
  assert.equal(bowl.dots, 2)
  assert.equal(data.filter((b) => inMode(b, 'Dot balls', 'bowl')).length, 2)
  assert.equal(bowl.outs, 0)
  assert.equal(overs(11), '1.5')
  assert.equal(stats(data, 'bat', 'y').outs, 1)
  assert.equal(credited({ ...b, kind: 'stumped' }), true)
})
test('isolated match does not produce weakness claims', () => {
  assert.equal(
    insights(Array(80).fill({ ...b, line: 'on the stumps', length: 'full' }), 'bat').some((i) => i.weak),
    false,
  )
})
test('line and length repetition counts distinct pairs, limited to known tags', () => {
  const balls = Array.from({ length: 32 }, (_, i) => ({
    ...b,
    match: i % 4,
    length: 'full',
    line: i < 16 ? 'on the stumps' : 'outside offstump',
  }))
  const observation = insights(balls, 'bowl').find((x) => x.title.includes('consistency'))
  assert.match(observation!.text, /48.4%/)
})
