import * as React from 'react'
import type { ColorScheme } from './ThemeModeContext'

/**
 * The scheme of the nearest provider, `null` under a single theme.
 *
 * It repeats `ThemeModeContextValue.scheme` on purpose. The mode value is a
 * new object each time `setMode` changes, for example on each render of a
 * provider with an inline `onModeChange`. Every library component reads the
 * scheme, so it needs a value that changes only with the scheme.
 */
export const ThemeSchemeContext = React.createContext<ColorScheme | null>(null)
