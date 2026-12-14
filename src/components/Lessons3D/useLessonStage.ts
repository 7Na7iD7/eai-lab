import { useEffect, useRef, useState, type RefObject } from 'react'
import { Stage } from '../../three/lessons/stage'
import type { Lesson } from '../../three/lessons/types'

export function useLessonStage(
  theme: 'dark' | 'light',
  lesson: Lesson,
  idx: number,
  setIdx: (n: number) => void,
  canvasRef: RefObject<HTMLCanvasElement>,
  boxRef: RefObject<HTMLDivElement>,
) {
  const stageRef = useRef<Stage | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const cv = canvasRef.current
    const box = boxRef.current
    if (!cv || !box) return
    const st = new Stage(cv, theme)
    stageRef.current = st
    const fit = () => st.resize(box.clientWidth, box.clientHeight)
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    fit()
    setReady(true)
    return () => {
      ro.disconnect()
      st.dispose()
      stageRef.current = null
      setReady(false)
    }
  }, [theme, canvasRef, boxRef])

  useEffect(() => {
    const st = stageRef.current
    if (!st || !ready) return
    st.load(lesson)
    setIdx(0)
    try {
      localStorage.setItem('eai-lesson', lesson.id)
    } catch {
      return
    }
  }, [lesson, ready, setIdx])

  useEffect(() => {
    const st = stageRef.current
    if (!st || !ready) return
    st.goto(idx, true)
  }, [idx, ready, lesson])

  return { stageRef, ready }
}
