export function css(c: number) {
  return `#${c.toString(16).padStart(6, '0')}`
}

export function ease(t: number) {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)
}
