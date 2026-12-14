import { TOPO_FA, type TopoKind } from '../../../engine/topology'
import { COL, DESC, KINDS } from '../constants'

export function KindTitles({
  focus,
  setFocus,
}: {
  focus: TopoKind | null
  setFocus: (k: TopoKind | null) => void
}) {
  return (
    <div className="topo-titles">
      {KINDS.map((k) => (
        <button
          key={k}
          className={focus === k ? 'on' : ''}
          style={{ color: COL[k], borderColor: focus === k ? COL[k] : 'transparent' }}
          onClick={() => setFocus(focus === k ? null : k)}
        >
          {TOPO_FA[k]}
          <small>{DESC[k]}</small>
        </button>
      ))}
    </div>
  )
}
