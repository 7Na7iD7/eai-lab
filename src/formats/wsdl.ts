import { elements, find, findAll, localName, parseXml } from './xml'

export interface WsdlOperation {
  name: string
  portType: string
  input: string
  output: string
  soapAction: string
  oneway: boolean
}

export interface WsdlPort {
  name: string
  binding: string
  address: string
}

export interface WsdlService {
  name: string
  ports: WsdlPort[]
}

export interface WsdlDoc {
  name: string
  targetNamespace: string
  services: WsdlService[]
  operations: WsdlOperation[]
  types: string[]
}

export type WsdlParsed = { ok: true; doc: WsdlDoc } | { ok: false; error: string }

const strip = (s: string | undefined) => (s ? localName(s) : '')

export function parseWsdl(text: string): WsdlParsed {
  try {
    const root = parseXml(text)
    if (localName(root.name) !== 'definitions') return { ok: false, error: 'عنصر ریشه‌ی WSDL باید <definitions> باشد' }
    const actions = new Map<string, string>()
    for (const b of findAll(root, 'binding')) {
      for (const op of findAll(b, 'operation')) {
        const so = find(op, 'operation')
        actions.set(op.attrs.name, so?.attrs.soapAction ?? '')
      }
    }
    const operations: WsdlOperation[] = []
    for (const pt of findAll(root, 'portType')) {
      for (const op of findAll(pt, 'operation')) {
        const i = find(op, 'input')
        const o = find(op, 'output')
        operations.push({
          name: op.attrs.name,
          portType: pt.attrs.name,
          input: strip(i?.attrs.message),
          output: strip(o?.attrs.message),
          soapAction: actions.get(op.attrs.name) ?? '',
          oneway: !o,
        })
      }
    }
    if (!operations.length) return { ok: false, error: 'هیچ operation ای در portType پیدا نشد' }
    const services: WsdlService[] = findAll(root, 'service').map((s) => ({
      name: s.attrs.name,
      ports: findAll(s, 'port').map((p) => ({
        name: p.attrs.name,
        binding: strip(p.attrs.binding),
        address: find(p, 'address')?.attrs.location ?? '',
      })),
    }))
    const types: string[] = []
    const typesEl = find(root, 'types')
    if (typesEl) {
      for (const sch of elements(typesEl)) {
        for (const t of elements(sch)) {
          if (['complexType', 'simpleType', 'element'].includes(localName(t.name)) && t.attrs.name) types.push(t.attrs.name)
        }
      }
    }
    return { ok: true, doc: { name: root.attrs.name ?? '', targetNamespace: root.attrs.targetNamespace ?? '', services, operations, types } }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}
