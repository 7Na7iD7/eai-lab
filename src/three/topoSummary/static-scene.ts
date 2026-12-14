import * as THREE from 'three'
import { RADAR_AXES } from '../../engine/topology'
import type { Kit, Theme } from '../kit'
import { textSprite } from '../lessons/stage'
import { RR } from './constants'
import { makeGridTexture } from './grid-texture'

function radarPoint(i: number, v: number): [number, number] {
  const a = (i / RADAR_AXES.length) * Math.PI * 2 - Math.PI / 2
  return [Math.cos(a) * RR * v, Math.sin(a) * RR * v]
}

function addDiscs(f: Kit, th: Theme, groups: THREE.Group[]) {
  const tex = f.t(makeGridTexture(th.dark))
  tex.repeat.set(2, 2)
  const discMat = f.m(0xffffff, { rough: 0.35, metal: 0.4 })
  discMat.map = tex
  for (const grp of groups) {
    const disc = new THREE.Mesh(f.g(new THREE.CylinderGeometry(7.8, 8.1, 0.4, 72)), discMat)
    disc.position.y = -0.45
    disc.receiveShadow = true
    grp.add(disc)
    const rim = new THREE.Mesh(
      f.g(new THREE.TorusGeometry(7.95, 0.07, 10, 120)),
      f.b(th.dark ? 0x4aa8ff : 0x2b78c9, 1),
    )
    rim.rotation.x = Math.PI / 2
    rim.position.y = -0.25
    grp.add(rim)
  }
}

function addRadarGrid(f: Kit, th: Theme, radar: THREE.Group) {
  const dark = th.dark
  const lineM = new THREE.LineBasicMaterial({
    color: dark ? 0x6f8fb0 : 0x4d6b88,
    transparent: true,
    opacity: 0.55,
  })
  f.list.push(lineM)
  for (const g of [0.25, 0.5, 0.75, 1]) {
    const pts = RADAR_AXES.map((_, i) => {
      const [x, z] = radarPoint(i, g)
      return new THREE.Vector3(x, -0.2, z)
    })
    radar.add(new THREE.LineLoop(f.g(new THREE.BufferGeometry().setFromPoints(pts)), lineM))
    const [x, z] = radarPoint(0, g)
    const tag = textSprite(
      f,
      `${Math.round(g * 100)}٪`,
      undefined,
      dark ? '#9fb4c8' : '#4b6076',
      'rgba(0,0,0,0)',
      '#9fb4c8',
      0.42,
    )
    tag.position.set(x + 0.55, -0.05, z)
    radar.add(tag)
  }
  RADAR_AXES.forEach((a, i) => {
    const [x, z] = radarPoint(i, 1)
    const spoke = new THREE.Line(
      f.g(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, -0.2, 0),
          new THREE.Vector3(x, -0.2, z),
        ]),
      ),
      lineM,
    )
    radar.add(spoke)
    const [lx, lz] = radarPoint(i, 1.27)
    const lab = textSprite(f, a, undefined, th.labelInk, th.labelBg, th.labelSub, 0.78)
    lab.position.set(lx, 0.7, lz)
    radar.add(lab)
  })
}

export function buildStatic(f: Kit, th: Theme, radar: THREE.Group, pod: THREE.Group) {
  addDiscs(f, th, [radar, pod])
  addRadarGrid(f, th, radar)
  const title = textSprite(
    f,
    'رادار سه‌بعدی معیارها',
    'بالاتر = بهتر',
    th.labelInk,
    th.labelBg,
    th.labelSub,
    0.9,
  )
  title.position.set(0, 4.4, 0)
  radar.add(title)
  const pt2 = textSprite(f, 'سکوی برندگان', 'میانگین هر ۵ معیار', th.labelInk, th.labelBg, th.labelSub, 0.9)
  pt2.position.set(0, 7.2, -2)
  pod.add(pt2)
}
