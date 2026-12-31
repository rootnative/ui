import type { BaseTheme, ColorScheme } from '@rootnative/core'

// `ThemeProvider` puts this key on its default theme in development. That theme
// warns when code reads it.
const IS_DEFAULT = Symbol.for('rootnative.defaultTheme')

export interface ThemeFamilyOptions<T extends BaseTheme> {
  /**
   * The key on the theme root that holds the theme of this family, when the
   * root theme belongs to another one.
   */
  key: string
  /** The theme of this family for each scheme, when the app gives none. */
  defaults: { light: T; dark: T }
  /** True for a theme that has each token the family reads. */
  matches: (theme: BaseTheme) => boolean
  /**
   * Builds the theme when neither the root nor the key matches. It gets the
   * default for the scheme and the root theme.
   */
  complete: (fallback: T, theme: BaseTheme) => T
}

/**
 * Returns the function that finds the theme of one component family in the
 * theme of the nearest provider: the root theme, else the theme under the
 * family key, else a theme that `complete` builds from the default.
 *
 * With no scheme (a provider with a single theme), the default is light. An app
 * that gives no theme gets the default too.
 *
 * The result is cached for each theme object and scheme, so its identity is
 * stable across renders and `complete` runs one time for each pair.
 */
export function createThemeFamily<T extends BaseTheme>({
  key,
  defaults,
  matches,
  complete,
}: ThemeFamilyOptions<T>): (theme: BaseTheme, scheme: ColorScheme | null) => T {
  const resolved = {
    light: new WeakMap<BaseTheme, T>(),
    dark: new WeakMap<BaseTheme, T>(),
  }

  function find(theme: BaseTheme, scheme: ColorScheme): T {
    if (IS_DEFAULT in theme) return defaults[scheme]
    if (matches(theme)) return theme as T

    const own = theme[key]
    if (typeof own === 'object' && own !== null && matches(own as BaseTheme)) {
      return own as T
    }

    return complete(defaults[scheme], theme)
  }

  return (theme, scheme) => {
    const cacheScheme = scheme ?? 'light'
    const known = resolved[cacheScheme].get(theme)
    if (known) return known

    const found = find(theme, cacheScheme)
    resolved[cacheScheme].set(theme, found)
    return found
  }
}
