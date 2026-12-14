export function esbStage(phase: number): number {
  if (phase < 0.14) return 0
  if (phase < 0.3) return 1
  if (phase < 0.46) return 2
  if (phase < 0.58) return 3
  if (phase < 0.8) return 4
  return 5
}
