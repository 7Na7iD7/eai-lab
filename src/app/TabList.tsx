import type { Tab } from '../engine/assistant'
import { PRELOAD, TABS } from './tabs'

export default function TabList({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <nav className="tabs">
      {TABS.map(([k, l]) => (
        <button
          key={k}
          className={`tab ${tab === k ? 'on' : ''}`}
          onClick={() => onTab(k)}
          onPointerEnter={() => void PRELOAD[k]?.()}
          onFocus={() => void PRELOAD[k]?.()}
        >
          {l}
        </button>
      ))}
    </nav>
  )
}
