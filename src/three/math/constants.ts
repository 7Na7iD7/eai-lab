import type { Fmt } from '../../engine/types'

export const SCALE = 0.085
export const ANCHOR_Y = 0.9
export const NODE_R = 2.5

export const FMT_COLOR: Record<Fmt, number> = {
  json: 0x4cc9f0,
  xml: 0xffb020,
  soap: 0xc77dff,
  fixed: 0xff8fab,
  csv: 0xe0e6ee,
}

export const ACK_COLOR = 0x2ee59d
export const NACK_COLOR = 0xff4d5e
