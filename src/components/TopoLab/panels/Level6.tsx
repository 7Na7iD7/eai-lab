import { TOPO_FA, type TopoResult } from '../../../engine/topology'
import { COL, KINDS } from '../constants'
import { Radar } from '../parts/Radar'

export function Level6({ res }: { res: TopoResult[] }) {
  return (
    <div className="card">
      <h3>سطح ۶ · جمع‌بندی</h3>
      <Radar res={res} />
      <div className="legend">
        {KINDS.map((k) => (
          <span key={k} style={{ marginInlineEnd: 10 }}>
            <i style={{ background: COL[k] }} />
            {TOPO_FA[k]}
          </span>
        ))}
      </div>
    </div>
  )
}
