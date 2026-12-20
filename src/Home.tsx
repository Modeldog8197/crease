import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, CalendarDays, Swords, Maximize2, Search, UserRound, X } from 'lucide-react'
import {
  type Ball,
  type Catalog,
  type Player,
  VIRAT,
  BUMRAH,
  ROHIT,
  matchingPlayers,
  playerName,
  preferredRole,
} from './model'
import { bounce, shotPoint, stumpPoint } from './geometry'
import { useBalls } from './data'
import { Density, Ground, Strip } from './Surfaces'
import { Glyphs } from './Maps'
import Batter from './Batter'
import { Pick, Portrait } from './UI'
import './home.css'

function FindPlayer({ catalog, choose }: { catalog: Catalog; choose: (player: Player) => void }) {
  const [query, setQuery] = useState('')
  const [open, show] = useState(false)
  const [focus, setFocus] = useState(0)
  const form = useRef<HTMLFormElement>(null)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (open) document.getElementById('player-' + focus)?.scrollIntoView({ block: 'nearest' })
  }, [focus, open])
  const results = useMemo(
    () => matchingPlayers(catalog, query).slice(0, query.trim() ? 100 : 6),
    [query, catalog],
  )
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!form.current?.contains(e.target as Node)) show(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [])
  return (
    <>
      <form
        className="findPlayer"
        role="search"
        ref={form}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) show(false)
        }}
        onSubmit={(e) => {
          e.preventDefault()
          if (query.trim() && results[focus]) choose(results[focus])
          else {
            field.current?.focus()
            show(true)
          }
        }}
      >
        <Search size={21} />
        <input
          ref={field}
          role="combobox"
          aria-autocomplete="list"
          aria-label="Find a player"
          aria-controls="home-players"
          aria-expanded={open}
          aria-activedescendant={open && results.length ? 'player-' + focus : undefined}
          placeholder="Search players or countries"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            show(true)
            setFocus(0)
          }}
          onFocus={() => {
            if (query) show(true)
          }}
          onClick={() => show(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') show(false)
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              show(true)
              if (results.length)
                setFocus((focus + (e.key === 'ArrowUp' ? -1 : 1) + results.length) % results.length)
            }
            if (e.key === 'Enter' && open && results[focus]) {
              e.preventDefault()
              choose(results[focus])
            }
          }}
        />
        {query && (
          <button
            type="button"
            className="erase"
            aria-label="Clear player search"
            onClick={() => {
              setQuery('')
              setFocus(0)
              field.current?.focus()
              show(false)
            }}
          >
            <X size={17} />
          </button>
        )}
        <button type="submit" className="findSubmit">
          Search
        </button>
        {open && (
          <div className="findResults" id="home-players" role="listbox" aria-label="Players">
            {results.map((p, i) => (
              <button
                role="option"
                id={'player-' + i}
                key={p.id}
                aria-selected={focus === i}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(p)}
              >
                <Portrait p={p} mini />
                <span>{playerName(p)}</span>
                <small>{p.country}</small>
              </button>
            ))}
            {!results.length && <p>No matching players. Try a surname or country.</p>}
          </div>
        )}
      </form>
      <div className="examples">
        <span>Popular</span>
        {[VIRAT, BUMRAH, '5d2eda89'].map((id) => (
          <button key={id} onClick={() => choose(catalog.players[id])}>
            {playerName(catalog.players[id])}
          </button>
        ))}
      </div>
    </>
  )
}

const features = [
  { id: 'pitch', title: 'Pitch heatmap', copy: 'See where deliveries land by line and length.' },
  { id: 'wheel', title: 'Wagon wheel', copy: 'Trace scoring shots to each part of the field.' },
  { id: 'hive', title: 'Beehive', copy: 'Check ball height and line at the stumps.' },
]
function Preview({ view, balls, role }: { view: string; balls: Ball[]; role: 'bat' | 'bowl' }) {
  const wheel = view === 'wheel'
  const points = useMemo(() => {
    const project = wheel ? shotPoint : view === 'pitch' ? bounce : stumpPoint
    return balls.flatMap((b) => {
      if (wheel && !b.runs) return []
      const p = project(b)
      return p ? [p] : []
    })
  }, [view, wheel, balls])
  return (
    <div className={'exampleChart ' + view} aria-hidden="true">
      <svg viewBox={wheel ? '105 -18 490 480' : '0 0 500 444'}>
        {wheel ? (
          <Ground balls={balls} active="" onZone={() => {}} mini />
        ) : view === 'pitch' ? (
          <Strip />
        ) : (
          <Batter />
        )}
        {view === 'pitch' ? (
          <Density points={points} spread={13} width={500} />
        ) : (
          <Glyphs points={points} shots={wheel} mode="All shots" role={role} />
        )}
      </svg>
    </div>
  )
}

function MapExamples({ catalog }: { catalog: Catalog }) {
  const [id, select] = useState(VIRAT)
  const players = [VIRAT, BUMRAH, ROHIT].map((k) => catalog.players[k])
  const role = preferredRole(catalog.players[id])
  const { data, loading, failed } = useBalls(catalog, role + '/' + id)
  const balls = useMemo(
    () =>
      data.filter(
        (b) => b.m.league === 'IPL' && b.m.season === '2026' && (role === 'bowl' || b.batter === id),
      ),
    [data, id, role],
  )
  const player = playerName(catalog.players[id])
  const url = '?player=' + id + '&role=' + role + '&league=IPL&season=2026'
  return (
    <section className="homeInner showcase">
      <div className="showcaseTitle">
        <h2>Explore the maps</h2>
        <div className="samplePick">
          <span>IPL 2026</span>
          <Pick
            icon={<UserRound />}
            label="Example player"
            value={player}
            options={players.map(playerName)}
            change={(v) => select(players.find((p) => playerName(p) === v)!.id)}
          />
        </div>
      </div>
      <div className="exampleGrid">
        {features.map(({ id: view, title, copy }) => (
          <a
            key={view}
            href={
              url +
              (view === 'hive' ? '&pitchView=beehive&pitchStyle=points' : '') +
              (view === 'wheel' ? '#wagon-wheel' : '#pitch-map')
            }
            className="exampleCard"
            aria-label={'Open ' + player + ' ' + title.toLowerCase()}
          >
            <div className="exampleHead">
              <h3>{title}</h3>
              <Maximize2 size={17} />
            </div>
            {loading || failed ? (
              <div className="exampleChart loadingExample">
                {failed ? 'Open player analysis to retry' : 'Loading map…'}
              </div>
            ) : (
              <Preview view={view} balls={balls} role={role} />
            )}
            <p>{copy}</p>
          </a>
        ))}
      </div>
    </section>
  )
}

export function Home({ catalog, choose }: { catalog: Catalog; choose: (p: Player) => void }) {
  return (
    <main className="home">
      <section className="hero">
        <div className="homeInner">
          <div className="heroContent">
            <div className="eyebrow">Cricket analytics</div>
            <h1>
              Cricket, <em>mapped.</em>
            </h1>
            <p>
              Explore pitch heatmaps, scoring patterns and player matchups across{' '}
              <strong>{catalog.matches.length.toLocaleString('en-US')} matches</strong> and{' '}
              <strong>{Object.keys(catalog.players).length.toLocaleString('en-US')} players</strong>.
            </p>
            <FindPlayer catalog={catalog} choose={choose} />
          </div>
        </div>
      </section>
      <MapExamples catalog={catalog} />
      <section className="homeInner moreTools">
        <h2>Match and player analysis</h2>
        <div className="moreGrid">
          <a href="?page=Matches&game=1527674&inn=2">
            <CalendarDays />
            <div>
              <h3>Match review</h3>
              <p>Follow Bengaluru’s chase over by over and inspect partnerships and wickets.</p>
            </div>
          </a>
          <a
            href={
              '?page=Compare&player=' +
              VIRAT +
              '&second=' +
              ROHIT +
              '&role=bat&league=IPL&left=2026&right=2026'
            }
          >
            <ArrowLeftRight />
            <div>
              <h3>Player comparison</h3>
              <p>Compare Kohli and Sharma side by side, or follow one player across seasons.</p>
            </div>
          </a>
          <a href={'?page=Matchups&player=' + VIRAT + '&role=bat&opponent=' + BUMRAH}>
            <Swords />
            <div>
              <h3>Head to head</h3>
              <p>Review every recorded ball Bumrah bowled to Kohli and narrow the matchup by phase.</p>
            </div>
          </a>
        </div>
      </section>
    </main>
  )
}
