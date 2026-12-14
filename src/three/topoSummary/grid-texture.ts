import * as THREE from 'three'

export function makeGridTexture(dark: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = dark ? '#16222f' : '#dde6ee'
  g.fillRect(0, 0, 512, 512)
  g.strokeStyle = dark ? 'rgba(120,170,220,0.16)' : 'rgba(40,70,100,0.14)'
  g.lineWidth = 2
  for (let i = 0; i <= 8; i++) {
    g.beginPath()
    g.moveTo(i * 64, 0)
    g.lineTo(i * 64, 512)
    g.moveTo(0, i * 64)
    g.lineTo(512, i * 64)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}
