import { useEffect, useRef, useState } from 'react'
import { Sound } from '../../three/sound'
import type { SceneRef } from './types'

export function useSpatialSound(scene: SceneRef, ready: number, gen: number) {
  const [soundOn, setSoundOn] = useState(false)
  const [vol, setVol] = useState(0.6)
  const soundRef = useRef<Sound | null>(null)
  const meterRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!soundOn) {
      scene.current?.setSound(null)
      soundRef.current?.dispose()
      soundRef.current = null
      return
    }
    const snd = new Sound()
    snd.resume()
    snd.setVolume(vol)
    soundRef.current = snd
    scene.current?.setSound(snd)
    const iv = window.setInterval(() => {
      if (meterRef.current) meterRef.current.style.setProperty('--lv', String(snd.level()))
    }, 80)
    return () => {
      window.clearInterval(iv)
      scene.current?.setSound(null)
      snd.dispose()
      soundRef.current = null
    }
  }, [soundOn, ready, gen])

  useEffect(() => {
    soundRef.current?.setVolume(vol)
  }, [vol])

  return { soundOn, setSoundOn, vol, setVol, meterRef }
}
