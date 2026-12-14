import type { Lesson } from '../types'
import { cs } from './cs'
import { rpc } from './rpc'
import { corba } from './corba'
import { sockets } from './sockets'
import { hohpe } from './hohpe'
import { cascade } from './cascade'
import { levels } from './levels'
import { hospital } from './hospital'
import { lpc } from './lpc'
import { saga } from './saga'

export { C } from './helpers'

export const LESSONS: Lesson[] = [cs, rpc, corba, sockets, hohpe, cascade, levels, hospital, lpc, saga]

export function lessonById(id: string): Lesson {
  return LESSONS.find((l) => l.id === id) ?? LESSONS[0]
}
