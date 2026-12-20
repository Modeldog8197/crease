import { incoming, useChartLink } from './share'
import { useMemo, useState } from 'react'
import { area, areas, position, type Ball } from './model'
import { center, shotPoint } from './geometry'
import type { OpenBall } from './Maps'

const colours = { four: '#15568c', six: '#c13b31' }
const rim = (angle: number, distance: number) => {
  const rad = (angle * Math.PI) / 180
  return [center.x + distance * Math.sin(rad), center.y - distance * Math.cos(rad)]
}

/** The positions are reported shot endpoints. Totals use the provider's field names. */
export function BoundaryWheel({ balls, open }: { balls: Ball[]; open: OpenBall }) {
  const [runs, setRuns] = useState([4, 6].find((v) => String(v) === incoming.get('boundary')) || 0)
  const [zone, setZone] = useState(areas.find((a) => a === incoming.get('region')) || '')
  useChartLink('boundaryFilter', { boundary: runs || '', region: zone })
  const [hover, point] = useState('')
  const shots = useMemo(
    () =>
      balls.flatMap((b) => {
        const loc = b.boundary ? shotPoint(b) : null
        return loc ? [loc] : []
      }),
    [balls],
  )
  const filtered = shots.filter((p) => !runs || p.b.runs === runs)
  const selected = filtered.filter((p) => !zone || area(p.b) === zone)
  const peak = Math.max(...areas.map((a) => filtered.filter((p) => area(p.b) === a).length))
  const { x, y, r, bat } = center
  const clicked = (s: string) => setZone((z) => (z === s ? '' : s))
  return (
    <div className="boundaryWheel">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 700 444"
        role="group"
        aria-label={selected.length + ' boundaries' + (zone ? ' through ' + zone : '')}
      >
        <circle cx={x} cy={y} r={r + 5} fill="#f7faf3" stroke="#466d56" strokeWidth="1.1" />
        {areas.map((a, i) => {
          const start = rim(i * 45, r),
            end = rim((i + 1) * 45, r)
          return (
            <path
              key={a}
              d={`M${x} ${y} L${start.join(' ')} A${r} ${r} 0 0 1 ${end.join(' ')}Z`}
              fill={a === zone ? '#b4d0a0' : i % 2 ? '#d6e6d0' : '#c8debf'}
              stroke="#f9faf1"
              strokeWidth={1.4}
            />
          )
        })}
        <circle cx={x} cy={y} r={r} stroke="#67916e" fill="none" />
        <g stroke="#799d7f" fill="none">
          <rect x="262" y="103" width="176" height="238" rx="88" strokeDasharray="5 5" strokeWidth="1.35" />
          <circle cx={x} cy={y} r={r - 10} stroke="#fffff0" strokeWidth="1.3" />
        </g>
        {selected.map(({ x, y, b }) => (
          <line
            key={b.id}
            x1={center.x}
            y1={bat}
            x2={x}
            y2={y}
            stroke={b.runs === 6 ? colours.six : colours.four}
            strokeWidth={hover === b.id ? 3.6 : b.runs === 6 ? 1.9 : 1.45}
            opacity={hover && hover !== b.id ? 0.27 : 0.85}
          />
        ))}
        <g pointerEvents="none">
          <rect x="337.5" y="182" width="25" height="80" fill="#d9b782" stroke="#947e50" strokeWidth=".8" />
          <path
            d="M333 193h34M333 251h34M340 185v11M360 185v11M340 248v11M360 248v11"
            stroke="#fff"
            strokeWidth="2"
          />
          <path
            d="M346 185v3 M350 185v3 M354 185v3 M346 256v3 M350 256v3 M354 256v3"
            stroke="#504331"
            strokeWidth="2"
          />
          <circle cx={x} cy={bat} r="4" fill="#192f24" stroke="#fff" strokeWidth={1.5} />
        </g>
        {selected.map(({ x, y, b }) => (
          <g
            key={b.id}
            className="endMark"
            onPointerEnter={() => point(b.id)}
            onPointerLeave={() => point('')}
            onClick={() =>
              open(
                b,
                selected.map((p) => p.b),
              )
            }
          >
            <title>
              {[b.bat.short, b.runs + ' runs', area(b), b.m.date + ', ' + position(b)].join(' · ')}
            </title>
            <circle
              cx={x}
              cy={y}
              r={hover === b.id ? 7 : b.runs === 6 ? 5.6 : 4.6}
              fill={b.runs === 6 ? colours.six : colours.four}
              stroke="white"
              strokeWidth="1.1"
            />
            <circle cx={x} cy={y} r={7} fill="transparent" />
          </g>
        ))}
        {areas.map((name, i) => {
          const left = i > 3,
            n = left ? 7 - i : i
          const ax = left ? [185, 113, 113, 185][n] : [515, 587, 587, 515][n]
          const ay = [44, 150, 294, 400][n]
          const total = filtered.filter((p) => area(p.b) === name).length
          const enabled = !!total || zone === name
          return (
            <g
              key={name}
              transform={`translate(${ax} ${ay})`}
              textAnchor={left ? 'end' : 'start'}
              role={enabled ? 'button' : undefined}
              tabIndex={enabled ? 0 : undefined}
              aria-pressed={zone === name}
              className={'fieldLabel' + (zone && zone !== name ? ' quiet' : '')}
              aria-label={name + ', ' + total + ' boundaries'}
              onKeyDown={(e) => {
                if (enabled && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  clicked(name)
                }
              }}
              onClick={() => enabled && clicked(name)}
            >
              <rect x={left ? -107 : -7} y="-29" width="115" height="59" fill="transparent" />
              <text y={-7} fontSize={17} fontWeight={550} fill="#345148">
                {name}
              </text>
              <text y={19} fontSize={26} fontWeight={720} fill={peak === total ? '#ab3024' : '#113e32'}>
                {total}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="shotKey">
        {[4, 6].map((n) => (
          <button
            key={n}
            aria-pressed={runs === n}
            className={runs && runs !== n ? 'inactive' : ''}
            onClick={() => {
              setRuns(runs === n ? 0 : n)
              setZone('')
              point('')
            }}
          >
            <i style={{ background: n === 4 ? colours.four : colours.six }} />
            {n === 4 ? 'Fours' : 'Sixes'} <b>{shots.filter((p) => p.b.runs === n).length}</b>
          </button>
        ))}
        {zone ? (
          <button className="resetZone" onClick={() => setZone('')}>
            {zone} ×
          </button>
        ) : (
          <span>{runs ? 'Select again to reset' : 'Select a fielding area'}</span>
        )}
      </div>
    </div>
  )
}
