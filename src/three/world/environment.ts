import * as THREE from 'three'

export function buildEnvironment(
  pmrem: THREE.PMREMGenerator,
  skyMesh: THREE.Mesh,
  sun: THREE.DirectionalLight,
  hemi: THREE.HemisphereLight,
): THREE.WebGLRenderTarget {
  const s = new THREE.Scene()
  const m = skyMesh.clone()
  s.add(m)
  const l = new THREE.Mesh(
    new THREE.SphereGeometry(18, 16, 12),
    new THREE.MeshBasicMaterial({
      color: sun.color.clone().multiplyScalar(sun.intensity * 1.6),
      fog: false,
    }),
  )
  l.position.copy(sun.position).normalize().multiplyScalar(260)
  s.add(l)
  const g = new THREE.Mesh(
    new THREE.CircleGeometry(300, 24),
    new THREE.MeshBasicMaterial({
      color: hemi.groundColor.clone().multiplyScalar(2.4),
      side: THREE.DoubleSide,
    }),
  )
  g.rotation.x = -Math.PI / 2
  g.position.y = -2
  s.add(g)
  const t = pmrem.fromScene(s, 0.02)
  s.traverse((o) => {
    if (o instanceof THREE.Mesh && o !== m) {
      o.geometry.dispose()
      ;(o.material as THREE.Material).dispose()
    }
  })
  return t
}
