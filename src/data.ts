import { snapshot } from './snapshot'
import { useEffect, useState } from 'react'
import { makeBalls, type Ball, type Catalog } from './model'
const cache = new Map<string, Ball[]>()
export async function getJSON(url: string) {
  if (import.meta.env.MODE === 'site') return snapshot(url)
  const res = await fetch(url)
  if (!res.ok) throw Error('Data unavailable')
  return res.json()
}
const empty: Ball[] = []
export function useBalls(catalog: Catalog, path: string) {
  const [state, set] = useState<{ data: Ball[]; path: string; failed?: boolean }>({ data: empty, path: '' })
  useEffect(() => {
    if (!path || cache.has(path)) return
    let valid = true
    getJSON('/api/balls/' + path)
      .then((payload) => {
        if (!valid) return
        const data = makeBalls(payload, catalog)
        if (cache.size > 9) cache.delete(cache.keys().next().value!)
        cache.set(path, data)
        set({ data, path })
      })
      .catch(() => {
        if (valid) set({ data: empty, path, failed: true })
      })
    return () => {
      valid = false
    }
  }, [catalog, path])
  const data = cache.get(path) ?? (state.path === path ? state.data : null)
  return { data: data || empty, loading: !!path && !data, failed: state.path === path && state.failed }
}
