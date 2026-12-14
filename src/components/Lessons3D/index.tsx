import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LESSONS, lessonById } from '../../three/lessons/data'
import { markSeen } from '../../lib/progress'
import { useFullscreen } from '../useFullscreen'
import '../lessons.css'
import { ControlsBar } from './ControlsBar'
import { FullscreenOverlay } from './FullscreenOverlay'
import { InfoCards } from './InfoCards'
import { LessonChips } from './LessonChips'
import { StageCaption } from './StageCaption'
import { StepDots } from './StepDots'
import { useLessonKeys } from './useLessonKeys'
import { useLessonStage } from './useLessonStage'
import { usePlayback } from './usePlayback'

function initialLesson(): string {
  try {
    return localStorage.getItem('eai-lesson') ?? LESSONS[0].id
  } catch {
    return LESSONS[0].id
  }
}

export default function Lessons3D({ theme }: { theme: 'dark' | 'light' }) {
  const [lid, setLid] = useState(initialLesson)
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [orbit, setOrbit] = useState(true)
  const [smart, setSmart] = useState(true)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const { full, toggle: toggleFull } = useFullscreen(boxRef)
  useEffect(() => {
    markSeen('lessons', lid)
  }, [lid])
  const lesson = useMemo(() => lessonById(lid), [lid])
  const step = lesson.steps[Math.min(idx, lesson.steps.length - 1)]
  const last = lesson.steps.length - 1
  const { stageRef, ready } = useLessonStage(theme, lesson, idx, setIdx, canvasRef, boxRef)
  usePlayback({ lesson, idx, playing, ready, setIdx, setPlaying })

  const go = useCallback((n: number) => setIdx(Math.max(0, Math.min(last, n))), [last])
  const stop = (i: number) => (setPlaying(false), go(i))
  const replay = () => {
    setIdx(0)
    stageRef.current?.goto(0, true)
    setPlaying(true)
  }
  useLessonKeys({ idx, go, setPlaying, setOrbit, boxRef })

  useEffect(() => {
    stageRef.current?.setOrbit(orbit && playing)
  }, [orbit, playing, ready, lid, stageRef])

  useEffect(() => {
    stageRef.current?.setSmart(smart)
  }, [smart, ready, lid, stageRef])

  return (
    <div className="ls">
      <LessonChips
        lid={lid}
        onPick={(id) => {
          setLid(id)
          setPlaying(true)
        }}
      />
      <div className="ls-main">
        <div className="ls-stage" ref={boxRef}>
          <canvas ref={canvasRef} className="ls-canvas" />
          <StageCaption idx={idx} total={lesson.steps.length} step={step} />
          <ControlsBar
            idx={idx}
            last={last}
            playing={playing}
            smart={smart}
            orbit={orbit}
            full={full}
            onGo={go}
            onPlayToggle={() => (idx >= last && !playing ? replay() : setPlaying((p) => !p))}
            onNext={() => stop(idx + 1)}
            onResetView={() => stageRef.current?.resetView()}
            onAgain={() => stageRef.current?.goto(idx, true)}
            onSmart={() => setSmart((v) => !v)}
            onOrbit={() => setOrbit((v) => !v)}
            onFull={toggleFull}
          />
          <FullscreenOverlay lesson={lesson} step={step} />
          <StepDots steps={lesson.steps} idx={idx} onPick={stop} />
        </div>
        <InfoCards lesson={lesson} step={step} idx={idx} onPick={stop} />
      </div>
    </div>
  )
}
