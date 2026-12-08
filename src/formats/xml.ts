export interface XmlNode {
  name: string
  attrs: Record<string, string>
  children: (XmlNode | string)[]
}

export class XmlError extends Error {
  pos: number
  line: number
  col: number
  constructor(message: string, src: string, pos: number) {
    const before = src.slice(0, pos)
    const line = before.split('\n').length
    const col = pos - before.lastIndexOf('\n')
    super(`${message} (خط ${line}، ستون ${col})`)
    this.name = 'XmlError'
    this.pos = pos
    this.line = line
    this.col = col
  }
}

const ENT: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }

function decodeEntities(s: string, src: string, base: number): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[A-Za-z]+);/g, (m, g: string, off: number) => {
    if (g[0] === '#') {
      const code = g[1] === 'x' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10)
      if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) throw new XmlError(`مرجع نویسه‌ای نامعتبر ${m}`, src, base + off)
      return String.fromCodePoint(code)
    }
    if (g in ENT) return ENT[g]
    throw new XmlError(`موجودیت ناشناخته ${m}`, src, base + off)
  })
}

export function parseXml(src: string): XmlNode {
  let i = 0
  const n = src.length
  const fail = (m: string, at = i): never => {
    throw new XmlError(m, src, at)
  }
  const skipWs = () => {
    while (i < n && /\s/.test(src[i])) i++
  }
  const skipMisc = () => {
    for (;;) {
      skipWs()
      if (src.startsWith('<?', i)) {
        const e = src.indexOf('?>', i)
        if (e < 0) fail('دستور پردازشی <? با ?> بسته نشده است')
        i = e + 2
      } else if (src.startsWith('<!--', i)) {
        const e = src.indexOf('-->', i)
        if (e < 0) fail('توضیح <!-- با --> بسته نشده است')
        i = e + 3
      } else if (src.startsWith('<!DOCTYPE', i)) {
        const e = src.indexOf('>', i)
        if (e < 0) fail('DOCTYPE بسته نشده است')
        i = e + 1
      } else return
    }
  }
  const nameAt = (): string => {
    const m = /^[A-Za-z_][\w.:-]*/.exec(src.slice(i, i + 200))
    if (!m) return fail('نام برچسب نامعتبر است')
    i += m[0].length
    return m[0]
  }
  const element = (): XmlNode => {
    const start = i
    if (src[i] !== '<') fail('انتظار «<» می‌رفت')
    i++
    const name = nameAt()
    const attrs: Record<string, string> = {}
    for (;;) {
      skipWs()
      if (i >= n) fail(`برچسب <${name}> بسته نشده است`, start)
      if (src[i] === '/' || src[i] === '>') break
      const an = nameAt()
      skipWs()
      if (src[i] !== '=') fail(`ویژگی «${an}» مقدار ندارد`)
      i++
      skipWs()
      const q = src[i]
      if (q !== '"' && q !== "'") fail(`مقدار ویژگی «${an}» باید در نقل‌قول باشد`)
      const e = src.indexOf(q, i + 1)
      if (e < 0) fail(`مقدار ویژگی «${an}» بسته نشده است`)
      if (an in attrs) fail(`ویژگی «${an}» تکراری است`)
      attrs[an] = decodeEntities(src.slice(i + 1, e), src, i + 1)
      i = e + 1
    }
    if (src[i] === '/') {
      if (src[i + 1] !== '>') fail('انتظار «/>» می‌رفت')
      i += 2
      return { name, attrs, children: [] }
    }
    i++
    const children: (XmlNode | string)[] = []
    for (;;) {
      if (i >= n) fail(`برچسب <${name}> بسته نشده است`, start)
      if (src.startsWith('</', i)) {
        i += 2
        const cn = nameAt()
        skipWs()
        if (src[i] !== '>') fail('انتظار «>» می‌رفت')
        i++
        if (cn !== name) fail(`برچسب بستن </${cn}> با <${name}> نمی‌خواند`, i)
        return { name, attrs, children }
      }
      if (src.startsWith('<!--', i)) {
        const e = src.indexOf('-->', i)
        if (e < 0) fail('توضیح بسته نشده است')
        i = e + 3
        continue
      }
      if (src.startsWith('<![CDATA[', i)) {
        const e = src.indexOf(']]>', i)
        if (e < 0) fail('CDATA بسته نشده است')
        children.push(src.slice(i + 9, e))
        i = e + 3
        continue
      }
      if (src.startsWith('<?', i)) {
        const e = src.indexOf('?>', i)
        if (e < 0) fail('دستور پردازشی بسته نشده است')
        i = e + 2
        continue
      }
      if (src[i] === '<') {
        children.push(element())
        continue
      }
      let e = src.indexOf('<', i)
      if (e < 0) e = n
      const raw = src.slice(i, e)
      if (raw.trim() !== '') children.push(decodeEntities(raw, src, i))
      i = e
    }
  }
  skipMisc()
  if (i >= n) fail('سند XML خالی است')
  const root = element()
  skipMisc()
  if (i < n) fail('بعد از عنصر ریشه محتوای اضافه وجود دارد')
  return root
}

export function esc(s: string, attr = false): string {
  const r = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return attr ? r.replace(/"/g, '&quot;') : r
}

export function serializeXml(node: XmlNode, indent = 2, level = 0): string {
  const pad = ' '.repeat(indent * level)
  const attrs = Object.entries(node.attrs)
    .map(([k, v]) => ` ${k}="${esc(v, true)}"`)
    .join('')
  if (node.children.length === 0) return `${pad}<${node.name}${attrs}/>`
  if (node.children.every((c) => typeof c === 'string')) return `${pad}<${node.name}${attrs}>${esc((node.children as string[]).join(''))}</${node.name}>`
  const inner = node.children
    .map((c) => (typeof c === 'string' ? `${' '.repeat(indent * (level + 1))}${esc(c)}` : serializeXml(c, indent, level + 1)))
    .join('\n')
  return `${pad}<${node.name}${attrs}>\n${inner}\n${pad}</${node.name}>`
}

export function el(name: string, attrs: Record<string, string> = {}, children: (XmlNode | string)[] = []): XmlNode {
  return { name, attrs, children }
}

export function localName(name: string): string {
  const k = name.indexOf(':')
  return k < 0 ? name : name.slice(k + 1)
}

export function textOf(node: XmlNode): string {
  return node.children.map((c) => (typeof c === 'string' ? c : textOf(c))).join('')
}

export function elements(node: XmlNode): XmlNode[] {
  return node.children.filter((c): c is XmlNode => typeof c !== 'string')
}

export function findAll(node: XmlNode, name: string): XmlNode[] {
  return elements(node).filter((c) => localName(c.name) === name)
}

export function find(node: XmlNode, name: string): XmlNode | undefined {
  return findAll(node, name)[0]
}

export function descendants(node: XmlNode, name: string): XmlNode[] {
  const out: XmlNode[] = []
  const walk = (x: XmlNode) => {
    for (const c of elements(x)) {
      if (localName(c.name) === name) out.push(c)
      walk(c)
    }
  }
  walk(node)
  return out
}
