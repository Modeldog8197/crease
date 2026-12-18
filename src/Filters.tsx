import { useState } from 'react'
import {
  Trophy,
  CalendarDays,
  Users,
  SlidersHorizontal,
  RotateCcw,
  Download,
  Layers3,
  Timer,
} from 'lucide-react'
import { type Ball, type Filter, type Role, filterNames, options, filterBalls, playerName } from './model'
import { Modal, Pick, RoleSwitch } from './UI'

function csv(balls: Ball[]) {
  const head = [
    'Match ID',
    'Date',
    'Competition',
    'Venue',
    'Innings',
    'Over',
    'Ball in over',
    'Delivery number',
    'Batting team',
    'Batter',
    'Non-striker',
    'Bowler',
    'Runs',
    'Extras',
    'Type of extra',
    'Bowler runs',
    'Legal',
    'Wicket',
    'Dismissed',
    'Line',
    'Length',
    'Shot',
    'Direction',
    'Angle',
    'Distance (relative)',
    'Bounce length m',
    'Bounce lateral m',
    'Stump height m',
    'Speed km/h',
    'Source',
  ]
  const lines = balls.map((b) => [
    b.match,
    b.m.date,
    b.m.league,
    b.m.venue,
    b.inn,
    b.over,
    b.ball,
    b.seq,
    b.team,
    playerName(b.bat),
    b.non_striker,
    playerName(b.bowl),
    b.runs,
    b.extras,
    b.extra_type,
    b.conceded,
    b.legal,
    b.kind,
    b.dismissed,
    b.line,
    b.length,
    b.shot,
    b.direction,
    b.angle,
    b.distance,
    b.bx,
    b.by,
    b.sz,
    b.speed,
    'Cricsheet ODC-By 1.0 / Cricinfo' + (b.bx != null ? ' / Hawk-Eye' : ''),
  ])
  const file = new Blob(
    [
      [head, ...lines]
        .map((values) => values.map((v) => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(','))
        .join('\r\n'),
    ],
    { type: 'text/csv;charset=utf-8' },
  )
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = 'Crease-deliveries.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
type Props = {
  data: Ball[]
  balls: Ball[]
  filters: Filter
  update: (f: Filter) => void
  role: Role
  setRole?: (v: Role) => void
  comparison?: boolean
  match?: boolean
}
export function Toolbar({ data, balls, filters, update, role, setRole, comparison, match }: Props) {
  const [draft, set] = useState<Filter | null>(null)
  const primary: (keyof Filter)[] = match
    ? ['phase', 'family', 'innings']
    : ['league', 'season', 'opposition', 'phase']
  if (comparison) primary.splice(1, 1)
  const extra = (Object.keys(filterNames) as (keyof Filter)[]).filter(
    (k) => !primary.includes(k) && !(comparison && k === 'season'),
  )
  const active = extra.filter((k) => filters[k])
  const icons = {
    league: <Trophy />,
    season: <CalendarDays />,
    opposition: <Users />,
    phase: <Timer />,
    family: <Layers3 />,
    innings: <Layers3 />,
  }
  const empty = {
    league: 'All competitions',
    season: 'All seasons',
    opposition: 'All opponents',
    phase: 'All phases',
    family: 'All types',
    innings: 'All innings',
  }
  const change = (k: keyof Filter, v: string) => {
    const next = { ...filters, [k]: v }
    if (k === 'league') {
      next.season = ''
      next.tournament = ''
      next.match = ''
      next.format = ''
      next.opposition = ''
    }
    update(next)
  }
  return (
    <>
      <div className="toolbar">
        {setRole && <RoleSwitch role={role} setRole={setRole} />}
        {primary.map((kk) => {
          const k = kk as keyof typeof icons
          const list = options(
            k === 'season' && filters.league ? data.filter((b) => b.m.league === filters.league) : data,
            k,
            role,
          )
          return (
            <Pick
              key={k}
              label={filterNames[k]}
              value={filters[k]}
              icon={icons[k]}
              change={(v) => change(k, v)}
              options={list}
              empty={empty[k]}
            />
          )
        })}
        <button className={'btn ' + (active.length ? 'applied' : '')} onClick={() => set({ ...filters })}>
          <SlidersHorizontal />
          <span>Filters{active.length ? ' (' + active.length + ')' : ''}</span>
        </button>
        <button
          className="icon reset"
          title="Reset filters"
          aria-label="Reset filters"
          onClick={() => update({})}
        >
          <RotateCcw size={17} />
        </button>
        <div className="spacer" />
        <button
          className="btn export"
          title="Export deliveries as CSV"
          disabled={!balls.length}
          onClick={() => csv(balls)}
        >
          <Download />
          <span>Export</span>
        </button>
      </div>
      {!!active.length && (
        <div className="chips">
          {active.map((k) => (
            <button key={k} onClick={() => change(k, '')}>
              {filterNames[k]} · {filters[k]} ×
            </button>
          ))}
        </div>
      )}
      {draft && (
        <Modal title="Delivery filters" close={() => set(null)}>
          <div className="filterGrid">
            {[...primary, ...extra].map((k) => {
              const list = options(data, k, role)
              if (!list.length && !draft[k]) return null
              return (
                <label key={k}>
                  {filterNames[k]}
                  <select value={draft[k] || ''} onChange={(e) => set({ ...draft, [k]: e.target.value })}>
                    <option value="">All</option>
                    {list.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              )
            })}
          </div>
          <div className="actions">
            <button className="btn" onClick={() => set({})}>
              Clear all
            </button>
            <button
              className="btn primary"
              onClick={() => {
                update(draft)
                set(null)
              }}
            >
              Apply filters · {filterBalls(data, draft, role).length.toLocaleString()} deliveries
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
