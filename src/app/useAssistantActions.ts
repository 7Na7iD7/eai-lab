import { clone } from '../engine/util'
import { scenarioById } from '../engine/scenarios'
import type { Action, Tab } from '../engine/assistant'
import type { Fault } from '../engine/types'
import type { Studio } from './useStudio'

const faultId = () => `a${Date.now().toString(36)}`

export function useAssistantActions(studio: Studio, setTab: (t: Tab) => void) {
  const { graph, faults, findings, pb, autoplay } = studio
  return (list: Action[]): string | void => {
    let extra = ''
    let g = graph
    let fs: Fault[] = faults
    for (const a of list) {
      switch (a.type) {
        case 'scenario':
          studio.load(a.id)
          g = clone(scenarioById(a.id).graph)
          fs = scenarioById(a.id).faults
          break
        case 'down':
          fs = [...fs, { id: faultId(), kind: 'down', node: a.node, t0: a.t0, t1: a.t1, factor: 1 }]
          studio.setFaults(fs)
          break
        case 'slow':
          fs = [...fs, { id: faultId(), kind: 'slow', node: a.node, t0: a.t0, t1: a.t1, factor: a.factor }]
          studio.setFaults(fs)
          break
        case 'count':
        case 'rate': {
          g = {
            ...g,
            nodes: g.nodes.map((n, i) =>
              n.kind === 'source' && g.nodes.findIndex((x) => x.kind === 'source') === i
                ? { ...n, cfg: { ...n.cfg, [a.type === 'count' ? 'count' : 'rate']: a.n } }
                : n,
            ),
          }
          studio.setGraph(g)
          break
        }
        case 'fix': {
          const f = findings.find((x) => x.fix)
          if (f) studio.applyFix(f)
          else extra = 'راه‌حل خودکاری برای این اجرا پیدا نشد.'
          break
        }
        case 'run':
          autoplay.current = true
          pb.restart()
          break
        case 'play':
          pb.play()
          break
        case 'clear':
          fs = []
          studio.setFaults([])
          break
        case 'tab':
          setTab(a.tab)
          break
        case 'explain':
          extra = findings
            .slice(0, 4)
            .map((f) => `• ${f.title}. ${f.why}`)
            .join('\n')
          break
      }
    }
    return extra || undefined
  }
}
