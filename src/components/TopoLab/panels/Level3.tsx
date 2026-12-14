import { TOPO_FA, type TopoResult } from '../../../engine/topology'
import { COL, KINDS } from '../constants'
import { Bars } from '../parts/Bars'

export function Level3({
  failT,
  setFailT,
  auto,
  setAuto,
  res,
}: {
  failT: number
  setFailT: (n: number) => void
  auto: boolean
  setAuto: (b: boolean) => void
  res: TopoResult[]
}) {
  return (
    <div className="card">
      <h3>سطح ۳ · وقتی یک نقطه می‌میرد</h3>
      <div className="field" style={{ gridTemplateColumns: '120px 1fr 54px' }}>
        <label>زمان</label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={failT}
          onChange={(e) => {
            setAuto(false)
            setFailT(Number(e.target.value))
          }}
        />
        <button className={`sw ${auto ? 'on' : ''}`} onClick={() => setAuto(!auto)} />
      </div>
      {KINDS.map((k, i) => (
        <div key={k}>
          <div style={{ color: COL[k], fontSize: 12, fontWeight: 700 }}>{TOPO_FA[k]}</div>
          <Bars r={res[i]} />
        </div>
      ))}
      <div className="note">
        ناحیه‌ی قرمز کم‌رنگ ۴۰٪ تا ۶۰٪ زمان است. نقطه‌به‌نقطه سیستم ۱، هاب خود واسط و باس یکی از سه واسط را از
        دست می‌دهد.
      </div>
    </div>
  )
}
