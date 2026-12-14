import { useEffect, useRef, useState } from 'react'
import { understand, type Action } from '../engine/assistant'
import type { Graph } from '../engine/types'

interface Props {
  graph: Graph
  onClose: () => void
  onActions: (a: Action[]) => string | void
}

const HINTS = [
  'سناریوی بیمارستان',
  'ERP را از ثانیه ۲ تا ۶ قطع کن',
  'چرا پیام گم شد؟',
  'درستش کن',
  'اثبات کن',
  'نمایش سه‌بعدی',
  'مقایسه‌ی هاب و باس',
  '۳۰۰ پیام بفرست',
]

export default function Palette({ graph, onClose, onActions }: Props) {
  const [v, setV] = useState('')
  const [reply, setReply] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.focus(), [])

  const submit = (text: string) => {
    const u = understand(text, graph)
    const extra = u.actions.length ? onActions(u.actions) : undefined
    setReply(extra ? `${u.reply}\n${extra}` : u.reply)
    if (u.actions.length) {
      setV('')
      if (!u.actions.some((a) => a.type === 'explain')) setTimeout(onClose, 900)
    }
  }

  return (
    <div className="palette-bg" onPointerDown={onClose}>
      <div className="palette" onPointerDown={(e) => e.stopPropagation()}>
        <input
          ref={ref}
          value={v}
          placeholder="به فارسی دستور بده…"
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit(v)
            if (e.key === 'Escape') onClose()
          }}
        />
        {reply && (
          <div className="reply" style={{ whiteSpace: 'pre-line' }}>
            {reply}
          </div>
        )}
        <div className="hints">
          {HINTS.map((h) => (
            <button key={h} className="chip" onClick={() => submit(h)}>
              {h}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
