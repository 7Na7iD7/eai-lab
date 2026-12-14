import type { Fx } from '../../three/gpu'
import { FX_LABEL } from './constants'

interface Props {
  live: 'gpu' | 'webgl' | null
  fx: Fx
  onEngine: () => void
  onFx: (k: keyof Fx) => void
}

export default function EngineControl({ live, fx, onEngine, onFx }: Props) {
  return (
    <div className="n3d-seg n3d-fx">
      <button className={live === 'gpu' ? 'on' : ''} onClick={onEngine} title="WebGPU + TSL">
        {live === 'gpu' ? 'WebGPU' : 'WebGL'}
      </button>
      {live === 'gpu'
        ? FX_LABEL.map(([k, l, en]) => (
            <button key={k} className={fx[k] ? 'on' : ''} title={en} onClick={() => onFx(k)}>
              {l}
            </button>
          ))
        : null}
    </div>
  )
}
