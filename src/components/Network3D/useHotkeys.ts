import { useEffect } from 'react'
import { HOURS } from './constants'

interface Keys {
  cinema: () => void
  sound: () => void
  full: () => void
  orbit: () => void
  rain: () => void
  hour: (f: (h: number) => number) => void
}

export function useHotkeys(k: Keys) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      const key = e.key.toLowerCase()
      if (key === 'c') k.cinema()
      if (key === 'm') k.sound()
      if (key === 'f') k.full()
      if (key === 'o') k.orbit()
      if (key === 'r') k.rain()
      if (key === 'h') k.hour((h) => HOURS.find(([x]) => x > h + 0.5)?.[0] ?? HOURS[0][0])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
