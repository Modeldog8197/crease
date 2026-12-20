import type { Ball, Role } from './model.ts'
import { areas, area, outcome, lineName, lengthName, lines, lengths } from './model.ts'
export type Point = { x: number; y: number; b: Ball }
export const center = { x: 350, y: 222, r: 208, bat: 193 }
export function shotPoint(b: Ball): Point | null {
  if (b.angle == null || b.distance == null || !b.direction) return null
  const a = (b.angle * Math.PI) / 180
  // The feed mirrors left-handers. Always display off to the left.
  const radius = Math.min(1.015, b.distance) * center.r
  return { x: center.x + radius * Math.sin(a), y: center.y - radius * Math.cos(a), b }
}
export const pitchY = (d: number) => 54 + (340 * d) / (18 - 0.44 * d)
export const pitchW = (y: number) => 86 + (y - 54) * 0.183
export function bounce(b: Ball): Point | null {
  if (b.bx === null || b.by === null || b.bx < 0 || b.bx > 12.45 || Math.abs(b.by) > 1.525) return null
  const y = pitchY(b.bx)
  return { x: 229 + ((b.bat.hand.startsWith('left') ? -1 : 1) * b.by * pitchW(y)) / 1.525, y, b }
}
export function stumpPoint(b: Ball): Point | null {
  if (b.sy === null || b.sz === null || b.sz < 0 || b.sz > 2.04 || Math.abs(b.sy) > 1.21) return null
  return { x: 235 + b.sy * (b.bat.hand.startsWith('left') ? -1 : 1) * 180, y: 394 - b.sz * 180, b }
}
export function zoneCell(b: Ball) {
  const row = lengths.indexOf(lengthName(b)),
    col = lines.indexOf(lineName(b))
  if (row < 0 || col < 0) return null
  return { row, col }
}
export function sectors(balls: Ball[]) {
  const sums = areas.map(() => 0)
  for (const b of balls) {
    const n = areas.indexOf(area(b))
    if (n >= 0) sums[n] += b.runs
  }
  return sums
}

// Equal width columns encode the five recorded line categories. Only the length
// bands share the physical guides used by the measured pitch.
export const zoneEdges = [54, ...[2, 4, 7, 9, 12.4].map(pitchY)]
export const zoneX = (col: number, y: number) => 229 + ((col * 2) / lines.length - 1) * pitchW(y)
export function zoneGroups(balls: Ball[]) {
  const cells = lengths.map(() => lines.map(() => [] as Ball[]))
  for (const ball of balls) {
    const cell = zoneCell(ball)
    if (cell) cells[cell.row][cell.col].push(ball)
  }
  return cells
}

// Smooth the category counts across neighboring cells in the diagram. There is
// no point estimate for any individual ball. Hit testing uses the original bin.
export function zoneSurface(cells: Ball[][][]) {
  const grid = new Float32Array(500 * 444)
  const nonempty = cells.flatMap((row, r) =>
    row.flatMap((group, c) => (group.length ? [{ row: r + 0.5, col: c + 0.5, count: group.length }] : [])),
  )
  for (let r = 0; r < cells.length; r++) {
    const top = zoneEdges[r],
      bottom = zoneEdges[r + 1]
    for (let y = Math.ceil(top); y < bottom; y++) {
      const v = r + (y - top) / (bottom - top)
      const left = zoneX(0, y),
        step = (2 * pitchW(y)) / lines.length
      const weights = nonempty.map((bin) => bin.count * Math.exp(-((v - bin.row) ** 2) / 0.61))
      for (let x = Math.ceil(left); x < zoneX(lines.length, y); x++) {
        const u = (x - left) / step
        let density = 0
        for (let i = 0; i < weights.length; i++) {
          density += weights[i] * Math.exp(-((u - nonempty[i].col) ** 2) / 0.52)
        }
        grid[y * 500 + x] = density
      }
    }
  }
  return grid
}

export const outcomeGroups = (balls: Ball[], role: Role) => {
  const phases = [...new Set(balls.map((b) => b.phase || 'Other'))]
  const phaseOrder = ['Powerplay', 'Middle', 'Death']
  phases.sort(
    (a, b) => ((phaseOrder.indexOf(a) + 4) % 4) - ((phaseOrder.indexOf(b) + 4) % 4) || a.localeCompare(b),
  )
  const rows = phases.map(() => Array.from({ length: 8 }, () => [] as Ball[]))
  for (const ball of balls) rows[phases.indexOf(ball.phase || 'Other')][outcome(ball, role)].push(ball)
  return { phases, rows }
}
