export function hex(c: number) {
  return '#' + c.toString(16).padStart(6, '0')
}

export function rnd(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function plateBase(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  top = '#33414f',
  bot = '#1d2832',
) {
  const gr = g.createLinearGradient(0, 0, 0, h)
  gr.addColorStop(0, top)
  gr.addColorStop(1, bot)
  g.fillStyle = gr
  g.fillRect(0, 0, w, h)
  g.fillStyle = 'rgba(255,255,255,0.22)'
  g.fillRect(0, 0, w, 2)
  g.fillStyle = 'rgba(0,0,0,0.5)'
  g.fillRect(0, h - 2, w, 2)
  g.fillStyle = '#0c1218'
  for (const x of [8, w - 8]) {
    g.beginPath()
    g.arc(x, h / 2, 3, 0, Math.PI * 2)
    g.fill()
  }
}
