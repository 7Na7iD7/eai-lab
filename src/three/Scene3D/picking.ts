import * as THREE from 'three'
import type { SceneState } from './state'

export class Picking {
  picked: string | null = null
  hover: string | null = null
  hl = new Set<string>()
  private pickCb: (id: string | null) => void = () => {}
  private downPos = { x: 0, y: 0 }
  private ray = new THREE.Raycaster()

  constructor(
    private canvas: HTMLCanvasElement,
    private camera: THREE.PerspectiveCamera,
    private st: SceneState,
  ) {
    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointerup', this.onUp)
    canvas.addEventListener('pointermove', this.onMove)
    canvas.addEventListener('pointerleave', this.onLeave)
  }

  onPick(cb: (id: string | null) => void) {
    this.pickCb = cb
  }

  highlight(ids: string[]) {
    this.hl = new Set(ids)
    this.st.dirty = true
  }

  markOf(id: string): number {
    return this.picked === id || this.hl.has(id) ? 2 : this.hover === id ? 1 : 0
  }

  private onDown = (e: PointerEvent) => {
    this.downPos = { x: e.clientX, y: e.clientY }
  }

  private onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) > 5) return
    const id = this.hit(e)
    this.picked = id
    this.st.dirty = true
    this.pickCb(id)
  }

  private onMove = (e: PointerEvent) => {
    if (e.buttons) return
    const id = this.hit(e)
    if (id !== this.hover) {
      this.hover = id
      this.canvas.style.cursor = id ? 'pointer' : 'grab'
      this.st.dirty = true
    }
  }

  private onLeave = () => {
    if (this.hover) {
      this.hover = null
      this.st.dirty = true
    }
  }

  private hit(e: PointerEvent): string | null {
    const r = this.canvas.getBoundingClientRect()
    const m = new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1,
    )
    this.ray.setFromCamera(m, this.camera)
    const picks: THREE.Object3D[] = []
    this.st.nodes.forEach((n) => picks.push(n.vis.pick))
    const hits = this.ray.intersectObjects(picks, false)
    return hits.length ? (hits[0].object.userData.nodeId as string) : null
  }

  dispose() {
    const cv = this.canvas
    cv.removeEventListener('pointerdown', this.onDown)
    cv.removeEventListener('pointerup', this.onUp)
    cv.removeEventListener('pointermove', this.onMove)
    cv.removeEventListener('pointerleave', this.onLeave)
  }
}
