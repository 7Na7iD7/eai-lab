import { useCallback, useEffect, useRef, useState } from 'react'

export function usePlayback(end: number) {
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const tRef = useRef(0)
  const endRef = useRef(end)
  endRef.current = end

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(64, now - last)
      last = now
      const next = tRef.current + dt * speed
      if (next >= endRef.current) {
        tRef.current = endRef.current
        setT(endRef.current)
        setPlaying(false)
        return
      }
      tRef.current = next
      setT(next)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const seek = useCallback((v: number) => {
    const c = Math.max(0, Math.min(endRef.current, v))
    tRef.current = c
    setT(c)
  }, [])

  const play = useCallback(() => {
    if (tRef.current >= endRef.current - 1) {
      tRef.current = 0
      setT(0)
    }
    setPlaying(true)
  }, [])

  const pause = useCallback(() => setPlaying(false), [])

  const restart = useCallback(() => {
    tRef.current = 0
    setT(0)
    setPlaying(true)
  }, [])

  const reset = useCallback(() => {
    tRef.current = 0
    setT(0)
    setPlaying(false)
  }, [])

  return { t, playing, speed, setSpeed, seek, play, pause, restart, reset }
}
