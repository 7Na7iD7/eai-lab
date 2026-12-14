import * as THREE from 'three'
import type { Kit } from '../kit'
import type { Pt } from './types'

export function createPoolMaterial(kit: Kit): THREE.MeshBasicMaterial {
  const pc = document.createElement('canvas')
  pc.width = pc.height = 128
  const pg2 = pc.getContext('2d')
  if (pg2) {
    const gr = pg2.createRadialGradient(64, 64, 0, 64, 64, 64)
    gr.addColorStop(0, 'rgba(255,226,160,0.9)')
    gr.addColorStop(0.45, 'rgba(255,200,120,0.35)')
    gr.addColorStop(1, 'rgba(255,190,110,0)')
    pg2.fillStyle = gr
    pg2.fillRect(0, 0, 128, 128)
  }
  const pt2 = new THREE.CanvasTexture(pc)
  pt2.colorSpace = THREE.SRGBColorSpace
  kit.t(pt2)
  return new THREE.MeshBasicMaterial({
    map: pt2,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  })
}

export function placeLamps(
  lamps: THREE.Group,
  lampMat: THREE.Material,
  poolMat: THREE.Material,
  cx: number,
  cz: number,
  w: number,
  d: number,
) {
  lamps.clear()
  const pole = new THREE.MeshStandardMaterial({ color: 0x4a5058, metalness: 0.8, roughness: 0.4 })
  const pg = new THREE.CylinderGeometry(0.07, 0.1, 4.4, 8)
  const hg = new THREE.BoxGeometry(0.7, 0.12, 0.3)
  const poolGeo = new THREE.PlaneGeometry(9, 9)
  const spots: Pt[] = []
  const nx = Math.max(2, Math.round(w / 14))
  const nz = Math.max(2, Math.round(d / 14))
  for (let i = 0; i <= nx; i++) {
    const x = cx - w / 2 + 1 + ((w - 2) * i) / nx
    spots.push({ x, z: cz - d / 2 + 0.8 }, { x, z: cz + d / 2 - 0.8 })
  }
  for (let i = 1; i < nz; i++) {
    const z = cz - d / 2 + 1 + ((d - 2) * i) / nz
    spots.push({ x: cx - w / 2 + 0.8, z }, { x: cx + w / 2 - 0.8, z })
  }
  for (const s of spots) {
    const p = new THREE.Mesh(pg, pole)
    p.position.set(s.x, 2.2, s.z)
    p.castShadow = true
    const h = new THREE.Mesh(hg, lampMat)
    h.position.set(s.x, 4.42, s.z)
    lamps.add(p, h)
    const pool = new THREE.Mesh(poolGeo, poolMat)
    pool.rotation.x = -Math.PI / 2
    pool.position.set(s.x, 0.03, s.z)
    lamps.add(pool)
  }
}
