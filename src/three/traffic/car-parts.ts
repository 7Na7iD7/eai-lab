import type { Parts, Spec } from './types'
import { merge } from './geometry-utils'
import { buildBody } from './car-body'
import { buildTrim, underbody } from './car-trim'
import { buildWheels } from './car-wheels'

export function buildParts(sp: Spec, truck: boolean): Parts {
  const { body, glass } = buildBody(sp, truck)
  const trim = buildTrim(sp)
  const { tire, rim, liner } = buildWheels(sp)
  trim.push(underbody(sp))
  return {
    body: merge(body),
    glass: merge(glass),
    tire: merge(tire),
    rim: merge(rim),
    trim: merge(trim),
    liner: merge(liner),
  }
}
