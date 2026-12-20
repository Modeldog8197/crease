import { useCallback, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Search,
  House,
  ChevronDown,
  CircleHelp,
  ArrowLeftRight,
  Users,
  CalendarDays,
  Swords,
  Database,
  ChevronRight,
  RefreshCw,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import './style.css'
import {
  type Player,
  type Catalog,
  type Ball,
  type Filter,
  type Page,
  type Role,
  type Mode,
  VIRAT,
  BUMRAH,
  hand,
  pretty,
  filterBalls,
  playerName,
  preferredRole,
} from './model'
import { stats } from './analytics'
import { MapCard, type OpenBall } from './Maps'
import { Portrait, PlayerPicker } from './UI'
import { Toolbar } from './Filters'
import { Analysis, Delivery, MetricsRow } from './Details'
import { Guide } from './Guide'
import { useBalls, getJSON } from './data'
import { MatchPage, ComparePage, PlayerChoice } from './OtherPages'

import { incoming as query, Share, readFilters, startMode, usePageLink } from './share'
import { Home } from './Home'

const pages = ['Home', 'Players', 'Matches', 'Compare', 'Matchups'] as const
const icons = [House, Users, CalendarDays, ArrowLeftRight, Swords]
const start: Filter = { league: 'IPL', season: '2026' }
export type Shared = { catalog: Catalog; info: () => void; open: OpenBall }

const entryPage =
  pages.find((page) => page === query.get('page')) || (query.has('player') ? 'Players' : 'Home')
const reference = { league: 'BBL', season: '2023/24' }
function Profile({
  catalog,
  role,
  id,
  info,
  open,
  search,
  select,
  versus,
}: {
  role: Role
  id: string
  search: () => void
  select: (p: Player, role: Role) => void
  versus: boolean
} & Shared) {
  const player = catalog.players[id]
  const { data: all, loading, failed } = useBalls(catalog, role + '/' + id)
  const restore =
    query.get('player') === id &&
    (!query.has('role') || query.get('role') === role) &&
    entryPage === (versus ? 'Matchups' : 'Players')
  const requested = query.get('opponent') || ''
  const [opponent, setOpponent] = useState(
    restore && Object.hasOwn(catalog.players, requested) && catalog.players[requested].bowl
      ? requested
      : BUMRAH,
  )
  const [pickRole, promptRole] = useState<Role | null>(null)
  const [custom, change] = useState<Filter | null>(() => (restore ? readFilters() : null))
  const [mode, setMode] = useState<Mode>(restore ? startMode : 'All shots')
  const data = useMemo(
    () => (!versus ? all : all.filter((b) => b.bowler === opponent)),
    [all, versus, opponent],
  )
  const filters = useMemo(
    () =>
      custom ??
      (!versus && id === '9b6e1b3f' && role === 'bat'
        ? reference
        : !versus && data.some((b) => b.m.league === 'IPL' && b.m.season === '2026')
          ? start
          : {}),
    [data, versus, custom],
  )
  usePageLink(versus ? 'Matchups' : 'Players', {
    player: id,
    role,
    opponent: versus ? opponent : undefined,
    ...filters,
    display: mode,
  })
  const sample = useMemo(() => filterBalls(data, filters, role), [data, role, filters])
  const balls = useMemo(
    () => (role === 'bat' ? sample.filter((b) => b.batter === id) : sample),
    [sample, role, id],
  )
  const s = useMemo(() => stats(sample, role, id), [sample, role, id])
  const map = { balls, open, info, mode, setMode, role }
  const available = useMemo(() => new Set(all.map((b) => b.bowler)), [all])
  function switchRole(r: Role) {
    if (r === role) return
    if (!player[r]) promptRole(r)
    else select(player, r)
  }
  useEffect(() => {
    const anchor = location.hash.slice(1)
    if (!balls.length || !['pitch-map', 'wagon-wheel'].includes(anchor)) return
    const target = document.getElementById(anchor)
    target?.scrollIntoView({ block: 'center' })
    history.replaceState(null, '', location.pathname + location.search)
  }, [balls])
  const team = player.country
  return (
    <>
      <div className="profileBand">
        <div className={'wrap profile ' + (versus ? 'versus' : '')}>
          {versus ? (
            <div className="faceoff">
              <PlayerChoice
                catalog={catalog}
                p={player}
                change={(p) => {
                  change({})
                  select(p, 'bat')
                }}
                role="bat"
              />
              <span>vs</span>
              <PlayerChoice
                catalog={catalog}
                p={catalog.players[opponent]}
                ids={available}
                change={(p) => {
                  change({})
                  setOpponent(p.id)
                }}
                role="bowl"
              />
            </div>
          ) : (
            <div className="identity">
              <Portrait key={player.id} p={player} />
              <div className="identityText">
                <button onClick={search} title="Change player">
                  <h1 className={playerName(player).length > 15 ? 'longName' : ''}>{playerName(player)}</h1>
                  <ChevronDown size={20} />
                </button>
                <div>
                  {team === 'India' && <img className="flag" src="/india.svg" alt="" />}
                  {team && (
                    <>
                      {team}
                      <i />
                    </>
                  )}
                  {role === 'bat' ? hand(player) : pretty(player.style)}
                </div>
              </div>
            </div>
          )}
          <MetricsRow s={s} role={role} />
        </div>
      </div>
      {pickRole && (
        <PlayerPicker
          catalog={catalog}
          role={pickRole}
          select={(p) => select(p, pickRole)}
          close={() => promptRole(null)}
        />
      )}
      <main className="wrap">
        <Toolbar
          {...{ balls, data, filters, update: change, role, setRole: versus ? undefined : switchRole }}
        />
        {loading || failed ? (
          <Status failed={failed} />
        ) : balls.length ? (
          <>
            <div className="charts">
              <MapCard {...map} anchor="wagon-wheel" />
              <MapCard {...map} pitch anchor="pitch-map" />
            </div>
            <Analysis {...{ balls, role, open }} />
          </>
        ) : (
          <div className="panel empty">
            <h2>{!data.length && versus ? 'No recorded matchup' : 'No deliveries match these filters'}</h2>
            <p>
              {!data.length && versus
                ? 'Select a bowler who faced this batter.'
                : 'Clear your filters to see every available delivery.'}
            </p>
            {versus && !data.length && all.length ? (
              <button className="btn primary" onClick={() => setOpponent(all[0].bowler)}>
                View {all[0] && playerName(all[0].bowl)}
              </button>
            ) : (
              <button className="btn primary" onClick={() => change({})}>
                Reset filters
              </button>
            )}
          </div>
        )}
      </main>
    </>
  )
}
export function Status({ failed = false }: { failed?: boolean }) {
  return (
    <div className="status">
      {failed ? (
        <>
          <p>Couldn’t load cricket data.</p>
          <button className="btn" onClick={() => location.reload()}>
            <RefreshCw /> Retry
          </button>
        </>
      ) : (
        <>
          <img src="/mark.svg" width="36" alt="" />
          Loading deliveries…
        </>
      )}
    </div>
  )
}
function App() {
  const [catalog, save] = useState<Catalog>(),
    [failed, fail] = useState(false)
  const [page, show] = useState<Page>(entryPage)
  const [role, choose] = useState<Role>('bat'),
    [id, player] = useState(VIRAT)
  const [search, setSearch] = useState(false),
    [guide, setGuide] = useState(false)
  const [delivery, setDelivery] = useState<{ b: Ball; list: Ball[] } | null>(null)
  const open: OpenBall = useCallback((b, list) => setDelivery({ b, list }), [])
  const info = () => setGuide(true)
  function select(p: Player, r: Role) {
    choose(r)
    player(p.id)
  }
  useEffect(() => {
    getJSON('/api/index')
      .then((catalog: Catalog) => {
        const selected = catalog.players[query.get('player') || '']
        if (selected?.id) {
          const requested = query.get('role')
          select(
            selected,
            entryPage === 'Matchups'
              ? 'bat'
              : requested === 'bowl' || requested === 'bat'
                ? requested
                : preferredRole(selected),
          )
        }
        save(catalog)
      })
      .catch(() => fail(true))
    function key(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        !document.querySelector('dialog[open]') &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)
      ) {
        e.preventDefault()
        setSearch(true)
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [])
  function go(next: Page) {
    if (next !== page) {
      history.pushState(null, '', location.pathname)
      window.scrollTo(0, 0)
      show(next)
    }
  }
  function openPlayer(p: Player) {
    go('Players')
    select(p, preferredRole(p))
  }
  useEffect(() => {
    const back = () => location.reload()
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  const shared = catalog ? { catalog, info, open } : null
  return (
    <>
      <header className={page === 'Home' ? 'homeHeader' : ''}>
        <div className="wrap bar">
          <button className="brand" onClick={() => go('Home')}>
            <img src="/mark.svg" alt="" />
            <span>Crease</span>
          </button>
          <nav>
            {pages.map((title, i) => {
              const Icon = icons[i]
              return (
                <button
                  key={title}
                  aria-current={page === title ? 'page' : undefined}
                  className={page === title ? 'current' : ''}
                  onClick={() => {
                    if (title === 'Matchups' && role === 'bowl' && catalog)
                      select(catalog.players[VIRAT], 'bat')
                    go(title)
                  }}
                >
                  <Icon size={17} />
                  {title}
                </button>
              )
            })}
          </nav>
          <div className="spacer" />
          {page !== 'Home' && (
            <button className="topSearch" aria-label="Search players" onClick={() => setSearch(true)}>
              <Search size={17} />
              <span>Search players</span>
              <kbd>/</kbd>
            </button>
          )}
          {shared && <Share home={page === 'Home'} />}
          <button className="icon help" aria-label="Data and definitions" onClick={info}>
            <CircleHelp size={20} />
          </button>
        </div>
      </header>
      {!shared ? (
        <Status failed={failed} />
      ) : page === 'Home' ? (
        <Home catalog={shared.catalog} choose={openPlayer} />
      ) : page === 'Matches' ? (
        <MatchPage {...shared} />
      ) : page === 'Compare' ? (
        <ComparePage {...shared} initial={id} roleStart={role} />
      ) : (
        <Profile
          {...shared}
          key={page === 'Matchups' ? page : page + id + role}
          id={id}
          role={role}
          search={() => setSearch(true)}
          select={select}
          versus={page === 'Matchups'}
        />
      )}
      {catalog && (
        <footer className="wrap">
          <span>
            <Database size={14} /> Cricsheet · Cricinfo · Hawk-Eye
          </span>
          <button onClick={info}>
            Data sources & methodology <ChevronRight size={15} />
          </button>
        </footer>
      )}
      {search && catalog && (
        <PlayerPicker catalog={catalog} close={() => setSearch(false)} select={openPlayer} />
      )}
      {guide && <Guide close={() => setGuide(false)} />}
      {delivery && <Delivery {...delivery} open={open} close={() => setDelivery(null)} />}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
