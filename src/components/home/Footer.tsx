import type { Tab } from '../../engine/assistant'

const LINKS: [Tab, string][] = [
  ['studio', 'استودیو'],
  ['city', 'شهر سه‌بعدی'],
  ['topo', 'مقایسه‌ی معماری'],
  ['lessons', 'آزمایشگاه مفاهیم'],
]

export default function Footer({ onTab }: { onTab: (t: Tab) => void }) {
  return (
    <footer className="foot">
      <div className="foot-brand">
        <div className="logo">EAI</div>
        <span>آزمایشگاه یکپارچه‌سازی سازمانی</span>
      </div>
      <div className="foot-links">
        {LINKS.map(([t, l]) => (
          <button key={t} onClick={() => onTab(t)}>
            {l}
          </button>
        ))}
      </div>
      <small>درس یکپارچه‌سازی سیستم‌ها · مراجع: Enterprise Integration Patterns (Hohpe &amp; Woolf)</small>
    </footer>
  )
}
