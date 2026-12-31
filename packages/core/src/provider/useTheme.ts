import { useContext } from 'react'
import type { BaseTheme } from '../theme/types'
import { ThemeContext } from './ThemeContext'

/**
 * Returns the current theme from the nearest `ThemeProvider`.
 *
 * Pass the type of your theme to get typed access to its tokens. Without a type
 * parameter, it returns `BaseTheme`: `colors` and `typography` with any role
 * names.
 *
 * With no `theme` on a provider above it, it returns a theme with no tokens,
 * and prints one warning in development when your code reads that theme.
 *
 * @example
 * // Material Design 3
 * import type { MaterialTheme } from '@rootnative/material3/theme'
 *
 * const theme = useTheme<MaterialTheme>()
 * theme.colors.primary // ✓ typed
 *
 * // Custom design system
 * const theme = useTheme<MyTheme>()
 * theme.colors.brand // ✓ typed
 */
export function useTheme<T extends BaseTheme = BaseTheme>(): T {
  return useContext(ThemeContext) as T
}
