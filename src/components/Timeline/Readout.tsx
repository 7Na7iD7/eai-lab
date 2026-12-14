const LEGEND: [string, string][] = [
  ['var(--accent)', 'رسیده'],
  ['#ff4d5e', 'افت'],
  ['#ffb020', 'تکراری'],
  ['#5aa9ff', 'ردشده'],
]

export default function Readout({ t, end }: { t: number; end: number }) {
  return (
    <div style={{ minWidth: 150 }}>
      <div className="mono" style={{ fontWeight: 700 }}>
        {(t / 1000).toFixed(2)} / {(end / 1000).toFixed(1)} s
      </div>
      <div className="legend">
        {LEGEND.map(([c, l]) => (
          <span key={l}>
            <i style={{ background: c }} />
            {l}
          </span>
        ))}
      </div>
    </div>
  )
}
