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

const widthAt = (widths: GridWidths, breakpoint: Breakpoint) =>
  typeof widths === 'number' ? widths : widths[breakpoint]

// An oversized span fills the row instead of overflowing it.
function basisFor(span: number, columns: number): string {
  const clamped = Math.min(Math.max(span, 1), columns)
  return `${(100 * clamped) / columns}%`
}

/**
 * The style of a grid cell. A breakpoint whose basis differs from the basis
 * below it gets an entry in `unstable_minWidth`. A style with that key is
 * frozen: the web runtime caches a frozen style by identity, and compiles an
 * object with a nested value again on each render.
 */
export function gridCellStyle(
  span: GridWidths,
  columns: GridWidths,
  halfGap: number,
): ViewStyle {
  const style = {
    flexBasis: basisFor(
      widthAt(span, 'compact'),
      widthAt(columns, 'compact'),
    ) as unknown as number,
    flexShrink: 1,
    paddingStart: halfGap,
    paddingEnd: halfGap,
  }
  if (typeof span === 'number' && typeof columns === 'number') return style

  const wider: Record<number, ViewStyle> = {}
  let hasWider = false
  let previous: unknown = style.flexBasis
  for (const breakpoint of WIDER) {
    const basis = basisFor(
      widthAt(span, breakpoint),
      widthAt(columns, breakpoint),
    )
    if (basis !== previous) {
      wider[breakpoints[breakpoint]] = {
        flexBasis: basis as unknown as number,
      }
      hasWider = true
      previous = basis
    }
  }
  if (!hasWider) return style
  return Object.freeze({ ...style, unstable_minWidth: wider }) as ViewStyle
}
