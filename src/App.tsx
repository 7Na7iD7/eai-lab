import { useState } from 'react'
import type { Tab } from './engine/assistant'
import Palette from './components/Palette'
import Timeline from './components/Timeline'
import InsightsPanel from './app/InsightsPanel'
import ScenarioPanel from './app/ScenarioPanel'
import Stage from './app/Stage'
import TopBar from './app/TopBar'
import { useAssistantActions } from './app/useAssistantActions'
import { useCommandPalette } from './app/useCommandPalette'
import { usePreloadTabs } from './app/usePreloadTabs'
import { useProgress } from './app/useProgress'
import { useStudio } from './app/useStudio'
import { useTheme } from './app/useTheme'

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const { theme, toggleTheme } = useTheme()
  const palette = useCommandPalette()
  const studio = useStudio()
  const progress = useProgress(tab, studio.sid, setTab)
  const actions = useAssistantActions(studio, setTab)
  usePreloadTabs()
  const { pb } = studio
  const showSide = tab === 'studio' || tab === 'city'

  return (
    <div className="app">
      <TopBar
        tab={tab}
        theme={theme}
        onTab={setTab}
        onPalette={() => palette.setOpen(true)}
        onTheme={toggleTheme}
      />
      <div className="main" style={showSide ? undefined : { gridTemplateColumns: '1fr' }}>
        {showSide && <ScenarioPanel sid={studio.sid} onLoad={studio.load} onLesson={progress.openLesson} />}
        <section className="center">
          <Stage
            tab={tab}
            theme={theme}
            studio={studio}
            seen={progress.seen}
            last={progress.last}
            onTab={setTab}
            onLesson={progress.openLesson}
          />
          {showSide && (
            <Timeline
              result={studio.result}
              faults={studio.faults}
              t={pb.t}
              playing={pb.playing}
              speed={pb.speed}
              onSeek={pb.seek}
              onPlay={pb.play}
              onPause={pb.pause}
              onRestart={pb.restart}
              onSpeed={pb.setSpeed}
            />
          )}
        </section>
        {showSide && <InsightsPanel studio={studio} />}
      </div>
      {palette.open && (
        <Palette graph={studio.graph} onClose={() => palette.setOpen(false)} onActions={actions} />
      )}
    </div>
  )
}
