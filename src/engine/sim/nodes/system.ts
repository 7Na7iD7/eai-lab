import type { NodeDef } from '../../types'
import type { Ctx } from '../context'
import { dropMsg } from '../drops'
import { num } from '../helpers'
import { deliver } from '../network'
import { sendTracked, terminal } from '../tracking'
import type { Msg, Outcome, SysState, Tag } from '../types'

export function onSystem(c: Ctx, node: NodeDef, m: Msg) {
  const s = c.sys.get(node.id)!
  const accepts = String(node.cfg.accepts)
  if (accepts !== 'any' && accepts !== m.fmt) {
    c.say(node.id, `قالب ${m.fmt.toUpperCase()} را نمی‌فهمم، فقط ${accepts.toUpperCase()}`, 'bad')
    terminal(c, m, 'perm', node.id)
    c.stats[node.id].dropped++
    return
  }
  if (s.busy >= num(node.cfg.c, 4)) {
    if (s.waiting.length >= num(node.cfg.inbox, 30)) {
      if (m.tag !== null) terminal(c, m, 'nack', node.id, true)
      else dropMsg(c, m, 'inbox', node.id)
      return
    }
    s.waiting.push({ msg: m, t: c.now })
    c.stats[node.id].maxDepth = Math.max(c.stats[node.id].maxDepth, s.waiting.length)
    return
  }
  startService(c, node, s, m)
}

function startService(c: Ctx, node: NodeDef, s: SysState, m: Msg) {
  s.busy++
  const start = c.now
  const mean = num(node.cfg.ms, 40) * c.slow(node.id, c.now)
  const dur = Math.max(1, c.r.jitter(mean, 0.35))
  c.at(c.now + dur, () => {
    s.busy--
    c.stats[node.id].busyMs += dur
    if (c.downDuring(node.id, start, c.now)) {
      dropMsg(c, m, 'crash', node.id)
    } else if (m.payload.bad) {
      terminal(c, m, 'perm', node.id)
    } else if (c.r.chance(num(node.cfg.err, 0))) {
      terminal(c, m, 'nack', node.id)
    } else {
      complete(c, node, m)
    }
    const nx = s.waiting.shift()
    if (nx) startService(c, node, s, nx.msg)
  })
}

function complete(c: Ctx, node: NodeDef, m: Msg) {
  const k = c.rec(m)
  k.processed[node.id] = (k.processed[node.id] ?? 0) + 1
  c.stats[node.id].processed++
  c.effects++
  if (k.processed[node.id] === 2) {
    c.dupCount++
    c.dupByNode[node.id] = (c.dupByNode[node.id] ?? 0) + 1
    c.say(node.id, `پیام ${m.key} بار دوم اجرا شد، اثر تکراری`, 'bad')
  }
  if (k.firstDone < 0) {
    k.firstDone = c.now
    c.doneCount++
    c.latencies.push(c.now - k.born)
    c.lastDone = Math.max(c.lastDone, c.now)
  }
  terminal(c, m, 'ack', node.id)
  const es = c.outs.get(node.id)!
  es.forEach((e, i) => {
    const fm: Msg = { ...m, key: `${m.key}>${es.length > 1 ? i + 1 : ''}`, tag: null, hooks: [], attempt: 0 }
    c.rec(fm)
    c.at(c.now + 1, () => {
      if (e.mode === 'sync') sendTracked(c, node, e, fm, 0)
      else deliver(c, node.id, e, fm)
    })
  })
}

export function settleRelay(c: Ctx, cn: NodeDef, tg: Tag, outcome: Outcome) {
  if (outcome === 'ack') return
  if (tg.attempt < 3) {
    c.retries++
    c.at(c.now + 120 * Math.pow(2, tg.attempt), () =>
      sendTracked(c, cn, tg.edge, { ...tg.msg, hooks: [] }, tg.attempt + 1),
    )
  } else dropMsg(c, tg.msg, 'exhausted', cn.id)
}
