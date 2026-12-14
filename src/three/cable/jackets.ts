export interface JacketSpec {
  hex: number
  name: string
  print: string
}

export const JACKETS: JacketSpec[] = [
  { hex: 0xe0b400, name: 'yellow', print: 'EAI-LAB  OS2 9/125 SINGLE-MODE  ITU-T G.652.D' },
  { hex: 0x1aa6b4, name: 'aqua', print: 'EAI-LAB  OM4 50/125 MULTIMODE  850nm  10GBASE-SR' },
  { hex: 0xe56f1f, name: 'orange', print: 'EAI-LAB  OM2 50/125 MULTIMODE  ISO/IEC 11801' },
  { hex: 0x2c5fb8, name: 'blue', print: 'EAI-LAB  CAT6A S/FTP 4P 23AWG  LSZH' },
  { hex: 0x8a939b, name: 'grey', print: 'EAI-LAB  CAT6 U/UTP 4P 24AWG  PVC' },
  { hex: 0xb83232, name: 'red', print: 'EAI-LAB  CRITICAL PATH  FIRE-RATED  CPR Cca' },
]
