import * as THREE from 'three'
import type { EdgeDef, Graph } from '../../engine/types'
import { buildNode } from '../devices'
import type { GPUKit } from '../gpu'
import { Kit, THEMES, type Theme } from '../kit'
import { NODE_R, edgeControl, trimEndpoints, worldPos } from '../math'
import type { World } from '../world'
import type { CurveBook } from './curves'
import { addEdgeVisual } from './edge-visual'
import type { SceneState } from './state'
import type { Tier } from './types'

function structSig(g: Graph): string {
  return JSON.stringify([
    g.nodes.map((n) => [n.id, n.kind, n.label, Math.round(n.x), Math.round(n.y), n.cfg.durable, n.cfg.c]),
    g.edges.map((e) => [e.id, e.from, e.to, e.mode, e.loss, e.when]),
  ])
}

export class GraphLayer {
  readonly group = new THREE.Group()
  readonly uTime = { value: 0 }
  private graph: Graph = { nodes: [], edges: [] }
  private sig = ''
  private th: Theme
  private kit: Kit
  private firstGraph = true

  constructor(
    theme: 'dark' | 'light',
    private st: SceneState,
    private curves: CurveBook,
    private world: World,
    private gpu: GPUKit | null,
    private getTier: () => Tier,
    private onFirst: () => void,
  ) {
    this.th = THEMES[theme]
    this.kit = new Kit(this.th)
  }

  setTheme(theme: 'dark' | 'light') {
    this.th = THEMES[theme]
    this.rebuild()
  }

  setGraph(g: Graph) {
    const s = structSig(g)
    this.graph = g
    if (s === this.sig) return
    this.sig = s
    this.rebuild()
  }

  clear() {
    this.group.clear()
    this.kit.disposeAll()
    this.st.nodes.clear()
    this.curves.clear()
  }

  private addNodes(g: Graph) {
    for (const n of g.nodes) {
      const vis = buildNode(n, this.kit, 2)
      const p = worldPos(n.x, n.y)
      vis.group.position.set(p.x, 0, p.z)
      vis.group.scale.setScalar(1.3)
      this.group.add(vis.group)
      this.st.nodes.set(n.id, {
        vis,
        pos: p,
        ctx: {
          depth: 0,
          busy: 0,
          down: 0,
          breaker: 0,
          act: 0,
          util: 0,
          t: 0,
          dt: 0.016,
          mark: 0,
          night: this.world.night,
        },
      })
    }
  }

  private addEdges(g: Graph) {
    const nodes = this.st.nodes
    const groups = new Map<string, EdgeDef[]>()
    for (const e of g.edges) {
      const k = e.from < e.to ? `${e.from}|${e.to}` : `${e.to}|${e.from}`
      const l = groups.get(k) ?? []
      l.push(e)
      groups.set(k, l)
    }
    const env = { kit: this.kit, th: this.th, gpu: this.gpu, uTime: this.uTime, group: this.group }
    for (const list of groups.values()) {
      list.forEach((e, i) => {
        const A = nodes.get(e.from)
        const B = nodes.get(e.to)
        if (!A || !B) return
        const n = list.length
        const sign = e.from < e.to ? 1 : -1
        const lat = n === 1 ? 0 : (i - (n - 1) / 2) * 1.5 * sign
        const [a, b] = trimEndpoints(A.pos, B.pos, NODE_R)
        const c = edgeControl(a, b, 0.9, lat)
        const cur = { a, c, b }
        this.curves.edgeCurves.set(`${e.from}>${e.to}`, cur)
        addEdgeVisual(e, cur, env)
      })
    }
  }

  rebuild() {
    this.clear()
    this.kit = new Kit(this.th)
    const g = this.graph
    this.addNodes(g)
    const nodes = this.st.nodes
    this.world.setLayout([...nodes.values()].map((n) => ({ x: n.pos.x, z: n.pos.z })))
    const roads: { ax: number; az: number; bx: number; bz: number }[] = []
    for (const e of g.edges) {
      const A = nodes.get(e.from)
      const B = nodes.get(e.to)
      if (A && B) roads.push({ ax: A.pos.x, az: A.pos.z, bx: B.pos.x, bz: B.pos.z })
    }
    this.world.setRoads(roads, this.getTier())
    this.addEdges(g)
    if (this.firstGraph && g.nodes.length) {
      this.firstGraph = false
      this.onFirst()
    }
    this.st.dirty = true
  }
}
