import { useEffect } from 'react'
import { lessonDuration, type Lesson } from '../../three/lessons/types'

function readingMs(text: string, dur: number): number {
  return Math.round(Math.max(dur * 1000 + 700, text.length * 42))
}

interface Args {
  lesson: Lesson
  idx: number
  playing: boolean
  ready: boolean
  setIdx: (n: number) => void
  setPlaying: (v: boolean) => void
}

export function usePlayback({ lesson, idx, playing, ready, setIdx, setPlaying }: Args) {
  const last = lesson.steps.length - 1
  useEffect(() => {
    if (!playing || !ready) return
    const s = lesson.steps[idx]
    if (!s) return
    const ms = readingMs(s.d, lessonDuration(s))
    const h = window.setTimeout(() => {
      if (idx >= last) setPlaying(false)
      else setIdx(idx + 1)
    }, ms)
    return () => window.clearTimeout(h)
  }, [playing, idx, lesson, last, ready, setIdx, setPlaying])
}
