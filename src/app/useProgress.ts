import { useEffect, useRef, useState } from 'react'
import type { Tab } from '../engine/assistant'
import { markSeen, readLast, readSeen, writeLast } from '../lib/progress'

function readLesson(): string | null {
  try {
    return localStorage.getItem('eai-lesson')
  } catch {
    return null
  }
}

export function useProgress(tab: Tab, sid: string, setTab: (t: Tab) => void) {
  const [seen, setSeen] = useState(readSeen)
  const lastRef = useRef(readLast())

  const openLesson = (id: string) => {
    try {
      localStorage.setItem('eai-lesson', id)
    } catch {
      return
    } finally {
      setTab('lessons')
    }
  }

  useEffect(() => {
    if (tab === 'studio' || tab === 'city') {
      markSeen('scenarios', sid)
      setSeen(readSeen())
    }
    if (tab !== 'home') writeLast({ tab, sid, lesson: readLesson() })
  }, [tab, sid])

  return { seen, last: lastRef.current, openLesson }
}
