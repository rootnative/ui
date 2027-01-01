import {
  breakpoints,
  useBreakpointValue,
  useTheme,
  type BreakpointValues,
} from '@rootnative/core'
import type { TypographyVariant } from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { useCallback, useMemo, type ReactNode } from 'react'
import {
  Platform,
  StyleSheet,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { useHydrated } from './use-hydrated'

// Only `@rootnative/web` has the `unstable_minWidth` style key. It writes the
// values of a wider window as CSS media queries.
const supportsMinWidth =
  Platform.OS === 'web' &&
  (StyleSheet as unknown as { unstable_supportsMinWidth?: unknown })
    .unstable_supportsMinWidth === true

const WIDER = ['medium', 'expanded', 'large', 'extraLarge'] as const

function styleOfEachWidth<T, S extends ViewStyle | TextStyle>(
  values: BreakpointValues<T>,
  toStyle: (value: T) => S,
): S {
  const wider: Record<number, S> = {}
  for (const breakpoint of WIDER) {
    if (breakpoint in values) {
      wider[breakpoints[breakpoint]] = toStyle(values[breakpoint] as T)
    }
  }
  // The web runtime caches a frozen style by its identity.
  return Object.freeze({
    ...toStyle(values.compact),
    unstable_minWidth: wider,
  }) as S
}

/**
 * The style for the window width. The export server has no window, so a value
 * from `useBreakpointValue` gives the HTML the phone layout, and a wide window
 * jumps when the script runs. Here the browser picks the value before that.
 *
 * Each value must set the same style keys, because a wider value goes on top
 * of the narrower one. Keep `values` and `toStyle` outside the component.
 */
export function useBreakpointStyle<T, S extends ViewStyle | TextStyle>(
  values: BreakpointValues<T>,
  toStyle: (value: T) => S,
): S {
  const value = useBreakpointValue(values)
  const widths = useMemo(
    () => (supportsMinWidth ? styleOfEachWidth(values, toStyle) : null),
    [values, toStyle],
  )
  const current = useMemo(() => toStyle(value), [value, toStyle])
  return widths ?? current
}

/** The text style of a type scale role that changes with the window width. */
export function useBreakpointTypography(
  variants: BreakpointValues<TypographyVariant>,
): TextStyle {
  const { typography } = useTheme<MaterialTheme>()
  const toStyle = useCallback(
    (variant: TypographyVariant): TextStyle => typography[variant],
    [typography],
  )
  return useBreakpointStyle(variants, toStyle)
}

interface BreakpointCaseProps<T> {
  values: BreakpointValues<T>
  /** The children show at the widths where `values` has this value. */
  value: T
  children: ReactNode
}

/**
 * One of two layouts that no style can turn into each other. The static HTML
 * has both, and the browser hides the wrong one. After hydration only the
 * right one stays.
 */
export function BreakpointCase<T>({
  values,
  value,
  children,
}: BreakpointCaseProps<T>) {
  const hydrated = useHydrated()
  const matches = useBreakpointValue(values) === value
  const htmlStyle = useMemo(
    () =>
      supportsMinWidth
        ? styleOfEachWidth<T, ViewStyle>(values, (current) => ({
            display: current === value ? 'flex' : 'none',
          }))
        : null,
    [values, value],
  )
  if (htmlStyle === null || hydrated) {
    return matches ? <View>{children}</View> : null
  }
  return <View style={htmlStyle}>{children}</View>
}
