import { useMemo, useState } from 'react'
import type { Quality, SmartStyle, ViewName } from '../../three/Scene3D'
import { buildStory, stepAt } from '../../three/cues'
import type { Fx } from '../../three/gpu'
import '../net3d.css'
import { QLABEL, QUALITY, SMART_STYLES, VIEWS } from './constants'
import EngineControl from './EngineControl'
import Fallback from './Fallback'
import HourControl from './HourControl'
import { initialFx } from './env'
import NodeCard from './NodeCard'
import SoundControl from './SoundControl'
import StoryPanel from './StoryPanel'
import type { Network3DProps } from './types'
import { useAmbience } from './useAmbience'
import { useCinema } from './useCinema'
import { useHotkeys } from './useHotkeys'
import { useSceneLifecycle } from './useSceneLifecycle'
import { useSceneSync } from './useSceneSync'
import { useSpatialSound } from './useSpatialSound'
import { useWrapFullscreen } from './useWrapFullscreen'

export default function Network3D(props: Network3DProps) {
  const { graph, result, time, playing, theme, selected, onSelect, followKey, onSeek, onPlay, onPause } =
    props
  const [view, setView] = useState<ViewName>('smart')
  const [smartStyle, setSmartStyle] = useState<SmartStyle>('mid')
  const [quality, setQuality] = useState<Quality>('auto')
  const [fx, setFx] = useState<Fx>(initialFx)
  const life = useSceneLifecycle({ theme, fx, onSelect })
  const { scene, ready, gen } = life
  const story = useMemo(() => (result ? buildStory(result) : []), [result])
  const step = stepAt(story, time)
  const amb = useAmbience(scene, ready, theme, playing)
  const snd = useSpatialSound(scene, ready, gen)
  const cin = useCinema({ scene, ready, story, step, setView, onSeek, onPlay, onPause })
  const { wrapRef, full, toggleFull } = useWrapFullscreen()
  useSceneSync({ ...props, scene, ready, gen, view, setView, quality, smartStyle })
  useHotkeys({
    cinema: () => cin.setCinema((v) => !v),
    sound: () => snd.setSoundOn((v) => !v),
    full: toggleFull,
    orbit: () => amb.setOrbit((v) => !v),
    rain: () => amb.setRain((v) => !v),
    hour: amb.setHour,
  })

  const pickView = (v: ViewName) => {
    setView(v)
    const s = scene.current
    if (!s) return
    s.setView(v)
    if (v === 'node') s.focusNode(selected)
  }

  if (!life.ok || life.err) return <Fallback err={life.err} onRetry={life.retry} />

  return (
    <div className="n3d-wrap" ref={wrapRef}>
      <canvas key={`${gen}-${life.engine}`} ref={life.canvas} className="n3d-canvas" />
      <div className="n3d-bar">
        <div className="n3d-seg">
          {VIEWS.map(([v, l]) => (
            <button
              key={v}
              className={view === v ? 'on' : ''}
              onClick={() => pickView(v)}
              disabled={v === 'follow' && !followKey}
            >
              {l}
            </button>
          ))}
        </div>
        <EngineControl
          live={life.live}
          fx={fx}
          onEngine={() => life.setEngine((e) => (e === 'gpu' ? 'webgl' : 'gpu'))}
          onFx={(k) => setFx((f) => ({ ...f, [k]: !f[k] }))}
        />
        <button
          className="n3d-q"
          onClick={() => setQuality((q) => QUALITY[(QUALITY.indexOf(q) + 1) % QUALITY.length])}
        >
          کیفیت: {QLABEL[quality]}
        </button>
        {view === 'smart' && (
          <div className="n3d-seg" title="فاصله‌ی دوربین هوشمند">
            {SMART_STYLES.map(([k, l]) => (
              <button key={k} className={smartStyle === k ? 'on' : ''} onClick={() => setSmartStyle(k)}>
                {l}
              </button>
            ))}
          </div>
        )}
        <button className={`n3d-q ${cin.cinema ? 'hot' : ''}`} onClick={cin.startCinema} title="C">
          {cin.cinema ? 'توقف سینما' : 'حالت سینما'}
        </button>
        <SoundControl
          soundOn={snd.soundOn}
          vol={snd.vol}
          meterRef={snd.meterRef}
          onToggle={() => snd.setSoundOn((v) => !v)}
          onVol={snd.setVol}
        />
        <HourControl
          hour={amb.hour}
          orbit={amb.orbit}
          rain={amb.rain}
          onHour={amb.setHour}
          onOrbit={() => amb.setOrbit((v) => !v)}
          onRain={() => amb.setRain((r) => !r)}
        />
        <button className="n3d-q" onClick={toggleFull} title="F">
          {full ? 'خروج' : 'تمام‌صفحه'}
        </button>
      </div>
      <NodeCard graph={graph} result={result} time={time} selected={selected} />
      <StoryPanel story={story} step={step} onSeek={onSeek} />
      {cin.cinema && story[step] ? (
        <div className={`n3d-cap ${story[step].level}`} key={step}>
          <b>{story[step].title}</b>
          <span>{story[step].text}</span>
        </div>
      ) : null}
      <div className="n3d-hint">کلیک روی هر ساختمان: اطلاعات زنده · C سینما · M صدا · F تمام‌صفحه</div>
      <span ref={life.fpsRef} className="n3d-fps" />
    </div>
  )
}
