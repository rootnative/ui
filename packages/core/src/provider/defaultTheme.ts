import { isDev, warnAtFirstRead } from '../internal/deprecated'
import { lightTheme } from '../theme/light'
import type { BaseTheme } from '../theme/types'

// `createThemeFamily` in `utils` reads the same key. A component family has a
// default of its own, so it skips this theme and prints no warning.
const IS_DEFAULT = Symbol.for('rootnative.defaultTheme')

function warnDefaultTheme(): void {
  console.warn(
    '[rootnative] `useTheme` returned the light Material Design 3 theme, ' +
      'because no `ThemeProvider` above it has a `theme`. A later release ' +
      'removes this default. Pass `theme={lightTheme}` to `ThemeProvider`, ' +
      'with `lightTheme` from `@rootnative/material3/theme`. Run ' +
      '`npx rootnative doctor` to find the import for your project.',
  )
}

export function createDefaultTheme(): BaseTheme {
  if (!isDev()) return lightTheme
  const theme: BaseTheme = warnAtFirstRead(lightTheme, warnDefaultTheme)
  // Not enumerable, so a spread of the default gives a normal theme.
  Object.defineProperty(theme, IS_DEFAULT, { value: true })
  return theme
}

/**
 * The theme of an app that gives none. In development it warns when the app
 * reads it.
 */
export const defaultTheme: BaseTheme = /* @__PURE__ */ createDefaultTheme()
