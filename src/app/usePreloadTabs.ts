import { useEffect } from 'react'
import { PRELOAD, PRELOAD_QUEUE } from './tabs'

export function usePreloadTabs() {
  useEffect(() => {
    const idle = (
      window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }
    ).requestIdleCallback
    const queue = [...PRELOAD_QUEUE]
    let id = 0
    let tm = 0
    let dead = false
    const next = () => {
      const k = queue.shift()
      if (!k || dead) return
      void PRELOAD[k]()
        .catch(() => undefined)
        .then(() => {
          if (dead) return
          tm = window.setTimeout(() => {
            id = idle ? idle(next, { timeout: 6000 }) : window.setTimeout(next, 800)
          }, 2500)
        })
    }
    const t0 = window.setTimeout(() => {
      id = idle ? idle(next, { timeout: 8000 }) : window.setTimeout(next, 800)
    }, 5000)
    return () => {
      dead = true
      window.clearTimeout(t0)
      window.clearTimeout(tm)
      if (!idle) window.clearTimeout(id)
    }
  }, [])
}
