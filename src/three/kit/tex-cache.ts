import * as THREE from 'three'
import type { Theme } from './types'

const SHARED = new Map<string, THREE.CanvasTexture>()
const SHARED_CAP = 240
const REAL = new WeakMap<THREE.Texture, () => void>()

export class TexCache {
  constructor(private th: Theme) {}

  private k(key: string): string {
    return (this.th.dark ? 'd|' : 'l|') + key
  }

  get(key: string): THREE.CanvasTexture | undefined {
    const k = this.k(key)
    const t = SHARED.get(k)
    if (t) {
      SHARED.delete(k)
      SHARED.set(k, t)
    }
    return t
  }

  set(key: string, tex: THREE.CanvasTexture): this {
    const k = this.k(key)
    if (!REAL.has(tex)) {
      REAL.set(tex, tex.dispose.bind(tex))
      tex.dispose = () => undefined
    }
    SHARED.set(k, tex)
    while (SHARED.size > SHARED_CAP) {
      const first = SHARED.entries().next().value as [string, THREE.CanvasTexture]
      SHARED.delete(first[0])
      REAL.get(first[1])?.()
    }
    return this
  }

  clear(): void {
    return
  }
}

export function sharedTextureCount(): number {
  return SHARED.size
}
