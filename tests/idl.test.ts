import { describe, expect, it } from 'vitest'
import { tokenize } from '../src/idl/lexer'
import { parseIdl } from '../src/idl/parser'
import { symbolsOf, requestFields, replyFields, allOps } from '../src/idl/ast'
import { encode, decode, sampleValue } from '../src/idl/cdr'
import { genClientStub, genServerSkeleton, genWsdl, genRest, findMethod } from '../src/idl/generator'
import { simulateSemantics, buildCallTrace, type SemFailure } from '../src/idl/rpc'
import { IDL_SAMPLES } from '../src/idl/samples'
import { parseWsdl } from '../src/formats/wsdl'

function load(src: string) {
  const r = parseIdl(src)
  expect(r.errors).toEqual([])
  const spec = r.spec!
  return { spec, sym: symbolsOf(spec) }
}

describe('lexer and parser', () => {
  it('tokenizes with positions', () => {
    const t = tokenize('module A {\n  long x;\n};')
    expect(t[0]).toMatchObject({ v: 'module', line: 1, col: 1 })
    expect(t.find((x) => x.v === 'long')).toMatchObject({ line: 2, col: 3 })
  })

  it('parses every sample without errors', () => {
    for (const s of IDL_SAMPLES) {
      const r = parseIdl(s.src)
      expect(r.errors, s.id).toEqual([])
      expect(symbolsOf(r.spec!).ifaces.length, s.id).toBeGreaterThan(0)
    }
  })

  it('reports syntax errors with line and column', () => {
    const r = parseIdl('interface A {\n  long f(in long x)\n};')
    expect(r.spec).toBeNull()
    expect(r.errors[0].line).toBeGreaterThanOrEqual(2)
    expect(r.errors[0].message.length).toBeGreaterThan(3)
  })

  it('reports unknown types', () => {
    const r = parseIdl('interface A { Missing f(); };')
    expect(r.errors.length).toBeGreaterThan(0)
  })

  it('handles oneway, raises, attributes and inheritance', () => {
    const { spec, sym } = load(`
      exception Boom { string why; };
      interface Base { readonly attribute long n; };
      interface D : Base { oneway void ping(in long x); long f(in string s) raises (Boom); };
    `)
    const d = sym.ifaces.find((i) => i.def.name === 'D')!
    const ops = allOps(d.def, sym).map((m) => m.name)
    expect(ops).toContain('_get_n')
    expect(ops).toContain('ping')
    expect(findMethod(d, spec, 'ping')!.oneway).toBe(true)
    expect(findMethod(d, spec, 'f')!.raises[0].name).toBe('Boom')
  })
})

describe('CDR marshalling', () => {
  it('pads long after a boolean to offset 4', () => {
    const { spec, sym } = load('interface A { void f(in boolean b, in long x); };')
    const m = findMethod(sym.ifaces[0], spec, 'f')!
    const e = encode(requestFields(m), { b: true, x: 258 }, sym)
    expect([...e.bytes]).toEqual([1, 0, 0, 0, 0, 0, 1, 2])
    expect(e.segs.some((s) => s.pad && s.len === 3)).toBe(true)
  })

  it('encodes strings as length including NUL', () => {
    const { spec, sym } = load('interface A { void f(in string s); };')
    const m = findMethod(sym.ifaces[0], spec, 'f')!
    const e = encode(requestFields(m), { s: 'ab' }, sym)
    expect([...e.bytes]).toEqual([0, 0, 0, 3, 0x61, 0x62, 0])
  })

  it('aligns doubles to 8 bytes', () => {
    const { spec, sym } = load('interface A { void f(in octet o, in double d); };')
    const m = findMethod(sym.ifaces[0], spec, 'f')!
    const e = encode(requestFields(m), { o: 1, d: 1.5 }, sym)
    expect(e.bytes.length).toBe(16)
    expect(e.bytes[0]).toBe(1)
    expect(e.bytes[8]).toBe(0x3f)
    expect(e.bytes[9]).toBe(0xf8)
  })

  it('encodes sequences as count then items', () => {
    const { spec, sym } = load('interface A { void f(in sequence<short> s); };')
    const m = findMethod(sym.ifaces[0], spec, 'f')!
    const e = encode(requestFields(m), { s: [1, 2, 3] }, sym)
    expect([...e.bytes]).toEqual([0, 0, 0, 3, 0, 1, 0, 2, 0, 3])
  })

  it('round-trips every method of every sample', () => {
    for (const s of IDL_SAMPLES) {
      const { spec, sym } = load(s.src)
      for (const info of sym.ifaces) {
        for (const m of allOps(info.def, sym)) {
          for (const fields of [requestFields(m), replyFields(m)]) {
            const values: Record<string, unknown> = {}
            for (const f of fields) values[f.name] = sampleValue(f.type, sym, f.name)
            const e = encode(fields, values, sym)
            const back = decode(e.bytes, fields, sym)
            expect(JSON.parse(JSON.stringify(back, (_, v) => (typeof v === 'bigint' ? v.toString() : v))), `${s.id}.${m.name}`).toEqual(
              JSON.parse(JSON.stringify(values, (_, v) => (typeof v === 'bigint' ? v.toString() : v))),
            )
          }
        }
      }
      expect(spec.defs.length).toBeGreaterThan(0)
    }
  })

  it('segments cover the buffer without gaps', () => {
    const { sym } = load(IDL_SAMPLES[1].src)
    const info = sym.ifaces[0]
    const m = info.def.methods[0]
    const fields = requestFields(m)
    const values: Record<string, unknown> = {}
    for (const f of fields) values[f.name] = sampleValue(f.type, sym, f.name)
    const e = encode(fields, values, sym)
    let pos = 0
    for (const s of e.segs) {
      expect(s.offset).toBe(pos)
      pos += s.len
    }
    expect(pos).toBe(e.bytes.length)
  })
})

describe('generators', () => {
  it('emit stub, skeleton, wsdl and rest for samples', () => {
    for (const s of IDL_SAMPLES) {
      const { spec, sym } = load(s.src)
      for (const info of sym.ifaces) {
        expect(genClientStub(spec, info)).toContain(info.def.name)
        expect(genServerSkeleton(spec, info)).toContain(info.def.name)
        expect(() => JSON.parse(genRest(spec, info))).not.toThrow()
        const w = parseWsdl(genWsdl(spec, info))
        expect(w.ok, s.id).toBe(true)
        if (w.ok) {
          const names = w.doc.operations.map((o) => o.name)
          for (const m of allOps(info.def, sym)) expect(names).toContain(m.name)
        }
      }
    }
  })
})

describe('RPC semantics', () => {
  const failures: SemFailure[] = ['none', 'lose-request', 'lose-reply', 'server-crash-before-exec', 'server-crash-after-exec', 'slow-reply']

  it('at-least-once executes twice when the reply is lost', () => {
    const r = simulateSemantics({ mode: 'at-least-once', failure: 'lose-reply', retries: 3 })
    expect(r.executions).toBeGreaterThanOrEqual(2)
    expect(r.outcome).toBe('success')
  })

  it('at-most-once never executes more than once', () => {
    for (const f of failures) {
      const r = simulateSemantics({ mode: 'at-most-once', failure: f, retries: 3 })
      expect(r.executions, f).toBeLessThanOrEqual(1)
    }
    expect(simulateSemantics({ mode: 'at-most-once', failure: 'lose-reply', retries: 3 }).executions).toBe(1)
  })

  it('exactly-once executes once and succeeds under transient failures', () => {
    for (const f of failures) {
      const r = simulateSemantics({ mode: 'exactly-once', failure: f, retries: 4 })
      expect(r.executions, f).toBe(1)
      expect(r.outcome, f).toBe('success')
    }
  })

  it('maybe semantics can end unknown or never execute', () => {
    const r = simulateSemantics({ mode: 'maybe', failure: 'lose-request', retries: 0 })
    expect(r.executions).toBe(0)
    expect(r.outcome).not.toBe('success')
  })

  it('is deterministic for a seed', () => {
    const a = simulateSemantics({ mode: 'exactly-once', failure: 'lose-reply', retries: 3, seed: 5 })
    const b = simulateSemantics({ mode: 'exactly-once', failure: 'lose-reply', retries: 3, seed: 5 })
    expect(a).toEqual(b)
  })

  it('call trace is monotonic and async blocks less than sync', () => {
    const t = buildCallTrace({ iface: 'Stock', method: 'getStock', requestBytes: 24, replyBytes: 16 })
    for (let i = 1; i < t.steps.length; i++) expect(t.steps[i].t0).toBeCloseTo(t.steps[i - 1].t1, 9)
    expect(t.asyncBlocked).toBeLessThan(t.blocked)
  })
})
