export function best<T extends number>(vals: T[]) {
  const lo = Math.min(...vals)
  const hi = Math.max(...vals)
  return (v: T) => (v === lo && lo !== hi ? 'best' : v === hi && lo !== hi ? 'worst' : '')
}
