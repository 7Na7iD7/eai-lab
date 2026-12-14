import * as THREE from 'three'

export function asphalt(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#2b2f35'
  g.fillRect(0, 0, 512, 128)
  for (let i = 0; i < 9000; i++) {
    const v = 30 + ((i * 53) % 40)
    g.fillStyle = `rgba(${v},${v},${v + 3},0.5)`
    g.fillRect((i * 97) % 512, (i * 131) % 128, 2, 1)
  }
  g.fillStyle = '#c9ccd1'
  g.fillRect(0, 4, 512, 3)
  g.fillRect(0, 121, 512, 3)
  g.fillStyle = '#e8c23a'
  for (let x = 0; x < 512; x += 64) g.fillRect(x + 8, 62, 34, 4)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}
