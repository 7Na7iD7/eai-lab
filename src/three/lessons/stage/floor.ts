import * as THREE from 'three'
import { OUTDOOR_LESSONS } from './constants'
import { configureFloorTexture, drawPaveCanvas, drawTileCanvas } from './floor-textures'
import type { StageContext } from './types'

const MOTE_N = 260

export class Floor {
  private mat: THREE.MeshStandardMaterial
  private tile: THREE.Texture
  private pave: THREE.Texture
  private motes: THREE.Points

  constructor(ctx: StageContext) {
    const { fixed, th, scene } = ctx
    const dk = th.dark
    const tile = fixed.t(new THREE.CanvasTexture(drawTileCanvas(dk)))
    configureFloorTexture(tile, 26)
    const mat = fixed.m(0xffffff, { rough: 0.38, metal: 0.25 })
    mat.map = tile
    const pave = fixed.t(new THREE.CanvasTexture(drawPaveCanvas(dk)))
    configureFloorTexture(pave, 44)
    this.mat = mat
    this.tile = tile
    this.pave = pave
    const floor = new THREE.Mesh(fixed.g(new THREE.CircleGeometry(70, 80)), mat)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.02
    floor.receiveShadow = true
    scene.add(floor)
    const motePos = new Float32Array(MOTE_N * 3)
    for (let i = 0; i < MOTE_N; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 60
      motePos[i * 3 + 1] = Math.random() * 9
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 40
    }
    const moteGeo = fixed.g(new THREE.BufferGeometry())
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3))
    const moteMat = new THREE.PointsMaterial({
      color: dk ? 0x9ec3e6 : 0xffffff,
      size: 0.07,
      transparent: true,
      opacity: dk ? 0.5 : 0.7,
      depthWrite: false,
    })
    fixed.list.push(moteMat)
    this.motes = new THREE.Points(moteGeo, moteMat)
    scene.add(this.motes)
  }

  setLesson(id: string) {
    const outdoor = OUTDOOR_LESSONS.includes(id)
    this.mat.map = outdoor ? this.pave : this.tile
    this.mat.roughness = outdoor ? 0.82 : 0.38
    this.mat.metalness = outdoor ? 0 : 0.25
    this.mat.needsUpdate = true
  }

  update(dt: number, time: number) {
    const attr = this.motes.geometry.attributes.position as THREE.BufferAttribute
    const arr = attr.array as Float32Array
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] += dt * (0.08 + (i % 7) * 0.012)
      arr[i] += Math.sin(time * 0.3 + i) * dt * 0.05
      if (arr[i + 1] > 9) arr[i + 1] = 0
    }
    attr.needsUpdate = true
  }
}
