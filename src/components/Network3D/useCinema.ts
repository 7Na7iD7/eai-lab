import { useEffect, useState } from 'react'
import type { StoryStep } from '../../three/cues'
import type { ViewName } from '../../three/Scene3D'
import type { SceneRef } from './types'

interface Args {
  scene: SceneRef
  ready: number
  story: StoryStep[]
  step: number
  setView: (v: ViewName) => void
  onSeek?: (t: number) => void
  onPlay?: () => void
  onPause?: () => void
}

export function useCinema({ scene, ready, story, step, setView, onSeek, onPlay, onPause }: Args) {
  const [cinema, setCinema] = useState(false)

  useEffect(() => {
    scene.current?.setCinema(cinema)
    if (!cinema) return
    const st = story[step]
    if (st && st.node) {
      setView('node')
      scene.current?.focusNode(st.node, 1.9)
    } else {
      setView('overview')
      scene.current?.setView('overview')
    }
  }, [cinema, step, story, ready])

  const startCinema = () => {
    const on = !cinema
    setCinema(on)
    if (on) {
      onSeek?.(0)
      onPlay?.()
    } else onPause?.()
  }

  return { cinema, setCinema, startCinema }
}
