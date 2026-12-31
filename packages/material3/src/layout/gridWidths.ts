import {
  breakpoints,
  useBreakpointValue,
  type Breakpoint,
  type BreakpointValues,
} from '@rootnative/core'
import { useMemo } from 'react'
import type { ViewStyle } from 'react-native'
import { supportsMinWidth } from './supportsMinWidth'

/** A column count or a span: one number, or one for each breakpoint. */
export type GridWidths = number | Readonly<Record<Breakpoint, number>>

type GridValue = number | BreakpointValues<number>

const WIDER: readonly Exclude<Breakpoint, 'compact'>[] = [
  'medium',
  'expanded',
  'large',
  'extraLarge',
]

const ORDER: readonly Breakpoint[] = ['compact', ...WIDER]

// The same cascade as `useBreakpointValue`: an unset breakpoint takes the
// value of the nearest smaller one.
function valueFor(value: GridValue, breakpoint: Breakpoint): number {
  if (typeof value === 'number') return value
  for (let i = ORDER.indexOf(breakpoint); i >= 0; i--) {
    const key = ORDER[i]
    if (key in value) return value[key] as number
  }
  return value.compact
}

function useCurrentWidths(value: GridValue): GridWidths {
  // The hook call must stay unconditional, so a plain number becomes a
  // constant one-entry map instead of skipping the hook.
  return useBreakpointValue(
    typeof value === 'number' ? { compact: value } : value,
  )
}

function useWidthsOfEachBreakpoint(value: GridValue): GridWidths {
  const compact = valueFor(value, 'compact')
  const medium = valueFor(value, 'medium')
  const expanded = valueFor(value, 'expanded')
  const large = valueFor(value, 'large')
  const extraLarge = valueFor(value, 'extraLarge')
  return useMemo(
    () =>
      compact === medium &&
      medium === expanded &&
      expanded === large &&
      large === extraLarge
        ? compact
        : Object.freeze({ compact, medium, expanded, large, extraLarge }),
    [compact, medium, expanded, large, extraLarge],
  )
}

/**
 * With the `unstable_minWidth` key, the style holds the value of each
 * breakpoint, and the browser picks one with a media query. A static export
 * then has the correct widths before hydration, and a grid doesn't render
 * again on a resize. Without the key, the value comes from the window width.
 */
export const useGridWidths: (value: GridValue) => GridWidths = supportsMinWidth
  ? useWidthsOfEachBreakpoint
  : useCurrentWidths

const valueAt = (widths: GridWidths, breakpoint: Breakpoint) =>
  typeof widths === 'number' ? widths : widths[breakpoint]

// An oversized span fills the row instead of overflowing it.
function shareOf(span: number, columns: number) {
  const clamped = Math.min(Math.max(span, 1), columns)
  return `${(100 * clamped) / columns}%` as const
}

/**
 * The style of a grid cell. A breakpoint whose width differs from the width
 * below it gets an entry in `unstable_minWidth`. A style with that key is
 * frozen: the web runtime caches a frozen style by identity, and compiles an
 * object with a nested value again on each render.
 *
 * The share of the row is a `width`, not a `flexBasis`. Yoga computes a set
 * `flexBasis` one time and keeps it when the row gets wider or narrower, as
 * on a rotation. It computes a `width` again on each layout pass.
 */
export function gridCellStyle(
  span: GridWidths,
  columns: GridWidths,
  halfGap: number,
): ViewStyle {
  const style: ViewStyle = {
    width: shareOf(valueAt(span, 'compact'), valueAt(columns, 'compact')),
    flexShrink: 1,
    paddingStart: halfGap,
    paddingEnd: halfGap,
  }
  if (typeof span === 'number' && typeof columns === 'number') return style

  const wider: Record<number, ViewStyle> = {}
  let hasWider = false
  let previous = style.width
  for (const breakpoint of WIDER) {
    const width = shareOf(
      valueAt(span, breakpoint),
      valueAt(columns, breakpoint),
    )
    if (width !== previous) {
      wider[breakpoints[breakpoint]] = { width }
      hasWider = true
      previous = width
    }
  }
  if (!hasWider) return style
  return Object.freeze({ ...style, unstable_minWidth: wider }) as ViewStyle
}
