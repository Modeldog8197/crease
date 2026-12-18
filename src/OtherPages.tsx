import { incoming, readFilters, startMode, usePageLink, useChartLink } from './share'
import { useState, useMemo, useEffect } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import type { Shared } from './main'
import {
  type Player,
  type Role,
  type Catalog,
  type Ball,
  type Filter,
  type Mode,
  VIRAT,
  ROHIT,
  BUMRAH,
  playerName,
  matchTitle,
  dateText,
  options,
  filterBalls,
  result,
  pickColor,
  wicket,
  position,
} from './model'
import { Portrait, PlayerPicker, Pick, Modal } from './UI'
import { Toolbar } from './Filters'
import { Analysis } from './Details'
import { MapCard, type OpenBall } from './Maps'
import { useBalls } from './data'
import { fmt, pct, stats, group, splits, overs } from './analytics'

export function PlayerChoice({
  catalog,
  p,
  role,
  change,
  ids,
}: {
  catalog: Catalog
  p: Player
  role: Role
  change: (p: Player) => void
  ids?: Set<string>
}) {
  const [show, search] = useState(false)
  return (
    <>
      <button className="playerChoice" onClick={() => search(true)}>
        <Portrait key={p.id} mini p={p} />
        <span>{playerName(p)}</span>
        <ChevronDown size={17} />
      </button>
      {show && (
        <PlayerPicker catalog={catalog} role={role} select={change} ids={ids} close={() => search(false)} />
      )}
    </>
  )
}
export function ComparePage({
  catalog,
  open,
  info,
  initial,
  roleStart,
}: Shared & { initial: string; roleStart: Role }) {
  const restore = incoming.get('page') === 'Compare'
  const requested = incoming.get('second') || ''
  const selectedSplit = incoming.get('split') || ''
  const [role, changeRole] = useState(roleStart)
  const [a, first] = useState(initial),
    [b, second] = useState(
      restore && Object.hasOwn(catalog.players, requested) && catalog.players[requested][role]
        ? requested
        : role === 'bat'
          ? a === ROHIT
            ? VIRAT
            : ROHIT
          : a === BUMRAH
            ? '3fb19989'
            : BUMRAH,
    )
  const [filters, update] = useState<Filter>(restore ? readFilters() : {})
  const [automatic, auto] = useState(!restore)
  const [season, leftYear] = useState(restore ? incoming.get('left') || '' : ''),
    [other, rightYear] = useState(restore ? incoming.get('right') || '' : '')
  const [mode, setMode] = useState<Mode>(restore ? startMode : 'All shots')
  const [split, choose] = useState<keyof typeof splits | 'Dismissals'>(
    restore && (selectedSplit === 'Dismissals' || Object.hasOwn(splits, selectedSplit))
      ? (selectedSplit as keyof typeof splits | 'Dismissals')
      : 'Pace vs spin',
  )
  const [pitch, surface] = useState(restore && incoming.get('chart') === 'pitch')
  usePageLink('Compare', {
    player: a,
    second: b,
    role,
    ...filters,
    left: season,
    right: other,
    display: mode,
    split,
    chart: pitch ? 'pitch' : '',
  })
  const left = useBalls(catalog, role + '/' + a),
    right = useBalls(catalog, role + '/' + b)
  const data = useMemo(() => [...left.data, ...right.data], [left.data, right.data])
  useEffect(() => {
    if (!automatic || !left.data.length || !right.data.length) return
    const possible =
      left.data.filter((b) => b.m.league === 'IPL' && b.m.season === '2026').length &&
      right.data.some((b) => b.m.league === 'IPL' && b.m.season === '2026')
    if (possible) {
      update({ league: 'IPL' })
      leftYear('2026')
      rightYear('2026')
    }
    auto(false)
  }, [automatic, left.data, right.data])
  const samples = useMemo(
    () =>
      [left, right].map(({ data }, i) =>
        filterBalls(data, { ...filters, season: i ? other : season }, role).filter(
          (x) => role === 'bowl' || x.batter === (i ? b : a),
        ),
      ),
    [left.data, right.data, filters, season, other, role, a, b],
  )
  const values = samples.map((_, i) => {
    const id = i ? b : a
    return stats(
      filterBalls((i ? right : left).data, { ...filters, season: i ? other : season }, role),
      role,
      id,
    )
  })
  const bat = role === 'bat'
  const groupFn = split === 'Dismissals' ? (b: Ball) => b.kind : splits[split]
  const grouped = samples.map((balls) =>
    group(split === 'Dismissals' ? balls.filter(wicket) : balls, groupFn, role),
  )
  const keys = [...new Set(grouped.flatMap((gs) => gs.map((g) => g.name)))]
  const compare = (value: (s: ReturnType<typeof stats>) => number | string) => values.map(value)
  function switchRole(r: Role) {
    if (r === role) return
    changeRole(r)
    first(r === 'bat' ? VIRAT : BUMRAH)
    second(
      r === 'bat' ? ROHIT : Object.values(catalog.players).find((p) => p.bowl > 1200 && p.id !== BUMRAH)!.id,
    )
    update({})
    leftYear('')
    rightYear('')
    auto(true)
  }
  return (
    <main className="wrap subpage">
      <div className="pageTitle">
        <h1>Player comparison</h1>
        <div className="segment small">
          {['Wagon wheel', 'Pitch map'].map((s, i) => (
            <button key={s} className={+pitch === i ? 'selected' : ''} onClick={() => surface(!!i)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <Toolbar
        {...{
          role,
          setRole: switchRole,
          data,
          balls: samples.flat(),
          filters,
          update: (f) => {
            update(f)
            if (!Object.keys(f).length || f.league !== filters.league) {
              leftYear('')
              rightYear('')
            }
          },
        }}
        comparison
      />
      <div className="duo">
        {[a, b].map((id, i) => (
          <div key={i} className="compareItem">
            <div className="chooseRow">
              <PlayerChoice
                catalog={catalog}
                role={role}
                p={catalog.players[id]}
                change={(p) => {
                  ;(i ? second : first)(p.id)
                  ;(i ? rightYear : leftYear)('')
                }}
              />
              <Pick
                label="Season"
                options={options(
                  (i ? right.data : left.data).filter(
                    (b) => !filters.league || filters.league === b.m.league,
                  ),
                  'season',
                  role,
                )}
                value={i ? other : season}
                empty="All seasons"
                change={i ? rightYear : leftYear}
              />
            </div>
            <p>
              {values[i].matches} matches · {values[i].balls.toLocaleString()} balls ·{' '}
              {samples[i].filter((b) => b.angle != null).length.toLocaleString()} shot locations
            </p>
            {samples[i].length ? (
              <MapCard
                {...{ balls: samples[i], open, info, mode, setMode, pitch, role, linkKey: 'compare' + i }}
              />
            ) : (
              <div className="empty panel">
                {(i ? right : left).loading ? 'Loading…' : 'No matching deliveries'}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="duo">
        <section className="panel padded">
          <h2>Performance</h2>
          {new Set(samples.flat().map((b) => b.m.format)).size > 1 && (
            <p className="fine">Mixed formats. Use the format filter to compare like for like.</p>
          )}
          <div className="tableScroll">
            <table className="numeric">
              <thead>
                <tr>
                  <th>Metric</th>
                  {[a, b].map((id, i) => (
                    <th key={i}>{catalog.players[id].short}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['Matches', ...compare((s) => s.matches)],
                  ['Balls', ...compare((s) => s.balls)],
                  [bat ? 'Runs' : 'Runs conceded', ...compare((s) => s.runs)],
                  [bat ? 'Dismissals' : 'Wickets', ...compare((s) => s.outs)],
                  ['Average', ...compare((s) => fmt(s.avg))],
                  ['Strike rate', ...compare((s) => fmt(s.rate))],
                  ['Dot %', ...compare((s) => pct(s.dot))],
                  ['Boundary %', ...compare((s) => pct(s.boundary))],
                  ['Boundary runs %', ...compare((s) => pct(s.share))],
                  ...(bat
                    ? []
                    : [
                        ['Economy', ...compare((s) => fmt(s.econ))],
                        ['Wickets / over', ...compare((s) => fmt(s.wpo))],
                      ]),
                ].map((r) => (
                  <tr key={r[0]}>
                    {r.map((v, i) => (
                      <td key={i}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panel padded">
          <Pick
            label="Compare by"
            value={split}
            options={[...Object.keys(splits), 'Dismissals']}
            change={(v) => choose(v as typeof split)}
          />
          <p className="fine">
            {split === 'Dismissals'
              ? 'Dismissal events'
              : 'Runs / balls · ' + (bat ? 'strike rate' : 'economy')}{' '}
            · * small sample
          </p>
          <div className="tableScroll">
            <table className="numeric">
              <thead>
                <tr>
                  <th>{split}</th>
                  {[a, b].map((id, i) => (
                    <th key={i}>{catalog.players[id].short}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k}>
                    <td>{k}</td>
                    {grouped.map((gs, i) => {
                      const g = gs.find((g) => g.name === k)
                      return (
                        <td key={i} onClick={() => g && open(g.list[0], g.list)}>
                          {!g
                            ? '—'
                            : split === 'Dismissals'
                              ? g.list.length
                              : g.runs +
                                ' / ' +
                                g.balls +
                                ' · ' +
                                fmt(bat ? g.rate : g.econ) +
                                (g.balls < 30 || g.matches < 3 ? ' *' : '')}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  )
}

function InningsPanel({ balls, open }: { balls: Ball[]; open: OpenBall }) {
  const [view, set] = useState(
    ['Progression', 'Partnerships', 'Wickets'].find((v) => v === incoming.get('view')) || 'Progression',
  )
  const [over, focus] = useState(Number(incoming.get('over')) || 0)
  useChartLink('innings', { view, over })
  const oversData = group(balls, (b) => String(b.over)).sort((a, b) => Number(a.name) - Number(b.name))
  const selected = oversData[over] || oversData[0]
  let runs = balls[0].pre
  const progression = balls.map((b) => ({ b, runs: (runs += b.runs + b.extras) }))
  const wickets = progression.filter((s) => wicket(s.b))
  const partnerships: { name: string; runs: number; balls: number; list: Ball[] }[] = []
  let next = true
  balls.forEach((b) => {
    if (next) partnerships.push({ name: b.bat.short + ' & ' + b.non_striker, runs: 0, balls: 0, list: [] })
    const p = partnerships.at(-1)!
    p.runs += b.runs + b.extras
    p.balls += b.legal
    p.list.push(b)
    next = !!b.kind
  })
  const peak = Math.max(...oversData.map((o) => o.list.reduce((s, b) => s + b.runs + b.extras, 0)), 1)
  return (
    <div className="panel matchStats">
      <div className="tabs">
        {['Progression', 'Partnerships', 'Wickets'].map((v) => (
          <button className={view === v ? 'active' : ''} key={v} onClick={() => set(v)}>
            {v}
          </button>
        ))}
      </div>
      {view === 'Progression' ? (
        <div className="progress">
          <div className="overScroll">
            <div className="overChart" style={{ minWidth: oversData.length * 34 }}>
              {oversData.map((o, i) => {
                const score = o.list.reduce((s, b) => s + b.runs + b.extras, 0)
                const total = progression.find((s) => s.b === o.list.at(-1))!.runs
                return (
                  <button
                    aria-label={'Over ' + (1 + +o.name) + ', ' + score + ' runs, total ' + total}
                    key={i}
                    onClick={() => focus(i)}
                    title={'Over ' + (1 + +o.name) + ' · ' + total + ' cumulative runs'}
                    className={o === selected ? 'chosen' : ''}
                  >
                    <b style={{ color: o.list.some(wicket) ? 'var(--accent)' : 'inherit' }}>
                      {score}
                      {o.list.filter(wicket).length ? ' •' : ''}
                    </b>
                    <div style={{ height: Math.max(2, (score * 80) / peak) }} />
                    <small>{1 + +o.name}</small>
                  </button>
                )
              })}
              <svg preserveAspectRatio="none" viewBox={'0 0 ' + oversData.length + ' 100'}>
                <polyline
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth="2"
                  stroke="#222e4a"
                  points={oversData
                    .map(
                      (o, i) =>
                        i +
                        0.5 +
                        ',' +
                        (98 -
                          (94 * progression.find((s) => s.b === o.list.at(-1))!.runs) / Math.max(1, runs)),
                    )
                    .join(' ')}
                />
              </svg>
            </div>
          </div>
          <div className="stripBalls">
            <b>Over {1 + +selected.name}</b>
            {selected.list.map((b) => (
              <button
                key={b.id}
                title={b.bowl.short + ' · ' + result(b)}
                onClick={() => open(b, balls)}
                style={{ background: pickColor(b) }}
              >
                {wicket(b) ? 'W' : b.extras ? b.extras + 'e' : b.runs || '•'}
              </button>
            ))}
            <span>{progression.find((s) => s.b === selected.list.at(-1))!.runs} cumulative runs</span>
            <small>Bars show runs per over · line shows cumulative runs · orange marks a wicket</small>
          </div>
        </div>
      ) : view === 'Partnerships' ? (
        <div className="tableScroll">
          <table>
            <thead>
              <tr>
                <th>Stand</th>
                <th>Runs</th>
                <th>Balls</th>
              </tr>
            </thead>
            <tbody>
              {partnerships.map((p, i) => (
                <tr key={i} onClick={() => open(p.list[0], p.list)}>
                  <td>{p.name}</td>
                  <td>{p.runs}</td>
                  <td>{p.balls}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="tableScroll">
          {wickets.length ? (
            <table>
              <thead>
                <tr>
                  <th>Score</th>
                  <th>Ball</th>
                  <th>Player</th>
                  <th>Dismissal</th>
                  <th>Bowler</th>
                </tr>
              </thead>
              <tbody>
                {wickets.map(({ b, runs }, i) => (
                  <tr key={i} onClick={() => open(b, balls)}>
                    <td>
                      {runs}/{i + 1}
                    </td>
                    <td>{position(b)}</td>
                    <td>{b.dismissed}</td>
                    <td>{b.kind}</td>
                    <td>{b.bowl.short}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No wickets in this innings</p>
          )}
        </div>
      )}
    </div>
  )
}
export function MatchPage({ catalog, info, open }: Shared) {
  const restore = incoming.get('page') === 'Matches'
  const requested = catalog.matches.find((m) => m.id === Number(incoming.get('game')))
  const [id, choose] = useState(
    restore && requested ? requested.id : catalog.matches.find((m) => m.league === 'IPL')!.id,
  )
  const [search, show] = useState(false),
    [q, query] = useState(''),
    [format, limit] = useState('')
  const m = catalog.matches.find((m) => m.id === id)!
  const { data, loading, failed } = useBalls(catalog, 'match/' + id)
  const [inn, setInn] = useState(restore ? Number(incoming.get('inn')) || 1 : 1),
    [bat, setBat] = useState(restore ? incoming.get('bat') || '' : ''),
    [bowl, setBowl] = useState(restore ? incoming.get('bowl') || '' : '')
  const [mode, setMode] = useState<Mode>(restore ? startMode : 'All shots')
  const innings = useMemo(
    () => [...new Set(data.map((b) => b.inn))].map((i) => data.filter((b) => b.inn === i)),
    [data],
  )
  const selected = innings.find((bs) => bs[0].inn === inn) || innings[0]
  usePageLink('Matches', { game: id, inn: selected?.[0].inn ?? inn, bat, bowl, display: mode })
  const balls = useMemo(
    () => selected?.filter((b) => (!bat || b.bat.short === bat) && (!bowl || b.bowl.short === bowl)) ?? [],
    [selected, bat, bowl],
  )
  const map = { balls, open, info, mode, setMode, role: bowl && !bat ? ('bowl' as const) : ('bat' as const) }
  const games = catalog.matches.filter(
    (m) =>
      (!format || format === m.league) &&
      [matchTitle(m), m.date, m.tournament, m.venue].join(' ').toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <main className="wrap subpage">
      <div className="pageTitle">
        <button className="titleBtn" onClick={() => show(true)}>
          <h1>{matchTitle(m)}</h1>
          <ChevronDown />
        </button>
        <button className="btn" onClick={() => show(true)}>
          <Search />
          Find match
        </button>
      </div>
      <p>
        {dateText(m.date)} · {m.league} · {m.venue} ·{' '}
        {m.result === m.team1 || m.result === m.team2 ? m.result + ' won' : m.result}
      </p>
      {search && (
        <Modal title="Select match" close={() => show(false)}>
          <div className="searchInput">
            <Search size={18} />
            <input
              autoFocus
              value={q}
              onChange={(e) => query(e.target.value)}
              placeholder="Team, event, date or venue"
            />
          </div>
          <div className="matchPick">
            <Pick
              label="Competition"
              value={format}
              empty="All competitions"
              options={['IPL', 'BBL', 'WPL', 'ODI', 'T20I', 'Test']}
              change={limit}
            />
            <span>{games.length} matches</span>
          </div>
          <div className="results">
            {games.map((g) => (
              <button
                key={g.id}
                onClick={() => {
                  choose(g.id)
                  setInn(1)
                  setBat('')
                  setBowl('')
                  show(false)
                }}
              >
                <span>
                  <b>{matchTitle(g)}</b>
                  <small>
                    {dateText(g.date)} · {g.league} · {g.venue}
                  </small>
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {failed
        ? 'Could not load match'
        : loading
          ? 'Loading match…'
          : selected && (
              <>
                <div className="innings">
                  {innings.map((row) => {
                    const b = row[0]
                    return (
                      <button
                        key={b.inn}
                        className={b.inn === selected[0].inn ? 'selected' : ''}
                        onClick={() => {
                          setInn(b.inn)
                          setBat('')
                          setBowl('')
                        }}
                      >
                        <small>Innings {b.inn}</small>
                        <b>{b.team}</b>
                        <strong>
                          {row.reduce((n, b) => n + b.runs + b.extras, b.pre + b.post)}/
                          {row.filter(wicket).length}{' '}
                          <small>({overs(row.reduce((n, b) => n + b.legal, 0))})</small>
                        </strong>
                      </button>
                    )
                  })}
                </div>
                <InningsPanel key={id + '-' + inn} balls={selected} open={open} />
                <div className="chooseRow matchRow">
                  <h2>Delivery analysis</h2>
                  <div className="spacer" />
                  <Pick
                    label="Batter"
                    empty="All batters"
                    options={[...new Set(selected.map((b) => b.bat.short))]}
                    value={bat}
                    change={setBat}
                  />
                  <Pick
                    label="Bowler"
                    empty="All bowlers"
                    options={[...new Set(selected.map((b) => b.bowl.short))]}
                    value={bowl}
                    change={setBowl}
                  />
                </div>
                {!!balls.length ? (
                  <>
                    <div className="charts">
                      <MapCard {...map} />
                      <MapCard {...map} pitch />
                    </div>
                    <Analysis balls={balls} role={bowl && !bat ? 'bowl' : 'bat'} open={open} />
                  </>
                ) : (
                  <div className="panel empty">No deliveries for this matchup.</div>
                )}
              </>
            )}
    </main>
  )
}
