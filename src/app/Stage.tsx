import { Suspense } from 'react'
import type { Tab } from '../engine/assistant'
import Canvas from '../components/Canvas'
import type { LastVisit, Seen } from '../components/Home/types'
import { Home, Lessons3D, Network3D, TopoLab } from './tabs'
import type { Studio } from './useStudio'
import type { Theme } from './useTheme'

interface Props {
  tab: Tab
  theme: Theme
  studio: Studio
  seen: Seen
  last: LastVisit | null
  onTab: (t: Tab) => void
  onLesson: (id: string) => void
}

const Loading = ({ text }: { text: string }) => <div className="pad">{text}</div>

export default function Stage({ tab, theme, studio: s, seen, last, onTab, onLesson }: Props) {
  const { pb } = s
  return (
    <div
      className="stage"
      style={tab === 'studio' || tab === 'city' ? undefined : { background: 'var(--bg)' }}
    >
      {tab === 'home' && (
        <Suspense fallback={<Loading text="در حال بارگذاری…" />}>
          <Home
            theme={theme}
            onTab={onTab}
            onScenario={(id) => {
              s.load(id)
              onTab('studio')
            }}
            onLesson={onLesson}
            seen={seen}
            last={last}
          />
        </Suspense>
      )}
      {tab === 'studio' && (
        <Canvas
          graph={s.graph}
          result={s.result}
          time={pb.t}
          selected={s.sel}
          onSelect={s.setSel}
          onChange={s.changeGraph}
          followKey={s.follow}
          onFollow={(k) => s.setFollow(k)}
        />
      )}
      {tab === 'city' && (
        <Suspense fallback={<Loading text="در حال بارگذاری صحنه…" />}>
          <Network3D
            graph={s.graph}
            result={s.result}
            time={pb.t}
            subscribe={pb.subscribe}
            getT={pb.getT}
            playing={pb.playing}
            theme={theme}
            selected={s.sel?.type === 'node' ? s.sel.id : null}
            onSelect={(id) => s.setSel(id ? { type: 'node', id } : null)}
            followKey={s.follow}
            onSeek={pb.seek}
            onPlay={pb.play}
            onPause={pb.pause}
          />
        </Suspense>
      )}
      {tab === 'topo' && (
        <Suspense fallback={<Loading text="در حال بارگذاری صحنه…" />}>
          <TopoLab theme={theme} />
        </Suspense>
      )}
      {tab === 'lessons' && (
        <Suspense fallback={<Loading text="در حال بارگذاری صحنه…" />}>
          <Lessons3D theme={theme} />
        </Suspense>
      )}
    </div>
  )
}
