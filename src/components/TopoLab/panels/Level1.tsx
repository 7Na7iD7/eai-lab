import { adapterCount, linkCount } from '../../../engine/topology'
import { LinksChart } from '../parts/LinksChart'
import { Slider } from '../parts/Slider'

export function Level1({ n, setN }: { n: number; setN: (n: number) => void }) {
  return (
    <div className="card">
      <h3>سطح ۱ · چرا اتصال‌ها منفجر می‌شوند؟</h3>
      <Slider label="تعداد سیستم‌ها" v={n} min={3} max={14} set={setN} />
      <LinksChart n={n} />
      <div className="note">
        با {n} سیستم: نقطه‌به‌نقطه <b className="mono">{linkCount('p2p', n)}</b> اتصال و{' '}
        <b className="mono">{adapterCount('p2p', n)}</b> آداپتور می‌خواهد، ولی واسط فقط{' '}
        <b className="mono">{n}</b> اتصال.
      </div>
    </div>
  )
}
