import type { Fault, Graph, RunResult } from './types'
import { run } from './sim'
import { diagnose } from './diagnose'

type Opts = { seed: number; faults: Fault[] }

class Lru<V> {
  private m = new Map<string, V>()
  constructor(private cap: number) {}
  get(k: string): V | undefined {
    const v = this.m.get(k)
    if (v !== undefined) {
      this.m.delete(k)
      this.m.set(k, v)
    }
    return v
  }
  set(k: string, v: V) {
    this.m.set(k, v)
    while (this.m.size > this.cap) this.m.delete(this.m.keys().next().value as string)
  }
  get size() {
    return this.m.size
  }
}

function fnv(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36) + ':' + s.length
}

const runs = new Lru<RunResult>(24)
const diag = new WeakMap<RunResult, ReturnType<typeof diagnose>>()
export const cacheStats = { hits: 0, misses: 0 }

export function runCached(graph: Graph, o: Opts): RunResult {
  const key = fnv(JSON.stringify([graph, o.seed, o.faults]))
  const hit = runs.get(key)
  if (hit) {
    cacheStats.hits++
    return hit
  }
  cacheStats.misses++
  const r = run(graph, o)
  runs.set(key, r)
  return r
}

export function diagnoseCached(r: RunResult): ReturnType<typeof diagnose> {
  const hit = diag.get(r)
  if (hit) return hit
  const d = diagnose(r)
  diag.set(r, d)
  return d
}
