import { useEffect } from 'react'
import type { Graph, RunResult } from '../../engine/types'
import type { Quality, SmartStyle, ViewName } from '../../three/Scene3D'
import type { SceneRef } from './types'

interface Args {
  scene: SceneRef
  ready: number
  gen: number
  graph: Graph
  result: RunResult | null
  time: number
  playing: boolean
  getT?: () => number
  subscribe?: (f: (t: number) => void) => () => void
  selected: string | null
  view: ViewName
  followKey: string | null
  setView: (v: ViewName) => void
  quality: Quality
  smartStyle: SmartStyle
}

export function useSceneSync(a: Args) {
  const { scene, ready, gen, graph, result, time, playing, getT, subscribe } = a
  const { selected, view, followKey, setView, quality, smartStyle } = a

  useEffect(() => {
    scene.current?.setGraph(graph)
  }, [graph, gen, ready])

  useEffect(() => {
    scene.current?.setResult(result)
  }, [result, graph, gen, ready])

  useEffect(() => {
    scene.current?.setTime(playing && getT ? getT() : time, playing)
  }, [time, playing, result, graph, gen, ready, getT])

  useEffect(() => {
    if (!subscribe || !playing) return
    return subscribe((t) => scene.current?.setTime(t, true))
  }, [subscribe, playing, ready])

  useEffect(() => {
    const s = scene.current
    if (!s) return
    s.highlight(selected ? [selected] : [])
    if (view === 'node') s.focusNode(selected)
  }, [selected, view, gen, ready])

  useEffect(() => {
    scene.current?.follow(followKey)
    if (followKey) {
      setView('follow')
      scene.current?.setView('follow')
    }
  }, [followKey, gen, ready])

  useEffect(() => {
    scene.current?.setQuality(quality)
  }, [quality, gen, ready])

  useEffect(() => {
    scene.current?.setSmartStyle(smartStyle)
  }, [smartStyle, ready])
}
