import * as THREE from 'three'
import type { Kit } from '../kit'

export const matCache = new WeakMap<Kit, Map<string, THREE.Material>>()
const geoCache = new WeakMap<Kit, Map<string, THREE.BufferGeometry>>()

export function cached<T>(store: WeakMap<Kit, Map<string, T>>, kit: Kit, key: string, make: () => T): T {
  let m = store.get(kit)
  if (!m || (kit.list.length === 0 && m.size)) {
    m = new Map()
    store.set(kit, m)
  }
  let v = m.get(key)
  if (!v) {
    v = make()
    m.set(key, v)
  }
  return v
}

export function box(kit: Kit, w: number, h: number, d: number): THREE.BoxGeometry {
  return cached(geoCache, kit, `b${w}|${h}|${d}`, () =>
    kit.g(new THREE.BoxGeometry(w, h, d)),
  ) as THREE.BoxGeometry
}
