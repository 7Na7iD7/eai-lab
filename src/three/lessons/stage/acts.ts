import type { Act } from '../types'
import { dropTag, setMeter, setTag } from './annotations'
import type { ActorManager } from './actors'
import type { Ripples } from './effects'
import type { Packets } from './packets'
import type { ActorRt, StageContext } from './types'

export class ActDispatcher {
  constructor(
    private ctx: StageContext,
    private actors: ActorManager,
    private packets: Packets,
    private ripples: Ripples,
  ) {}

  private with(id: string, fn: (a: ActorRt) => void) {
    const a = this.ctx.actors.get(id)
    if (a) fn(a)
  }

  apply(act: Act, instant: boolean) {
    const { ctx } = this
    switch (act.k) {
      case 'send':
        if (!instant) this.packets.spawn(act)
        break
      case 'glow': {
        const a = ctx.actors.get(act.id)
        if (!a) break
        a.glowT = instant ? 0 : 1
        a.glowC.setHex(act.color ?? a.built.accent)
        break
      }
      case 'ring':
        if (!instant)
          this.with(act.id, (a) => {
            const [x, y, z] = a.def.at
            this.ripples.ring(x, y, z, act.color ?? a.built.accent)
          })
        break
      case 'dim':
        this.with(act.id, (a) => (a.dimmed = true))
        break
      case 'wake':
        this.with(act.id, (a) => (a.dimmed = false))
        break
      case 'show':
        this.with(act.id, (a) => {
          a.hidden = false
          this.actors.setVisible(a)
        })
        break
      case 'hide':
        this.with(act.id, (a) => {
          a.hidden = true
          this.actors.setVisible(a)
        })
        break
      case 'fail':
        this.with(act.id, (a) => (a.failed = true))
        break
      case 'heal':
        this.with(act.id, (a) => {
          a.failed = false
          a.dimmed = false
        })
        break
      case 'tag':
        this.with(act.id, (a) => setTag(ctx, a, act.text, act.color))
        break
      case 'untag':
        this.with(act.id, (a) => dropTag(ctx, a))
        break
      case 'meter':
        this.with(act.id, (a) => setMeter(ctx, a, act.v, act.color, instant))
        break
    }
  }
}
