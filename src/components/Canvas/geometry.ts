import type { Graph, NodeDef } from '../../engine/types'
import { H, W } from './constants'

export function clip(a: NodeDef, b: NodeDef, pad = 3) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  if (dx === 0 && dy === 0) return { x: a.x, y: a.y }
  const sx = dx === 0 ? Infinity : (W / 2 + pad) / Math.abs(dx)
  const sy = dy === 0 ? Infinity : (H / 2 + pad) / Math.abs(dy)
  const s = Math.min(sx, sy)
  return { x: a.x + dx * s, y: a.y + dy * s }
}

export function shorten(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

export function computeView(graph: Graph): number[] {
  const xs = graph.nodes.map((n) => n.x)
  const ys = graph.nodes.map((n) => n.y)
  if (!xs.length) return [0, 0, 1000, 560]
  let x0 = Math.min(...xs) - W / 2 - 50
  let x1 = Math.max(...xs) + W / 2 + 50
  let y0 = Math.min(...ys) - H / 2 - 50
  let y1 = Math.max(...ys) + H / 2 + 50
  const w = Math.max(560, x1 - x0)
  const h = Math.max(340, y1 - y0)
  x0 -= (w - (x1 - x0)) / 2
  y0 -= (h - (y1 - y0)) / 2
  x1 = x0 + w
  y1 = y0 + h
  return [x0, y0, x1 - x0, y1 - y0]
}
