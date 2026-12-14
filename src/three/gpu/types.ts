export interface Fx {
  ao: boolean
  bloom: boolean
  blur: boolean
}

export const FX_DEFAULT: Fx = { ao: true, bloom: true, blur: true }

export interface EdgeSpec {
  color: number
  fire: boolean
  warn: number
  len: number
  dark: boolean
}
