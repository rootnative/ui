import { isDev, warnAtFirstRead } from '../internal/warnAtFirstRead'
import type { BaseTheme } from '../theme/types'

// `createThemeFamily` in `utils` reads the same key. A component family has a
// default of its own, so it skips this theme and prints no warning.
const IS_DEFAULT = Symbol.for('rootnative.defaultTheme')

function warnDefaultTheme(): void {
  console.warn(
    '[rootnative] `useTheme` returned an empty theme, because no ' +
      '`ThemeProvider` above it has a `theme`. Pass `theme` to ' +
      '`ThemeProvider`, for example the `lightTheme` of Material Design 3. ' +
      'Run `npx rootnative@latest doctor` to find the import for your ' +
      'project. See https://rootnative.org/ui/theming/#themeprovider',
  )
}

export function createDefaultTheme(): BaseTheme {
  const empty: BaseTheme = { colors: {}, typography: {} }
  const theme = isDev() ? warnAtFirstRead(empty, warnDefaultTheme) : empty
  // Not enumerable, so a spread of the default gives a normal theme.
  return Object.defineProperty(theme, IS_DEFAULT, { value: true })
}

/**
 * The theme of an app that gives none. It belongs to no design system, so it
 * has no tokens. In development it warns when the app reads it.
 */
export const defaultTheme: BaseTheme = /* @__PURE__ */ createDefaultTheme()
