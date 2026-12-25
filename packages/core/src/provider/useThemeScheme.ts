import { useContext } from 'react'
import { ThemeModeContext } from './ThemeModeContext'
import type { ColorScheme } from './ThemeModeContext'

/**
 * The scheme that the nearest `ThemeProvider` renders: `'light'` or `'dark'`.
 * It is `null` when that provider got a single theme, and when there is no
 * provider, because a single theme has no scheme.
 *
 * `useThemeMode()` throws in those two cases. Use this hook in code that runs
 * under any provider, such as a component that picks a default for the
 * scheme.
 *
 * @example
 * const scheme = useThemeScheme()
 * const fallback = scheme === 'dark' ? myDarkTokens : myLightTokens
 */
export function useThemeScheme(): ColorScheme | null {
  return useContext(ThemeModeContext)?.scheme ?? null
}
