const STEPS: [string, string, string][] = [
  ['۰۱', 'انتخاب کن', 'یک سناریو، یک درس یا یک معماری. هر کدام مثال مشخصی از جزوه دارد.'],
  ['۰۲', 'اجرا و تماشا', 'دوربین هوشمند خودش به سمت رویدادهای مهم می‌رود؛ هر لحظه می‌توانی کنترل را بگیری.'],
  ['۰۳', 'خراب کن و مقایسه کن', 'خطا تزریق کن، باران بیاور و ببین کدام معماری زنده می‌ماند.'],
]

export default function Steps() {
  return (
    <section className="sec flow" data-rv>
      <h2>سه قدم تا فهمیدن</h2>
      <div className="steps">
        {STEPS.map(([n, t, p]) => (
          <div key={n}>
            <i>{n}</i>
            <h4>{t}</h4>
            <p>{p}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
