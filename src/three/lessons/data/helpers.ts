import type { Act, ActorDef, LinkDef, Model, Step, V3 } from '../types'

export const C = {
  blue: 0x4aa8ff,
  amber: 0xffb020,
  teal: 0x38e1c6,
  red: 0xff4d5e,
  green: 0x4be08a,
  violet: 0xa78bfa,
  orange: 0xff7a59,
  white: 0xf2f6fa,
}

export type Opt = Partial<Omit<ActorDef, 'id' | 'model' | 'at' | 'label'>>

export function A(
  id: string,
  model: Model,
  x: number,
  y: number,
  z: number,
  label: string,
  o: Opt = {},
): ActorDef {
  return { id, model, at: [x, y, z], label, ...o }
}

export function L(a: string, b: string, color?: number, dash = false): LinkDef {
  return { a, b, color, dash }
}

export type SendOpt = Partial<Pick<Extract<Act, { k: 'send' }>, 'lostAt' | 'dur' | 'delay' | 'shape'>>

export function send(path: string, label?: string, color?: number, o: SendOpt = {}): Act {
  return { k: 'send', path: path.split('>'), label, color, ...o }
}

export const glow = (id: string, color?: number): Act => ({ k: 'glow', id, color })
export const dim = (id: string): Act => ({ k: 'dim', id })
export const wake = (id: string): Act => ({ k: 'wake', id })
export const show = (...ids: string[]): Act[] => ids.map((id) => ({ k: 'show', id }))
export const fail = (id: string): Act => ({ k: 'fail', id })
export const heal = (id: string): Act => ({ k: 'heal', id })
export const meter = (id: string, v: number, color?: number): Act => ({ k: 'meter', id, v, color })
export const tag = (id: string, text: string, color?: string): Act => ({ k: 'tag', id, text, color })
export const untag = (id: string): Act => ({ k: 'untag', id })
export const ring = (id: string, color?: number): Act => ({ k: 'ring', id, color })

export function S(t: string, d: string, acts: (Act | Act[])[], cam?: [V3, V3], ref?: string): Step {
  return { t, d, acts: acts.flat(), cam, ref }
}
