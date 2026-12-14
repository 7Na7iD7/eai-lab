import type { Scenario } from '../types'
import { CASE_STUDIES } from './case-studies'
import { DIRECT_EXACT } from './direct-exact'
import { RESILIENCE } from './resilience'

export const SCENARIOS: Scenario[] = [...DIRECT_EXACT, ...CASE_STUDIES, ...RESILIENCE]

export function scenarioById(id: string) {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0]
}
