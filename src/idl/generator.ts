import {
  allOps,
  isVoid,
  lookup,
  replyFields,
  requestFields,
  resolve,
  symbolsOf,
  type Def,
  type ExceptionDef,
  type IdlType,
  type IfaceInfo,
  type Method,
  type Spec,
  type Symbols,
  type TypeDef,
} from './ast'
import { el, serializeXml, type XmlNode } from '../formats/xml'

export function tsType(t: IdlType): string {
  if (t.k === 'prim') {
    switch (t.name) {
      case 'longlong':
        return 'bigint'
      case 'boolean':
        return 'boolean'
      case 'string':
      case 'char':
        return 'string'
      case 'void':
        return 'void'
      default:
        return 'number'
    }
  }
  if (t.k === 'seq') {
    const inner = tsType(t.of)
    return inner.includes(' ') ? `(${inner})[]` : `${inner}[]`
  }
  return t.name.split('::').pop() as string
}

function collectTypes(spec: Spec): TypeDef[] {
  const out: TypeDef[] = []
  const walk = (defs: Def[]) => {
    for (const d of defs) {
      if (d.kind === 'module') walk(d.defs)
      else if (d.kind !== 'interface') out.push(d)
    }
  }
  walk(spec.defs)
  return out
}

function typesBlock(spec: Spec): string[] {
  const lines: string[] = []
  for (const d of collectTypes(spec)) {
    if (d.kind === 'struct') {
      lines.push(`export interface ${d.name} {`)
      for (const m of d.members) lines.push(`  ${m.name}: ${tsType(m.type)}`)
      lines.push('}', '')
    } else if (d.kind === 'exception') {
      lines.push(`export interface ${d.name}Data {`)
      for (const m of d.members) lines.push(`  ${m.name}: ${tsType(m.type)}`)
      lines.push('}', '')
      lines.push(`export class ${d.name} extends Error {`)
      lines.push(`  constructor(public readonly data: ${d.name}Data) {`)
      lines.push(`    super('${d.name}')`)
      lines.push('  }')
      lines.push('}', '')
    } else if (d.kind === 'enum') {
      lines.push(`export type ${d.name} = ${d.values.map((v) => `'${v}'`).join(' | ')}`, '')
    } else if (d.kind === 'typedef') {
      lines.push(`export type ${d.name} = ${tsType(d.type)}`, '')
    }
  }
  return lines
}

function outParams(m: Method) {
  return m.params.filter((p) => p.dir !== 'in')
}

function resultType(m: Method): string {
  const outs = outParams(m)
  if (!outs.length) return isVoid(m.ret) ? 'void' : tsType(m.ret)
  const parts: string[] = []
  if (!isVoid(m.ret)) parts.push(`result: ${tsType(m.ret)}`)
  for (const o of outs) parts.push(`${o.name}: ${tsType(o.type)}`)
  return `{ ${parts.join('; ')} }`
}

function argsObject(m: Method): string {
  const ins = m.params.filter((p) => p.dir !== 'out')
  return ins.length ? `{ ${ins.map((p) => p.name).join(', ')} }` : '{}'
}

function sigParams(m: Method): string {
  return m.params
    .filter((p) => p.dir !== 'out')
    .map((p) => `${p.name}: ${tsType(p.type)}`)
    .join(', ')
}

function jsName(n: string): string {
  return n.replace(/^_get_/, 'get_').replace(/^_set_/, 'set_')
}

export function genClientStub(spec: Spec, info: IfaceInfo): string {
  const sym = symbolsOf(spec)
  const ops = allOps(info.def, sym)
  const L: string[] = []
  L.push(...typesBlock(spec))
  L.push('export interface Orb {')
  L.push('  invoke(ref: string, op: string, args: Record<string, unknown>): Promise<Record<string, unknown>>')
  L.push('  send(ref: string, op: string, args: Record<string, unknown>): void')
  L.push('}', '')
  L.push(`export class ${info.def.name}Stub {`)
  L.push('  constructor(private readonly orb: Orb, private readonly ref: string) {}')
  for (const m of ops) {
    L.push('')
    const outs = outParams(m)
    if (m.oneway) {
      L.push(`  ${jsName(m.name)}(${sigParams(m)}): void {`)
      L.push(`    this.orb.send(this.ref, '${m.name}', ${argsObject(m)})`)
      L.push('  }')
      continue
    }
    L.push(`  async ${jsName(m.name)}(${sigParams(m)}): Promise<${resultType(m)}> {`)
    L.push(`    const reply = await this.orb.invoke(this.ref, '${m.name}', ${argsObject(m)})`)
    if (!outs.length) {
      if (!isVoid(m.ret)) L.push(`    return reply['return'] as ${tsType(m.ret)}`)
    } else {
      const parts: string[] = []
      if (!isVoid(m.ret)) parts.push(`result: reply['return'] as ${tsType(m.ret)}`)
      for (const o of outs) parts.push(`${o.name}: reply['${o.name}'] as ${tsType(o.type)}`)
      L.push(`    return { ${parts.join(', ')} }`)
    }
    L.push('  }')
  }
  L.push('}', '')
  return L.join('\n')
}

export function genServerSkeleton(spec: Spec, info: IfaceInfo): string {
  const sym = symbolsOf(spec)
  const ops = allOps(info.def, sym)
  const L: string[] = []
  L.push(...typesBlock(spec))
  L.push(`export abstract class ${info.def.name}Skeleton {`)
  for (const m of ops) {
    const rt = m.oneway ? 'void' : `Promise<${resultType(m)}>`
    L.push(`  abstract ${jsName(m.name)}(${sigParams(m)}): ${rt}`)
  }
  L.push('')
  L.push('  async dispatch(op: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {')
  L.push('    switch (op) {')
  for (const m of ops) {
    const ins = m.params.filter((p) => p.dir !== 'out')
    const call = `this.${jsName(m.name)}(${ins.map((p) => `args['${p.name}'] as ${tsType(p.type)}`).join(', ')})`
    L.push(`      case '${m.name}': {`)
    if (m.oneway) {
      L.push(`        ${call}`)
      L.push('        return {}')
    } else {
      const outs = outParams(m)
      L.push(`        const result = await ${call}`)
      if (!outs.length) L.push(isVoid(m.ret) ? '        return {}' : "        return { return: result }")
      else {
        const parts: string[] = []
        if (!isVoid(m.ret)) parts.push('return: result.result')
        for (const o of outs) parts.push(`${o.name}: result.${o.name}`)
        L.push(`        return { ${parts.join(', ')} }`)
      }
    }
    L.push('      }')
  }
  L.push('      default:')
  L.push("        throw new Error('operation not found: ' + op)")
  L.push('    }')
  L.push('  }')
  L.push('}', '')
  return L.join('\n')
}

function xsdPrim(name: string): string {
  switch (name) {
    case 'short':
      return 'xsd:short'
    case 'long':
      return 'xsd:int'
    case 'longlong':
      return 'xsd:long'
    case 'float':
      return 'xsd:float'
    case 'double':
      return 'xsd:double'
    case 'boolean':
      return 'xsd:boolean'
    case 'octet':
      return 'xsd:unsignedByte'
    default:
      return 'xsd:string'
  }
}

function xsdElementFor(name: string, t0: IdlType, sym: Symbols): XmlNode {
  const t = resolve(t0, sym)
  if (t.k === 'seq') {
    const inner = resolve(t.of, sym)
    const attrs: Record<string, string> = { name, minOccurs: '0', maxOccurs: 'unbounded' }
    attrs.type = inner.k === 'prim' ? xsdPrim(inner.name) : inner.k === 'named' ? `tns:${inner.name.split('::').pop()}` : 'xsd:anyType'
    return el('xsd:element', attrs)
  }
  if (t.k === 'prim') return el('xsd:element', { name, type: xsdPrim(t.name) })
  return el('xsd:element', { name, type: `tns:${t.name.split('::').pop()}` })
}

function modulePath(info: IfaceInfo): string {
  return info.module.join('/') || 'default'
}

export function genWsdl(spec: Spec, info: IfaceInfo): string {
  const sym = symbolsOf(spec)
  const ops = allOps(info.def, sym)
  const ns = `urn:idl:${modulePath(info)}`
  const name = info.def.name
  const schemaKids: XmlNode[] = []
  for (const d of collectTypes(spec)) {
    if (d.kind === 'struct' || d.kind === 'exception') {
      schemaKids.push(
        el('xsd:complexType', { name: d.name }, [el('xsd:sequence', {}, d.members.map((m) => xsdElementFor(m.name, m.type, sym)))]),
      )
    } else if (d.kind === 'enum') {
      schemaKids.push(
        el('xsd:simpleType', { name: d.name }, [
          el('xsd:restriction', { base: 'xsd:string' }, d.values.map((v) => el('xsd:enumeration', { value: v }))),
        ]),
      )
    }
  }
  const exceptions = new Map<string, ExceptionDef>()
  for (const m of ops) {
    for (const r of m.raises) {
      const d = lookup(sym, r.name)
      if (d && d.kind === 'exception') exceptions.set(d.name, d)
    }
  }
  for (const m of ops) {
    schemaKids.push(
      el('xsd:element', { name: m.name }, [
        el('xsd:complexType', {}, [el('xsd:sequence', {}, requestFields(m).map((f) => xsdElementFor(f.name, f.type, sym)))]),
      ]),
    )
    if (!m.oneway) {
      schemaKids.push(
        el('xsd:element', { name: `${m.name}Response` }, [
          el('xsd:complexType', {}, [el('xsd:sequence', {}, replyFields(m).map((f) => xsdElementFor(f.name, f.type, sym)))]),
        ]),
      )
    }
  }
  for (const e of exceptions.values()) schemaKids.push(el('xsd:element', { name: `${e.name}Fault`, type: `tns:${e.name}` }))
  const messages: XmlNode[] = []
  for (const m of ops) {
    messages.push(el('wsdl:message', { name: `${m.name}Request` }, [el('wsdl:part', { name: 'parameters', element: `tns:${m.name}` })]))
    if (!m.oneway)
      messages.push(el('wsdl:message', { name: `${m.name}Response` }, [el('wsdl:part', { name: 'parameters', element: `tns:${m.name}Response` })]))
  }
  for (const e of exceptions.values()) messages.push(el('wsdl:message', { name: `${e.name}Fault` }, [el('wsdl:part', { name: 'fault', element: `tns:${e.name}Fault` })]))
  const portType = el(
    'wsdl:portType',
    { name: `${name}PortType` },
    ops.map((m) => {
      const kids: XmlNode[] = [el('wsdl:input', { message: `tns:${m.name}Request` })]
      if (!m.oneway) kids.push(el('wsdl:output', { message: `tns:${m.name}Response` }))
      for (const r of m.raises) {
        const d = lookup(sym, r.name)
        if (d) kids.push(el('wsdl:fault', { name: d.name, message: `tns:${d.name}Fault` }))
      }
      return el('wsdl:operation', { name: m.name }, kids)
    }),
  )
  const binding = el('wsdl:binding', { name: `${name}Binding`, type: `tns:${name}PortType` }, [
    el('soap:binding', { style: 'document', transport: 'http://schemas.xmlsoap.org/soap/http' }),
    ...ops.map((m) => {
      const kids: XmlNode[] = [
        el('soap:operation', { soapAction: `${ns}#${m.name}` }),
        el('wsdl:input', {}, [el('soap:body', { use: 'literal' })]),
      ]
      if (!m.oneway) kids.push(el('wsdl:output', {}, [el('soap:body', { use: 'literal' })]))
      for (const r of m.raises) {
        const d = lookup(sym, r.name)
        if (d) kids.push(el('wsdl:fault', { name: d.name }, [el('soap:fault', { name: d.name, use: 'literal' })]))
      }
      return el('wsdl:operation', { name: m.name }, kids)
    }),
  ])
  const service = el('wsdl:service', { name: `${name}Service` }, [
    el('wsdl:port', { name: `${name}Port`, binding: `tns:${name}Binding` }, [
      el('soap:address', { location: `http://localhost:8080/${[...info.module, name].join('/')}` }),
    ]),
  ])
  const root = el(
    'wsdl:definitions',
    {
      name,
      targetNamespace: ns,
      'xmlns:wsdl': 'http://schemas.xmlsoap.org/wsdl/',
      'xmlns:soap': 'http://schemas.xmlsoap.org/wsdl/soap/',
      'xmlns:xsd': 'http://www.w3.org/2001/XMLSchema',
      'xmlns:tns': ns,
    },
    [
      el('wsdl:types', {}, [
        el('xsd:schema', { targetNamespace: ns, elementFormDefault: 'qualified' }, schemaKids),
      ]),
      ...messages,
      portType,
      binding,
      service,
    ],
  )
  return `<?xml version="1.0" encoding="UTF-8"?>\n${serializeXml(root)}\n`
}

function schemaFor(t0: IdlType, sym: Symbols): Record<string, unknown> {
  const t = resolve(t0, sym)
  if (t.k === 'prim') {
    switch (t.name) {
      case 'short':
      case 'long':
        return { type: 'integer', format: 'int32' }
      case 'longlong':
        return { type: 'integer', format: 'int64' }
      case 'float':
        return { type: 'number', format: 'float' }
      case 'double':
        return { type: 'number', format: 'double' }
      case 'boolean':
        return { type: 'boolean' }
      case 'octet':
        return { type: 'integer', minimum: 0, maximum: 255 }
      default:
        return { type: 'string' }
    }
  }
  if (t.k === 'seq') return { type: 'array', items: schemaFor(t.of, sym) }
  return { $ref: `#/components/schemas/${t.name.split('::').pop()}` }
}

const GET_RE = /^(_get_|get|list|find|is|has|check|query|read|describe|balance)/

export function restVerb(m: Method): 'get' | 'post' {
  return GET_RE.test(m.name) && !m.oneway && m.params.every((p) => p.dir === 'in') ? 'get' : 'post'
}

export function restPath(info: IfaceInfo, m: Method): string {
  return `/${info.def.name}/${m.name.replace(/^_get_/, '').replace(/^_set_/, '')}`
}

export function genRest(spec: Spec, info: IfaceInfo): string {
  const sym = symbolsOf(spec)
  const ops = allOps(info.def, sym)
  const paths: Record<string, Record<string, unknown>> = {}
  for (const m of ops) {
    const path = restPath(info, m)
    const verb = restVerb(m)
    const reply = replyFields(m)
    const okSchema: Record<string, unknown> =
      reply.length === 0
        ? {}
        : reply.length === 1 && reply[0].name === 'return'
          ? schemaFor(reply[0].type, sym)
          : { type: 'object', properties: Object.fromEntries(reply.map((f) => [f.name, schemaFor(f.type, sym)])) }
    const responses: Record<string, unknown> = {
      [m.oneway ? '202' : '200']: reply.length
        ? { description: 'OK', content: { 'application/json': { schema: okSchema } } }
        : { description: m.oneway ? 'Accepted' : 'OK' },
    }
    for (const r of m.raises) {
      const d = lookup(sym, r.name)
      if (d) responses['409'] = { description: d.name, content: { 'application/json': { schema: { $ref: `#/components/schemas/${d.name}` } } } }
    }
    const op: Record<string, unknown> = { operationId: m.name, responses }
    const ins = requestFields(m)
    if (verb === 'get') {
      op.parameters = ins.map((f) => ({ name: f.name, in: 'query', required: true, schema: schemaFor(f.type, sym) }))
    } else if (ins.length) {
      op.requestBody = {
        required: true,
        content: {
          'application/json': {
            schema: { type: 'object', properties: Object.fromEntries(ins.map((f) => [f.name, schemaFor(f.type, sym)])) },
          },
        },
      }
    }
    paths[path] = { ...(paths[path] ?? {}), [verb]: op }
  }
  const schemas: Record<string, unknown> = {}
  for (const d of collectTypes(spec)) {
    if (d.kind === 'struct' || d.kind === 'exception')
      schemas[d.name] = { type: 'object', properties: Object.fromEntries(d.members.map((x) => [x.name, schemaFor(x.type, sym)])) }
    else if (d.kind === 'enum') schemas[d.name] = { type: 'string', enum: d.values }
  }
  return JSON.stringify(
    { openapi: '3.0.3', info: { title: info.def.name, version: '1.0.0' }, paths, components: { schemas } },
    null,
    2,
  )
}

export function findMethod(info: IfaceInfo, spec: Spec, name: string): Method | undefined {
  return allOps(info.def, symbolsOf(spec)).find((m) => m.name === name)
}
