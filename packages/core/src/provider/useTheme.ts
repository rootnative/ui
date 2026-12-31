import { useContext } from 'react'
import type { BaseTheme, MaterialTheme } from '../theme/types'
import { ThemeContext } from './ThemeContext'

/**
 * Returns the current theme from the nearest `ThemeProvider`.
 *
 * Pass the type of your theme to get typed access to its tokens. Without a type
 * parameter, it returns `MaterialTheme`, the Material Design 3 theme type. A
 * later release returns `BaseTheme` there, so pass `MaterialTheme` too.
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
export function useTheme<T extends BaseTheme = MaterialTheme>(): T {
  return useContext(ThemeContext) as T
}
