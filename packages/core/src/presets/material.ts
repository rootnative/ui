import { darkTheme } from '../theme/dark'
import { lightTheme } from '../theme/light'
import { defaultTopAppBarTokens } from '../theme/topAppBar'

/**
 * Material Design 3 preset — groups all MD3-specific theme values.
 *
 * @deprecated Import `lightTheme`, `darkTheme` and `defaultTopAppBarTokens`
 * from `@rootnative/core`. They are the same objects.
 */
export const material = {
  lightTheme,
  darkTheme,
  defaultTopAppBarTokens,
} as const
