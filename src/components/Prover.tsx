import { useEffect, useState } from 'react'
import { prove, randomPlan } from '../engine/chaos'
import { diagnose } from '../engine/diagnose'
import { run } from '../engine/sim'
import type { Fault, Graph, ProveReport } from '../engine/types'

interface Props {
  graph: Graph
  onReplay: (plan: Fault[], seed: number) => void
  onAdopt: (g: Graph) => void
  trigger: number
}

interface Step {
  title: string
  rep: ProveReport
}

function Gauge({ rep, title }: { rep: ProveReport; title: string }) {
  const pct = Math.round((rep.clean / rep.runs) * 100)
  const col = pct === 100 ? 'var(--good)' : pct > 60 ? 'var(--warn)' : 'var(--danger)'
  return (
    <div className="card">
      <h3>{title}</h3>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <div className="big mono" style={{ color: col }}>
            {pct}٪
          </div>
          <div style={{ color: 'var(--mute)' }}>
            {rep.clean} از {rep.runs} اجرا بدون گم‌شدن و تکرار
          </div>
        </div>
        <table className="tbl" style={{ width: 'auto' }}>
          <tbody>
            <tr>
              <td>اجرای دارای گم‌شدن</td>
              <td className={`num ${rep.lossRuns ? 'worst' : 'best'}`}>{rep.lossRuns}</td>
            </tr>
            <tr>
              <td>اجرای دارای تکرار</td>
              <td className={`num ${rep.dupRuns ? 'worst' : 'best'}`}>{rep.dupRuns}</td>
            </tr>
            <tr>
              <td>اجرای دارای رد شدن</td>
              <td className="num">{rep.rejectRuns}</td>
            </tr>
            <tr>
              <td>میانگین گم‌شده / تکراری</td>
              <td className="num">
                {rep.avgLost.toFixed(1)} / {rep.avgDup.toFixed(1)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="seed-grid">
        {rep.perSeed.map((s) => (
          <i key={s.seed} title={`seed ${s.seed}: گم‌شده ${s.lost}، تکراری ${s.dup}، ردشده ${s.rejected}`} className={s.lost ? 'lost' : s.dup ? 'dup' : s.rejected ? 'rej' : ''} />
        ))}
      </div>
      <div className="legend" style={{ marginTop: 6 }}>
        <span><i style={{ background: 'var(--good)' }} />سالم</span>
        <span><i style={{ background: 'var(--danger)' }} />گم‌شدن</span>
        <span><i style={{ background: 'var(--warn)' }} />تکرار</span>
        <span><i style={{ background: 'var(--accent2)' }} />ردشدن</span>
      </div>
    </div>
  )
}

export default function Prover({ graph, onReplay, onAdopt, trigger }: Props) {
  const [runs, setRuns] = useState(120)
  const [intensity, setIntensity] = useState(1)
  const [rep, setRep] = useState<ProveReport | null>(null)
  const [steps, setSteps] = useState<Step[]>([])
  const [fixed, setFixed] = useState<Graph | null>(null)
  const [busy, setBusy] = useState(false)

  const go = () => {
    setBusy(true)
    setSteps([])
    setFixed(null)
    setTimeout(() => {
      setRep(prove(graph, runs, intensity))
      setBusy(false)
    }, 30)
  }

  useEffect(() => {
    if (trigger > 0) go()
  }, [trigger])

  const auto = () => {
    setBusy(true)
    setTimeout(() => {
      let g = graph
      const out: Step[] = []
      let r = prove(g, runs, intensity)
      out.push({ title: 'طرح فعلی', rep: r })
      for (let i = 0; i < 6 && r.worstSeed !== null; i++) {
        const plan = randomPlan(g, r.worstSeed, intensity)
        const res = run(g, { seed: r.worstSeed, faults: plan })
        const f = diagnose(res).find((x) => x.fix)
        if (!f) break
        g = f.fix!.apply(g)
        r = prove(g, runs, intensity)
        out.push({ title: f.fix!.label, rep: r })
      }
      setSteps(out)
      setFixed(g)
      setBusy(false)
    }, 30)
  }

  return (
    <div className="lab">
      <div className="card">
        <h3>Chaos Prover: اثبات پایداری با اجراهای تصادفی</h3>
        <div style={{ color: 'var(--mute)', marginBottom: 8 }}>
          طرح فعلی بوم را زیر چند صد برنامه‌ی خرابی تصادفی (خاموشی، کندی، گم‌شدن بسته، راه‌اندازی مجدد) اجرا می‌کند و برای هر اجرا دو ویژگی را می‌سنجد:
          هیچ پیامی بی‌صدا گم نشود و هیچ اثری دوبار انجام نشود. اجرای ناموفق با همان seed دوباره قابل بازپخش است.
        </div>
        <div className="row">
          <div className="field" style={{ gridTemplateColumns: '90px 160px', margin: 0 }}>
            <label>تعداد اجرا</label>
            <input type="range" min={20} max={400} step={20} value={runs} onChange={(e) => setRuns(Number(e.target.value))} />
          </div>
          <span className="mono">{runs}</span>
          <div className="field" style={{ gridTemplateColumns: '90px 160px', margin: 0 }}>
            <label>شدت خرابی</label>
            <input type="range" min={0.5} max={3} step={0.5} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} />
          </div>
          <span className="mono">{intensity}×</span>
          <span className="spacer" />
          <button className="btn pri" disabled={busy} onClick={go}>
            {busy ? 'در حال اجرا…' : 'اثبات کن'}
          </button>
          <button className="btn" disabled={busy} onClick={auto}>
            اصلاح خودکار و اثبات دوباره
          </button>
        </div>
      </div>

      {rep && !steps.length && (
        <div className="cards" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 12 }}>
          <Gauge rep={rep} title="نتیجه" />
          <div className="card">
            <h3>بدترین اجرا</h3>
            {rep.worstSeed === null ? (
              <div className="banner good">در هیچ‌کدام از {rep.runs} اجرا ایرادی پیدا نشد.</div>
            ) : (
              <>
                <div className={`banner ${rep.worstKind === 'lost' ? 'bad' : 'warn'}`}>
                  seed {rep.worstSeed}: {rep.worstKind === 'lost' ? 'پیام‌ها گم شدند' : 'اثر تکراری ایجاد شد'}
                </div>
                <div style={{ marginBottom: 8 }}>
                  {rep.worstPlan.map((f) => (
                    <div key={f.id} className="mono" style={{ color: 'var(--mute)' }}>
                      {f.kind} {f.node ?? f.edge} {(f.t0 / 1000).toFixed(1)}–{(f.t1 / 1000).toFixed(1)}s
                    </div>
                  ))}
                </div>
                <button className="btn pri" onClick={() => onReplay(rep.worstPlan, rep.worstSeed!)}>
                  بازپخش این اجرا در استودیو
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {steps.length > 0 && (
        <>
          <div className="cards" style={{ gridTemplateColumns: `repeat(${Math.min(3, steps.length)}, 1fr)`, marginTop: 12 }}>
            {steps.map((s, i) => (
              <Gauge key={i} rep={s.rep} title={`${i + 1}. ${s.title}`} />
            ))}
          </div>
          {fixed && (
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn pri" onClick={() => onAdopt(fixed)}>
                این طرح اصلاح‌شده را در استودیو بگذار
              </button>
              <span style={{ color: 'var(--mute)' }}>
                {steps[steps.length - 1].rep.clean === steps[steps.length - 1].rep.runs ? 'همه‌ی اجراها سالم شد.' : 'بعضی خرابی‌ها هنوز مانده‌اند.'}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  )
}
