import type { HomeProps, Suggestion } from './types'

interface Props extends Pick<HomeProps, 'onTab' | 'onScenario' | 'onLesson' | 'last'> {
  suggestion: Suggestion | null
  doneCount: number
  totalCount: number
}

export default function ResumeCard({
  suggestion,
  doneCount,
  totalCount,
  last,
  onTab,
  onScenario,
  onLesson,
}: Props) {
  return (
    <section className="sec resume" data-rv>
      <div className="resume-card">
        <div className="rc-l">
          <small>پیشنهاد هوشمند</small>
          {suggestion ? (
            <>
              <h3>{suggestion.why}</h3>
              <div className="rc-prog">
                <div style={{ width: `${Math.round((doneCount / totalCount) * 100)}%` }} />
              </div>
              <span className="rc-note">
                {doneCount.toLocaleString('fa-IR')} از {totalCount.toLocaleString('fa-IR')} مورد را دیده‌ای
              </span>
            </>
          ) : (
            <>
              <h3>همه‌چیز را دیده‌ای؛ حالا در شهر سه‌بعدی خرابکاری کن</h3>
              <span className="rc-note">تزریق خطا، باران و دوربین هوشمند منتظرند</span>
            </>
          )}
        </div>
        <div className="rc-r">
          {suggestion && (
            <button
              className="cta pri"
              onClick={() =>
                suggestion.kind === 'lesson' ? onLesson(suggestion.id) : onScenario(suggestion.id)
              }
            >
              برو به {suggestion.kind === 'lesson' ? 'درس' : 'سناریو'}
            </button>
          )}
          {last && last.tab !== 'home' && (
            <button
              className="cta"
              onClick={() =>
                last.lesson && last.tab === 'lessons'
                  ? onLesson(last.lesson)
                  : last.sid && last.tab === 'studio'
                    ? onScenario(last.sid)
                    : onTab(last.tab)
              }
            >
              ادامه از جایی که بودی
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
