import { SCENARIOS } from '../../engine/scenarios'
import { LESSONS } from '../../three/lessons/data'
import Count from './Count'

const ITEMS: [number, string][] = [
  [SCENARIOS.length, 'سناریوی اجرا'],
  [LESSONS.length, 'درس سه‌بعدی'],
  [6, 'سطح مقایسه‌ی معماری'],
  [13, 'نوع گره‌ی واقع‌گرایانه'],
]

export default function Stats() {
  return (
    <section className="sec stats" data-rv>
      {ITEMS.map(([n, label]) => (
        <div key={label}>
          <b>
            <Count to={n} />
          </b>
          <span>{label}</span>
        </div>
      ))}
    </section>
  )
}
