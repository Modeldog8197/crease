import { incoming, useChartLink } from './share'
import { useMemo, useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Lightbulb, TrendingDown, TrendingUp, Target, Search } from 'lucide-react'
import {
  type Ball,
  type Role,
  area,
  position,
  lineName,
  playerName,
  pretty,
  lengthName,
  dateText,
  result,
  matchTitle,
  pickColor,
  extra,
} from './model'
import { stats, fmt, pct, overs, splits, insights, group, enough, type Metrics } from './analytics'
import type { OpenBall } from './Maps'
import { Modal, Pick } from './UI'
import { shotPoint, center, bounce, stumpPoint, type Point } from './geometry'
import { Ground, Strip } from './Surfaces'
import Batter from './Batter'

function DeliveryMaps({ b }: { b: Ball }) {
  const end = shotPoint(b),
    pitch = bounce(b),
    projected = stumpPoint(b)
  if (!end && !pitch && !projected) return null
  const mark = (p: Point) => (
    <g>
      <circle cx={p.x} cy={p.y} r={19} fill="#0c55ff" stroke="#fff" strokeWidth="6" />
      <circle cx={p.x} cy={p.y} r={5} fill="white" />
    </g>
  )
  return (
    <div className="ballMaps">
      {end && (
        <figure>
          <svg viewBox="121 -5 458 458">
            <Ground mini balls={[]} active="" onZone={() => {}} />
            <path
              d={'M' + center.x + ' ' + center.bat + ' L' + end.x + ' ' + end.y}
              stroke="#0b51ef"
              strokeWidth="7"
            />
            {mark(end)}
          </svg>
          <figcaption>Shot endpoint</figcaption>
        </figure>
      )}
      {pitch && (
        <figure>
          <svg viewBox="0 0 500 444">
            <Strip zones />
            {mark(pitch)}
          </svg>
          <figcaption>Bounce</figcaption>
        </figure>
      )}
      {projected && (
        <figure>
          <svg viewBox="0 0 500 444">
            <Batter />
            {mark(projected)}
          </svg>
          <figcaption>At stumps</figcaption>
        </figure>
      )}
    </div>
  )
}

export function MetricsRow({ s, role }: { s: Metrics; role: Role }) {
  const values =
    role === 'bat'
      ? [
          ['Matches', s.matches],
          ['Runs', s.runs.toLocaleString()],
          ['Balls', s.balls.toLocaleString()],
          ['Average', fmt(s.avg)],
          ['Strike rate', fmt(s.rate)],
          ['4s / 6s', s.fours + ' / ' + s.sixes],
        ]
      : [
          ['Matches', s.matches],
          ['Wickets', s.outs],
          ['Overs', overs(s.balls)],
          ['Average', fmt(s.avg)],
          ['Economy', fmt(s.econ)],
          ['Strike rate', fmt(s.rate)],
        ]
  return (
    <div className="metrics">
      {values.map(([label, n]) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{n}</strong>
        </div>
      ))}
    </div>
  )
}

export function Delivery({
  b,
  list,
  open,
  close,
}: {
  b: Ball
  list: Ball[]
  open: OpenBall
  close: () => void
}) {
  const n = list.indexOf(b)
  return (
    <Modal title="Delivery details" close={close}>
      <div className="delivery">
        <small>
          {b.m.league} · {dateText(b.m.date)} · Innings {b.inn}
        </small>
        <h2>{matchTitle(b.m)}</h2>
        <p>{b.m.venue}</p>
        <div className="event">
          <strong>{position(b)}</strong>
          <span>
            {playerName(b.bowl)} to <b>{playerName(b.bat)}</b>
          </span>
          <b style={{ color: pickColor(b) }}>{result(b)}</b>
        </div>
        <DeliveryMaps b={b} />
        <dl>
          {[
            ['Batting team', b.team],
            ['Non-striker', b.non_striker],
            ['Runs off bat', b.runs],
            ['Extras', extra(b)],
            ['Dismissal', b.kind ? b.dismissed + ' · ' + b.kind : 'None'],
            ['Fielder', b.fielder || '—'],
            ['Shot', pretty(b.shot)],
            ['Region', area(b)],
            ['Line', lineName(b)],
            ['Length', lengthName(b)],
            ['Bowling', pretty(b.bowl.style)],
            ['Control', pretty(b.control)],
            ['Phase', b.phase],
            ['Legal delivery', b.legal ? 'Yes' : 'No'],
            ['Release speed', b.speed ? b.speed + ' km/h' : '—'],
            ['Bounce from stumps', b.bx != null && b.bx >= 0 ? b.bx.toFixed(2) + ' m' : '—'],
            ['Height at stumps', b.sz != null ? b.sz.toFixed(2) + ' m' : '—'],
            ['Required rate', b.required && !b.m.method ? fmt(b.required) : '—'],
          ].map(([label, v]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="fine">
          Cricsheet #{b.match} · Cricinfo tags{b.bx != null ? ' · Hawk-Eye tracking' : ''}. A dash means
          unavailable or not applicable.
        </p>
        <div className="pager">
          <button disabled={n <= 0} onClick={() => open(list[n - 1], list)}>
            <ChevronLeft /> Previous
          </button>
          {n + 1} of {list.length}
          <button disabled={n >= list.length - 1} onClick={() => open(list[n + 1], list)}>
            Next <ChevronRight />
          </button>
        </div>
      </div>
    </Modal>
  )
}
export function InsightPanel({ balls, role }: { balls: Ball[]; role: Role }) {
  const list = useMemo(() => insights(balls, role), [balls, role])
  return (
    <aside className="panel insights">
      <h2>
        <Lightbulb size={20} />
        Key insights
      </h2>
      {list.map((o, i) => (
        <div className="observation" key={i}>
          <div className={o.weak ? 'red' : 'blue'}>
            {o.weak ? <TrendingDown size={18} /> : i ? <TrendingUp size={18} /> : <Target size={18} />}
          </div>
          <div>
            <b>{o.title}</b>
            <p>{o.text}</p>
          </div>
        </div>
      ))}
      <p className="fine">
        {balls.length < 60 || new Set(balls.map((b) => b.match)).size < 3
          ? 'Small sample. Only descriptive totals are shown.'
          : new Set(balls.map((b) => b.m.format)).size > 1
            ? 'Select one format for rate comparisons.'
            : 'Rate comparisons require 30 balls across 3 matches per group. Patterns are descriptive.'}
      </p>
    </aside>
  )
}

function Rows({ balls, role, open }: { balls: Ball[]; role: Role; open: OpenBall }) {
  const [page, setPage] = useState(0),
    [search, query] = useState('')
  const items = useMemo(
    () =>
      search
        ? balls.filter((b) =>
            [
              b.bowl.name,
              b.bat.name,
              b.m.date,
              b.m.team1,
              b.m.team2,
              position(b),
              result(b),
              b.shot,
              b.kind,
              b.phase,
              b.direction,
            ]
              .join(' ')
              .toLowerCase()
              .includes(search.toLowerCase()),
          )
        : balls,
    [balls, search],
  )
  useEffect(() => setPage(0), [items])
  const from = page * 12,
    to = Math.min(from + 12, items.length)
  return (
    <>
      <div className="tableTop">
        <strong>{items.length.toLocaleString()} deliveries</strong>
        <label className="searchInput">
          <Search size={15} />
          <input value={search} placeholder="Search deliveries" onChange={(e) => query(e.target.value)} />
        </label>
      </div>
      <div className="tableScroll">
        <table>
          <thead>
            <tr>
              {[
                'Date',
                'Ball',
                role === 'bat' ? 'Bowler' : 'Batter',
                'Line',
                'Length',
                'Shot',
                'Outcome',
                '',
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.slice(from, to).map((b) => (
              <tr
                key={b.id}
                onClick={() => open(b, items)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') open(b, items)
                }}
              >
                <td>{dateText(b.m.date)}</td>
                <td>
                  <b>{position(b)}</b>
                </td>
                <td>{role === 'bat' ? b.bowl.short : b.bat.short}</td>
                <td>{lineName(b)}</td>
                <td>{lengthName(b)}</td>
                <td>{pretty(b.shot)}</td>
                <td>
                  <i className="outcome" style={{ background: pickColor(b) }} />
                  {result(b)}
                </td>
                <td>
                  <ChevronRight size={14} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pager">
        <button disabled={!from} onClick={() => setPage(page - 1)}>
          <ChevronLeft />
          Previous
        </button>
        {items.length ? from + 1 : 0}–{to} of {items.length}
        <button disabled={to >= items.length} onClick={() => setPage(page + 1)}>
          Next
          <ChevronRight />
        </button>
      </div>
    </>
  )
}
function SplitTable({ balls, role, open }: { balls: Ball[]; role: Role; open: OpenBall }) {
  const [split, choose] = useState<keyof typeof splits>(role === 'bat' ? 'Scoring zones' : 'Line & length')
  const groups = group(balls, splits[split], role)
  const all = stats(balls, role)
  const bat = role === 'bat'
  return (
    <>
      <div className="tableTop">
        <Pick
          label="Break down by"
          value={split}
          change={(v) => choose(v as keyof typeof splits)}
          options={Object.keys(splits)}
        />
        <span className="fine">Select a row to inspect balls</span>
      </div>
      <div className="tableScroll">
        <table className="numeric">
          <thead>
            <tr>
              {[
                split,
                'Balls',
                'Runs',
                bat ? 'SR' : 'Econ',
                bat ? 'Out' : 'Wkts',
                'Wkt %',
                'Dot %',
                'Bdy %',
                'Runs/ball',
                'Bdy runs %',
                bat ? 'Control %' : 'Wkts / over',
                'Matches',
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...groups, { ...all, name: 'Overall', list: balls }].map((g) => (
              <tr key={g.name} onClick={() => open(g.list[0], g.list)}>
                <td>
                  {g.name}
                  {!enough(g) && ' *'}
                </td>
                <td>{g.balls}</td>
                <td>
                  <b>{g.runs}</b>
                </td>
                <td>{fmt(bat ? g.rate : g.econ)}</td>
                <td>{g.outs}</td>
                <td>{pct(g.dismiss)}</td>
                <td>{pct(g.dot)}</td>
                <td>{pct(g.boundary)}</td>
                <td>{fmt(g.rpb)}</td>
                <td>{pct(g.share)}</td>
                <td>{bat ? pct(g.control) + ' (' + g.known + ')' : fmt(g.wpo)}</td>
                <td>{g.matches}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fine">
        * Fewer than 30 balls or 3 matches. A dash marks unavailable data. Non-striker dismissals are excluded
        from individual delivery splits.
      </p>
    </>
  )
}
function Strategy({ balls, open, role }: { balls: Ball[]; open: OpenBall; role: Role }) {
  const [focus, set] = useState('All types')
  const data = balls.filter((b) => focus === 'All types' || b.family === focus)
  const all = stats(data, role),
    mixed = new Set(data.map((b) => b.m.format)).size > 1
  const groups = group(data, splits['Line & length'], role).filter((g) => !g.name.includes('—'))
  const valid = groups.filter((g) => enough(g) && all.balls - g.balls >= 30 && !mixed)
  const best = valid.sort((a, b) => a.rpb! - b.rpb!)[0]
  const [selection, pick] = useState('')
  const active = groups.find((g) => g.name === selection) || best || groups[0]
  return (
    <div className="strategy">
      <div className="tableTop">
        <h3>Bowling strategy</h3>
        <Pick label="Bowling type" options={['All types', 'Pace', 'Spin']} value={focus} change={set} />
      </div>
      <p>
        Select a line and length to review historical results for this sample. Rates describe past deliveries
        and do not predict the next ball.
      </p>
      {active && (
        <>
          <Pick
            label="Line and length"
            options={groups.map((g) => g.name)}
            value={active.name}
            change={pick}
          />
          <div className="tableScroll">
            <table>
              <thead>
                <tr>
                  <th>Delivery</th>
                  <th>Balls</th>
                  <th>Runs / ball</th>
                  <th>Dots</th>
                  <th>Dismissals</th>
                  <th>Matches</th>
                </tr>
              </thead>
              <tbody>
                {[{ ...all, name: 'Overall', list: data }, active].map((g) => (
                  <tr key={g.name} onClick={() => open(g.list[0], g.list)}>
                    <td>{g.name}</td>
                    <td>{g.balls}</td>
                    <td>{fmt(g.rpb)}</td>
                    <td>{pct(g.dot)}</td>
                    <td>
                      {g.outs} ({pct(g.dismiss)})
                    </td>
                    <td>{g.matches}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Most frequent · <b>{groups[0].name}</b> ({groups[0].balls} of {all.balls} balls)
          </p>
        </>
      )}
      {valid.length > 1 ? (
        <p>
          Lowest runs per ball among {valid.length} eligible combinations · <b>{best.name}</b> (
          {fmt(best.rpb)} from {best.balls} balls across {best.matches} matches vs {fmt(all.rpb)} overall).
        </p>
      ) : (
        <p>Insufficient data to rank multiple combinations.</p>
      )}
      <p className="fine">
        {active && !enough(active) ? 'Small sample for the selected combination. ' : ''}Rankings require a
        single format, 30 balls across at least 3 matches and 30 other balls.
      </p>
    </div>
  )
}
function Recent({ balls, role, open }: { balls: Ball[]; role: Role; open: OpenBall }) {
  const list = group(balls, (b) => b.match + '-' + b.inn, role)
    .sort((a, b) => b.list[0].m.date.localeCompare(a.list[0].m.date))
    .slice(0, 10)
  const max = Math.max(...list.map((g) => (role === 'bat' ? g.runs : g.outs)), 1)
  return (
    <div className="recent">
      <h3>
        Last {list.length} innings · {role === 'bat' ? 'runs' : 'wickets'}
      </h3>
      {list.map((g) => (
        <button key={g.name} onClick={() => open(g.list[0], g.list)}>
          <span>{dateText(g.list[0].m.date)}</span>
          <span>
            {role === 'bat' ? g.list[0].opponent : g.list[0].team} · {g.list[0].inn}
          </span>
          <div>
            <i style={{ width: (100 * (role === 'bat' ? g.runs : g.outs)) / max + '%' }} />
          </div>
          <b>{role === 'bat' ? g.runs : g.outs}</b>
          <small>{g.balls} balls</small>
        </button>
      ))}
    </div>
  )
}
export function Analysis({ balls, role, open }: { balls: Ball[]; role: Role; open: OpenBall }) {
  const sections = ['Deliveries', 'Breakdown', 'Recent form', 'Strategy']
  const [tab, set] = useState(sections.find((t) => t === incoming.get('section')) || 'Deliveries')
  useChartLink('section', { section: tab === 'Deliveries' ? '' : tab })
  return (
    <div className="lower">
      <section className="panel details">
        <div className="tabs">
          {sections.map((t) => (
            <button className={tab === t ? 'active' : ''} key={t} onClick={() => set(t)}>
              {t}
            </button>
          ))}
        </div>
        {tab === 'Deliveries' ? (
          <Rows {...{ balls, role, open }} />
        ) : tab === 'Breakdown' ? (
          <SplitTable {...{ balls, role, open }} />
        ) : tab === 'Recent form' ? (
          <Recent {...{ balls, role, open }} />
        ) : (
          <Strategy {...{ balls, open, role }} />
        )}
      </section>
      <InsightPanel {...{ balls, role }} />
    </div>
  )
}
