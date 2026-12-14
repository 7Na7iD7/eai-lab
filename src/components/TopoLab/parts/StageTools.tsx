export function StageTools({
  orbit,
  setOrbit,
  full,
  toggleFull,
}: {
  orbit: boolean
  setOrbit: (f: (v: boolean) => boolean) => void
  full: boolean
  toggleFull: () => void
}) {
  return (
    <div className="topo-tools">
      <button
        className={orbit ? 'on' : ''}
        onClick={() => setOrbit((v) => !v)}
        title="چرخش خودکار دوربین (O)"
      >
        چرخش
      </button>
      <button className={full ? 'on' : ''} onClick={toggleFull} title="تمام‌صفحه (F)">
        {full ? 'خروج' : 'تمام‌صفحه'}
      </button>
    </div>
  )
}
