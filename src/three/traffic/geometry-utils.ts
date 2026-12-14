import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export function extrude(shape: THREE.Shape, depth: number, bevel: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  })
  g.translate(0, 0, -depth / 2)
  return g.toNonIndexed()
}

export function poly(pts: [number, number][]): THREE.Shape {
  const sh = new THREE.Shape()
  sh.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1])
  sh.closePath()
  return sh
}

export function box(w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d)
  g.translate(x, y, z)
  return g.toNonIndexed()
}

export function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const clean = list.map((g) => {
    const c = g.clone()
    for (const k of Object.keys(c.attributes))
      if (k !== 'position' && k !== 'normal' && k !== 'uv') c.deleteAttribute(k)
    if (!c.attributes.uv)
      c.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.attributes.position.count * 2), 2))
    return c
  })
  return mergeGeometries(clean)!
}

export function bar(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thick: number,
  z: number,
  w: number,
): THREE.BufferGeometry {
  const len = Math.hypot(x1 - x0, y1 - y0)
  const g = new THREE.BoxGeometry(len, thick, w)
  g.rotateZ(Math.atan2(y1 - y0, x1 - x0))
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, z)
  return g.toNonIndexed()
}

export function spline(pts: [number, number][], n: number): [number, number][] {
  const c = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p[0], p[1])))
  return c.getPoints(n).map((v) => [v.x, v.y])
}
