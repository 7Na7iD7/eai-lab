export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v
}

export function ease(u: number): number {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}

export function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u
}
