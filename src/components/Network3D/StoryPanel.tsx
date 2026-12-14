import { useState } from 'react'
import type { StoryStep } from '../../three/cues'

interface Props {
  story: StoryStep[]
  step: number
  onSeek?: (t: number) => void
}

export default function StoryPanel({ story, step, onSeek }: Props) {
  const [open, setOpen] = useState(true)
  if (!story.length) return null
  return (
    <div className={`n3d-story ${open ? '' : 'shut'}`}>
      <button className="n3d-story-h" onClick={() => setOpen((v) => !v)}>
        داستان اجرا {open ? '▾' : '▸'}
      </button>
      {open
        ? story.map((st, i) => (
            <button
              key={i}
              className={`n3d-step ${st.level} ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`}
              onClick={() => onSeek?.(st.t)}
            >
              <i />
              <b>{st.title}</b>
              <small className="mono">{(st.t / 1000).toFixed(1)}s</small>
            </button>
          ))
        : null}
    </div>
  )
}
