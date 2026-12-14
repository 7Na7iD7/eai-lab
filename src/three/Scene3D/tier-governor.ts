import { TIER_NAME } from './constants'
import type { Quality, Tier } from './types'

export class TierGovernor {
  fps = 60
  tier: Tier = 2
  private mode: Quality = 'auto'
  private acc = 0
  private frames = 0
  private lowWindows = 0

  setMode(q: Quality): Tier {
    this.mode = q
    this.lowWindows = 0
    if (q === 'mid') return 1
    if (q === 'low') return 0
    return 2
  }

  measure(dt: number): Tier | null {
    this.acc += dt
    this.frames++
    if (this.acc < 0.6) return null
    this.fps = this.frames / this.acc
    this.acc = 0
    this.frames = 0
    if (this.mode !== 'auto') return null
    if (this.fps < 22 && this.tier > 0) {
      this.lowWindows++
      if (this.lowWindows >= 4) {
        this.lowWindows = 0
        return (this.tier - 1) as Tier
      }
    } else this.lowWindows = 0
    return null
  }

  stats(): { fps: number; quality: 'high' | 'mid' | 'low' } {
    return { fps: this.fps, quality: TIER_NAME[this.tier] }
  }
}
