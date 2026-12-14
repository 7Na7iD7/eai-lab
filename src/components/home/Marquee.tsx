import { PATTERNS } from './constants'

export default function Marquee() {
  return (
    <div className="marquee" aria-hidden>
      <div className="track">
        {[...PATTERNS, ...PATTERNS].map((p, i) => (
          <span key={i}>{p}</span>
        ))}
      </div>
    </div>
  )
}
