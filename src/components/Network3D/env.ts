import type { Fx } from '../../three/gpu'

export function webglOk(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export function initialFx(): Fx {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('fx') : null
  if (q === null) return { ao: true, bloom: true, blur: true }
  const l = q.split(',')
  return { ao: l.includes('ao'), bloom: l.includes('bloom'), blur: l.includes('blur') }
}

export function gpuHint(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator
}

export function formatClock(hour: number): string {
  return `${String(Math.floor(hour) % 24).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`
}
