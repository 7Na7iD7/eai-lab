import * as THREE from 'three'
import type { EdgeDef } from '../../engine/types'
import { buildCable, JACKETS } from '../cable'
import type { GPUKit } from '../gpu'
import { makeTag, type Kit, type Theme } from '../kit'
import { bezier, bezierTangent } from '../math'
import { EDGE_FRAG, EDGE_VERT } from './edge-shader'
import type { Curve } from './types'

export interface EdgeEnv {
  kit: Kit
  th: Theme
  gpu: GPUKit | null
  uTime: { value: number }
  group: THREE.Group
}

function edgeMaterial(e: EdgeDef, curve: THREE.Curve<THREE.Vector3>, env: EdgeEnv): THREE.Material {
  const color = new THREE.Color(env.th.dark ? 0x7fd7ff : 0x2a7fb8)
  const warn = e.loss > 0 ? Math.min(1, e.loss * 8 + 0.25) : 0
  if (env.gpu)
    return env.gpu.edge({
      color: color.getHex(),
      fire: e.mode === 'fire',
      warn,
      len: curve.getLength(),
      dark: env.th.dark,
    })
  return new THREE.ShaderMaterial({
    vertexShader: EDGE_VERT,
    fragmentShader: EDGE_FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: color },
      uTime: env.uTime,
      uFire: { value: e.mode === 'fire' ? 1 : 0 },
      uWarn: { value: warn },
      uLen: { value: curve.getLength() },
      uDark: { value: env.th.dark ? 1 : 0 },
    },
  })
}

export function addEdgeVisual(e: EdgeDef, cur: Curve, env: EdgeEnv) {
  const { kit, th, group } = env
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(cur.a.x, cur.a.y, cur.a.z),
    new THREE.Vector3(cur.c.x, cur.c.y, cur.c.z),
    new THREE.Vector3(cur.b.x, cur.b.y, cur.b.z),
  )
  const mat = edgeMaterial(e, curve, env)
  kit.list.push(mat)
  let h = 0
  for (let i = 0; i < e.id.length; i++) h = (h * 31 + e.id.charCodeAt(i)) >>> 0
  const jacket = e.loss > 0 ? JACKETS[5] : e.mode === 'fire' ? JACKETS[2] : JACKETS[h % 2]
  const rig = buildCable(kit, curve, {
    jacket,
    radius: 0.15,
    detail: 2,
    label: 'LNK-' + e.id.slice(0, 6).toUpperCase(),
    tracer: mat,
    poles: true,
    led: e.loss > 0 ? 0xffb020 : 0x35e07a,
  })
  group.add(rig.group)

  const mid = bezier(cur.a, cur.c, cur.b, 0.55)
  const tan = bezierTangent(cur.a, cur.c, cur.b, 0.55)
  const cone = new THREE.Mesh(
    kit.g(new THREE.ConeGeometry(0.26, 0.58, 8)),
    kit.b(e.loss > 0 ? 0xff7a4d : e.mode === 'fire' ? 0xffb020 : th.dark ? 0x9fe3ff : 0x2a7fb8),
  )
  cone.position.set(mid.x, mid.y, mid.z)
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(tan.x, tan.y, tan.z))
  group.add(cone)

  const parts: string[] = []
  if (e.when) parts.push(e.when)
  if (e.loss > 0) parts.push(`loss ${(e.loss * 100).toFixed(e.loss < 0.1 ? 1 : 0)}%`)
  if (parts.length) {
    const tag = makeTag(kit, parts.join(' · '), e.loss > 0 ? '#ff7a4d' : '#ffd166')
    const m2 = bezier(cur.a, cur.c, cur.b, 0.5)
    tag.position.set(m2.x, m2.y + 0.7, m2.z)
    tag.scale.set(2.2, 0.55, 1)
    group.add(tag)
  }
}
