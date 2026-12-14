import * as THREE from 'three'
import { roundRect } from './canvas'
import type { Kit } from './kit'
import type { Theme } from './types'

export class Badge {
  sprite: THREE.Sprite
  private cv: HTMLCanvasElement
  private tex: THREE.CanvasTexture
  private shown = -1
  private color: string
  private th: Theme

  constructor(kit: Kit, color: string) {
    this.th = kit.th
    this.color = color
    this.cv = document.createElement('canvas')
    this.cv.width = 160
    this.cv.height = 80
    this.tex = new THREE.CanvasTexture(this.cv)
    this.tex.colorSpace = THREE.SRGBColorSpace
    kit.t(this.tex)
    const mat = new THREE.SpriteMaterial({
      map: this.tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
    kit.list.push(mat)
    this.sprite = new THREE.Sprite(mat)
    this.sprite.scale.set(1.3, 0.65, 1)
    this.sprite.renderOrder = 21
    this.set(0)
  }

  set(n: number) {
    const v = Math.round(n)
    if (v === this.shown) return
    this.shown = v
    const c = this.cv.getContext('2d')!
    c.clearRect(0, 0, 160, 80)
    c.fillStyle = this.th.labelBg
    roundRect(c, 4, 4, 152, 72, 20)
    c.fill()
    c.lineWidth = 3
    c.strokeStyle = this.color
    c.stroke()
    c.fillStyle = v > 0 ? this.color : this.th.labelSub
    c.font = '700 44px "JetBrains Mono", monospace'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(String(v), 80, 42)
    this.tex.needsUpdate = true
  }
}
