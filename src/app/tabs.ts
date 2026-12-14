import { lazy } from 'react'
import type { Tab } from '../engine/assistant'

const loadHome = () => import('../components/Home')
const loadCity = () => import('../components/Network3D')
const loadTopo = () => import('../components/TopoLab')
const loadLessons = () => import('../components/Lessons3D')

export const Home = lazy(loadHome)
export const Network3D = lazy(loadCity)
export const TopoLab = lazy(loadTopo)
export const Lessons3D = lazy(loadLessons)

export const PRELOAD: Record<string, () => Promise<unknown>> = {
  city: loadCity,
  topo: loadTopo,
  lessons: loadLessons,
}

export const TABS: [Tab, string][] = [
  ['home', 'خانه'],
  ['studio', 'استودیو'],
  ['city', 'شهر سه‌بعدی'],
  ['topo', 'مقایسه‌ی معماری'],
  ['lessons', 'آزمایشگاه مفاهیم'],
]

export const PRELOAD_QUEUE = ['city', 'lessons', 'topo']

export const LESSON_OF: Record<string, string> = {
  direct: 'rpc',
  fire: 'hohpe',
  queue: 'hohpe',
  exact: 'sockets',
  vip: 'cascade',
  split: 'saga',
  hospital: 'hospital',
  poison: 'cascade',
  storm: 'cascade',
  free: 'cs',
}
