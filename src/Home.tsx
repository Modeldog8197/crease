import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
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
import { bounce, stumpPoint } from './geometry'
import { stats, fmt, overs } from './analytics'
import { BoundaryWheel } from './BoundaryWheel'
import { Scorebook } from './Scorebook'
import { incoming, useChartLink } from './share'
import { useBalls } from './data'
import { Density, Strip } from './Surfaces'
import { Glyphs, type OpenBall } from './Maps'
import Batter from './Batter'
import { Pick, Portrait } from './UI'
import './home.css'

export function FindPlayer({ catalog, choose }: { catalog: Catalog; choose: (player: Player) => void }) {
  function commit(p: Player) {
    setQuery('')
    show(false)
    setFocus(0)
    field.current?.blur()
    choose(p)
  }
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
    <form
      className="findPlayer"
      role="search"
      ref={form}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false)
      }}
      onSubmit={(e) => {
        e.preventDefault()
        if (query.trim() && results[focus]) commit(results[focus])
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
        placeholder="Search players"
        autoComplete="off"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          show(true)
          setFocus(0)
        }}
        onFocus={() => show(true)}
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
            commit(results[focus])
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
      {!query && <kbd>/</kbd>}
      {open && (
        <div className="findResults" id="home-players" role="listbox" aria-label="Players">
          {!query && (
            <p className="searchCount">
              Search {Object.keys(catalog.players).length.toLocaleString('en-US')} players by name or country
            </p>
          )}
          {results.map((p, i) => (
            <button
              role="option"
              id={'player-' + i}
              key={p.id}
              aria-selected={focus === i}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => commit(p)}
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
  )
}
const views = ['Wagon wheel', 'Pitch heatmap', 'Beehive'] as const
type View = (typeof views)[number]
const stories: Record<string, { heading: React.ReactNode; copy: string }> = {
  [VIRAT]: {
    heading: (
      <>
        Where Kohli <br />
        found the rope
      </>
    ),
    copy: 'Virat Kohli hit 31 of his 98 boundaries through midwicket. That’s five more than he hit through cover and mid-off combined.',
  },
  [ROHIT]: {
    heading: (
      <>
        Two sides of <br />
        Rohit Sharma
      </>
    ),
    copy: 'Cover was Rohit Sharma’s favourite route to the boundary, with 11 hits. For sixes he turned to midwicket, clearing the rope there seven times.',
  },
  [BUMRAH]: {
    heading: (
      <>
        Where batters <br />
        took on Bumrah
      </>
    ),
    copy: 'Batters hit Jasprit Bumrah for 11 boundaries through square leg. They found the rope nine times at point, but just twice at third man.',
  },
}
function FeaturePitch({ balls, view, role }: { balls: Ball[]; view: View; role: 'bat' | 'bowl' }) {
  const pitch = view === 'Pitch heatmap'
  const points = useMemo(() => {
    const project = pitch ? bounce : stumpPoint
    return balls.flatMap((b) => {
      const p = project(b)
      return p ? [p] : []
    })
  }, [balls, pitch])
  return (
    <div className="featurePitch">
      <svg viewBox="0 0 500 444" role="img" aria-label={view + ' with ' + points.length + ' locations'}>
        {pitch ? (
          <>
            <Strip />
            <Density points={points} spread={13} width={500} />
          </>
        ) : (
          <>
            <Batter />
            <Glyphs shots={false} role={role} mode="All shots" points={points} />
          </>
        )}
      </svg>
      <div className="shotKey">
        <span>
          {points.length} {pitch ? 'recorded bounces' : 'stump projections'}
        </span>
        {pitch ? (
          <span className="scale">
            Low
            <i />
            High
          </span>
        ) : (
          <span>Coloured by outcome</span>
        )}
      </div>
    </div>
  )
}

export function Home({ catalog, open }: { catalog: Catalog; open: OpenBall }) {
  const [id, select] = useState([VIRAT, ROHIT, BUMRAH].find((k) => k === incoming.get('feature')) || VIRAT)
  const [view, setView] = useState<View>(views.find((v) => v === incoming.get('map')) || views[0])
  const role = preferredRole(catalog.players[id]),
    bat = role === 'bat'
  const { data, loading, failed } = useBalls(catalog, role + '/' + id)
  const balls = useMemo(
    () => data.filter((b) => b.m.league === 'IPL' && b.m.season === '2026' && (!bat || b.batter === id)),
    [data, id, bat],
  )
  const figures = stats(balls, role, id)
  const choices = [VIRAT, ROHIT, BUMRAH].map((k) => catalog.players[k])
  const player = playerName(catalog.players[id])
  const score = bat
    ? [
        ['Runs', figures.runs],
        ['Balls', figures.balls],
        ['Strike rate', fmt(figures.rate)],
        ['Fours', figures.fours],
        ['Sixes', figures.sixes],
      ]
    : [
        ['Wickets', figures.outs],
        ['Overs', overs(figures.balls)],
        ['Economy', fmt(figures.econ)],
        ['Fours', figures.fours],
        ['Sixes', figures.sixes],
      ]
  const profile = '?player=' + id + '&role=' + role + '&league=IPL&season=2026'
  const chartUrl =
    profile +
    (view === 'Wagon wheel'
      ? '&display=Boundaries#wagon-wheel'
      : view === 'Beehive'
        ? '&pitchView=beehive&pitchStyle=points#pitch-map'
        : '#pitch-map')
  useChartLink('feature', { feature: id === VIRAT ? '' : id, map: view === views[0] ? '' : view })
  return (
    <main className="home wrap">
      <article className="lead">
        <div className="story">
          <div className="storyByline">
            <span>IPL 2026</span>
            <Pick
              label="Featured player"
              options={choices.map(playerName)}
              value={player}
              change={(v) => select(choices.find((p) => playerName(p) === v)!.id)}
            />
          </div>
          <h1>{stories[id].heading}</h1>
          <p>{stories[id].copy}</p>
          <dl className="scoreline" aria-label={player + ' in IPL 2026'}>
            {score.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{loading || failed ? '–' : value}</dd>
              </div>
            ))}
          </dl>
          <div className="storyLinks">
            <a className="fullStats" href={profile}>
              Full {bat ? 'batting' : 'bowling'} analysis
            </a>
            <a
              href={
                bat
                  ? '?page=Compare&player=' +
                    id +
                    '&second=' +
                    (id === VIRAT ? ROHIT : VIRAT) +
                    '&role=bat&league=IPL&left=2026&right=2026'
                  : '?page=Matchups&player=' + VIRAT + '&role=bat&opponent=' + BUMRAH
              }
            >
              {bat ? 'Compare with ' + (id === VIRAT ? 'Rohit Sharma' : 'Virat Kohli') : 'Bumrah vs Kohli'}
            </a>
          </div>
        </div>
        <figure className="leadGraphic">
          <div className="mapChoices" role="group" aria-label="Choose a map">
            {views.map((v) => (
              <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>
                {v}
              </button>
            ))}
          </div>
          {failed || loading ? (
            <div className="loadFigure" role="status">
              {failed ? (
                <button onClick={() => location.reload()}>Retry loading deliveries</button>
              ) : (
                'Loading deliveries…'
              )}
            </div>
          ) : view === 'Wagon wheel' ? (
            <BoundaryWheel key={id} balls={balls} open={open} />
          ) : (
            <a className="featurePitchLink" aria-label={'View ' + player + ' ' + view} href={chartUrl}>
              <FeaturePitch view={view} balls={balls} role={role} />
            </a>
          )}
        </figure>
      </article>
      <Scorebook catalog={catalog} />
      <div className="archiveNote">
        <span>
          {Object.keys(catalog.players).length.toLocaleString('en-US')} players across{' '}
          {catalog.matches.length.toLocaleString('en-US')} matches
        </span>
        <a href={'?page=Matchups&player=' + VIRAT + '&role=bat&opponent=' + BUMRAH}>Head to head</a>
        <a href="?page=Matches&game=1527674&inn=2">Match review</a>
        <a href="?page=Compare">Player comparison</a>
      </div>
    </main>
  )
}
