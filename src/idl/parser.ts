import type {
  Attr,
  Def,
  IdlType,
  InterfaceDef,
  Member,
  Method,
  Param,
  PrimName,
  RaisesRef,
  Spec,
} from './ast'
import { symbolsOf } from './ast'
import { IdlError, tokenize, type Token } from './lexer'

const PRIMS = new Set(['short', 'float', 'double', 'boolean', 'char', 'string', 'octet', 'void', 'long', 'unsigned'])
const KEYWORDS = new Set([
  'module',
  'interface',
  'struct',
  'enum',
  'typedef',
  'exception',
  'sequence',
  'in',
  'out',
  'inout',
  'oneway',
  'raises',
  'attribute',
  'readonly',
  'unsigned',
  ...PRIMS,
])

class Parser {
  p = 0
  constructor(public toks: Token[]) {}

  get cur(): Token {
    return this.toks[this.p]
  }

  next(): Token {
    const t = this.toks[this.p]
    if (t.t !== 'eof') this.p++
    return t
  }

  fail(msg: string, t: Token = this.cur): never {
    throw new IdlError(msg, t.line, t.col)
  }

  show(t: Token): string {
    return t.t === 'eof' ? 'پایان فایل' : `«${t.v}»`
  }

  expectSym(v: string): Token {
    const t = this.cur
    if (t.t === 'sym' && t.v === v) return this.next()
    return this.fail(`به‌جای ${this.show(t)} انتظار «${v}» می‌رفت`)
  }

  isSym(v: string): boolean {
    return this.cur.t === 'sym' && this.cur.v === v
  }

  isId(v: string): boolean {
    return this.cur.t === 'id' && this.cur.v === v
  }

  ident(what: string): Token {
    const t = this.cur
    if (t.t !== 'id') return this.fail(`به‌جای ${this.show(t)} ${what} لازم است`)
    if (KEYWORDS.has(t.v)) return this.fail(`«${t.v}» کلمه‌ی کلیدی است و نمی‌تواند ${what} باشد`)
    return this.next()
  }

  spec(): Spec {
    const defs: Def[] = []
    while (this.cur.t !== 'eof') defs.push(this.def())
    return { defs }
  }

  def(): Def {
    const t = this.cur
    if (t.t !== 'id') return this.fail(`به‌جای ${this.show(t)} یکی از module، interface، struct، enum، typedef یا exception لازم است`)
    switch (t.v) {
      case 'module': {
        this.next()
        const name = this.ident('نام ماژول').v
        this.expectSym('{')
        const defs: Def[] = []
        while (!this.isSym('}')) {
          if (this.cur.t === 'eof') this.fail('آکولاد بستن ماژول «}» پیدا نشد')
          defs.push(this.def())
        }
        this.expectSym('}')
        this.expectSym(';')
        return { kind: 'module', name, defs }
      }
      case 'struct':
      case 'exception': {
        this.next()
        const name = this.ident(`نام ${t.v}`).v
        this.expectSym('{')
        const members = this.members()
        this.expectSym('}')
        this.expectSym(';')
        return t.v === 'struct' ? { kind: 'struct', name, members } : { kind: 'exception', name, members }
      }
      case 'enum': {
        this.next()
        const name = this.ident('نام enum').v
        this.expectSym('{')
        const values: string[] = [this.ident('نام مقدار').v]
        while (this.isSym(',')) {
          this.next()
          values.push(this.ident('نام مقدار').v)
        }
        this.expectSym('}')
        this.expectSym(';')
        return { kind: 'enum', name, values }
      }
      case 'typedef': {
        this.next()
        const type = this.type()
        const name = this.ident('نام typedef').v
        this.expectSym(';')
        return { kind: 'typedef', name, type }
      }
      case 'interface':
        return this.iface()
      default:
        return this.fail(`«${t.v}» تعریف شناخته‌شده‌ای نیست`)
    }
  }

  members(): Member[] {
    const out: Member[] = []
    while (!this.isSym('}')) {
      if (this.cur.t === 'eof') this.fail('آکولاد بستن «}» پیدا نشد')
      const type = this.type()
      const name = this.ident('نام عضو').v
      this.expectSym(';')
      out.push({ name, type })
    }
    return out
  }

  iface(): InterfaceDef {
    this.next()
    const name = this.ident('نام interface').v
    const bases: string[] = []
    if (this.isSym(':')) {
      this.next()
      bases.push(this.scoped())
      while (this.isSym(',')) {
        this.next()
        bases.push(this.scoped())
      }
    }
    this.expectSym('{')
    const methods: Method[] = []
    const attrs: Attr[] = []
    while (!this.isSym('}')) {
      if (this.cur.t === 'eof') this.fail('آکولاد بستن interface پیدا نشد')
      if (this.isId('readonly') || this.isId('attribute')) {
        let readonly = false
        if (this.isId('readonly')) {
          this.next()
          readonly = true
        }
        if (!this.isId('attribute')) this.fail('بعد از readonly کلمه‌ی attribute لازم است')
        this.next()
        const type = this.type()
        const an = this.ident('نام attribute').v
        this.expectSym(';')
        attrs.push({ name: an, type, readonly })
        continue
      }
      methods.push(this.method())
    }
    this.expectSym('}')
    this.expectSym(';')
    return { kind: 'interface', name, bases, methods, attrs }
  }

  scoped(): string {
    let s = this.ident('نام').v
    while (this.isSym('::')) {
      this.next()
      s += '::' + this.ident('نام').v
    }
    return s
  }

  method(): Method {
    let oneway = false
    if (this.isId('oneway')) {
      this.next()
      oneway = true
    }
    const ret = this.type()
    const name = this.ident('نام متد').v
    this.expectSym('(')
    const params: Param[] = []
    if (!this.isSym(')')) {
      params.push(this.param())
      while (this.isSym(',')) {
        this.next()
        params.push(this.param())
      }
    }
    this.expectSym(')')
    const raises: RaisesRef[] = []
    if (this.isId('raises')) {
      this.next()
      this.expectSym('(')
      raises.push(this.raiseRef())
      while (this.isSym(',')) {
        this.next()
        raises.push(this.raiseRef())
      }
      this.expectSym(')')
    }
    this.expectSym(';')
    if (oneway) {
      if (!(ret.k === 'prim' && ret.name === 'void')) this.fail(`متد oneway «${name}» باید void باشد`)
      if (params.some((q) => q.dir !== 'in')) this.fail(`متد oneway «${name}» نمی‌تواند پارامتر out داشته باشد`)
      if (raises.length) this.fail(`متد oneway «${name}» نمی‌تواند raises داشته باشد`)
    }
    return { name, ret, params, oneway, raises }
  }

  raiseRef(): RaisesRef {
    const t = this.cur
    const name = this.scoped()
    return { name, line: t.line, col: t.col }
  }

  param(): Param {
    const t = this.cur
    if (!(t.t === 'id' && (t.v === 'in' || t.v === 'out' || t.v === 'inout')))
      return this.fail(`جهت پارامتر (in، out یا inout) لازم است، ولی ${this.show(t)} آمده`)
    this.next()
    const type = this.type()
    const name = this.ident('نام پارامتر').v
    return { dir: t.v as Param['dir'], name, type }
  }

  type(): IdlType {
    const t = this.cur
    if (t.t !== 'id') return this.fail(`به‌جای ${this.show(t)} نوع داده لازم است`)
    if (t.v === 'sequence') {
      this.next()
      this.expectSym('<')
      const of = this.type()
      if (this.isSym(',')) {
        this.next()
        if (this.cur.t !== 'num') this.fail('اندازه‌ی sequence باید عدد باشد')
        this.next()
      }
      this.expectSym('>')
      return { k: 'seq', of }
    }
    if (t.v === 'unsigned') {
      this.next()
      if (this.isId('short') || this.isId('long')) return this.type()
      return this.fail('بعد از unsigned باید short یا long بیاید')
    }
    if (t.v === 'long') {
      this.next()
      if (this.isId('long')) {
        this.next()
        return { k: 'prim', name: 'longlong' }
      }
      return { k: 'prim', name: 'long' }
    }
    if (t.v === 'string') {
      this.next()
      if (this.isSym('<')) {
        this.next()
        if (this.cur.t !== 'num') this.fail('اندازه‌ی string باید عدد باشد')
        this.next()
        this.expectSym('>')
      }
      return { k: 'prim', name: 'string' }
    }
    if (PRIMS.has(t.v)) {
      this.next()
      return { k: 'prim', name: t.v as PrimName }
    }
    if (KEYWORDS.has(t.v)) return this.fail(`«${t.v}» نوع داده نیست`)
    const first = this.next()
    let name = first.v
    while (this.isSym('::')) {
      this.next()
      name += '::' + this.ident('نام').v
    }
    return { k: 'named', name, line: first.line, col: first.col }
  }
}

function check(spec: Spec): IdlError[] {
  const errors: IdlError[] = []
  const sym = symbolsOf(spec)
  const seen = new Set<string>()
  const known = (n: string) => {
    const parts = n.split('::')
    return sym.types.has(n) || sym.types.has(parts[parts.length - 1])
  }
  const chk = (t: IdlType) => {
    if (t.k === 'seq') chk(t.of)
    else if (t.k === 'named' && !known(t.name)) errors.push(new IdlError(`نوع «${t.name}» تعریف نشده است`, t.line, t.col))
  }
  const walk = (defs: Def[]) => {
    for (const d of defs) {
      if (d.kind === 'module') {
        walk(d.defs)
        continue
      }
      if (seen.has(d.name)) errors.push(new IdlError(`نام «${d.name}» تکراری است`, 1, 1))
      seen.add(d.name)
      if (d.kind === 'struct' || d.kind === 'exception') {
        const names = new Set<string>()
        for (const m of d.members) {
          chk(m.type)
          if (names.has(m.name)) errors.push(new IdlError(`عضو «${m.name}» در ${d.name} تکراری است`, 1, 1))
          names.add(m.name)
        }
      } else if (d.kind === 'typedef') chk(d.type)
      else if (d.kind === 'interface') {
        for (const b of d.bases) if (!known(b)) errors.push(new IdlError(`کلاس پایه‌ی «${b}» تعریف نشده است`, 1, 1))
        const ops = new Set<string>()
        for (const m of d.methods) {
          if (ops.has(m.name)) errors.push(new IdlError(`متد «${m.name}» در ${d.name} تکراری است`, 1, 1))
          ops.add(m.name)
          chk(m.ret)
          for (const p of m.params) chk(p.type)
          for (const r of m.raises) {
            const def = sym.types.get(r.name.split('::').pop() as string)
            if (!def) errors.push(new IdlError(`استثنای «${r.name}» تعریف نشده است`, r.line, r.col))
            else if (def.kind !== 'exception') errors.push(new IdlError(`«${r.name}» استثنا (exception) نیست`, r.line, r.col))
          }
        }
        for (const a of d.attrs) chk(a.type)
      }
    }
  }
  walk(spec.defs)
  return errors
}

export interface ParseResult {
  spec: Spec | null
  errors: IdlError[]
}

export function parseIdl(src: string): ParseResult {
  try {
    const toks = tokenize(src)
    const spec = new Parser(toks).spec()
    const errors = check(spec)
    return { spec, errors }
  } catch (e) {
    if (e instanceof IdlError) return { spec: null, errors: [e] }
    throw e
  }
}
