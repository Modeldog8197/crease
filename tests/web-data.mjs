// Validate the static edition against the read-only API without starting a server.
import { readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import { snapshot } from '../src/snapshot.ts'
import { makeBalls } from '../src/model.ts'

const source = process.argv[2] || 'dist-site'
globalThis.fetch = async (path) => new Response(await readFile(source + path))
const catalog = await snapshot('/api/index')
assert.equal(catalog.matches.length, 2887)
assert.equal(Object.keys(catalog.players).length, 2222)
const fixtures = ['bat/ba607b88', 'bat/9b6e1b3f', 'bowl/462411b3', 'bat/740742ef', 'match/1527674']
for (const type of ['bat', 'bowl']) {
  fixtures.push(
    Object.keys(catalog.paths)
      .filter((path) => path.startsWith(type + '/') && !catalog.quick[path])
      .sort((a, b) => catalog.paths[b].length - catalog.paths[a].length)[0],
  )
}
for (const path of fixtures) {
  const api = JSON.parse(
    execFileSync(
      'python3',
      [
        '-c',
        'from backend.api import events; import sys; sys.stdout.buffer.write(events(*sys.argv[1].split("/")))',
        path,
      ],
      { maxBuffer: 1024 * 1024 * 32 },
    ),
  )
  const saved = await snapshot('/api/balls/' + path)
  const balls = makeBalls(saved, catalog)
  assert.deepEqual(balls, makeBalls(api, catalog))
  console.log(path, balls.length, 'rows verified')
}
let count = 0
for (const m of catalog.matches) {
  const ids = catalog.paths['match/' + m.id]
  assert.equal(ids.length, 1)
  assert.ok(catalog.groups[ids[0]])
}
for (const name of catalog.groups) {
  const response = await fetch('/data/' + name + '.bin')
  const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
  for (const cols of Object.values(data)) {
    const seq = cols[catalog.keys.indexOf('seq')]
    const length = Array.isArray(seq) ? seq.length : 1
    for (const col of cols) if (Array.isArray(col)) assert.equal(col.length, length)
    count += length
  }
}
assert.equal(count, 1178262)
console.log(count, 'deliveries in', catalog.groups.length, 'data files')
