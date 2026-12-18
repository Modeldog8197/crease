import {
  type Ball,
  type Role,
  credited,
  wicket,
  area,
  lineName,
  lengthName,
  pretty,
  playerName,
} from './model.ts'
export const ratio = (n: number, d: number, mul = 1) => (d ? (n * mul) / d : null)
export const fmt = (v: number | null, dp = 2) => (v == null ? '—' : v.toFixed(dp))
export const pct = (v: number | null) => (v == null ? '—' : v.toFixed(1) + '%')
export const overs = (n: number) => Math.floor(n / 6) + '.' + (n % 6)
export function stats(data: Ball[], role: Role = 'bat', player?: string) {
  const batting = role === 'bat'
  let runs = 0,
    balls = 0,
    dots = 0,
    fours = 0,
    sixes = 0,
    outs = 0,
    bruns = 0,
    control = 0,
    known = 0
  const matches = new Set<number>()
  for (const b of data) {
    matches.add(b.match)
    if (batting) {
      if (wicket(b) && (player ? b.out_id === player : b.out_id === b.batter)) outs++
      if (player && b.batter !== player) continue
      runs += b.runs
      balls += b.faced
      if (b.faced && !b.runs) dots++
    } else {
      if (credited(b)) outs++
      runs += b.conceded
      balls += b.legal
      if (b.legal && !(b.runs + b.extras)) dots++
    }
    if (b.boundary) {
      if (b.runs === 4) fours++
      else sixes++
      bruns += b.runs
    }
    if (b.control) {
      known++
      if (b.control === 'in control') control++
    }
  }
  return {
    matches: matches.size,
    runs,
    balls,
    dots,
    outs,
    fours,
    sixes,
    bounds: fours + sixes,
    rate: batting ? ratio(runs, balls, 100) : ratio(balls, outs),
    avg: ratio(runs, outs),
    econ: ratio(runs, balls, 6),
    dot: ratio(dots, balls, 100),
    boundary: ratio(fours + sixes, balls, 100),
    share: ratio(bruns, runs, 100),
    dismiss: ratio(outs, balls, 100),
    wpo: ratio(outs, balls, 6),
    rpb: ratio(runs, balls),
    control: ratio(control, known, 100),
    known,
  }
}
export type Metrics = ReturnType<typeof stats>
export const splits = {
  'Scoring zones': area,
  'Shot type': (b: Ball) => pretty(b.shot),
  'Pace vs spin': (b: Ball) => b.family,
  'Arm & type': (b: Ball) => b.arm + ' ' + b.family.toLowerCase(),
  'Bowling arm': (b: Ball) => b.arm,
  'Bowling style': (b: Ball) => pretty(b.bowl.style),
  'Batting hand': (b: Ball) => pretty(b.bat.hand),
  Line: lineName,
  Length: lengthName,
  'Line & length': (b: Ball) => lineName(b) + ' · ' + lengthName(b),
  Phase: (b: Ball) => b.phase,
  Innings: (b: Ball) => 'Innings ' + b.inn,
  Format: (b: Ball) => b.m.format,
  Season: (b: Ball) => b.m.season,
  Year: (b: Ball) => b.m.date.slice(0, 4),
  Bowler: (b: Ball) => b.bowl.short,
  Batter: (b: Ball) => b.bat.short,
}
export function group(data: Ball[], get: (b: Ball) => string, role: Role = 'bat') {
  const map = new Map<string, Ball[]>()
  for (const b of data) {
    const k = get(b) || '—'
    if (!map.has(k)) map.set(k, [])
    map.get(k)!.push(b)
  }
  return [...map]
    .map(([name, list]) => ({ name, list, ...stats(list, role) }))
    .sort((a, b) => b.balls - a.balls)
}
export const enough = (s: Metrics) => s.balls >= 30 && s.matches >= 3
export function insights(data: Ball[], role: Role) {
  const baseline = stats(data, role)
  const mixed = new Set(data.map((b) => b.m.format)).size > 1
  const results: { title: string; text: string; weak?: boolean }[] = []
  const bat = role === 'bat'
  if (!baseline.balls) return results
  const usable = (s: Metrics) => enough(s) && !mixed && baseline.balls >= 60 && baseline.balls - s.balls >= 30
  const split = (f: (b: Ball) => string) =>
    group(data, f, role).filter((g) => !g.name.includes('—') && g.name !== 'Unknown')
  const sample = (s: Metrics) =>
    s.balls +
    (s.balls === 1 ? ' ball in ' : ' balls in ') +
    s.matches +
    (s.matches === 1 ? ' match' : ' matches')
  const zone = split(area)
    .filter((g) => g.balls >= 10)
    .sort((a, b) => b.runs - a.runs)[0]
  if (zone && bat)
    results.push({
      title: 'Most runs by region',
      text:
        zone.name +
        ' accounted for ' +
        zone.runs +
        ' of ' +
        baseline.runs +
        ' runs (' +
        pct(ratio(zone.runs, baseline.runs, 100)) +
        ') from ' +
        sample(zone) +
        '.',
    })
  const lines = split(splits['Line & length'])
  const common = lines[0]
  if (common && !bat)
    results.push({
      title: 'Most frequent delivery',
      text:
        common.name +
        ' accounted for ' +
        common.balls +
        ' of ' +
        baseline.balls +
        ' legal balls, with ' +
        common.outs +
        ' wickets.',
    })
  if (!bat && enough(baseline)) {
    const total = lines.reduce((n, g) => n + g.balls, 0)
    if (total >= 30) {
      const repeated = lines.reduce((n, g) => n + g.balls * (g.balls - 1), 0)
      results.push({
        title: 'Line and length consistency',
        text:
          pct(ratio(repeated, total * (total - 1), 100)) +
          ' of pairs among ' +
          total +
          ' tagged legal balls shared the same line and length. The most common zone covered ' +
          pct(ratio(common.balls, total, 100)) +
          ' of them.',
      })
    }
  }
  const pressure = lines.filter(usable).sort((a, b) => (b.dot ?? 0) - (a.dot ?? 0))[0]
  if (pressure && (pressure.dot ?? 0) > (baseline.dot ?? 0))
    results.push({
      title: 'Highest dot-ball rate',
      text:
        pressure.name +
        ' produced ' +
        pressure.dots +
        ' dots from ' +
        sample(pressure) +
        ' (' +
        pct(pressure.dot) +
        ' vs ' +
        pct(baseline.dot) +
        ' overall).',
      weak: bat,
    })
  const style = split((b) => (bat ? b.arm + ' ' + b.family.toLowerCase() : pretty(b.bat.hand)))
    .filter((g) => usable(g) && !g.name.includes('Unknown') && !g.name.includes('unknown'))
    .sort((a, b) => (bat ? a.rpb! - b.rpb! : b.rpb! - a.rpb!))[0]
  if (style && (bat ? style.rpb! < baseline.rpb! : style.rpb! > baseline.rpb!))
    results.push({
      title: bat ? 'Lowest scoring rate' : 'Highest cost per over',
      text:
        style.name +
        ' · ' +
        style.runs +
        ' runs from ' +
        sample(style) +
        '. ' +
        (bat ? 'Strike rate ' + fmt(style.rate) : 'Economy ' + fmt(style.econ)) +
        ' vs ' +
        fmt(bat ? baseline.rate : baseline.econ) +
        ' overall.',
      weak: true,
    })
  const danger = lines.filter((g) => usable(g) && g.outs >= 3).sort((a, b) => b.dismiss! - a.dismiss!)[0]
  if (danger && danger.dismiss! > baseline.dismiss!)
    results.push({
      title: 'Highest dismissal rate',
      text:
        danger.name +
        ' · ' +
        danger.outs +
        ' wickets in ' +
        sample(danger) +
        ' (' +
        pct(danger.dismiss) +
        ' vs ' +
        pct(baseline.dismiss) +
        ' overall).',
      weak: bat,
    })
  const rival = split((b) => (bat ? playerName(b.bowl) : playerName(b.bat)))
    .filter((g) => usable(g) && g.outs >= 3)
    .sort((a, b) => b.dismiss! - a.dismiss!)[0]
  if (rival && rival.dismiss! > baseline.dismiss!)
    results.push({
      title: bat ? 'Highest dismissal rate by bowler' : 'Most frequent dismissal by batter',
      text:
        rival.name +
        ' · ' +
        rival.outs +
        ' dismissals in ' +
        sample(rival) +
        ' (' +
        pct(rival.dismiss) +
        ' vs ' +
        pct(baseline.dismiss) +
        ' overall).',
      weak: bat,
    })
  const shot = split(splits['Shot type'])
    .filter((g) => g.balls >= 10)
    .sort((a, b) => b.runs - a.runs)[0]
  if (shot)
    results.push({
      title: bat ? 'Most productive shot' : 'Most runs conceded by shot',
      text:
        shot.name +
        ' · ' +
        shot.runs +
        ' runs from ' +
        sample(shot) +
        ', including ' +
        shot.bounds +
        ' boundaries. Overall, ' +
        pct(baseline.share) +
        ' of runs came from boundaries.',
    })
  if (results.length < 3)
    results.push({
      title: 'Boundary share',
      text:
        baseline.fours +
        ' fours and ' +
        baseline.sixes +
        ' sixes across ' +
        sample(baseline) +
        ' accounted for ' +
        pct(baseline.share) +
        ' of ' +
        baseline.runs +
        ' runs.',
    })
  return results.slice(0, 5)
}
