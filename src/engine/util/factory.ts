import type { Cfg, EdgeDef, Kind, NodeDef } from '../types'
import { DEFAULTS } from './defaults'

let counter = 0

export function uid(p: string) {
  counter += 1
  return `${p}${Date.now().toString(36).slice(-3)}${counter}`
}

export function makeNode(
  kind: Kind,
  label: string,
  x: number,
  y: number,
  cfg: Cfg = {},
  id?: string,
): NodeDef {
  return { id: id ?? uid(kind[0]), kind, label, x, y, cfg: { ...DEFAULTS[kind], ...cfg } }
}

export function makeEdge(from: string, to: string, o: Partial<EdgeDef> = {}): EdgeDef {
  return { id: o.id ?? `${from}>${to}`, from, to, mode: 'sync', lat: 8, loss: 0, dup: 0, ...o }
}
