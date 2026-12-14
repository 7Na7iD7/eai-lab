import type { MutableRefObject } from 'react'
import type { Graph, RunResult } from '../../engine/types'
import type { Scene3D } from '../../three/Scene3D'

export interface Network3DProps {
  graph: Graph
  result: RunResult | null
  time: number
  playing: boolean
  theme: 'dark' | 'light'
  selected: string | null
  onSelect: (id: string | null) => void
  followKey: string | null
  onSeek?: (t: number) => void
  onPlay?: () => void
  onPause?: () => void
  subscribe?: (f: (t: number) => void) => () => void
  getT?: () => number
}

export type SceneRef = MutableRefObject<Scene3D | null>
