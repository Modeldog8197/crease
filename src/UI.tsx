import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, Search, X, Check } from 'lucide-react'
import { playerName, type Catalog, type Player, type Role } from './model'
export function BatIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m3 15 9-9q1-1 3 1l2 2q2 2 1 3l-9 9zM16.1 7.9l5-5M4 16l4 4" />
      <circle cx="18.5" cy="18.8" r="2.6" />
    </svg>
  )
}
export function BallIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="9.4" />
      <path d="M6 19Q15 13 16 3M9 21Q18 15 19 5" />
    </svg>
  )
}
export function RoleSwitch({ role, setRole }: { role: Role; setRole: (v: Role) => void }) {
  return (
    <div className="segment roles">
      {(['bat', 'bowl'] as const).map((r, i) => (
        <button key={r} className={role === r ? 'selected' : ''} onClick={() => setRole(r)}>
          {i ? <BallIcon /> : <BatIcon />}
          {i ? 'Bowling' : 'Batting'}
        </button>
      ))}
    </div>
  )
}
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section>
        <div className="modalHead">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  )
}
export function Pick({
  label,
  options,
  value = '',
  change,
  empty,
  icon,
  style = '',
  title,
}: {
  label: string
  options: string[]
  value?: string
  change: (s: string) => void
  empty?: string
  icon?: ReactNode
  style?: string
  title?: string
}) {
  const [open, set] = useState(false),
    [search, query] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    function outside(e: Event) {
      if (!ref.current?.contains(e.target as Node)) set(false)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        set(false)
        e.preventDefault()
      }
    }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('keydown', key)
    }
  }, [open])
  const list = (empty ? [...new Set(['', ...options])] : options).filter(
    (s) => !s || s.toLowerCase().includes(search.toLowerCase()),
  )
  return (
    <div className={'pick ' + style} ref={ref}>
      <button
        className="pickBtn"
        aria-label={label + ', ' + (value || empty)}
        aria-expanded={open}
        onClick={() => {
          set(!open)
          query('')
        }}
      >
        {icon}
        <span>{title || value || empty}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="menu">
          <small>{label}</small>
          {options.length > 9 && (
            <input placeholder="Search…" autoFocus value={search} onChange={(e) => query(e.target.value)} />
          )}
          <div>
            {list.map((o) => (
              <button
                className={value === o ? 'chosen' : ''}
                key={o}
                onClick={() => {
                  change(o)
                  set(false)
                }}
              >
                {o || empty}
                {value === o && <Check size={16} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
export function Portrait({ p, mini = false }: { p: Player; mini?: boolean }) {
  const [err, bad] = useState(false)
  return (
    <div
      className={
        'portrait ' + (mini ? 'mini' : '') + (p.id === 'ba607b88' ? ' heroPhoto' : '')
      }
    >
      {p.photo && !err && (!mini || p.photo.startsWith('/portraits')) ? (
        <img loading={mini ? 'lazy' : 'eager'} src={p.photo} onError={() => bad(true)} alt={playerName(p)} />
      ) : (
        <b>
          {playerName(p)
            .split(' ')
            .map((x) => x[0])
            .slice(0, 2)
            .join('')}
        </b>
      )}
    </div>
  )
}
export function PlayerPicker({
  catalog,
  ids,
  role,
  select,
  close,
}: {
  catalog: Catalog
  ids?: Set<string>
  role?: Role
  select: (p: Player) => void
  close: () => void
}) {
  const [q, set] = useState('')
  const results = Object.values(catalog.players).filter(
    (p) =>
      (!ids || ids.has(p.id)) &&
      (!role || p[role]) &&
      [playerName(p), p.name, p.short, p.country].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  )
  return (
    <Modal title={'Select ' + (role ? (role === 'bat' ? 'batter' : 'bowler') : 'player')} close={close}>
      <div className="searchInput">
        <Search size={18} />
        <input
          placeholder="Search by player or country"
          value={q}
          onChange={(e) => set(e.target.value)}
          autoFocus
        />
      </div>
      <div className="results">
        {results.slice(0, 100).map((p) => (
          <button
            key={p.id}
            onClick={() => {
              select(p)
              close()
            }}
          >
            <Portrait p={p} mini />
            <span>
              <b>{playerName(p)}</b>
              <small>{[p.country, p.role].filter(Boolean).join(' · ')}</small>
            </span>
            <small>{p.short}</small>
          </button>
        ))}
        {results.length > 100 && <p className="fine">Showing 100 results. Type a name to narrow the list.</p>}
        {!results.length && <p>No matching players</p>}
      </div>
    </Modal>
  )
}
