import { useEffect, useRef, useState } from 'react'
import { Scene3D, type Quality } from '../../three/Scene3D'
import type { Fx } from '../../three/gpu'
import { QLABEL } from './constants'
import { gpuHint, webglOk } from './env'

interface Args {
  theme: 'dark' | 'light'
  fx: Fx
  onSelect: (id: string | null) => void
}

export function useSceneLifecycle({ theme, fx, onSelect }: Args) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene3D | null>(null)
  const fpsRef = useRef<HTMLSpanElement>(null)
  const selectRef = useRef(onSelect)
  const fxRef = useRef(fx)
  const [ok] = useState(webglOk)
  const [err, setErr] = useState<string | null>(null)
  const [gen, setGen] = useState(0)
  const [engine, setEngine] = useState<'gpu' | 'webgl'>(gpuHint() ? 'gpu' : 'webgl')
  const [live, setLive] = useState<'gpu' | 'webgl' | null>(null)
  const [ready, setReady] = useState(0)
  fxRef.current = fx
  selectRef.current = onSelect

  useEffect(() => {
    const cv = canvas.current
    if (!cv || !ok) return
    let s: Scene3D | null = null
    let dead = false
    let ro: ResizeObserver | null = null
    let iv = 0
    Scene3D.create(cv, theme, engine === 'gpu')
      .then((sc) => {
        if (dead) {
          sc.dispose()
          return
        }
        s = sc
        scene.current = sc
        setLive(sc.isGPU ? 'gpu' : 'webgl')
        sc.setFx(fxRef.current)
        sc.onPick((id) => selectRef.current(id))
        sc.resize()
        ro = new ResizeObserver(() => sc.resize())
        ro.observe(cv.parentElement as HTMLElement)
        iv = window.setInterval(() => {
          const st = sc.getStats()
          if (fpsRef.current)
            fpsRef.current.textContent = `${st.fps.toFixed(0)} FPS · ${QLABEL[st.quality as Quality] ?? st.quality}`
        }, 600)
        setReady((r) => r + 1)
      })
      .catch((e) => {
        if (dead) return
        if (engine === 'gpu') {
          setEngine('webgl')
          return
        }
        setErr(String((e as Error)?.message || e))
      })
    return () => {
      dead = true
      window.clearInterval(iv)
      ro?.disconnect()
      s?.dispose()
      scene.current = null
    }
  }, [ok, gen, engine])

  useEffect(() => {
    scene.current?.setTheme(theme)
  }, [theme, gen, ready])

  useEffect(() => {
    scene.current?.setFx(fx)
  }, [fx, ready])

  const retry = () => {
    setErr(null)
    setGen((g) => g + 1)
  }

  return { canvas, scene, fpsRef, ok, err, gen, engine, setEngine, live, ready, retry }
}
