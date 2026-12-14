import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const MAX_LINES = 150
const ROOTS = ['src', 'tests']
const EXT = /\.(ts|tsx|css)$/

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (EXT.test(name)) out.push(p)
  }
  return out
}

describe('structure', () => {
  const files = ROOTS.flatMap((r) => walk(r))

  it('keeps every source file within the line budget', () => {
    const over = files
      .map((f) => [f, readFileSync(f, 'utf8').split('\n').length - 1] as const)
      .filter(([, n]) => n > MAX_LINES)
      .map(([f, n]) => `${f} (${n})`)
    expect(over).toEqual([])
  })

  it('contains no comments in TypeScript sources', () => {
    const bad = files
      .filter((f) => /\.tsx?$/.test(f))
      .filter((f) => /^\s*(\/\/|\/\*)/m.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })
})
