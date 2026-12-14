import { useEffect } from 'react'

export function useRafClock(active: boolean, onFrame: (now: number, last: number, start: number) => void) {
  useEffect(() => {
    if (!active) return
    let raf = 0
    const start = performance.now()
    let last = start
    const tick = (now: number) => {
      onFrame(now, last, start)
      last = now
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active])
}
