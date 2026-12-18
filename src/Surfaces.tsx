import { useEffect, useRef, useId } from 'react'
import { area, areas, lengths, lines, type Ball } from './model'
import { center, pitchW, pitchY, zoneCell, type Point } from './geometry'

/** Density is computed exclusively from the projected, measured samples. */
export function Density({ points, width, spread }: { points: Point[]; width: number; spread: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d')!,
      w = canvas.width,
      h = canvas.height
    const grid = new Float32Array(w * h)
    const rad = Math.round(3 * spread)
    for (const { x, y } of points) {
      for (let j = Math.max(0, Math.round(y) - rad); j < Math.min(h, y + rad); j++) {
        const dy = (y - j) ** 2
        for (let i = Math.max(0, Math.round(x) - rad); i < Math.min(w, x + rad); i++)
          grid[j * w + i] += Math.exp(-((x - i) ** 2 + dy) / (2 * spread ** 2))
      }
    }
    let peak = 0
    grid.forEach((v) => {
      if (v > peak) peak = v
    })
    const img = ctx.createImageData(w, h)
    const stops = [
      [14, 70, 233, 0],
      [15, 74, 243, 165],
      [0, 184, 255, 215],
      [26, 235, 192, 232],
      [137, 245, 64, 239],
      [254, 237, 40, 245],
      [255, 129, 0, 251],
      [255, 41, 8, 254],
      [218, 3, 5, 255],
    ]
    grid.forEach((v, i) => {
      const level = Math.min(7.999, (v / (peak || 1)) ** 0.65 * 8),
        k = Math.floor(level)
      for (let c = 0; c < 4; c++)
        img.data[i * 4 + c] = stops[k][c] + (level - k) * (stops[k + 1][c] - stops[k][c])
    })
    ctx.putImageData(img, 0, 0)
  }, [points, spread])
  return (
    <foreignObject width={width} height="444" pointerEvents="none">
      <canvas ref={ref} width={width} height={444} />
    </foreignObject>
  )
}

export function Ground({
  balls,
  onZone,
  active,
  mini = false,
}: {
  balls: Ball[]
  onZone: (s: string) => void
  active: string
  mini?: boolean
}) {
  const id = useId()
  const { x, y, r } = center
  return (
    <>
      <defs>
        <clipPath id={id}>
          <circle cx={x} cy={y} r={r} />
        </clipPath>
        <radialGradient id={id + 'v'}>
          <stop stopColor="#c3ed83" stopOpacity=".22" />
          <stop offset="0.84" stopColor="#3c9945" stopOpacity=".04" />
          <stop offset="1" stopColor="#125627" stopOpacity=".27" />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r + 3.1} fill="#f3faf0" stroke="#b5cbaf" strokeWidth="1" />
      <g clipPath={'url(#' + id + ')'}>
        <rect x="120" width={460} height="444" fill="#71b35c" />
        {Array.from({ length: 7 }, (_, i) => (
          <rect key={i} x={125 + i * 69} width={34.5} height="444" fill="#60a74f" />
        ))}
        <rect x="120" width="460" height="444" fill={'url(#' + id + 'v)'} />
        <image
          href="/grain.svg"
          width="700"
          height="444"
          opacity=".13"
          style={{ mixBlendMode: 'soft-light' }}
        />
        {areas.map((_, i) => (
          <path
            key={i}
            d="M350 222V12"
            transform={'rotate(' + i * 45 + ' 350 222)'}
            stroke="#fff"
            opacity=".42"
            strokeWidth="1"
          />
        ))}
        <rect
          x="263"
          y="105"
          rx="87"
          width="174"
          height="234"
          fill="none"
          stroke="white"
          strokeWidth="1.7"
          strokeDasharray="6 4"
          opacity=".88"
        />
        <circle cx={x} cy={y} r={r - 4} fill="none" stroke="#fff" strokeWidth="1.5" opacity=".95" />
        <rect x="337" y="184" width="26" height="76" fill="#b3b363" opacity=".7" />
        <rect
          x="341"
          y="186"
          width="18"
          height="72"
          rx="1"
          fill="#e4c48c"
          stroke="#b39868"
          strokeWidth=".55"
        />
        {[0, 180].map((a) => (
          <g key={a} transform={'rotate(' + a + ' 350 222)'}>
            <path d="M337 194H363 M342 190H358 M343 188V198M357 188V198" stroke="white" strokeWidth="1.2" />
            {[-2, 0, 2].map((d) => (
              <circle key={d} cx={350 + d} cy={190} r="1.1" fill="#62472d" />
            ))}
          </g>
        ))}
      </g>
      {!mini &&
        areas.map((s, i) => {
          const left = i > 3,
            k = left ? 7 - i : i
          const labelX = left ? [172, 102, 102, 172][k] : [528, 598, 598, 528][k],
            labelY = [45, 148, 296, 399][k]
          const vals = balls.filter((b) => area(b) === s)
          const runs = vals.reduce((n, b) => n + b.runs, 0)
          return (
            <g
              className={'region ' + (s === active ? 'on' : '')}
              key={s}
              transform={'translate(' + labelX + ' ' + labelY + ')'}
              textAnchor={left ? 'end' : 'start'}
              onClick={() => onZone(s)}
              tabIndex={0}
              role="button"
              aria-label={s + ', ' + runs + ' runs'}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onZone(s)
              }}
            >
              <title>
                {s} · {runs} runs from {vals.filter((b) => b.faced).length} balls with a direction
              </title>
              <rect x={left ? -93 : -8} y="-26" width="102" height="56" fill="transparent" />
              <text fontSize="14" y="-4" fontWeight="500" fill="#576170">
                {s}
              </text>
              <text y="18" fontSize="19" fontWeight="740" fill="#13181e">
                {runs}
                <tspan fontWeight="480" fontSize="13" fill="#69727d">
                  {' '}
                  runs
                </tspan>
              </text>
            </g>
          )
        })}
    </>
  )
}

export function Wickets({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  const id = useId()
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}>
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#ae864e" />
          <stop offset=".35" stopColor="#fff" />
          <stop offset=".7" stopColor="#ffefd1" />
          <stop offset="1" stopColor="#916e48" />
        </linearGradient>
      </defs>
      {[-9, 0, 9].map((a) => (
        <g key={a}>
          <path d={'M' + a + ' 1l27 6'} stroke="#4d3014" opacity=".41" strokeWidth="3.5" />
          <rect
            x={a - 2.05}
            y="-40"
            width="4.1"
            height="41"
            rx="1"
            fill={'url(#' + id + ')'}
            stroke="#705838"
            strokeWidth=".5"
          />
          <path d={'M' + (a - 1.8) + ' -34h3.6m-3.6 3h3.6m-3.6 22h3.6'} stroke="#d92b19" strokeWidth="1.8" />
        </g>
      ))}
      <path d="M-10 -40H10" stroke="#a08054" strokeWidth="3.1" />
      <path d="M-10 -40H10" stroke="#fff4cc" strokeWidth="2" />
    </g>
  )
}
export function Turf({ plane = false }: { plane?: boolean }) {
  const id = useId()
  return (
    <>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#318339" />
          <stop offset=".4" stopColor="#519b41" />
          <stop offset="1" stopColor="#3b8433" />
        </linearGradient>
        <radialGradient id={id + 'v'} r=".75">
          <stop stopColor="#c4df75" stopOpacity=".15" />
          <stop offset="1" stopColor="#05371e" stopOpacity=".38" />
        </radialGradient>
        <linearGradient id={id + 'p'} x2=".1" y2="1">
          <stop stopColor="#c1a477" />
          <stop offset=".45" stopColor="#e2c79e" />
          <stop offset="1" stopColor="#d4b488" />
        </linearGradient>
        <pattern id={id + 'd'} width="25" height="16" patternUnits="userSpaceOnUse">
          <path
            d="M0 0l10 2m2 4l8 -1m-21 9l6 -1m2 -5h4m8 4l5 2"
            stroke="#594420"
            strokeWidth=".55"
            opacity=".18"
          />
        </pattern>
      </defs>
      <rect width="500" height="444" fill={'url(#' + id + ')'} />
      {[0, 78, 186, 332].map((a, i) => (
        <rect key={a} y={a} height={[36, 50, 67, 84][i]} width="500" fill="#113716" opacity=".098" />
      ))}
      <rect width="500" height="444" fill={'url(#' + id + 'v)'} />
      <g transform={plane ? 'translate(-260 258) scale(2.16 1)' : ''}>
        <path d="M144 41H314L388 450H70Z" fill={'url(#' + id + 'p)'} stroke="#b49e72" strokeWidth="2" />
        <path d="M144 41H314L388 450H70Z" fill={'url(#' + id + 'd)'} />
      </g>
      <image
        href="/grain.svg"
        width="500"
        height="444"
        preserveAspectRatio="none"
        opacity=".36"
        style={{ mixBlendMode: 'soft-light' }}
      />
      <image
        href="/grain.svg"
        width="500"
        height="444"
        preserveAspectRatio="none"
        opacity=".12"
        style={{ mixBlendMode: 'multiply' }}
      />
    </>
  )
}
export function Strip({ zones = false }: { zones?: boolean }) {
  return (
    <>
      <Turf />
      <path
        d="M128 54H330 M129 78H329 M159 54L152 91 M299 54L306 91"
        stroke="white"
        strokeWidth="2.4"
        opacity=".94"
      />
      <Wickets x={229} y={54} scale={0.87} />
      {[0, 2, 4, 7, 9, 12.4].map((n, i) => {
        const y = pitchY(n),
          x = 229 + pitchW(y)
        const end = i < 5 ? pitchY([2, 4, 7, 9, 12.4][i]) : y
        return (
          <g key={n}>
            {i > 0 && i < 5 && (
              <path
                d={'M' + (229 - pitchW(y) - 24) + ' ' + y + ' H' + (x + 29)}
                stroke="white"
                strokeDasharray="6 4"
                opacity=".81"
                strokeWidth="1.45"
              />
            )}
            {i < 5 && (
              <text className="stripLabel" fontSize="13.5" x={x + 24} y={(y + end) / 2 + 5}>
                {['Yorker', 'Full', 'Good length', 'Back of length', 'Short'][i]}
              </text>
            )}
          </g>
        )
      })}
      {[-1, 1].map((n) => (
        <line
          key={n}
          x1={229 + 29 * n}
          y1={80}
          x2={229 + 53 * n}
          y2="444"
          stroke="#fff"
          strokeDasharray="5 5"
          opacity=".5"
        />
      ))}
      {!zones &&
        ['OFF', 'MIDDLE', 'LEG'].map((t, i) => (
          <g key={t} transform={'translate(' + (130 + i * 99) + ' 415)'}>
            <rect x="-45" y="-13" rx="3" width="90" height="27" fill="#302d20" opacity=".58" />
            <text className="stripLabel" textAnchor="middle" y="5" fontSize="13" letterSpacing="1.2">
              {t}
            </text>
          </g>
        ))}
    </>
  )
}

export function Categories({ balls, choose }: { balls: Ball[]; choose: (bs: Ball[]) => void }) {
  const grid = lengths.map((_, r) =>
    lines.map((_, c) =>
      balls.filter((b) => {
        const k = zoneCell(b)
        return k?.row === r && k.col === c
      }),
    ),
  )
  const peak = Math.max(1, ...grid.flat().map((cell) => cell.length))
  return (
    <>
      <Turf />
      <Wickets x={229} y={54} scale={0.87} />
      <rect x="35" width="430" height="359" y="66" rx="8" fill="#f6f8f6" opacity=".96" />
      {lines.map((s, i) => (
        <text key={s} x={175 + i * 63} y="96" textAnchor="middle" fontSize="11" fontWeight="600">
          {s}
        </text>
      ))}
      {grid.map((row, r) => (
        <g key={r} transform={'translate(0 ' + (107 + 59 * r) + ')'}>
          <text x="48" y="29" fontSize="12" fontWeight="600">
            {lengths[r]}
          </text>
          {row.map((bs, i) => (
            <g
              key={i}
              className="cell"
              transform={'translate(' + (146 + i * 63) + ' 0)'}
              onClick={() => bs.length && choose(bs)}
            >
              <rect
                width="57"
                height="49"
                rx="4"
                fill={bs.length ? '#fa5527' : '#eee'}
                fillOpacity={bs.length ? 0.1 + (0.9 * bs.length) / peak : 1}
              />
              <text x="28" y="30" fontSize="15" fontWeight="650" textAnchor="middle">
                {bs.length}
              </text>
            </g>
          ))}
        </g>
      ))}
      <text x="250" y="416" fill="#555f67" textAnchor="middle" fontSize="13">
        Recorded tags · full tosses excluded
      </text>
    </>
  )
}
