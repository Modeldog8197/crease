import type { Catalog } from './model'

type Directory = Catalog & {
  keys: string[]
  paths: Record<string, number[]>
  groups: string[]
  quick: Record<string, string>
}

async function read<T>(name: string): Promise<T> {
  const response = await fetch('/data/' + name + '.bin')
  if (!response.ok || !response.body) throw new Error('Missing data file')
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
}

let directory: Promise<Directory> | undefined
export async function snapshot(url: string) {
  const catalog = await (directory ??= read<Directory>('catalog'))
  if (url === '/api/index') return catalog
  const path = url.slice('/api/balls/'.length)
  if (catalog.quick[path]) return read<{ keys: string[]; rows: unknown[][] }>(catalog.quick[path])
  const ids = catalog.paths[path] || []
  const [role, id] = path.split('/')
  const { keys } = catalog
  const player = keys.indexOf(role === 'bat' ? 'batter' : 'bowler')
  const dismissed = keys.indexOf('out_id')
  const sequence = keys.indexOf('seq')
  const rows: unknown[][] = []
  // Process a bounded number of match groups at a time on phones.
  for (let offset = 0; offset < ids.length; offset += 6) {
    const parts = await Promise.all(
      ids.slice(offset, offset + 6).map((g) => read<Record<string, unknown[]>>(catalog.groups[g])),
    )
    for (const part of parts) {
      for (const [match, cols] of Object.entries(part)) {
        if (role === 'match' && match !== id) continue
        const seq = cols[sequence]
        const count = Array.isArray(seq) ? seq.length : 1
        for (let i = 0; i < count; i++) {
          const value = (col: unknown) => (Array.isArray(col) ? col[i] : col)
          if (
            role === 'match' ||
            value(cols[player]) === id ||
            (role === 'bat' && value(cols[dismissed]) === id)
          )
            rows.push(cols.map(value))
        }
      }
    }
  }
  return { keys, rows }
}
