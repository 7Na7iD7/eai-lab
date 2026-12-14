import { useEffect, useMemo, useRef, useState } from 'react'
import { useFullscreen } from '../useFullscreen'
import { compareTopologies, type TopoKind, type TopoParams } from '../../engine/topology'
import { INITIAL_PARAMS } from './constants'
import { useRafClock } from './hooks/useRafClock'
import { useTopoKeys } from './hooks/useTopoKeys'
import { useTopoScene } from './hooks/useTopoScene'
import { FullscreenOverlay } from './parts/FullscreenOverlay'
import { Hud } from './parts/Hud'
import { KindTitles } from './parts/KindTitles'
import { LevelBar } from './parts/LevelBar'
import { Quiz } from './parts/Quiz'
import { StageTools } from './parts/StageTools'
import { SummaryTable } from './parts/SummaryTable'
import { Level1 } from './panels/Level1'
import { Level2 } from './panels/Level2'
import { Level3 } from './panels/Level3'
import { Level4 } from './panels/Level4'
import { Level5 } from './panels/Level5'
import { Level6 } from './panels/Level6'

export default function TopoLab({ theme = 'dark' }: { theme?: 'dark' | 'light' }) {
  const [level, setLevel] = useState(1)
  const [p, setP] = useState<TopoParams>(INITIAL_PARAMS)
  const [fresh, setFresh] = useState(0)
  const [failT, setFailT] = useState(0.3)
  const [auto, setAuto] = useState(true)
  const [esbT, setEsbT] = useState(0)
  const [esbPlay, setEsbPlay] = useState(true)
  const [focus, setFocus] = useState<TopoKind | null>(null)
  const [ans, setAns] = useState<Record<number, number>>({})
  const [orbit, setOrbit] = useState(true)
  const cv = useRef<HTMLCanvasElement>(null)
  const stageBox = useRef<HTMLDivElement>(null)
  const { full, toggle: toggleFull } = useFullscreen(stageBox)

  const eff = { ...p, n: p.n + fresh }
  const res = useMemo(() => compareTopologies(eff), [p, fresh])
  const set = (patch: Partial<TopoParams>) => setP((o) => ({ ...o, ...patch }))

  useRafClock(level === 3 && auto, (now, _last, start) => setFailT(((now - start) / 9000) % 1))
  useRafClock(level === 5 && esbPlay, (now, last) => setEsbT((x) => (x + (now - last) / 1000 / 14) % 1))

  const util = useMemo<Record<TopoKind, number>>(
    () => ({
      p2p: ((eff.rate / eff.n) * (eff.svc / 1000)) / 2,
      hub: (eff.rate * eff.hubSvc) / 1000 / eff.hubC,
      bus: (eff.rate * eff.hubSvc) / 1000 / (eff.hubC * 3),
    }),
    [p, fresh],
  )

  useTopoKeys(full, stageBox, setOrbit, setLevel)
  useTopoScene(cv, theme, orbit, level, { n: eff.n, fresh, rate: eff.rate, util, failT, focus, esbT, res }, [
    p,
    fresh,
    level,
    failT,
    util,
    focus,
    theme,
    esbT,
    res,
  ])

  useEffect(() => {
    if (level !== 4) setFresh(0)
  }, [level])

  return (
    <div className="lab topo3">
      <LevelBar level={level} setLevel={setLevel} />

      <div className="topo-main">
        <div className={`topo-stage ${level === 5 ? 'esb' : ''}`} ref={stageBox}>
          <canvas ref={cv} className="topo-canvas" />
          <StageTools orbit={orbit} setOrbit={setOrbit} full={full} toggleFull={toggleFull} />
          <FullscreenOverlay
            level={level}
            setLevel={setLevel}
            n={p.n}
            setN={(n) => setP({ ...p, n })}
            esbPlay={esbPlay}
            setEsbPlay={setEsbPlay}
            esbT={esbT}
            setEsbT={setEsbT}
          />
          <KindTitles focus={focus} setFocus={setFocus} />
          <Hud level={level} util={util} res={res} n={p.n} />
        </div>

        <div className="topo-side">
          {level === 1 && <Level1 n={p.n} setN={(n) => set({ n })} />}
          {level === 2 && <Level2 p={p} set={set} util={util} res={res} />}
          {level === 3 && (
            <Level3 failT={failT} setFailT={setFailT} auto={auto} setAuto={setAuto} res={res} />
          )}
          {level === 4 && <Level4 n={p.n} fresh={fresh} setFresh={setFresh} />}
          {level === 5 && <Level5 esbT={esbT} setEsbT={setEsbT} esbPlay={esbPlay} setEsbPlay={setEsbPlay} />}
          {level === 6 && <Level6 res={res} />}
        </div>
      </div>

      {level === 6 && (
        <div className="cards" style={{ gridTemplateColumns: '1.3fr 1fr', marginTop: 12 }}>
          <SummaryTable res={res} />
          <Quiz ans={ans} setAns={setAns} />
        </div>
      )}
    </div>
  )
}
