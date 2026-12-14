import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GlPost } from '../../glpost'
import type { Theme } from '../../kit'
import { weakDevice } from '../../perf'

export function createRenderer(canvas: HTMLCanvasElement, th: Theme, pixelRatio: number) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(pixelRatio)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = th.dark ? 1.25 : 1
  return renderer
}

export function setupEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene, th: Theme) {
  scene.background = new THREE.Color(th.bg)
  const pm = new THREE.PMREMGenerator(renderer)
  const envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture
  pm.dispose()
  scene.environment = envTex
  scene.environmentIntensity = th.dark ? 0.45 : 0.7
  scene.fog = new THREE.Fog(th.fog, 40, 120)
  return envTex
}

export function createPost(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  th: Theme,
) {
  const post = new GlPost(renderer, scene, camera, {
    strength: th.dark ? 0.55 : 0.18,
    radius: 0.5,
    threshold: th.dark ? 1.4 : 1.6,
    ao: { radius: 0.9, intensity: th.dark ? 0.85 : 0.7 },
  })
  if (weakDevice()) post.setAO(false)
  return post
}

export function addLights(scene: THREE.Scene, th: Theme) {
  scene.add(
    new THREE.HemisphereLight(
      th.dark ? 0xb4cbe6 : 0xffffff,
      th.dark ? 0x26354a : 0xb9c5d1,
      th.dark ? 1.5 : 1.1,
    ),
  )
  const sun = new THREE.DirectionalLight(0xffffff, th.dark ? 2.1 : 1.9)
  sun.position.set(14, 26, 16)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  const sc = sun.shadow.camera
  sc.left = -34
  sc.right = 34
  sc.top = 34
  sc.bottom = -34
  sc.near = 1
  sc.far = 90
  sun.shadow.bias = -0.0004
  scene.add(sun)
  return sun
}
