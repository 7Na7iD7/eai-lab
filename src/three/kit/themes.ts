import type { Theme } from './types'

export const THEMES: Record<'dark' | 'light', Theme> = {
  dark: {
    dark: true,
    bg: 0x080b10,
    fog: 0x080b10,
    floor: 0x0c121a,
    grid: 0x2a3a4d,
    body: 0x3b4a5e,
    bodyDark: 0x1a232f,
    glass: 0x9fd8ff,
    winOff: 0x1b2a3d,
    winOn: 0xaee3ff,
    labelBg: 'rgba(14,19,26,0.88)',
    labelInk: '#e7edf3',
    labelSub: '#7e8da0',
  },
  light: {
    dark: false,
    bg: 0xe9eef3,
    fog: 0xe9eef3,
    floor: 0xdfe7ee,
    grid: 0x9fb2c4,
    body: 0xb7c4d2,
    bodyDark: 0x7d8da0,
    glass: 0x6db7e8,
    winOff: 0x8497ab,
    winOn: 0xfff0b8,
    labelBg: 'rgba(247,249,251,0.92)',
    labelInk: '#12202c',
    labelSub: '#5b6e7d',
  },
}
