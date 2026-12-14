import * as THREE from 'three'
import { buildCable, JACKETS, jacketFor } from '../../cable'
import type { StageContext } from './types'

export function addLink(ctx: StageContext, a: string, b: string, color: number | undefined, dash: boolean) {
  const A = ctx.actors.get(a)
  const B = ctx.actors.get(b)
  if (!A || !B) return
  const p = new THREE.Vector3(A.def.at[0], A.def.at[1] + 0.12, A.def.at[2])
  const q = new THREE.Vector3(B.def.at[0], B.def.at[1] + 0.12, B.def.at[2])
  const len = p.distanceTo(q)
  const base = new THREE.Color(color ?? (ctx.th.dark ? 0x56708a : 0x8a9db0))
  const mat = new THREE.MeshBasicMaterial({
    color: base.clone(),
    transparent: true,
    opacity: dash ? 0.3 : 0.4,
    toneMapped: false,
    depthWrite: false,
  })
  ctx.kit.list.push(mat)
  const sag = Math.min(0.3, len * 0.03)
  const dir = q.clone().sub(p)
  const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize()
  const pts = [0, 0.18, 0.4, 0.62, 0.82, 1].map((u, i) => {
    const v = p.clone().lerp(q, u)
    const edge = Math.min(u, 1 - u) * 2
    v.y = Math.max(0.07, v.y - Math.sin(Math.PI * u) * sag * 0.6)
    v.addScaledVector(side, Math.sin(u * Math.PI * 2 + i) * 0.05 * Math.min(1, len / 5) * edge)
    return v
  })
  const curve = new THREE.CatmullRomCurve3(pts)
  const jacket = dash
    ? JACKETS[4]
    : color === undefined
      ? JACKETS[[0, 1, 3][ctx.links.length % 3]]
      : jacketFor(base.getHex())
  const rig = buildCable(ctx.kit, curve, {
    jacket,
    radius: dash ? 0.045 : 0.085,
    detail: dash ? 0 : 1,
    tracer: mat,
    led: 0x35e07a,
  })
  ctx.holder.add(rig.group)
  ctx.links.push({ a, b, mesh: rig.group, mat, base, hot: 0, dash })
}

export function updateLinks(ctx: StageContext, dt: number, tmp: THREE.Color) {
  for (const k of ctx.links) {
    const A = ctx.actors.get(k.a)
    const B = ctx.actors.get(k.b)
    k.mesh.visible = !!A && !!B && !A.hidden && !B.hidden
    if (k.hot > 0) {
      k.hot = Math.max(0, k.hot - dt * 0.7)
      tmp.copy(k.base)
      k.mat.color.lerp(tmp, 1 - k.hot)
    }
    k.mat.opacity = (k.dash ? 0.3 : 0.4) + 0.6 * k.hot
  }
}
