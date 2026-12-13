import { useMemo } from 'react'
import { View } from 'react-native'
import { warnOnce } from '../internal/warnOnce'
import { gridCellStyle, useGridWidths, type GridWidths } from './gridWidths'
import type { GridCellProps } from './types'

/**
 * Geometry the parent Grid injects when it clones the cell. Deliberately a
 * module-private type rather than part of `GridCellProps`: the fields are an
 * internal contract between Grid and GridCell, and putting them on the public
 * interface would both invite consumers to set them and demand documentation
 * from the `props-coverage` check.
 */
type GridCellInjected = {
  gridColumns?: GridWidths
  gridHalfGap?: number
}

export function GridCell(props: GridCellProps) {
  const { span = 1, style, ...rest } = props
  const {
    gridColumns,
    gridHalfGap = 0,
    ...viewProps
  } = rest as typeof rest & GridCellInjected
  const resolvedSpan = useGridWidths(span)

  if (gridColumns === undefined) {
    warnOnce(
      'grid-cell-outside-grid',
      '[@rootnative/components] <Grid.Cell> must be a direct child of a ' +
        '<Grid>. Rendering it full-width.',
    )
  }

  const cellStyle = useMemo(
    () =>
      // Outside a Grid there is no column count to span, so fall back to a
      // full-width block (the dev warning above names the misuse).
      gridCellStyle(resolvedSpan, gridColumns ?? 1, gridHalfGap),
    [gridColumns, gridHalfGap, resolvedSpan],
  )

  return <View {...viewProps} style={[cellStyle, style]} />
}
