import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { TopoKind } from '../../engine/topology'
import type { Kit, Theme } from '../kit'
import { buildModel, type Built } from '../lessons/models'
import { textSprite } from '../lessons/stage'
import type { ActorDef } from '../lessons/types'
import { COL, KINDS, MODEL, NAME } from './constants'
import { css } from './helpers'
import { addTrophy } from './trophy'

const SLOTS = [
  { x: 0, h: 3.4, medal: 0xf5c542, rank: '۱' },
  { x: -4.1, h: 2.4, medal: 0xc9d1d9, rank: '۲' },
  { x: 4.1, h: 1.6, medal: 0xcd7f32, rank: '۳' },
]

function makePlate(d: Kit, medal: number, rank: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const gg = c.getContext('2d')!
  gg.fillStyle = css(medal)
  gg.beginPath()
  gg.arc(64, 64, 58, 0, Math.PI * 2)
  gg.fill()
  gg.fillStyle = '#1b222b'
  gg.font = 'bold 74px sans-serif'
  gg.textAlign = 'center'
  gg.textBaseline = 'middle'
  gg.fillText(rank, 64, 70)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  d.t(t)
  return t
}

export function overall(scores: Record<TopoKind, number[]>) {
  const o = {} as Record<TopoKind, number>
  for (const k of KINDS) o[k] = scores[k].reduce((a, b) => a + b, 0) / scores[k].length
  return o
}

export function buildPodium(d: Kit, th: Theme, scores: Record<TopoKind, number[]>, pod: THREE.Group) {
  const builts: Built[] = []
  let star: THREE.Object3D | null = null
  let beam: THREE.Mesh | null = null
  const ov = overall(scores)
  const order = [...KINDS].sort((a, b) => ov[b] - ov[a])
  order.forEach((k, i) => {
    const s = SLOTS[i]
    const g = new THREE.Group()
    g.userData.dyn = true
    g.position.x = s.x
    const block = new THREE.Mesh(
      d.g(new RoundedBoxGeometry(3.4, s.h, 3.4, 4, 0.12)),
      d.m(COL[k], { rough: 0.3, metal: 0.55 }),
    )
    block.position.y = s.h / 2 - 0.25
    block.castShadow = true
    block.receiveShadow = true
    g.add(block)
    const pm = new THREE.MeshStandardMaterial({
      map: makePlate(d, s.medal, s.rank),
      transparent: true,
      roughness: 0.3,
      metalness: 0.6,
    })
    d.list.push(pm)
    const badge = new THREE.Mesh(d.g(new THREE.PlaneGeometry(1.5, 1.5)), pm)
    badge.position.set(0, s.h / 2 - 0.25, 1.73)
    g.add(badge)
    const def: ActorDef = {
      id: k,
      model: MODEL[k],
      at: [0, s.h - 0.25, 0],
      label: NAME[k],
      scale: k === 'p2p' ? 0.8 : k === 'bus' ? 0.85 : 0.95,
      color: COL[k],
      yaw: 0,
    }
    const b = buildModel(def, d)
    g.add(b.group)
    builts.push(b)
    const lab = textSprite(
      d,
      NAME[k],
      `${Math.round(ov[k] * 100)}٪`,
      css(COL[k]),
      th.labelBg,
      th.labelSub,
      0.88,
    )
    lab.position.set(0, s.h + 2.3, 0)
    g.add(lab)
    if (i === 0) ({ star, beam } = addTrophy(d, g, s.h))
    pod.add(g)
  })
  return { builts, star, beam }
}
