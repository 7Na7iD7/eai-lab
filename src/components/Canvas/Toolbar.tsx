import { KIND_FA } from '../../engine/util'
import type { Kind } from '../../engine/types'
import { KIND_COLOR, KIND_GLYPH } from '../kinds'
import { ADD } from './constants'
import type { Sel } from './types'

interface Props {
  mode: boolean
  connect: string | null
  menu: boolean
  selected: Sel
  followKey: string | null
  onToggleMenu: () => void
  onToggleMode: () => void
  onRemove: () => void
  onAdd: (k: Kind) => void
  onFollow: (k: string | null) => void
}

export default function Toolbar(p: Props) {
  return (
    <div className="toolbar">
      <div className="tb">
        <button
          className="btn sm"
          onClick={(e) => {
            e.stopPropagation()
            p.onToggleMenu()
          }}
        >
          + افزودن گره
        </button>
        <button className={`btn sm ${p.mode ? 'on' : ''}`} onClick={p.onToggleMode}>
          {p.mode ? (p.connect ? 'مقصد را بزن' : 'مبدأ را بزن') : 'اتصال'}
        </button>
        <button className="btn sm danger" disabled={!p.selected} onClick={p.onRemove}>
          حذف
        </button>
      </div>
      {p.followKey && (
        <div className="tb">
          <span className="pill mono" style={{ border: 0 }}>
            {p.followKey}
          </span>
          <button className="btn sm" onClick={() => p.onFollow(null)}>
            رها کن
          </button>
        </div>
      )}
      {p.menu && (
        <div
          className="tb"
          style={{ flexWrap: 'wrap', maxWidth: 520 }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {ADD.map((k) => (
            <button key={k} className="btn sm" style={{ color: KIND_COLOR[k] }} onClick={() => p.onAdd(k)}>
              {KIND_GLYPH[k]} {KIND_FA[k]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
