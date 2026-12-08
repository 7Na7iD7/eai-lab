import { describe, expect, it } from 'vitest'
import { parseXml, serializeXml, el, XmlError, findAll } from '../src/formats/xml'
import {
  FORMATS,
  serialize,
  parseAny,
  detectFormat,
  recordLength,
  expandCopybook,
  toFixed,
  fromFixed,
  toCsv,
  fromCsv,
  normalize,
} from '../src/formats/convert'
import { ORDER_SAMPLES, ORDER_WSDL } from '../src/formats/samples'
import { parseWsdl } from '../src/formats/wsdl'

describe('xml', () => {
  it('parses attributes, nesting, entities, cdata and self-closing', () => {
    const n = parseXml('<?xml version="1.0"?><a x="1" y=\'2\'><b>hi &amp; &lt;bye&gt;</b><c/><d><![CDATA[<raw>]]></d></a>')
    expect(n.name).toBe('a')
    expect(n.attrs).toEqual({ x: '1', y: '2' })
    const b = findAll(n, 'b')[0]
    expect(JSON.stringify(b)).toContain('hi & <bye>')
    expect(JSON.stringify(findAll(n, 'd')[0])).toContain('<raw>')
  })

  it('round-trips through serializer', () => {
    const tree = el('root', { id: 'a&b' }, [el('k', {}, ['x < y']), el('e')])
    const back = parseXml(serializeXml(tree))
    expect(serializeXml(back)).toBe(serializeXml(tree))
  })

  it('throws Persian errors on malformed input', () => {
    expect(() => parseXml('<a><b></a>')).toThrow(XmlError)
    expect(() => parseXml('<a>')).toThrow(XmlError)
    expect(() => parseXml('')).toThrow(XmlError)
  })
})

describe('conversions', () => {
  it('round-trips every sample through every format', () => {
    for (const s of ORDER_SAMPLES) {
      const p = normalize(s.payload)
      for (const f of FORMATS) {
        const text = serialize(f, p)
        const r = parseAny(f, text)
        expect(r.ok, `${s.id}/${f}`).toBe(true)
        if (r.ok) expect(normalize(r.payload), `${s.id}/${f}`).toEqual(p)
      }
    }
  })

  it('fixed-width records have a constant length', () => {
    const len = recordLength()
    expect(expandCopybook().reduce((a, f) => a + f.len, 0)).toBe(len)
    for (const s of ORDER_SAMPLES) expect(toFixed(normalize(s.payload)).length).toBe(len)
  })

  it('fixed-width uses implied decimals and zero padding', () => {
    const p = normalize({ ...ORDER_SAMPLES[0].payload, amount: 12.5 })
    const t = toFixed(p)
    expect(t).toContain('000000001250')
    const r = fromFixed(t)
    expect(r.ok && r.payload.amount).toBe(12.5)
  })

  it('csv quotes commas and quotes', () => {
    const p = normalize({ ...ORDER_SAMPLES[0].payload, customer: 'Ali, "Jr" Rezaei' })
    const r = fromCsv(toCsv(p))
    expect(r.ok && r.payload.customer).toBe('Ali, "Jr" Rezaei')
  })

  it('reports errors instead of throwing', () => {
    expect(parseAny('json', '{bad').ok).toBe(false)
    expect(parseAny('xml', '<a>').ok).toBe(false)
    expect(parseAny('fixed', 'short').ok).toBe(false)
  })

  it('detects formats', () => {
    const p = normalize(ORDER_SAMPLES[0].payload)
    for (const f of FORMATS) expect(detectFormat(serialize(f, p))).toBe(f)
  })
})

describe('wsdl', () => {
  it('parses the bundled order wsdl', () => {
    const w = parseWsdl(ORDER_WSDL)
    expect(w.ok).toBe(true)
    if (w.ok) {
      expect(w.doc.operations.length).toBeGreaterThan(0)
      expect(w.doc.services[0].ports[0].address).toMatch(/^http/)
    }
  })

  it('rejects non wsdl documents', () => {
    expect(parseWsdl('<a/>').ok).toBe(false)
    expect(parseWsdl('not xml').ok).toBe(false)
  })
})
