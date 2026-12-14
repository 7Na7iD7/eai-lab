import type { TopoKind } from './types'

export const TOPO_FA: Record<TopoKind, string> = {
  p2p: 'نقطه‌به‌نقطه',
  hub: 'هاب مرکزی',
  bus: 'باس / خوشه‌ی واسط',
}

export function linkCount(kind: TopoKind, n: number) {
  return kind === 'p2p' ? (n * (n - 1)) / 2 : n
}

export function adapterCount(kind: TopoKind, n: number) {
  return kind === 'p2p' ? n * (n - 1) : n
}

export function addCost(kind: TopoKind, n: number) {
  return kind === 'p2p' ? n : 1
}
