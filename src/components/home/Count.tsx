import { useEffect, useRef, useState } from 'react'

export default function Count({ to, dur = 1100 }: { to: number; dur?: number }) {
  const [v, setV] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const step = (now: number) => {
        const u = Math.min(1, (now - t0) / dur)
        setV(Math.round(to * (1 - Math.pow(1 - u, 3))))
        if (u < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to, dur])
  return <span ref={ref}>{v.toLocaleString('fa-IR')}</span>
}
