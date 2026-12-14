import type { CueKind } from '../cues'
import type { V3 } from '../math'
import type { Voices } from './voices'

const NOTE: Record<string, number> = { deliver: 740, ack: 1318, dup: 988 }

export function playCue(v: Voices, kind: CueKind, p: V3) {
  switch (kind) {
    case 'deliver':
      v.tone(NOTE.deliver * (0.92 + Math.random() * 0.16), 0.12, 'sine', 0.2, p)
      break
    case 'ack':
      v.tone(NOTE.ack, 0.07, 'triangle', 0.08, p)
      break
    case 'nack':
      v.tone(320, 0.16, 'square', 0.07, p, 0.7)
      break
    case 'dup':
      v.tone(NOTE.dup, 0.07, 'sine', 0.16, p)
      v.tone(NOTE.dup * 1.5, 0.09, 'sine', 0.13, p, 0, 0.09)
      break
    case 'lost':
      v.crash(p, 0.55, 0.42, 4200, 260)
      v.tone(220, 0.35, 'sawtooth', 0.12, p, 0.35)
      break
    case 'refused':
      v.tone(150, 0.22, 'square', 0.14, p, 0.8)
      break
    case 'retry':
      v.tone(520, 0.05, 'triangle', 0.1, p, 1.4)
      break
    case 'down':
      v.tone(440, 0.9, 'sawtooth', 0.22, p, 0.22)
      v.crash(p, 0.4, 0.7, 1800, 120)
      break
    case 'up':
      v.tone(330, 0.16, 'sine', 0.2, p)
      v.tone(495, 0.16, 'sine', 0.2, p, 0, 0.12)
      v.tone(660, 0.3, 'sine', 0.2, p, 0, 0.24)
      break
    case 'dlq':
      v.tone(262, 1.1, 'sine', 0.22, p)
      v.tone(262 * 2.76, 0.8, 'sine', 0.07, p)
      break
  }
}
