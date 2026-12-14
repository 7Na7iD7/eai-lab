export function truthy(v: unknown, dflt: boolean): boolean {
  if (v === undefined) return dflt
  if (typeof v === 'string') return v !== 'false' && v !== '0' && v !== ''
  return Boolean(v)
}

export function num(v: unknown, dflt: number): number {
  return typeof v === 'number' && isFinite(v) ? v : dflt
}

export function hash(s: string): number {
  let h = 7
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}
