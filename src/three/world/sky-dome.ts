import * as THREE from 'three'
import type { SkyColors } from './types'

export function createSkyDome(): { geo: THREE.SphereGeometry; mesh: THREE.Mesh } {
  const geo = new THREE.SphereGeometry(320, 32, 20)
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3))
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  )
  mesh.renderOrder = -10
  return { geo, mesh }
}

export function createStars(): THREE.Points {
  const sp = new Float32Array(700 * 3)
  for (let i = 0; i < 700; i++) {
    const u = Math.random() * Math.PI * 2
    const v = Math.acos(Math.random() * 0.95 + 0.04)
    sp[i * 3] = Math.sin(v) * Math.cos(u) * 300
    sp[i * 3 + 1] = Math.cos(v) * 300
    sp[i * 3 + 2] = Math.sin(v) * Math.sin(u) * 300
  }
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3))
  return new THREE.Points(
    sg,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.3,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    }),
  )
}

export function paintSky(geo: THREE.SphereGeometry, s: SkyColors) {
  const pos = geo.attributes.position
  const col = geo.attributes.color as THREE.BufferAttribute
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 320
    if (y >= 0) {
      const u = Math.pow(y, 0.55)
      c.copy(s.hor).lerp(s.mid, Math.min(1, u * 1.6))
      if (u > 0.6) c.lerp(s.top, (u - 0.6) / 0.4)
    } else c.copy(s.hor).lerp(s.fog, 0.6)
    col.setXYZ(i, c.r, c.g, c.b)
  }
  col.needsUpdate = true
}
