export type Role = 'bat' | 'bowl'
export type Page = 'Home' | 'Players' | 'Matches' | 'Compare' | 'Matchups'
export type Player = {
  id: string
  name: string
  short: string
  country: string
  hand: string
  style: string
  role: string
  photo: string
  bat_map?: number
  bowl_map?: number
  bat: number
  bowl: number
}
export type Match = {
  id: number
  date: string
  season: string
  league: string
  tournament: string
  format: string
  venue: string
  team1: string
  team2: string
  result: string
  gender: string
  method: string
}
export type Catalog = { players: Record<string, Player>; matches: Match[] }
export type Ball = {
  match: number
  inn: number
  seq: number
  over: number
  ball: number
  batter: string
  bowler: string
  non_striker: string
  runs: number
  extras: number
  extra_type: string
  conceded: number
  legal: number
  faced: number
  boundary: number
  kind: string
  dismissed: string
  out_id: string | null
  fielder: string
  phase: string
  required: number | null
  last_five: number
  after_wicket: number
  bx: number | null
  by: number | null
  sy: number | null
  sz: number | null
  speed: number | null
  delivery_type: string
  line: string
  length: string
  shot: string
  control: string
  angle: number | null
  distance: number | null
  zone: number | null
  direction: string
  team: string
  target: number | null
  pre: number
  post: number
  id: string
  m: Match
  bat: Player
  bowl: Player
  opponent: string
  family: string
  arm: string
}
export const VIRAT = 'ba607b88',
  BUMRAH = '462411b3',
  ROHIT = '740742ef'
export const modes = ['All shots', 'Boundaries', 'Heatmap', 'Dismissals', 'Dot balls', 'Shot types'] as const
export type Mode = (typeof modes)[number]
export const colors = ['#717d89', '#ffb20c', '#13bcca', '#ae50ed', '#1365ed', '#ff4524', '#13191c', '#aa6c37']
export const labels = ['Dots', '1 run', '2 runs', '3+ runs', 'Fours', 'Sixes', 'Wickets']
export const shotTypes = ['Drive', 'Pull / hook', 'Cut', 'Flick / glance', 'Sweep', 'Defence', 'Other']
export const areas = [
  'Fine leg',
  'Square leg',
  'Midwicket',
  'Mid on',
  'Mid off',
  'Cover',
  'Point',
  'Third man',
]
export const lengths = ['Yorker', 'Full', 'Good length', 'Back of length', 'Short']
export const lines = ['Wide off', 'Outside off', 'Stumps', 'Leg', 'Wide leg']
export const lineMap: Record<string, string> = {
  'wide outside offstump': 'Wide off',
  'outside offstump': 'Outside off',
  'on the stumps': 'Stumps',
  'down leg': 'Leg',
  'wide down leg': 'Wide leg',
}
export const pretty = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : '—')
export const lengthName = (b: Ball) =>
  b.length === 'short of a good length' ? 'Back of length' : pretty(b.length)
export const lineName = (b: Ball) => lineMap[b.line] || '—'
export const area = (b: Ball) =>
  b.direction ? (b.direction === 'mid wicket' ? 'Midwicket' : pretty(b.direction)) : '—'
export const dateText = (s: string) =>
  new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const wicket = (b: Ball) => !!b.kind && !['retired hurt', 'retired not out'].includes(b.kind)
export const credited = (b: Ball) =>
  wicket(b) && !['run out', 'retired out', 'obstructing the field'].includes(b.kind)
export const dotBall = (b: Ball, role: Role) =>
  role === 'bat' ? !!b.faced && !b.runs : !!b.legal && !b.runs && !b.extras
export const outcome = (b: Ball, role: Role = 'bat') =>
  wicket(b) ? 6 : !b.runs && !dotBall(b, role) ? 7 : b.boundary ? (b.runs === 6 ? 5 : 4) : Math.min(3, b.runs)
export function extra(b: Ball) {
  if (!b.extras) return '0'
  const names: Record<string, string> = {
    legbyes: 'leg bye',
    byes: 'bye',
    noballs: 'no-ball',
    wides: 'wide',
    penalty: 'penalty run',
  }
  return b.extras + ' ' + (names[b.extra_type] || 'extra') + (b.extras > 1 ? 's' : '')
}
export const result = (b: Ball) =>
  wicket(b)
    ? 'Wicket'
    : b.extras
      ? [b.runs || '', extra(b)].filter(Boolean).join(' + ')
      : b.runs === 0
        ? 'Dot ball'
        : b.runs === 1
          ? '1 run'
          : b.runs + ' runs'
export const typeIndex = (s: string) =>
  ['drive', 'pull|hook', 'cut', 'glance|flick', 'sweep', 'defen'].findIndex((re) => new RegExp(re).test(s))
export const pickColor = (b: Ball, mode?: Mode, role: Role = 'bat') =>
  mode === 'Shot types' ? colors[(typeIndex(b.shot) + 7) % 7] : colors[outcome(b, role)]
export const inMode = (b: Ball, mode: Mode, role: Role = 'bat') =>
  mode === 'Boundaries'
    ? b.boundary
    : mode === 'Dismissals'
      ? wicket(b)
      : mode === 'Dot balls'
        ? dotBall(b, role)
        : mode === 'Heatmap'
          ? b.runs > 0
          : mode === 'Shot types'
            ? b.shot
            : true
export const nick: Record<string, string> = {
  'RG Sharma': 'Rohit Sharma',
  'JJ Bumrah': 'Jasprit Bumrah',
  'JC Buttler': 'Jos Buttler',
  'KL Rahul': 'KL Rahul',
  'MS Dhoni': 'MS Dhoni',
  'SA Yadav': 'Suryakumar Yadav',
  'JE Root': 'Joe Root',
  'SPD Smith': 'Steve Smith',
  'B Sai Sudharsan': 'Sai Sudharsan',
}
export function preferredRole(p: Player): Role {
  // If just one role has mapped data, show that role first on a player search.
  if (p.bat_map && !p.bowl_map) return 'bat'
  if (p.bowl_map && !p.bat_map) return 'bowl'
  return !p.bat || (p.role.includes('bowler') && p.bowl > p.bat * 2) ? 'bowl' : 'bat'
}

export function matchingPlayers(catalog: Catalog, query: string) {
  const text = query.toLowerCase().trim()
  return Object.values(catalog.players).filter((p) =>
    [playerName(p), p.name, p.short, p.country].join(' ').toLowerCase().includes(text),
  )
}
export function playerName(p: Player) {
  if (nick[p.short]) return nick[p.short]
  const parts = p.name.split(' '),
    short = p.short.split(' ')
  if (parts.length > 2 && short.length === 2 && parts.at(-1) === short[1]) return parts[0] + ' ' + short[1]
  return p.name
}
export const matchTitle = (m: Match) => m.team1 + ' vs ' + m.team2
export const hand = (p: Player) =>
  p.hand.startsWith('right') ? 'Right-hand bat' : p.hand.startsWith('left') ? 'Left-hand bat' : 'Unknown'
export const position = (b: Ball) => b.over + '.' + b.ball

export type Filter = Partial<
  Record<
    | 'league'
    | 'season'
    | 'opposition'
    | 'phase'
    | 'format'
    | 'team'
    | 'tournament'
    | 'year'
    | 'venue'
    | 'innings'
    | 'style'
    | 'family'
    | 'hand'
    | 'situation'
    | 'arm'
    | 'match'
    | 'line'
    | 'length'
    | 'shot'
    | 'gender',
    string
  >
>
export const filterNames: Record<keyof Filter, string> = {
  league: 'Competition',
  season: 'Season',
  opposition: 'Opposition',
  phase: 'Phase',
  format: 'Format',
  team: 'Team',
  tournament: 'Tournament',
  year: 'Year',
  venue: 'Venue',
  innings: 'Innings',
  style: 'Bowling style',
  family: 'Bowling type',
  hand: 'Batting hand',
  situation: 'Match situation',
  arm: 'Bowling arm',
  match: 'Match',
  line: 'Line',
  length: 'Length',
  shot: 'Shot type',
  gender: 'Competition category',
}
export function field(b: Ball, key: keyof Filter, role: Role) {
  switch (key) {
    case 'year':
      return b.m.date.slice(0, 4)
    case 'opposition':
      return role === 'bat' ? b.opponent : b.team
    case 'team':
      return role === 'bat' ? b.team : b.opponent
    case 'innings':
      return 'Innings ' + b.inn
    case 'style':
      return pretty(b.bowl.style)
    case 'hand':
      return hand(b.bat)
    case 'match':
      return matchTitle(b.m) + ' · ' + b.m.date
    case 'line':
      return lineName(b)
    case 'length':
      return lengthName(b)
    case 'shot':
      return pretty(b.shot)
    case 'gender':
      return b.m.gender === 'female' ? 'Women' : 'Men'
    case 'phase':
    case 'family':
    case 'arm':
      return b[key]
    case 'situation':
      return ''
    default:
      return b.m[key]
  }
}
export const situations: Record<string, (b: Ball) => boolean> = {
  Chasing: (b) => !!b.target,
  'Last five overs': (b) => !!b.last_five,
  'Over after a wicket': (b) => !!b.after_wicket,
  'Required rate ≥ 10': (b) => b.required !== null && b.required >= 10 && !b.m.method,
  'Close chase': (b) =>
    !!b.last_five && b.required !== null && b.required >= 6 && b.required <= 12 && !b.m.method,
}
export function filterBalls(balls: Ball[], filters: Filter, role: Role) {
  const entries = Object.entries(filters).filter((e) => e[1]) as [keyof Filter, string][]
  return balls.filter((b) =>
    entries.every(([k, v]) => (k === 'situation' ? situations[v](b) : field(b, k, role) === v)),
  )
}
export function options(balls: Ball[], key: keyof Filter, role: Role) {
  if (key === 'situation') return Object.keys(situations).filter((k) => balls.some(situations[k]))
  const a = [...new Set(balls.map((b) => field(b, key, role)))].filter((x) => x && x !== '—').sort()
  return key === 'season' || key === 'year' ? a.reverse() : a
}
export function makeBalls(data: { keys: string[]; rows: unknown[][] }, catalog: Catalog) {
  const matches = new Map(catalog.matches.map((m) => [m.id, m]))
  return data.rows
    .map((row) => {
      const b = Object.fromEntries(data.keys.map((k, i) => [k, row[i]])) as Ball
      b.id = [b.match, b.inn, b.seq].join('-')
      b.bat = catalog.players[b.batter]
      b.bowl = catalog.players[b.bowler]
      b.m = matches.get(b.match)!
      b.opponent = b.m.team1 === b.team ? b.m.team2 : b.m.team1
      const style = b.bowl.style
      b.family = b.delivery_type
        ? b.delivery_type === 'Seam'
          ? 'Pace'
          : 'Spin'
        : /fast|medium/.test(style)
          ? 'Pace'
          : /break|spin|orthodox|slow/.test(style)
            ? 'Spin'
            : 'Unknown'
      b.arm = style.includes('left-arm')
        ? 'Left-arm'
        : style.includes('right-arm') || style.startsWith('legbreak')
          ? 'Right-arm'
          : 'Unknown'
      return b
    })
    .sort((a, b) => b.m.date.localeCompare(a.m.date) || b.match - a.match || a.inn - b.inn || a.seq - b.seq)
}
