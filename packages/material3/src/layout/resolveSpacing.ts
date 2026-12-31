import type { MaterialTheme } from '@rootnative/core/material'
import type { SpacingValue } from './types'

export function resolveSpacing(
  spacing: MaterialTheme['spacing'],
  value: SpacingValue | undefined,
): number | undefined {
  if (value === undefined) return undefined
  if (typeof value === 'number') return value
  return spacing[value]
}
