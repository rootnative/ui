import type { Breakpoint, BreakpointValues } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/core/material'
import type { ViewProps, ViewStyle } from 'react-native'

// React Native 0.88 no longer exports `FlexAlignType`.
type FlexAlignType = NonNullable<ViewStyle['alignItems']>

/** A theme spacing token name or a raw numeric value in dp. */
export type SpacingValue = keyof MaterialTheme['spacing'] | number

export interface BoxProps extends ViewProps {
  /** Padding on all sides */
  p?: SpacingValue
  /** Horizontal padding (paddingStart + paddingEnd) */
  px?: SpacingValue
  /** Vertical padding (paddingTop + paddingBottom) */
  py?: SpacingValue
  /** Padding top */
  pt?: SpacingValue
  /** Padding bottom */
  pb?: SpacingValue
  /** Padding start (left in LTR, right in RTL) */
  ps?: SpacingValue
  /** Padding end (right in LTR, left in RTL) */
  pe?: SpacingValue
  /** Margin on all sides */
  m?: SpacingValue
  /** Horizontal margin (marginStart + marginEnd) */
  mx?: SpacingValue
  /** Vertical margin (marginTop + marginBottom) */
  my?: SpacingValue
  /** Margin top */
  mt?: SpacingValue
  /** Margin bottom */
  mb?: SpacingValue
  /** Margin start */
  ms?: SpacingValue
  /** Margin end */
  me?: SpacingValue
  /** Gap between children */
  gap?: SpacingValue
  /** Row gap between children */
  rowGap?: SpacingValue
  /** Column gap between children */
  columnGap?: SpacingValue
  /** Flex value */
  flex?: number
  /** Align items along the cross axis */
  align?: FlexAlignType
  /** Justify content along the main axis */
  justify?:
    | 'flex-start'
    | 'flex-end'
    | 'center'
    | 'space-between'
    | 'space-around'
    | 'space-evenly'
  /** Background color */
  bg?: string
}

export interface RowProps extends BoxProps {
  /**
   * Whether children should wrap to the next line when they overflow.
   * @default false
   */
  wrap?: boolean
  /**
   * Reverses the layout direction (`row-reverse`).
   * @default false
   */
  inverted?: boolean
}

export interface ColumnProps extends BoxProps {
  /**
   * Reverses the layout direction (`column-reverse`).
   * @default false
   */
  inverted?: boolean
}

/**
 * A content width, named after the breakpoint band it fills. The value is the
 * lower bound of that band in dp: `medium` is 600, `expanded` 840, `large`
 * 1200, and `extraLarge` 1600.
 */
export type ContainerWidth = Exclude<Breakpoint, 'compact'>

export interface ContainerProps extends ColumnProps {
  /**
   * The widest the Container grows, padding included. Below that width it
   * fills its parent.
   * @default 'medium'
   */
  width?: ContainerWidth
}

export interface GridProps extends RowProps {
  /**
   * Number of equal-width columns, or a breakpoint map of column counts.
   * A map cascades down to the nearest smaller breakpoint, so
   * `{ compact: 1, expanded: 4 }` gives 1 column below 840dp and 4 at or above.
   */
  columns: number | BreakpointValues<number>
}

export interface GridCellProps extends ViewProps {
  /**
   * Number of grid columns this cell spans, or a breakpoint map of spans.
   * Clamped to the parent Grid's column count, so an oversized span fills the
   * row instead of overflowing it.
   * @default 1
   */
  span?: number | BreakpointValues<number>
}
