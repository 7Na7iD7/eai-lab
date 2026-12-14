import * as THREE from 'three'
import type { TopoKind } from '../../engine/topology'
import type { Kit, Theme } from '../kit'
import { textSprite } from '../lessons/stage'
import { COL, KINDS, MAXP, NAME, R, X } from './constants'
import type { Island } from './types'

export function addLights(scene: THREE.Scene, dark: boolean) {
  scene.add(
    new THREE.HemisphereLight(dark ? 0xb4cbe6 : 0xffffff, dark ? 0x26354a : 0xb9c5d1, dark ? 1.4 : 1.1),
  )
  const d = new THREE.DirectionalLight(0xffffff, dark ? 2 : 1.8)
  d.position.set(10, 24, 14)
  d.castShadow = true
  d.shadow.mapSize.set(2048, 2048)
  const sc = d.shadow.camera
  sc.left = -34
  sc.right = 34
  sc.top = 22
  sc.bottom = -22
  sc.near = 1
  sc.far = 70
  d.shadow.bias = -0.0005
  scene.add(d)
}

export function createIslands(scene: THREE.Scene, fixed: Kit, th: Theme) {
  const islands = {} as Record<TopoKind, Island>
  const dots = {} as Record<TopoKind, THREE.InstancedMesh>
  const dark = th.dark
  for (const k of KINDS) {
    const g = new THREE.Group()
    g.position.x = X[k]
    scene.add(g)
    const disc = new THREE.Mesh(
      fixed.g(new THREE.CylinderGeometry(R + 2.2, R + 2.2, 0.25, 72)),
      fixed.m(dark ? 0x1b2a3b : 0xdfe8f1, { rough: 0.85, metal: 0 }),
    )
    disc.position.y = -0.7
    disc.receiveShadow = true
    g.add(disc)
    const ring = new THREE.Mesh(fixed.g(new THREE.TorusGeometry(R + 2.2, 0.07, 8, 96)), fixed.b(COL[k], 1))
    ring.rotation.x = Math.PI / 2
    ring.position.y = -0.55
    g.add(ring)
    const lab = textSprite(
      fixed,
      NAME[k],
      undefined,
      `#${COL[k].toString(16).padStart(6, '0')}`,
      th.labelBg,
      th.labelSub,
      0.95,
    )
    lab.position.set(0, 0.3, R + 3.9)
    g.add(lab)
    const im = new THREE.InstancedMesh(
      fixed.g(new THREE.SphereGeometry(0.2, 10, 10)),
      fixed.b(0xffffff, 1),
      MAXP,
    )
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 3), 3)
    im.count = 0
    im.frustumCulled = false
    g.add(im)
    dots[k] = im
    islands[k] = { group: g, nodes: [], center: [], links: null, pk: [] }
  }
  return { islands, dots }
}

export function createRenderer(canvas: HTMLCanvasElement, dark: boolean, pr: number) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(pr)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = dark ? 1.25 : 1
  return renderer
}
