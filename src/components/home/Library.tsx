import { useMemo, useState } from 'react'
import { FILTERS } from './constants'
import { isDone } from './cards'
import Thumb from './Thumb'
import type { Card, Seen } from './types'

function tilt(e: React.PointerEvent<HTMLButtonElement>) {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}

export default function Library({ cards, seen }: { cards: Card[]; seen: Seen }) {
  const [filter, setFilter] = useState('all')
  const shown = useMemo(
    () => (filter === 'all' ? cards : cards.filter((c) => c.kind === filter)),
    [cards, filter],
  )
  return (
    <section className="sec" data-rv>
      <div className="sec-h">
        <div>
          <h2>کتابخانه</h2>
          <p>هر کارت یک تجربه‌ی اجراشدنی است؛ کلیک کن تا همان‌جا باز شود.</p>
        </div>
        <div className="chips">
          {FILTERS.map(([k, l]) => (
            <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="grid">
        {shown.map((c, i) => (
          <button
            key={c.kind + c.id}
            className="lib"
            onPointerMove={tilt}
            onClick={c.go}
            style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
          >
            <div className="lib-thumb">
              <Thumb id={c.id} hue={c.hue} kind={c.kind} />
              <span className="lib-go">باز کن ←</span>
              {isDone(c, seen) && <span className="lib-done">دیده‌شده</span>}
            </div>
            <div className="lib-b">
              <small>{c.tag}</small>
              <b>{c.title}</b>
              <p>{c.sub}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}
