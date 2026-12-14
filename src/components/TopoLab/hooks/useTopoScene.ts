import { useEffect, useRef, type RefObject } from 'react'
import { radarScores, type TopoKind, type TopoResult } from '../../../engine/topology'
import { Topo3D, type TopoView } from '../../../three/topo3d'

export function useTopoScene(
  cv: RefObject<HTMLCanvasElement>,
  theme: 'dark' | 'light',
  orbit: boolean,
  level: number,
  view: {
    n: number
    fresh: number
    rate: number
    util: Record<TopoKind, number>
    failT: number
    focus: TopoKind | null
    esbT: number
    res: TopoResult[]
  },
  deps: unknown[],
) {
  const scene = useRef<Topo3D | null>(null)

  useEffect(() => {
    scene.current?.setOrbit(orbit)
  }, [orbit, level, theme])

  useEffect(() => {
    const c = cv.current
    if (!c) return
    const s = new Topo3D(c, theme)
    scene.current = s
    const ro = new ResizeObserver(() => s.resize())
    ro.observe(c)
    return () => {
      ro.disconnect()
      s.dispose()
      scene.current = null
    }
  }, [theme])

  useEffect(() => {
    const v: TopoView = {
      n: view.n,
      fresh: view.fresh,
      rate: view.rate,
      heat: level === 2 ? view.util : { p2p: 0, hub: 0, bus: 0 },
      failT: level === 3 ? view.failT : null,
      focus: view.focus,
      esb: level === 5 ? view.esbT : null,
      summary: level === 6 ? radarScores(view.res) : null,
    }
    scene.current?.set(v)
  }, deps)
}
