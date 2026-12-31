import { useTheme, useThemeScheme } from '@rootnative/core'
import type { BaseTheme } from '@rootnative/core'
import { darkTheme, lightTheme } from '@rootnative/core/material'
import type { MaterialTheme } from '@rootnative/core/material'
import { createThemeFamily } from '@rootnative/utils'
import { warnOnce } from './warnOnce'

const MD3_GROUPS = [
  'shape',
  'spacing',
  'stateLayer',
  'elevation',
  'motion',
] as const

function isMaterialTheme(theme: BaseTheme): boolean {
  return (
    MD3_GROUPS.every((group) => {
      const value = theme[group]
      return typeof value === 'object' && value !== null
    }) &&
    typeof theme.colors?.primary === 'string' &&
    typeof theme.typography?.bodyLarge === 'object'
  )
}

function completeMaterialTheme(
  fallback: MaterialTheme,
  theme: BaseTheme,
): MaterialTheme {
  warnOnce(
    'theme-without-md3-tokens',
    'A component of this library got a theme that is not a Material Design ' +
      '3 theme. The components read the MD3 color roles, typography roles, ' +
      'and token groups, so this component uses the default MD3 theme for ' +
      'each token that the theme does not have. A later release uses the ' +
      'default MD3 theme for every token. Give your theme an MD3 theme ' +
      'under the `material` key, or put a ThemeProvider with an MD3 theme ' +
      'around the component. See ' +
      'https://rootnative.org/ui/theming/#custom-design-systems',
  )

  return {
    ...fallback,
    ...theme,
    colors: { ...fallback.colors, ...theme.colors },
    typography: { ...fallback.typography, ...theme.typography },
  } as MaterialTheme
}

const findMaterialTheme = createThemeFamily<MaterialTheme>({
  key: 'material',
  defaults: { light: lightTheme, dark: darkTheme },
  matches: isMaterialTheme,
  complete: completeMaterialTheme,
})

/**
 * The theme of the nearest `ThemeProvider`, as the MD3 theme that every
 * component in this package reads. Use this, not `useTheme`, in a component.
 *
 * `ThemeProvider` takes any theme, and a theme with its own role names is
 * valid for the app's own components. `useTheme()` casts it to the MD3 type,
 * so a component that got such a theme threw on the first token it read
 * (`Cannot read property 'cornerFull' of undefined`), and the error didn't
 * name the theme.
 *
 * So a theme that isn't MD3 can hold an MD3 theme under its `material` key.
 * Without one, the component gives one warning in development. It then gets
 * the default MD3 theme of the current scheme, with the tokens of the given
 * theme on top.
 */
export function useMaterialTheme(): MaterialTheme {
  return findMaterialTheme(useTheme<BaseTheme>(), useThemeScheme())
}
