import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Share2 } from 'lucide-react'
import { filterNames, modes, situations, type Filter, type Page } from './model'
import { Modal } from './UI'

export const incoming = new URLSearchParams(location.search)
export const startMode = modes.find((m) => m === incoming.get('display')) || 'All shots'
export function readFilters() {
  const filters: Filter = {}
  for (const key of Object.keys(filterNames) as (keyof Filter)[]) {
    const value = incoming.get(key)
    if (value && (key !== 'situation' || Object.hasOwn(situations, value))) filters[key] = value
  }
  return filters
}

type Fields = Record<string, string | number | undefined>

// Only keep explicit analysis options. Never copy arbitrary URL parameters into a shared link.
export function usePageLink(page: Page, fields: Fields) {
  const params = new URLSearchParams()
  if (page !== 'Players') params.set('page', page)
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== '' && !(key === 'display' && value === 'All shots'))
      params.set(key, String(value))
  }
  const search = params.toString()
  useEffect(() => {
    history.replaceState(null, '', location.pathname + '?' + search + location.hash)
  }, [search])
}

const extra = new Map<string, Fields>()
export function useChartLink(key: string, fields: Fields) {
  useEffect(() => {
    extra.set(key, fields)
    return () => {
      extra.delete(key)
    }
  }, [key, fields])
}

function publicLink(home: boolean) {
  const url = new URL(import.meta.env.VITE_SHARE_ORIGIN || location.origin)
  if (!home) url.search = location.search
  for (const fields of extra.values()) {
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

export function Share({ home = false }: { home?: boolean }) {
  const [link, setLink] = useState('')
  const [label, setLabel] = useState('Copy link')
  const input = useRef<HTMLInputElement>(null)
  const copied = label === 'Copied'
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setLabel('Copied')
    } catch {
      input.current?.focus()
      input.current?.select()
      setLabel('Copy selected text manually')
    }
  }
  return (
    <>
      <button
        className="share"
        aria-label={home ? 'Share Crease' : 'Share analysis'}
        onClick={() => {
          setLabel('Copy link')
          setLink(publicLink(home))
        }}
      >
        <Share2 size={16} />
        <span>Share</span>
      </button>
      {link && (
        <Modal title={home ? 'Share Crease' : 'Share analysis'} close={() => setLink('')}>
          <div className="guide shareBody">
            <p>
              {home
                ? 'Anyone with this link can open the Crease homepage and search for players.'
                : 'This public link opens the selected analysis with its filters and chart settings.'}
            </p>
            <input
              aria-label="Analysis link"
              ref={input}
              readOnly
              value={link}
              onFocus={(e) => e.target.select()}
            />
            <button className="btn primary" onClick={copy} aria-live="polite">
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {label}
            </button>
            <p>
              For non-commercial research and education. See the{' '}
              <a href="https://github.com/Modeldog8197/crease#data-coverage">coverage notes</a> before sharing
              findings.
            </p>
          </div>
        </Modal>
      )}
    </>
  )
}
