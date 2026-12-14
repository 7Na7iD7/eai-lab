import { useEffect, useState } from 'react'
import type { SceneRef } from './types'

export function useAmbience(scene: SceneRef, ready: number, theme: 'dark' | 'light', playing: boolean) {
  const [hour, setHour] = useState(theme === 'dark' ? 21.5 : 13)
  const [rain, setRain] = useState(false)
  const [orbit, setOrbit] = useState(true)

  useEffect(() => {
    setHour(theme === 'dark' ? 21.5 : 13)
  }, [theme])

  useEffect(() => {
    scene.current?.setHour(hour)
  }, [hour, ready, theme])

  useEffect(() => {
    scene.current?.setRain(rain)
  }, [rain, ready])

  useEffect(() => {
    scene.current?.setOrbit(orbit && playing)
  }, [orbit, playing, ready])

  return { hour, setHour, rain, setRain, orbit, setOrbit }
}
