import * as THREE from 'three'
import type { CableCtx } from './types'

function frames(curve: THREE.Curve<THREE.Vector3>, n: number) {
  const pts: THREE.Vector3[] = []
  const tan: THREE.Vector3[] = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    pts.push(curve.getPointAt(u))
    tan.push(curve.getTangentAt(u))
  }
  return { pts, tan }
}

export function addTracer({ kit, group, curve, o, r, segs }: CableCtx): void {
  if (o.tracer) {
    const { pts } = frames(curve, segs)
    const up = pts.map((p) => new THREE.Vector3(p.x, p.y + r * 0.96, p.z))
    const tc = new THREE.CatmullRomCurve3(up)
    const t = new THREE.Mesh(kit.g(new THREE.TubeGeometry(tc, segs, r * 0.28, 5, false)), o.tracer)
    t.renderOrder = 3
    group.add(t)
  }
}
