export interface Token {
  t: 'id' | 'num' | 'sym' | 'eof'
  v: string
  line: number
  col: number
}

export class IdlError extends Error {
  line: number
  col: number
  constructor(message: string, line: number, col: number) {
    super(message)
    this.name = 'IdlError'
    this.line = line
    this.col = col
  }
}

const SYMS = new Set(['{', '}', '(', ')', '<', '>', ';', ',', ':', '[', ']', '='])

export function tokenize(src: string): Token[] {
  const out: Token[] = []
  let i = 0
  let line = 1
  let col = 1
  const adv = (n = 1) => {
    for (let k = 0; k < n; k++) {
      if (src[i] === '\n') {
        line++
        col = 1
      } else col++
      i++
    }
  }
  while (i < src.length) {
    const c = src[i]
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n') {
      adv()
      continue
    }
    if (c === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') adv()
      continue
    }
    if (c === '/' && src[i + 1] === '*') {
      const sl = line
      const sc = col
      adv(2)
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) adv()
      if (i >= src.length) throw new IdlError('توضیح چندخطی بسته نشده است', sl, sc)
      adv(2)
      continue
    }
    if (/[A-Za-z_]/.test(c)) {
      const sl = line
      const sc = col
      let j = i
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++
      const v = src.slice(i, j)
      adv(j - i)
      out.push({ t: 'id', v, line: sl, col: sc })
      continue
    }
    if (/[0-9]/.test(c)) {
      const sl = line
      const sc = col
      let j = i
      while (j < src.length && /[0-9]/.test(src[j])) j++
      const v = src.slice(i, j)
      adv(j - i)
      out.push({ t: 'num', v, line: sl, col: sc })
      continue
    }
    if (c === ':' && src[i + 1] === ':') {
      out.push({ t: 'sym', v: '::', line, col })
      adv(2)
      continue
    }
    if (SYMS.has(c)) {
      out.push({ t: 'sym', v: c, line, col })
      adv()
      continue
    }
    throw new IdlError(`نویسه‌ی غیرمجاز «${c}»`, line, col)
  }
  out.push({ t: 'eof', v: '', line, col })
  return out
}
