import { ESB_STAGES, esbStage } from '../../../three/topo3d'
import { ESB_NOTES } from '../constants'

export function Level5({
  esbT,
  setEsbT,
  esbPlay,
  setEsbPlay,
}: {
  esbT: number
  setEsbT: (n: number) => void
  esbPlay: boolean
  setEsbPlay: (b: boolean) => void
}) {
  return (
    <div className="card">
      <h3>سطح ۵ · درون میان‌افزار</h3>
      <div className="note" style={{ marginBottom: 8 }}>
        سناریوی «پرداخت و نهایی‌سازی سفارش»: یک پیام JSON باید هم‌زمان به چهار مقصد برسد و انبار قدیمی
        (Oracle) خاموش است.
      </div>
      <div className="esb-steps">
        {ESB_STAGES.map((n, i) => (
          <div key={n} className={esbStage(esbT) === i ? 'on' : esbStage(esbT) > i ? 'done' : ''}>
            <i>{i + 1}</i>
            <span>{n}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, margin: '8px 0' }}>
        <button className="btn" onClick={() => setEsbPlay(!esbPlay)}>
          {esbPlay ? 'توقف' : 'پخش'}
        </button>
        <input
          type="range"
          min={0}
          max={0.999}
          step={0.001}
          value={esbT}
          onChange={(e) => (setEsbPlay(false), setEsbT(Number(e.target.value)))}
          style={{ flex: 1 }}
        />
      </div>
      <div className="note">{ESB_NOTES[esbStage(esbT)]}</div>
    </div>
  )
}
