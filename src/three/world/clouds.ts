import * as THREE from 'three'
import type { Kit } from '../kit'

function cloudTexture(kit: Kit): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const g = c.getContext('2d')
  if (g) {
    for (let i = 0; i < 26; i++) {
      const x = 50 + Math.random() * 156
      const y = 44 + Math.random() * 40
      const r = 20 + Math.random() * 34
      const gr = g.createRadialGradient(x, y, 0, x, y, r)
      gr.addColorStop(0, 'rgba(255,255,255,0.55)')
      gr.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = gr
      g.fillRect(0, 0, 256, 128)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  kit.t(t)
  return t
}

export class CloudLayer {
  meshes: THREE.Mesh[] = []
  mats: THREE.MeshBasicMaterial[] = []

  constructor(root: THREE.Group, kit: Kit) {
    const ct = cloudTexture(kit)
    for (let i = 0; i < 9; i++) {
      const m = new THREE.MeshBasicMaterial({
        map: ct,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        fog: false,
      })
      const c = new THREE.Mesh(new THREE.PlaneGeometry(90 + Math.random() * 70, 34 + Math.random() * 20), m)
      c.rotation.x = Math.PI / 2
      c.position.set((Math.random() - 0.5) * 520, 120 + Math.random() * 50, (Math.random() - 0.5) * 520)
      root.add(c)
      this.meshes.push(c)
      this.mats.push(m)
    }
  }

  drift(dt: number, wet: number) {
    for (const m of this.mats) m.opacity = Math.min(0.9, m.opacity + wet * 0.002)
    for (const c of this.meshes) {
      c.position.x += dt * 1.6
      if (c.position.x > 290) c.position.x = -290
    }
  }

  tint(hor: THREE.Color, night: number) {
    for (const m of this.mats) {
      m.color.copy(hor).lerp(new THREE.Color(0xffffff), 0.6 - night * 0.5)
      m.opacity = 0.62 - night * 0.4
    }
  }

  dispose() {
    for (const m of this.mats) m.dispose()
  }
}
