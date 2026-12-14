import { useEffect, useRef, useState } from 'react'
import type { EdgeDef, Kind, NodeDef } from '../../engine/types'
import { KIND_FA, makeEdge, makeNode } from '../../engine/util'
import type { CanvasProps } from './types'

type Drag = { id: string; dx: number; dy: number; moved: boolean }

export function useCanvasEditor({ graph, selected, onSelect, onChange }: CanvasProps) {
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)
  const [connect, setConnect] = useState<string | null>(null)
  const [mode, setMode] = useState(false)
  const [menu, setMenu] = useState(false)

  const toSvg = (e: { clientX: number; clientY: number }) => {
    const el = svg.current!
    const pt = el.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const m = el.getScreenCTM()!.inverse()
    const p = pt.matrixTransform(m)
    return { x: p.x, y: p.y }
  }

  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const p = toSvg(e)
    const x = Math.max(-200, Math.min(1200, p.x - d.dx))
    const y = Math.max(-100, Math.min(700, p.y - d.dy))
    d.moved = true
    onChange({ ...graph, nodes: graph.nodes.map((n) => (n.id === d.id ? { ...n, x, y } : n)) })
  }

  const up = () => {
    drag.current = null
  }

  const onNodeDown = (e: React.PointerEvent, n: NodeDef) => {
    e.stopPropagation()
    if (mode) {
      if (!connect) setConnect(n.id)
      else if (connect !== n.id) {
        const id = `${connect}>${n.id}`
        if (!graph.edges.some((x) => x.id === id)) {
          const e2: EdgeDef = makeEdge(connect, n.id, { mode: n.kind === 'dlq' ? 'fire' : 'sync' })
          onChange({ ...graph, edges: [...graph.edges, e2] })
        }
        setConnect(null)
      }
      return
    }
    const p = toSvg(e)
    drag.current = { id: n.id, dx: p.x - n.x, dy: p.y - n.y, moved: false }
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
    onSelect({ type: 'node', id: n.id })
  }

  const addNode = (k: Kind) => {
    const n = makeNode(k, KIND_FA[k], 480 + Math.random() * 80 - 40, 280 + Math.random() * 100 - 50)
    onChange({ ...graph, nodes: [...graph.nodes, n] })
    onSelect({ type: 'node', id: n.id })
    setMenu(false)
  }

  const remove = () => {
    if (!selected) return
    if (selected.type === 'node') {
      onChange({
        nodes: graph.nodes.filter((n) => n.id !== selected.id),
        edges: graph.edges.filter((e) => e.from !== selected.id && e.to !== selected.id),
      })
    } else onChange({ ...graph, edges: graph.edges.filter((e) => e.id !== selected.id) })
    onSelect(null)
  }

  const background = () => {
    if (!mode) onSelect(null)
    setConnect(null)
    setMenu(false)
  }

  const toggleMode = () => {
    setMode((m) => !m)
    setConnect(null)
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) remove()
      if (e.key === 'Escape') {
        setConnect(null)
        setMode(false)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  return {
    svg,
    connect,
    mode,
    menu,
    move,
    up,
    onNodeDown,
    addNode,
    remove,
    background,
    toggleMode,
    toggleMenu: () => setMenu((m) => !m),
  }
}
