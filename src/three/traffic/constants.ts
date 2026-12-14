import type { Spec } from './types'

export const PALETTE = [
  0xf3f4f1, 0xeceeed, 0xf5f5f2, 0xe9ebea, 0xf1f2ef, 0xf4f4f0, 0xeeefec, 0xf2f3f1, 0xe8eae8, 0xf6f6f3,
  0x0e1013, 0x13161a, 0x0c0e11, 0x16191d, 0x101216, 0x0f1115, 0x15181c, 0x0b0d10, 0x121418, 0x5a6067,
  0x4f555c, 0x646a71, 0x585e65, 0x5d636a, 0x4b5158, 0x666c73, 0x535960, 0x5f656c, 0xaab1b8, 0xb4bac0,
  0x9fa6ad, 0x1d3f7a, 0x2a5aa0, 0x16325f, 0x2f4f8a, 0x9d1c22, 0xb3262b, 0x7e151a, 0x1f4a37, 0xcdbf9f,
]
export const WIDTH = 2.0
export const TRIM = 2.9
export const CS = 1.4

export const SPECS: Spec[] = [
  {
    len: 1.62,
    wid: 0.68,
    belt: 0.4,
    roof: 0.62,
    cabA: -0.42,
    cabB: -0.2,
    cabC: 0.12,
    cabD: 0.34,
    hood: 0.36,
    trunk: 0.43,
    wheelBase: 0.96,
    r: 0.125,
    lampY: 0.27,
    glassScale: 0.93,
  },
  {
    len: 1.62,
    wid: 0.72,
    belt: 0.46,
    roof: 0.76,
    cabA: -0.58,
    cabB: -0.5,
    cabC: 0.16,
    cabD: 0.38,
    hood: 0.44,
    trunk: 0.64,
    wheelBase: 0.98,
    r: 0.15,
    lampY: 0.33,
    glassScale: 0.93,
  },
  {
    len: 1.8,
    wid: 0.74,
    belt: 0.5,
    roof: 0.92,
    cabA: -0.7,
    cabB: -0.7,
    cabC: 0.46,
    cabD: 0.6,
    hood: 0.5,
    trunk: 0.92,
    wheelBase: 1.1,
    r: 0.15,
    lampY: 0.33,
    glassScale: 0.93,
  },
]
