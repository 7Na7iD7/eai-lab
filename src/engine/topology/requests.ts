import { take } from './servers'
import { Tally } from './tally'
import type { TopoParams } from './types'

export interface Window {
  f0: number
  f1: number
}

export function p2pRequest(
  p: TopoParams,
  w: Window,
  tally: Tally,
  systems: number[][],
  t: number,
  dst: number,
  dur: number,
) {
  const arrive = t + 6
  if (p.failure && dst === 0 && arrive >= w.f0 && arrive < w.f1) {
    tally.fail(t)
    return
  }
  const s = take(systems[dst], arrive, dur)
  const done = s.end + 6
  tally.succeed(t, done, done - t)
  tally.backlog.push(s.start - arrive)
}

export function brokeredRequest(
  p: TopoParams,
  w: Window,
  tally: Tally,
  systems: number[][],
  hubs: number[][],
  hubOf: { b: number; extra: number },
  t: number,
  dst: number,
  dur: number,
  hubDur: number,
  hub: boolean,
) {
  const reach = t + 4 + hubOf.extra
  if (hub && p.failure && reach >= w.f0 && reach < w.f1) {
    tally.fail(t)
    return
  }
  const h = take(hubs[hubOf.b], reach, hubDur)
  tally.backlog.push(h.start - reach)
  let arrive = h.end + 4
  if (p.failure && dst === 0 && arrive >= w.f0 && arrive < w.f1) arrive = w.f1
  const s = take(systems[dst], arrive, dur)
  tally.succeed(t, s.end, h.end + 4 - t)
  tally.backlog.push(s.start - arrive)
}
