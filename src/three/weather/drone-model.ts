import * as THREE from 'three'

export interface Drone {
  g: THREE.Group
  rotors: THREE.Mesh[]
  led: THREE.Mesh
  ph: number
  rx: number
  rz: number
  sp: number
  h: number
}

export interface DroneKit {
  body: THREE.Material
  dark: THREE.Material
  disc: THREE.Material
  led: THREE.Material
  bg: THREE.BufferGeometry
  ag: THREE.BufferGeometry
  mg: THREE.BufferGeometry
  dg: THREE.BufferGeometry
  cg: THREE.BufferGeometry
  lg: THREE.BufferGeometry
}

export function createDroneKit(ledMat: THREE.Material): DroneKit {
  const dg = new THREE.CircleGeometry(0.42, 18)
  dg.rotateX(-Math.PI / 2)
  return {
    body: new THREE.MeshStandardMaterial({ color: 0xe9edf0, roughness: 0.35, metalness: 0.4 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.5, metalness: 0.5 }),
    disc: new THREE.MeshBasicMaterial({
      color: 0x9aa7b3,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    led: ledMat,
    bg: new THREE.BoxGeometry(0.7, 0.18, 0.7),
    ag: new THREE.BoxGeometry(1.5, 0.05, 0.08),
    mg: new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10),
    dg,
    cg: new THREE.SphereGeometry(0.13, 10, 8),
    lg: new THREE.SphereGeometry(0.05, 8, 6),
  }
}

export function buildDrone(k: DroneKit): Drone {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(k.bg, k.body))
  for (const r of [Math.PI / 4, -Math.PI / 4]) {
    const a = new THREE.Mesh(k.ag, k.dark)
    a.rotation.y = r
    g.add(a)
  }
  const rotors: THREE.Mesh[] = []
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const m = new THREE.Mesh(k.mg, k.dark)
      m.position.set(sx * 0.53, 0.06, sz * 0.53)
      g.add(m)
      const d = new THREE.Mesh(k.dg, k.disc)
      d.position.set(sx * 0.53, 0.14, sz * 0.53)
      g.add(d)
      rotors.push(d)
    }
  const cam = new THREE.Mesh(k.cg, k.dark)
  cam.position.set(0.28, -0.13, 0)
  g.add(cam)
  const led = new THREE.Mesh(k.lg, k.led)
  led.position.set(0, 0.12, 0.34)
  g.add(led)
  g.traverse((o) => {
    o.castShadow = o instanceof THREE.Mesh && o.material !== k.disc
  })
  return {
    g,
    rotors,
    led,
    ph: Math.random() * 6.28,
    rx: 0.5 + Math.random() * 0.45,
    rz: 0.4 + Math.random() * 0.4,
    sp: 0.05 + Math.random() * 0.05,
    h: 9 + Math.random() * 9,
  }
}
