export type Tab = 'home' | 'studio' | 'city' | 'topo' | 'lessons'

export type Action =
  | { type: 'scenario'; id: string }
  | { type: 'down'; node: string; t0: number; t1: number }
  | { type: 'slow'; node: string; t0: number; t1: number; factor: number }
  | { type: 'count'; n: number }
  | { type: 'rate'; n: number }
  | { type: 'fix' }
  | { type: 'run' }
  | { type: 'clear' }
  | { type: 'play' }
  | { type: 'tab'; tab: Tab }
  | { type: 'explain' }

export interface Understood {
  actions: Action[]
  reply: string
}
