import { useCallback, useEffect, useRef, useState } from 'react'

export function useWrapFullscreen() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [full, setFull] = useState(false)

  useEffect(() => {
    const f = () => setFull(document.fullscreenElement === wrapRef.current)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])

  const toggleFull = useCallback(() => {
    const el = wrapRef.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void el.requestFullscreen?.()
  }, [])

  return { wrapRef, full, toggleFull }
}
