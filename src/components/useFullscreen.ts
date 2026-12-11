import { useCallback, useEffect, useState, type RefObject } from 'react'

export function useFullscreen(ref: RefObject<HTMLElement>, key = 'f') {
  const [full, setFull] = useState(false)
  const toggle = useCallback(() => {
    const el = ref.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void el.requestFullscreen?.()
  }, [ref])
  useEffect(() => {
    const f = () => setFull(document.fullscreenElement === ref.current)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [ref])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.key.toLowerCase() !== key) return
      const el = ref.current
      if (!el || (!document.fullscreenElement && !el.offsetParent)) return
      toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ref, key, toggle])
  return { full, toggle }
}
