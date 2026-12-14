import { TOPO_FA, addCost } from '../../../engine/topology'
import { COL, KINDS } from '../constants'

export function Level4({ n, fresh, setFresh }: { n: number; fresh: number; setFresh: (n: number) => void }) {
  return (
    <div className="card">
      <h3>سطح ۴ · افزودن سیستم شماره‌ی {n + fresh + 1}</h3>
      <div style={{ display: 'flex', gap: 8, margin: '6px 0' }}>
        <button className="btn" disabled={fresh >= 4} onClick={() => setFresh(fresh + 1)}>
          + سیستم جدید
        </button>
        <button className="btn ghost" onClick={() => setFresh(0)}>
          بازنشانی
        </button>
      </div>
      {KINDS.map((k) => (
        <div key={k} className="ubar">
          <span style={{ color: COL[k] }}>{TOPO_FA[k]}</span>
          <div>
            <i
              style={{
                width: `${Math.min(100, (addCost(k, n + fresh) / (n + fresh)) * 100)}%`,
                background: COL[k],
              }}
            />
          </div>
          <em className="mono">{addCost(k, n + fresh)} تغییر</em>
        </div>
      ))}
      <div className="note">
        خطوط سفید اتصال‌های تازه‌اند. در نقطه‌به‌نقطه سیستم جدید باید با همه‌ی {n + fresh} سیستم قبلی هماهنگ
        شود، در واسط فقط یک آداپتور به واسط.
      </div>
    </div>
  )
}
