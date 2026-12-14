import type { EdgeDef, NodeDef } from '../../types'
import type { Ctx } from '../context'
import { num } from '../helpers'
import { deliver } from '../network'
import { sendTracked } from '../tracking'
import type { Msg, Outcome, Tag } from '../types'

export function settleSource(c: Ctx, cn: NodeDef, tg: Tag, outcome: Outcome) {
  const s = c.srcs.get(cn.id)!
  if (outcome === 'ack') {
    s.inflight--
    return
  }
  const max = num(cn.cfg.retries, 0)
  if (outcome !== 'perm' && tg.attempt < max) {
    c.retries++
    const k = c.rec(tg.msg)
    k.attempts++
    const delay = c.r.jitter(100 * Math.pow(2, tg.attempt), 0.3)
    c.at(c.now + delay, () => sendTracked(c, cn, tg.edge, { ...tg.msg, hooks: [] }, tg.attempt + 1))
    return
  }
  s.inflight--
  const k = c.rec(tg.msg)
  if (!Object.keys(k.processed).length) {
    k.rejected = true
    c.rejCount++
    c.say(cn.id, `سفارش ${tg.msg.payload.orderId} با خطا به کاربر برگشت`, 'warn')
  }
}

export function sendFromSource(c: Ctx, n: NodeDef, e: EdgeDef, m: Msg) {
  if (e.mode !== 'sync') {
    deliver(c, n.id, e, m)
    return
  }
  const s = c.srcs.get(n.id)!
  if (s.inflight >= num(n.cfg.window, 12)) {
    const k = c.rec(m)
    k.rejected = true
    c.rejCount++
    c.say(n.id, `سفارش ${m.payload.orderId} رد شد: ظرفیت درخواست‌های منتظر پر است`, 'warn')
    return
  }
  s.inflight++
  sendTracked(c, n, e, m, 0)
}
