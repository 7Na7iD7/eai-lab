import type { Kind } from '../../engine/types'
import { buildAggregator } from './aggregator'
import { buildBreaker } from './breaker'
import type { Builder } from './context'
import { buildDlq } from './dlq'
import { buildEnricher } from './enricher'
import { buildFilter } from './filter'
import { buildIdem } from './idem'
import { buildQueue } from './queue'
import { buildRouter } from './router'
import { buildSource } from './source'
import { buildSplitter } from './splitter'
import { buildSystem } from './system'
import { buildTopic } from './topic'
import { buildTranslator } from './translator'

export const KIND_BUILDERS: Record<Kind, (b: Builder) => void> = {
  source: buildSource,
  system: buildSystem,
  queue: buildQueue,
  topic: buildTopic,
  router: buildRouter,
  splitter: buildSplitter,
  aggregator: buildAggregator,
  translator: buildTranslator,
  enricher: buildEnricher,
  filter: buildFilter,
  idem: buildIdem,
  breaker: buildBreaker,
  dlq: buildDlq,
}
