import type { NodeDef } from '../../types'
import type { Ctx } from '../context'
import { num } from '../helpers'
import { forward } from '../routing'
import { terminal } from '../tracking'
import type { BreakerState, HookOutcome, Msg } from '../types'

function onOutcome(c: Ctx, node: NodeDef, b: BreakerState, thr: number, cool: number, o: HookOutcome) {
  if (o === 'ack') {
    if (b.state === 2) c.say(node.id, 'قطع‌کن بسته شد، سیستم سالم است', 'good')
    b.fails = 0
    b.state = 0
    b.probing = false
    return
  }
  b.fails++
  if (b.state === 2 || b.fails >= thr) {
    if (b.state !== 1) {
      c.stats[node.id].extra.opens = (c.stats[node.id].extra.opens ?? 0) + 1
      c.say(node.id, 'قطع‌کن مدار باز شد، فشار از روی سیستم خراب برداشته شد', 'warn')
    }
    b.state = 1
    b.until = c.now + cool
    b.probing = false
  }
}

export function onBreaker(c: Ctx, node: NodeDef, m: Msg) {
  const b = c.brk.get(node.id)!
  c.stats[node.id].processed++
  if (b.state === 1 && c.now >= b.until) {
    b.state = 2
    b.probing = false
    c.say(node.id, 'قطع‌کن نیمه‌باز شد و یک پیام آزمایشی می‌فرستد', 'info')
  }
  if (b.state === 1 || (b.state === 2 && b.probing)) {
    c.stats[node.id].extra.fast = (c.stats[node.id].extra.fast ?? 0) + 1
    terminal(c, m, 'nack', node.id, true)
    return
  }
  if (b.state === 2) b.probing = true
  const thr = num(node.cfg.threshold, 4)
  const cool = num(node.cfg.cooldown, 1500)
  const mm: Msg = { ...m, hooks: [...m.hooks, (o) => onOutcome(c, node, b, thr, cool, o)] }
  forward(c, node, mm, 1)
}
