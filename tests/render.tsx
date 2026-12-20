import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { makeBalls, type Catalog, type Ball, preferredRole, matchingPlayers } from '../src/model'

// Render real components with the same fixture data as the integration tests.
Object.assign(globalThis, { location: new URL('https://example.org/') })
const { Home, FindPlayer } = await import('../src/Home')
const { BoundaryWheel } = await import('../src/BoundaryWheel')
const { MapCard } = await import('../src/Maps')
const read = (expr: string) =>
  JSON.parse(
    execFileSync(
      'python3',
      ['-c', 'from backend.api import index_data,events; import sys; sys.stdout.buffer.write(' + expr + ')'],
      { maxBuffer: 16000000 },
    ).toString(),
  )
const catalog: Catalog = read('index_data()')
const home = renderToStaticMarkup(
  <>
    <FindPlayer catalog={catalog} choose={() => {}} />
    <Home catalog={catalog} open={() => {}} />
  </>,
)
for (const label of [
  'Find a player',
  '2,222',
  'Virat Kohli',
  'Where Kohli',
  'Season scorebook',
  'Most wickets',
  'Match results',
  'Pitch heatmap',
  'Wagon wheel',
  'Beehive',
  'Head to head',
  'Match review',
  'Player comparison',
])
  assert.ok(home.includes(label), label)
assert.equal(matchingPlayers(catalog, 'Virat Kohli')[0].id, 'ba607b88')
const playerList = Object.values(catalog.players)
const hasMap = playerList.filter((p) => p[preferredRole(p) === 'bat' ? 'bat_map' : 'bowl_map'])
assert.equal(hasMap.length, 2212)
const fallback = playerList.find((p) => !p.bat_map && !p.bowl_map)!
for (const [id, label] of [
  ['ba607b88', 'Pitch map'],
  ['462411b3', 'Pitch map'],
  ['5d2eda89', 'Zone heatmap'],
  ['9b6e1b3f', 'Zone heatmap'],
  [fallback.id, 'Outcomes by phase'],
]) {
  const role = preferredRole(catalog.players[id])
  const balls = makeBalls(read("events('" + role + "','" + id + "')"), catalog).filter(
    (b: Ball) => role === 'bowl' || b.batter === id,
  )
  if (id === 'ba607b88') {
    const season = balls.filter((b) => b.m.league === 'IPL' && b.m.season === '2026')
    const wheel = renderToStaticMarkup(<BoundaryWheel balls={season} open={() => {}} />)
    assert.equal(wheel.match(/class="endMark"/g)?.length, 98)
    assert.ok(wheel.includes('Midwicket, 31 boundaries'))
    assert.ok(wheel.includes('Cover, 14 boundaries'))
    if (process.env.WHEEL_SVG)
      writeFileSync(process.env.WHEEL_SVG, wheel.slice(wheel.indexOf('<svg'), wheel.indexOf('</svg>') + 6))
  }
  const html = renderToStaticMarkup(
    <MapCard
      pitch
      balls={balls}
      role={role}
      open={() => {}}
      info={() => {}}
      mode="All shots"
      setMode={() => {}}
    />,
  )
  assert.ok(html.includes(label), label + ' ' + id)
  if (label === 'Zone heatmap') assert.ok(html.includes('class="heatCell"') && html.includes('tagged balls'))
  console.log(catalog.players[id].short, role, label, balls.length)
}
console.log('Homepage and all 2,222 initial role selections verified')
