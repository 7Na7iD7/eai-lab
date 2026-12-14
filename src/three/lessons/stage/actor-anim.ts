import * as THREE from 'three'
import { GRAY, METER_W, RED } from './constants'
import type { ActorRt } from './types'

const tint = new THREE.Color()

export function animateActor(a: ActorRt, dt: number, time: number) {
  if (a.hidden) return
  if (a.glowT > 0) a.glowT = Math.max(0, a.glowT - dt / 1.3)
  for (const s of a.built.spin) s.o.rotation.y += s.s * dt
  for (const m of a.built.blink) m.emissiveIntensity = 1 + Math.sin(time * 7 + m.id * 1.7) * 0.7
  const pulse = 0.6 + 0.4 * Math.sin(time * 6)
  for (const [m, b] of a.built.base) {
    tint.setHex(b.c)
    if (a.failed) tint.lerp(RED, 0.55)
    else if (a.dimmed) tint.lerp(GRAY, 0.55)
    m.color.copy(tint)
    if (a.failed) {
      m.emissive.copy(RED)
      m.emissiveIntensity = 0.45 + 0.4 * pulse
    } else if (a.glowT > 0) {
      m.emissive.copy(a.glowC)
      m.emissiveIntensity = b.ei + 1.6 * a.glowT
    } else {
      m.emissive.setHex(b.e)
      m.emissiveIntensity = b.ei
    }
  }
  if (a.panel)
    a.panel.set(
      time,
      a.glowT > 0 ? 0.45 + 0.5 * a.glowT : 0.12 + 0.05 * Math.sin(time * 0.8),
      a.glowT > 0 ? Math.round(a.glowT * 6) : 0,
      a.failed,
    )
  if (a.failed && a.def.model !== 'layer') a.built.group.position.x = a.def.at[0] + Math.sin(time * 40) * 0.03
  else a.built.group.position.x = a.def.at[0]
  if (a.meter) {
    const mt = a.meter
    mt.v += (mt.to - mt.v) * Math.min(1, dt * 4)
    const w = Math.max(0.001, METER_W * mt.v)
    mt.bar.scale.x = w
    mt.bar.position.x = a.def.at[0] - METER_W / 2 + w / 2
  }
}
