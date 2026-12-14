import type { Finding, LogEvent, RunResult } from '../engine/types'
import { KIND_FA } from '../engine/util'

interface Props {
  result: RunResult
  findings: Finding[]
  onFix: (f: Finding) => void
  onSeek: (t: number) => void
  seekable: boolean
}

function ms(v: number) {
  return v >= 1000 ? `${(v / 1000).toFixed(2)}s` : `${Math.round(v)}ms`
}

export default function Insights({ result, findings, onFix, onSeek }: Props) {
  const t = result.totals
  const bad = t.lost > 0 || t.duplicated > 0
  const warn = !bad && t.rejected > 0
  return (
    <>
      <div className="panel">
        <div className="ph">
          نتیجه‌ی اجرا <span className="sub mono">seed {result.seed}</span>
        </div>
        <div className="pad">
          <div className={`banner ${bad ? 'bad' : warn ? 'warn' : 'good'}`}>
            {bad
              ? `${t.lost ? `${t.lost} پیام گم شد` : ''}${t.lost && t.duplicated ? ' · ' : ''}${t.duplicated ? `${t.duplicated} اثر تکراری` : ''}`
              : warn
                ? `${t.rejected} سفارش با خطا به کاربر برگشت`
                : 'بدون گم‌شدن و بدون تکرار'}
          </div>
          <div className="stats">
            <div className="stat">
              <b>{t.created}</b>
              <span>پیام</span>
            </div>
            <div className="stat good">
              <b>{t.delivered}</b>
              <span>رسیده</span>
            </div>
            <div className={`stat ${t.lost ? 'bad' : ''}`}>
              <b>{t.lost}</b>
              <span>گم‌شده</span>
            </div>
            <div className={`stat ${t.duplicated ? 'warn' : ''}`}>
              <b>{t.duplicated}</b>
              <span>تکراری</span>
            </div>
            <div className="stat">
              <b>{t.dlq}</b>
              <span>صف مرده</span>
            </div>
            <div className={`stat ${t.rejected ? 'warn' : ''}`}>
              <b>{t.rejected}</b>
              <span>ردشده</span>
            </div>
            <div className="stat">
              <b>{t.retries}</b>
              <span>تلاش مجدد</span>
            </div>
            <div className="stat">
              <b className="mono">{ms(t.p95)}</b>
              <span>تأخیر p95</span>
            </div>
            <div className="stat">
              <b className="mono">{t.throughput.toFixed(0)}</b>
              <span>پیام بر ثانیه</span>
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="ph">تشخیص خودکار</div>
        <div className="pad">
          {findings.map((f) => (
            <div key={f.id} className={`find ${f.level}`}>
              <h4>{f.title}</h4>
              <p>{f.why}</p>
              {f.fix && (
                <button className="btn sm pri" onClick={() => onFix(f)}>
                  {f.fix.label}
                </button>
              )}
            </div>
          ))}
          {!findings.length && <div style={{ color: 'var(--mute)' }}>موردی نیست.</div>}
        </div>
      </div>

      <div className="panel">
        <div className="ph">
          گره‌ها <span className="sub">میزان استفاده و ترافیک</span>
        </div>
        <div className="pad" style={{ padding: 0 }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>گره</th>
                <th>دریافت</th>
                <th>پردازش</th>
                <th>افت</th>
              </tr>
            </thead>
            <tbody>
              {result.graph.nodes.map((n) => {
                const s = result.nodes[n.id]
                return (
                  <tr key={n.id}>
                    <td>
                      {n.label}
                      <div style={{ fontSize: 10, color: 'var(--mute)' }}>
                        {KIND_FA[n.kind]}
                        {n.kind === 'system' ? ` · ${Math.round(s.util * 100)}٪` : ''}
                      </div>
                    </td>
                    <td className="num">{s.received}</td>
                    <td className="num">{s.processed}</td>
                    <td className={`num ${s.dropped ? 'worst' : ''}`}>{s.dropped}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <div className="ph">
          رویدادها <span className="sub">برای پرش به آن لحظه بزن</span>
        </div>
        <div className="pad logl">
          {result.log.map((e: LogEvent, i: number) => (
            <div key={i} className={`logr ${e.level}`} onClick={() => onSeek(Math.max(0, e.t - 200))}>
              <span className="t mono">{(e.t / 1000).toFixed(2)}</span>
              <span>
                <b>{result.graph.nodes.find((n) => n.id === e.node)?.label ?? e.node}</b>: {e.text}
              </span>
            </div>
          ))}
          {!result.log.length && <div style={{ color: 'var(--mute)' }}>رویدادی ثبت نشد.</div>}
        </div>
      </div>
    </>
  )
}
