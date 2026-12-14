import { TOPO_FA, type TopoResult } from '../../../engine/topology'
import { best } from '../best'
import { COL, KINDS } from '../constants'

export function SummaryTable({ res }: { res: TopoResult[] }) {
  const bP95 = best(res.map((r) => Math.round(r.p95)))
  const bFail = best(res.map((r) => r.failed))
  const bBlock = best(res.map((r) => Math.round(r.blockedAvg)))
  const bLinks = best(res.map((r) => r.links))
  const bAdd = best(res.map((r) => r.addCost))
  const bAd = best(res.map((r) => r.adapters))
  return (
    <div className="card">
      <table className="tbl">
        <thead>
          <tr>
            <th>معیار</th>
            {KINDS.map((k) => (
              <th key={k} style={{ color: COL[k] }}>
                {TOPO_FA[k]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>تعداد اتصال</td>
            {res.map((r) => (
              <td key={r.kind} className={`num ${bLinks(r.links)}`}>
                {r.links}
              </td>
            ))}
          </tr>
          <tr>
            <td>آداپتور لازم</td>
            {res.map((r) => (
              <td key={r.kind} className={`num ${bAd(r.adapters)}`}>
                {r.adapters}
              </td>
            ))}
          </tr>
          <tr>
            <td>تغییر برای افزودن یک سیستم</td>
            {res.map((r) => (
              <td key={r.kind} className={`num ${bAdd(r.addCost)}`}>
                {r.addCost}
              </td>
            ))}
          </tr>
          <tr>
            <td>تأخیر میانه / p95 (ms)</td>
            {res.map((r) => (
              <td key={r.kind} className={`num ${bP95(Math.round(r.p95))}`}>
                {Math.round(r.p50)} / {Math.round(r.p95)}
              </td>
            ))}
          </tr>
          <tr>
            <td>انتظار فرستنده (ms)</td>
            {res.map((r) => (
              <td key={r.kind} className={`num ${bBlock(Math.round(r.blockedAvg))}`}>
                {Math.round(r.blockedAvg)}
              </td>
            ))}
          </tr>
          <tr>
            <td>پیام ناموفق هنگام خرابی</td>
            {res.map((r) => (
              <td key={r.kind} className={`num ${bFail(r.failed)}`}>
                {r.failed}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}
