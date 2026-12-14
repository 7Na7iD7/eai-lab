import type { EdgeDef, Payload } from '../types'

export function evalWhen(expr: string | undefined, p: Payload): boolean {
  if (!expr || expr.trim() === '' || expr.trim() === 'else') return true
  const m = expr.trim().match(/^(\w+)\s*(==|!=|>=|<=|>|<)\s*(.+)$/)
  if (!m) return true
  const [, f, op, raw] = m
  const lhs = (p as unknown as Record<string, unknown>)[f]
  let rhs: string | number | boolean = raw.trim().replace(/^["']|["']$/g, '')
  if (rhs === 'true') rhs = true
  else if (rhs === 'false') rhs = false
  else if (rhs !== '' && !isNaN(Number(rhs))) rhs = Number(rhs)
  const l = lhs as string | number | boolean | undefined
  switch (op) {
    case '==':
      return l === rhs || String(l) === String(rhs)
    case '!=':
      return !(l === rhs || String(l) === String(rhs))
    case '>':
      return Number(l) > Number(rhs)
    case '<':
      return Number(l) < Number(rhs)
    case '>=':
      return Number(l) >= Number(rhs)
    default:
      return Number(l) <= Number(rhs)
  }
}

export function isElse(e: EdgeDef) {
  return !e.when || e.when.trim() === '' || e.when.trim() === 'else'
}
