import type { KeyRec } from '../types'
import type { Msg } from './types'

export function newKeyRec(m: Msg): KeyRec {
  return {
    key: m.key,
    root: m.payload.orderId,
    born: m.born,
    processed: {},
    firstDone: -1,
    dlq: false,
    filtered: false,
    deduped: false,
    absorbed: false,
    rejected: false,
    drops: [],
    attempts: 1,
  }
}
