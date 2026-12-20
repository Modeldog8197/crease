import { incoming, useChartLink } from './share'
import { areas } from './model'
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Info, Maximize2, Minus, Plus, RotateCcw } from 'lucide-react'
import { Ground, Density, Strip, ZonePitch, OutcomeHeatmap } from './Surfaces'
import Batter from './Batter'
import { shotPoint, bounce, stumpPoint, center, zoneCell, type Point } from './geometry'
import {
  type Ball,
  type Mode,
  type Role,
  area,
  colors,
  labels,
  shotTypes,
  pickColor,
  outcome,
  inMode,
  typeIndex,
  modes,
  position,
  pretty,
  result,
  lengthName,
  lineName,
} from './model'
import { Modal, Pick } from './UI'

export type OpenBall = (ball: Ball, list: Ball[]) => void
type MapProps = {
  balls: Ball[]
  open: OpenBall
  mode: Mode
  setMode: (m: Mode) => void
  info: () => void
  pitch?: boolean
  role?: Role
  caption?: string
  linkKey?: string
  anchor?: string
}
export function Glyphs({
  points,
  mode,
  shots,
  role,
}: {
  points: Point[]
  mode: Mode
  shots: boolean
  role: Role
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const w = shots ? 700 : 500
  useEffect(() => {
    const canvas = ref.current!,
      c = canvas.getContext('2d')!
    c.setTransform(3, 0, 0, 3, 0, 0)
    c.clearRect(0, 0, w, 444)
    if (shots) {
      for (const { x, y, b } of points) {
        c.lineWidth = b.boundary ? 1.85 : 1.35
        c.strokeStyle = pickColor(b, mode, role)
        c.globalAlpha = b.boundary ? 0.94 : outcome(b, role) === 0 ? 0.62 : 0.83
        c.beginPath()
        c.moveTo(center.x, center.bat)
        c.lineTo(x, y)
        c.stroke()
      }
    }
    if (shots) {
      // Repaint the crease above the spokes, retaining the direction of play.
      c.globalAlpha = 0.82
      c.fillStyle = '#eace9d'
      c.fillRect(339, 185, 22, 74)
      c.globalAlpha = 1
      c.strokeStyle = '#fff'
      c.lineWidth = 1.5
      for (const y of [191, 253]) {
        c.beginPath()
        c.moveTo(336, y)
        c.lineTo(364, y)
        c.stroke()
        c.strokeRect(341, y < 222 ? 186 : 253, 18, 5)
        c.fillStyle = '#543a25'
        for (const x of [347, 350, 353]) c.fillRect(x - 1, y < 222 ? 186 : 255, 2, 2)
      }
    }
    c.globalAlpha = 1
    for (const { x, y, b } of points) {
      const r = shots ? (b.boundary ? 4.9 : 3.8) : 5.25
      c.fillStyle = pickColor(b, mode, role)
      c.strokeStyle = '#fff'
      c.lineWidth = shots ? 1.15 : 1.25
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      if (outcome(b, role) === 6 && mode !== 'Shot types') {
        c.beginPath()
        c.moveTo(x - 2, y - 2)
        c.lineTo(x + 2, y + 2)
        c.moveTo(x - 2, y + 2)
        c.lineTo(x + 2, y - 2)
        c.stroke()
      }
    }
    if (shots && points.length) {
      c.fillStyle = 'white'
      c.beginPath()
      c.arc(center.x, center.bat, 4.1, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#202c2a'
      c.beginPath()
      c.arc(center.x, center.bat, 2.6, 0, Math.PI * 2)
      c.fill()
    }
  }, [w, points, shots, mode, role])
  return (
    <foreignObject x="0" y="0" width={w} height={444} pointerEvents="none">
      <canvas width={w * 3} height={444 * 3} ref={ref} style={{ width: w, height: 444 }} />
    </foreignObject>
  )
}

export function MapCard(props: MapProps) {
  const { balls, open, mode, setMode, info, pitch = false, role = 'bat', caption } = props
  const key = props.linkKey || (pitch ? 'pitch' : 'wheel')
  const saved = (field: string) => incoming.get(key + field)
  const startSolo = Number(saved('Legend') ?? -1)
  const [zoneFilter, filterZone] = useState(
    ['Boundaries', 'Dismissals', 'Dot balls'].find((t) => t === saved('Outcomes')) || 'All outcomes',
  )
  const [zones, showZones] = useState(saved('View') === 'zones' || saved('View') === 'counts')
  const [counts, showCounts] = useState(saved('View') === 'counts')
  const [big, expand] = useState(false),
    [bee, setBee] = useState(saved('View') === 'beehive'),
    [heat, showHeat] = useState(saved('Style') !== 'points')
  const [solo, focus] = useState<number | null>(
      Number.isInteger(startSolo) && startSolo >= 0 && startSolo <= 7 ? startSolo : null,
    ),
    [zone, setZone] = useState(areas.find((a) => a === saved('Zone')) || '')
  useChartLink(key, {
    [key + 'View']: pitch && zones ? (counts ? 'counts' : 'zones') : pitch && bee ? 'beehive' : '',
    [key + 'Style']: pitch && !heat ? 'points' : '',
    [key + 'Legend']: solo ?? undefined,
    [key + 'Outcomes']: zoneFilter !== 'All outcomes' ? zoneFilter : '',
    [key + 'Zone']: zone,
  })
  const [tip, hover] = useState<Point | null>(null),
    [zoom, scale] = useState(1),
    [origin, pan] = useState([0, 0])
  const drag = useRef<number[]>([])
  const width = pitch ? 500 : 700
  const measured = pitch && balls.some((b) => bounce(b))
  const hasTags = pitch && balls.some((b) => zoneCell(b))
  const fallback = pitch && !measured && !hasTags
  const categorical = pitch && (!measured || (hasTags && zones))
  const mixed = pitch && !categorical && balls.some((b) => b.m.league !== 'IPL' || b.m.season !== '2026')
  const zoneBalls = useMemo(
    () => (zoneFilter === 'All outcomes' ? balls : balls.filter((b) => inMode(b, zoneFilter as Mode, role))),
    [balls, zoneFilter, role],
  )
  const hive = bee && measured && !categorical
  const isHeat = pitch ? heat && !categorical : mode === 'Heatmap'
  const plotted = useMemo(() => {
    const pts: Point[] = []
    if (categorical) return pts
    for (const b of balls) {
      if (!pitch && (!inMode(b, mode, role) || (zone && area(b) !== zone))) continue
      const p = pitch ? (hive ? stumpPoint(b) : bounce(b)) : shotPoint(b)
      if (!p) continue
      if (
        solo !== null &&
        !isHeat &&
        (mode === 'Shot types' && !pitch ? (typeIndex(b.shot) + 7) % 7 : outcome(b, role)) !== solo
      )
        continue
      pts.push(p)
    }
    return pts.sort((a, b) => outcome(a.b) - outcome(b.b))
  }, [balls, pitch, hive, mode, solo, zone, isHeat, role, categorical])
  const reset = () => {
    scale(1)
    pan([0, 0])
    hover(null)
  }
  const initialPlot = useRef(true)
  useEffect(() => {
    if (initialPlot.current) {
      initialPlot.current = false
      return
    }
    focus(null)
    setZone('')
    reset()
  }, [mode, balls, bee, heat, zones, counts, zoneFilter])
  function relative(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM()!
    return [(e.clientX - matrix.e) / matrix.a, (e.clientY - matrix.f) / matrix.d]
  }
  function nearest(e: PointerEvent<SVGSVGElement>) {
    const [px, py] = relative(e)
    const x = (px - origin[0]) / zoom,
      y = (py - origin[1]) / zoom
    let best = (isHeat ? 23 : 10) ** 2,
      hit: Point | null = null
    for (const p of plotted) {
      const d = (x - p.x) ** 2 + (y - p.y) ** 2
      if (d <= best) {
        best = d
        hit = p
      }
    }
    return hit
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (drag.current.length && zoom > 1 && e.buttons === 1) {
      const [x, y] = relative(e),
        [x0, y0, ox, oy] = drag.current
      if (Math.hypot(x - x0, y - y0) > 3) drag.current[4] = 1
      pan([
        Math.max(width * (1 - zoom), Math.min(0, ox + x - x0)),
        Math.max(444 * (1 - zoom), Math.min(0, oy + y - y0)),
      ])
      hover(null)
    } else hover(nearest(e))
  }
  function enlarge(z: number) {
    scale(z)
    pan([(width * (1 - z)) / 2, 222 * (1 - z)])
    hover(null)
  }
  const title = !pitch
    ? 'Wagon wheel'
    : fallback
      ? 'Outcomes'
      : categorical
        ? counts
          ? 'Zone counts'
          : 'Zone heatmap'
        : hive
          ? 'Beehive'
          : 'Pitch map'
  const shown = fallback
    ? zoneBalls.length
    : categorical
      ? zoneBalls.filter((b) => zoneCell(b)).length
      : plotted.length
  const hasExtras = solo === 7 || plotted.some((p) => outcome(p.b, role) === 7)
  const legend = !pitch && mode === 'Shot types' ? shotTypes : hasExtras ? [...labels, 'Extras'] : labels
  const grid = (
    <div className={'chart ' + (pitch ? 'pitch' : 'wheel') + (big ? ' enlarged' : '')}>
      <div className="chartHead">
        {pitch && !fallback ? (
          <Pick
            label="View"
            style="chartTitle"
            value={title}
            options={[
              ...(measured ? ['Pitch map', 'Beehive'] : []),
              ...(hasTags ? ['Zone heatmap', 'Zone counts'] : []),
            ]}
            change={(s) => {
              showZones(s.startsWith('Zone'))
              showCounts(s === 'Zone counts')
              setBee(s === 'Beehive')
              showHeat(s !== 'Beehive')
            }}
          />
        ) : (
          <h2>{title}</h2>
        )}
        <button
          className="info icon"
          title={shown + ' of ' + balls.length + ' deliveries plotted · Read about coverage'}
          aria-label="Map data and coverage"
          onClick={info}
        >
          <Info size={16} />
        </button>
        <div className="spacer" />
        {pitch ? (
          categorical ? (
            <Pick
              style="mapPick"
              label="Outcomes"
              title={zoneFilter === 'All outcomes' ? 'All balls' : zoneFilter}
              value={zoneFilter}
              options={['All outcomes', 'Boundaries', 'Dismissals', 'Dot balls']}
              change={filterZone}
            />
          ) : (
            <div className="segment small">
              <button className={heat ? 'selected' : ''} onClick={() => showHeat(true)}>
                Heatmap
              </button>
              <button className={!heat ? 'selected' : ''} onClick={() => showHeat(false)}>
                Points
              </button>
            </div>
          )
        ) : (
          <Pick
            style="mapPick"
            value={mode}
            change={(m) => setMode(m as Mode)}
            options={[...modes]}
            label="Display"
          />
        )}
        {!big && (
          <button
            className="icon border"
            onClick={() => {
              hover(null)
              expand(true)
            }}
            title={'Expand ' + title}
          >
            <Maximize2 size={16} />
          </button>
        )}
      </div>
      <div className="graphic">
        <svg
          viewBox={'0 0 ' + width + ' 444'}
          aria-label={title + ' · ' + shown + ' of ' + balls.length + ' deliveries'}
          className={tip ? 'hit' : zoom > 1 ? 'zoomed' : ''}
          onPointerMove={move}
          onPointerLeave={() => {
            hover(null)
            drag.current = []
          }}
          onPointerDown={(e) => {
            drag.current = [...relative(e), ...origin]
          }}
          onPointerUp={(e) => {
            const p = nearest(e)
            if (!drag.current[4] && p) {
              hover(null)
              open(
                p.b,
                plotted.map((v) => v.b),
              )
            }
            drag.current = []
          }}
        >
          <g transform={'translate(' + origin.join(' ') + ') scale(' + zoom + ')'}>
            {!pitch ? (
              <Ground
                balls={plotted.map((p) => p.b)}
                active={zone}
                onZone={(s) => setZone(zone === s ? '' : s)}
              />
            ) : fallback ? (
              <OutcomeHeatmap balls={zoneBalls} role={role} choose={(bs) => open(bs[0], bs)} />
            ) : categorical ? (
              <ZonePitch counts={counts} balls={zoneBalls} choose={(bs) => open(bs[0], bs)} />
            ) : hive ? (
              <Batter />
            ) : (
              <Strip />
            )}
            {!categorical &&
              (isHeat ? (
                <Density points={plotted} width={width} spread={pitch ? 13 : 18} />
              ) : (
                <Glyphs shots={!pitch} mode={pitch ? 'All shots' : mode} points={plotted} role={role} />
              ))}
            {tip && (
              <circle
                cx={tip.x}
                cy={tip.y}
                r="8"
                fill="#0867fc"
                stroke="white"
                strokeWidth="2"
                pointerEvents="none"
              />
            )}
          </g>
        </svg>
        {categorical && !fallback && <span className="subset">Line &amp; length tags</span>}
        {mixed && <span className="subset">IPL 2026 only</span>}
        {!shown && (
          <div className="noPoint">
            <b>No mapped deliveries</b>
            {solo !== null || zone ? (
              <button
                onClick={() => {
                  focus(null)
                  setZone('')
                }}
              >
                Clear selection
              </button>
            ) : (
              <span>Try a different filter or map.</span>
            )}
          </div>
        )}
        {tip && (
          <div
            className="shotTip"
            style={{
              left: Math.max(20, Math.min(80, (100 * (tip.x * zoom + origin[0])) / width)) + '%',
              top: (100 * (tip.y * zoom + origin[1])) / 444 + '%',
              transform:
                tip.y * zoom + origin[1] < 134
                  ? 'translate(-50%,14px)'
                  : 'translate(-50%,calc(-100% - 14px))',
            }}
          >
            <b>
              {position(tip.b)} · {result(tip.b)}
            </b>
            <span>
              {tip.b.bowl.short} to {tip.b.bat.short}
            </span>
            <span>
              {pitch
                ? [lineName(tip.b), lengthName(tip.b)].join(' · ')
                : [pretty(tip.b.shot), area(tip.b)].join(' · ')}
            </span>
          </div>
        )}
        {big && (
          <div className="zoomPanel">
            <button
              aria-label="Zoom out"
              className="icon"
              disabled={zoom <= 1}
              onClick={() => enlarge(zoom - 0.5)}
            >
              <Minus size={15} />
            </button>
            {Math.round(zoom * 100)}%
            <button
              aria-label="Zoom in"
              className="icon"
              disabled={zoom >= 4}
              onClick={() => enlarge(zoom + 0.5)}
            >
              <Plus size={15} />
            </button>
            <button className="icon" onClick={reset}>
              <RotateCcw size={15} />
            </button>
          </div>
        )}
        {zone && (
          <button className="clearZone" onClick={() => setZone('')}>
            {zone} ×
          </button>
        )}
      </div>
      {isHeat || categorical ? (
        <div className="scaleRow">
          <span className="coverage">
            <strong>{shown.toLocaleString()}</strong>{' '}
            {pitch
              ? fallback
                ? 'deliveries'
                : categorical
                  ? 'tagged balls'
                  : hive
                    ? 'stump projections'
                    : 'pitch points'
              : 'scoring shots'}
          </span>
          <div className="scale">
            Low
            <i className={fallback ? 'simple' : ''} />
            High
          </div>
        </div>
      ) : (
        <div className="legend">
          {legend.map((s, i) => (
            <button
              key={s}
              aria-pressed={solo === i}
              className={solo !== null && solo !== i ? 'dim' : ''}
              onClick={() => focus(solo === i ? null : i)}
              title={solo === i ? 'Show all' : 'Isolate ' + s}
            >
              <i style={{ background: colors[i] }} />
              {s}
            </button>
          ))}
        </div>
      )}
      {big && (
        <div className="bigFoot">
          {shown} of {balls.length} deliveries plotted ·{' '}
          {categorical
            ? fallback
              ? 'Select a cell to inspect its deliveries.'
              : 'Recorded line and length. Select a zone to inspect its deliveries.'
            : 'Use + to zoom, then drag to pan. Select a point to see the delivery.'}
        </div>
      )}
    </div>
  )
  return (
    <div id={props.anchor} className={'panel mapPanel ' + (pitch ? 'pitchPanel' : 'groundPanel')}>
      {caption && <h3>{caption}</h3>}
      {big ? (
        <Modal
          wide
          title={caption || 'Explore deliveries'}
          close={() => {
            expand(false)
            reset()
          }}
        >
          {grid}
        </Modal>
      ) : (
        grid
      )}
    </div>
  )
}
