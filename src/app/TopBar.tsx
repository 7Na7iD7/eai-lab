import type { Tab } from '../engine/assistant'
import TabList from './TabList'
import type { Theme } from './useTheme'

interface Props {
  tab: Tab
  theme: Theme
  onTab: (t: Tab) => void
  onPalette: () => void
  onTheme: () => void
}

export default function TopBar({ tab, theme, onTab, onPalette, onTheme }: Props) {
  return (
    <header className="top">
      <div className="brand">
        <div className="logo">EAI</div>
        <div>
          آزمایشگاه یکپارچه‌سازی سازمانی
          <small>موتور پیام‌رسانی · الگوهای EIP · شهر سه‌بعدی · توپولوژی</small>
        </div>
      </div>
      <TabList tab={tab} onTab={onTab} />
      <span className="spacer" />
      <button className="btn" onClick={onPalette}>
        دستیار{' '}
        <span className="mono" style={{ opacity: 0.6 }}>
          Ctrl K
        </span>
      </button>
      <button className="btn" onClick={onTheme} aria-label="تم">
        {theme === 'dark' ? '☀' : '☾'}
      </button>
    </header>
  )
}
