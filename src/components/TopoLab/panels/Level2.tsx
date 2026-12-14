import { TOPO_FA, type TopoKind, type TopoParams, type TopoResult } from '../../../engine/topology'
import { COL, KINDS } from '../constants'
import { Slider } from '../parts/Slider'

export function Level2({
  p,
  set,
  util,
  res,
}: {
  p: TopoParams
  set: (patch: Partial<TopoParams>) => void
  util: Record<TopoKind, number>
  res: TopoResult[]
}) {
  return (
    <div className="card">
      <h3>سطح ۲ · اوج بار و گلوگاه</h3>
      <Slider
        label="بار کل"
        v={p.rate}
        min={10}
        max={900}
        step={10}
        set={(rate) => set({ rate })}
        unit="/s"
      />
      <Slider
        label="زمان سرویس واسط"
        v={p.hubSvc}
        min={1}
        max={20}
        set={(hubSvc) => set({ hubSvc })}
        unit="ms"
      />
      <Slider label="باجه‌های واسط" v={p.hubC} min={1} max={4} set={(hubC) => set({ hubC })} />
      {KINDS.map((k, i) => (
        <div key={k} className="ubar">
          <span style={{ color: COL[k] }}>{TOPO_FA[k]}</span>
          <div>
            <i
              style={{
                width: `${Math.min(100, util[k] * 100)}%`,
                background: util[k] >= 1 ? '#ff4d5e' : COL[k],
              }}
            />
          </div>
          <em className="mono">p95 {Math.round(res[i].p95)}ms</em>
        </div>
      ))}
      <div className="note">
        رنگ واسط‌ها با فشار بار از رنگ خودشان به قرمز می‌رود. بار را بالا ببر تا هاب تک‌نقطه‌ای اول سرخ شود.
      </div>
    </div>
  )
}
