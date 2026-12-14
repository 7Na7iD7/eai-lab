import { useEffect, type RefObject } from 'react'

export function useTopoKeys(
  full: boolean,
  stageBox: RefObject<HTMLDivElement>,
  setOrbit: (f: (v: boolean) => boolean) => void,
  setLevel: (f: (l: number) => number) => void,
) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.key.toLowerCase() === 'o' && stageBox.current?.offsetParent) setOrbit((v) => !v)
      if (full && e.key === 'ArrowLeft') setLevel((l) => Math.min(6, l + 1))
      if (full && e.key === 'ArrowRight') setLevel((l) => Math.max(1, l - 1))
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [full])
}
