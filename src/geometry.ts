import type { Ball } from './model.ts'
import { areas, area, lineName, lengthName, lines, lengths } from './model.ts'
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
