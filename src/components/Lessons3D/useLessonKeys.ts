import { useEffect, type Dispatch, type RefObject, type SetStateAction } from 'react'

function typing(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')
}

interface Args {
  idx: number
  go: (n: number) => void
  setPlaying: Dispatch<SetStateAction<boolean>>
  setOrbit: Dispatch<SetStateAction<boolean>>
  boxRef: RefObject<HTMLDivElement>
}

export function useLessonKeys({ idx, go, setPlaying, setOrbit, boxRef }: Args) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e)) return
      if (e.key === 'ArrowLeft') {
        setPlaying(false)
        go(idx + 1)
      } else if (e.key === 'ArrowRight') {
        setPlaying(false)
        go(idx - 1)
      } else if (e.key === ' ' && e.target === document.body) {
        e.preventDefault()
        setPlaying((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [idx, go, setPlaying])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (typing(e)) return
      if (e.key.toLowerCase() === 'o' && boxRef.current?.offsetParent) setOrbit((v) => !v)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [boxRef, setOrbit])
}
