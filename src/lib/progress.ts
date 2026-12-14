export interface Seen {
  scenarios: string[]
  lessons: string[]
}

export interface Last {
  tab: 'home' | 'studio' | 'city' | 'topo' | 'lessons'
  sid: string | null
  lesson: string | null
}

const KEY = 'eai-seen'
const LAST = 'eai-last'

export function readSeen(): Seen {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return {
      scenarios: Array.isArray(v.scenarios) ? v.scenarios : [],
      lessons: Array.isArray(v.lessons) ? v.lessons : [],
    }
  } catch {
    return { scenarios: [], lessons: [] }
  }
}

export function markSeen(kind: 'scenarios' | 'lessons', id: string): void {
  try {
    const s = readSeen()
    if (s[kind].includes(id)) return
    s[kind].push(id)
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    return
  }
}

export function readLast(): Last | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST) ?? 'null')
    return v && typeof v.tab === 'string' ? v : null
  } catch {
    return null
  }
}

export function writeLast(l: Last): void {
  try {
    localStorage.setItem(LAST, JSON.stringify(l))
  } catch {
    return
  }
}
