export type PrimName =
  | 'short'
  | 'long'
  | 'longlong'
  | 'float'
  | 'double'
  | 'boolean'
  | 'char'
  | 'string'
  | 'octet'
  | 'void'

export type IdlType =
  | { k: 'prim'; name: PrimName }
  | { k: 'seq'; of: IdlType }
  | { k: 'named'; name: string; line: number; col: number }

export interface Member {
  name: string
  type: IdlType
}

export interface StructDef {
  kind: 'struct'
  name: string
  members: Member[]
}

export interface ExceptionDef {
  kind: 'exception'
  name: string
  members: Member[]
}

export interface EnumDef {
  kind: 'enum'
  name: string
  values: string[]
}

export interface TypedefDef {
  kind: 'typedef'
  name: string
  type: IdlType
}

export interface Param {
  dir: 'in' | 'out' | 'inout'
  name: string
  type: IdlType
}

export interface RaisesRef {
  name: string
  line: number
  col: number
}

export interface Method {
  name: string
  ret: IdlType
  params: Param[]
  oneway: boolean
  raises: RaisesRef[]
}

export interface Attr {
  name: string
  type: IdlType
  readonly: boolean
}

export interface InterfaceDef {
  kind: 'interface'
  name: string
  bases: string[]
  methods: Method[]
  attrs: Attr[]
}

export interface ModuleDef {
  kind: 'module'
  name: string
  defs: Def[]
}

export type Def = StructDef | ExceptionDef | EnumDef | TypedefDef | InterfaceDef | ModuleDef

export interface Spec {
  defs: Def[]
}

export type TypeDef = StructDef | ExceptionDef | EnumDef | TypedefDef | InterfaceDef

export interface IfaceInfo {
  qname: string
  module: string[]
  def: InterfaceDef
}

export interface Symbols {
  types: Map<string, TypeDef>
  ifaces: IfaceInfo[]
}

export interface Field {
  name: string
  type: IdlType
}

export function symbolsOf(spec: Spec): Symbols {
  const types = new Map<string, TypeDef>()
  const ifaces: IfaceInfo[] = []
  const walk = (defs: Def[], path: string[]) => {
    for (const d of defs) {
      if (d.kind === 'module') {
        walk(d.defs, [...path, d.name])
        continue
      }
      types.set(d.name, d)
      types.set([...path, d.name].join('::'), d)
      if (d.kind === 'interface') ifaces.push({ qname: [...path, d.name].join('::'), module: path, def: d })
    }
  }
  walk(spec.defs, [])
  return { types, ifaces }
}

export function lookup(sym: Symbols, name: string): TypeDef | undefined {
  const parts = name.split('::')
  return sym.types.get(name) ?? sym.types.get(parts[parts.length - 1])
}

export function resolve(t: IdlType, sym: Symbols): IdlType {
  let cur = t
  for (let i = 0; i < 32; i++) {
    if (cur.k !== 'named') return cur
    const d = lookup(sym, cur.name)
    if (d && d.kind === 'typedef') cur = d.type
    else return cur
  }
  return cur
}

export function typeName(t: IdlType): string {
  if (t.k === 'prim') return t.name === 'longlong' ? 'long long' : t.name
  if (t.k === 'seq') return `sequence<${typeName(t.of)}>`
  return t.name
}

export function allOps(iface: InterfaceDef, sym: Symbols, seen = new Set<string>()): Method[] {
  if (seen.has(iface.name)) return []
  seen.add(iface.name)
  const out: Method[] = []
  for (const b of iface.bases) {
    const d = lookup(sym, b)
    if (d && d.kind === 'interface') out.push(...allOps(d, sym, seen))
  }
  for (const a of iface.attrs) {
    out.push({ name: `_get_${a.name}`, ret: a.type, params: [], oneway: false, raises: [] })
    if (!a.readonly) {
      out.push({
        name: `_set_${a.name}`,
        ret: { k: 'prim', name: 'void' },
        params: [{ dir: 'in', name: 'value', type: a.type }],
        oneway: false,
        raises: [],
      })
    }
  }
  out.push(...iface.methods)
  return out
}

export function isVoid(t: IdlType): boolean {
  return t.k === 'prim' && t.name === 'void'
}

export function requestFields(m: Method): Field[] {
  return m.params.filter((p) => p.dir !== 'out').map((p) => ({ name: p.name, type: p.type }))
}

export function replyFields(m: Method): Field[] {
  const f: Field[] = []
  if (!isVoid(m.ret)) f.push({ name: 'return', type: m.ret })
  for (const p of m.params) if (p.dir !== 'in') f.push({ name: p.name, type: p.type })
  return f
}
