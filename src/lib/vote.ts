import { probabilityPercent } from '../shared/format'
import type { ProbabilityBar } from '../shared/types'

export function voteRows(probabilities: ProbabilityBar[]): ProbabilityBar[] {
  return probabilities.filter((item) => probabilityPercent(item.probability) > 0)
}
