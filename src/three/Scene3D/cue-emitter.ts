import type { Cue } from '../cues'
import type { Fx3D } from '../fx'
import type { V3 } from '../math'

export function emitCue(f: Fx3D, c: Cue, p: V3) {
  switch (c.kind) {
    case 'deliver':
      f.burst(p, 0x7dffd2, 5, 0.7, 2.5, 0.8)
      break
    case 'lost':
      f.burst(p, 0xff4d5e, 26, 1.5, 4, 1.1)
      f.ring(p, 0xff4d5e, 2.2, 0.8)
      break
    case 'dup':
      f.burst(p, 0xffd23f, 12, 1, 2.5, 1)
      f.ring(p, 0xffd23f, 1.8, 0.7)
      break
    case 'refused':
      f.burst(p, 0xff9a3d, 12, 1.1, 3, 1)
      break
    case 'down':
      f.burst(p, 0xff4d5e, 46, 2, 3.5, 1.3)
      f.ring(p, 0xff4d5e, 5, 1.3)
      break
    case 'up':
      f.burst(p, 0x2ee59d, 30, 1.4, 2.5, 1.1)
      f.ring(p, 0x2ee59d, 4, 1.1)
      break
    case 'dlq':
      f.burst(p, 0xb58cff, 20, 1.2, 2, 1.1)
      f.ring(p, 0xb58cff, 3, 1)
      break
    case 'retry':
      f.burst(p, 0x38bdf8, 6, 0.8, 1.5, 0.8)
      break
    default:
      break
  }
}
