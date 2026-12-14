import type { TopoKind, TopoResult } from '../../../engine/topology'
import { COL, KINDS } from '../constants'

const LABEL: Record<number, string> = { 2: 'بار واسط', 3: 'پیام ناموفق', 4: 'تغییر لازم' }

export function Hud({
  level,
  util,
  res,
  n,
}: {
  level: number
  util: Record<TopoKind, number>
  res: TopoResult[]
  n: number
}) {
  return (
    <div className="topo-hud" style={level === 6 ? { display: 'none' } : undefined}>
      {KINDS.map((k, i) => (
        <div key={k} style={{ color: COL[k] }}>
          <b className="mono">
            {level === 2
              ? `${Math.round(Math.min(1, util[k]) * 100)}٪`
              : level === 3
                ? res[i].failed
                : level === 4
                  ? k === 'p2p'
                    ? n
                    : 1
                  : res[i].links}
          </b>
          <span>{LABEL[level] ?? 'اتصال'}</span>
        </div>
      ))}
    </div>
  )
}
