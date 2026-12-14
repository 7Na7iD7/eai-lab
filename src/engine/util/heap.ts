export class Heap<T> {
  private a: { t: number; s: number; v: T }[] = []
  private n = 0
  get size() {
    return this.a.length
  }
  push(t: number, v: T) {
    const e = { t, s: this.n++, v }
    const a = this.a
    a.push(e)
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p].t < e.t || (a[p].t === e.t && a[p].s < e.s)) break
      a[i] = a[p]
      i = p
    }
    a[i] = e
  }
  pop(): { t: number; v: T } | undefined {
    const a = this.a
    if (!a.length) return undefined
    const top = a[0]
    const last = a.pop()!
    if (a.length) {
      let i = 0
      const n = a.length
      for (;;) {
        let c = 2 * i + 1
        if (c >= n) break
        if (c + 1 < n && (a[c + 1].t < a[c].t || (a[c + 1].t === a[c].t && a[c + 1].s < a[c].s))) c++
        if (last.t < a[c].t || (last.t === a[c].t && last.s < a[c].s)) break
        a[i] = a[c]
        i = c
      }
      a[i] = last
    }
    return top
  }
}
