import { useContext } from 'react'
import type { BaseTheme } from '../theme/types'
import { ThemeContext } from './ThemeContext'

/**
 * Holds the theme type of your app. Add a `theme` key in one file, and each
 * `useTheme()` with no type parameter returns that type:
 *
 * @example
 * import type { MaterialTheme } from '@rootnative/material3/theme'
 *
 * declare module '@rootnative/core' {
 *   interface Register {
 *     theme: MaterialTheme
 *   }
 * }
 */
// An app adds the `theme` key by declaration merging, so this must stay an
// interface with no members.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Register {}

/** The `theme` type of a `Register`, or `BaseTheme` when it has none. */
export type ThemeOf<R> = R extends { theme: infer T extends BaseTheme }
  ? T
  : BaseTheme

/**
 * The theme type that the app registered in `Register`. `BaseTheme` when the
 * app registered none.
 */
export type RegisteredTheme = ThemeOf<Register>

/**
 * Returns the current theme from the nearest `ThemeProvider`.
 *
 * Without a type parameter, it returns the type that your app registered in
 * `Register`. When the app registered none, it returns `BaseTheme`: `colors`
 * and `typography` with any role names. A type parameter wins over both.
 *
 * With no `theme` on a provider above it, it returns a theme with no tokens,
 * and prints one warning in development when your code reads that theme.
 *
 * @example
 * // One time in the app, for example in `rootnative.d.ts`
 * import type { MaterialTheme } from '@rootnative/material3/theme'
 *
 * declare module '@rootnative/core' {
 *   interface Register {
 *     theme: MaterialTheme
 *   }
 * }
 *
 * // Then in each file
 * const theme = useTheme()
 * theme.colors.primary // ✓ typed
 *
 * // Or give the type at the call
 * const theme = useTheme<MyTheme>()
 * theme.colors.brand // ✓ typed
 */
export function useTheme<T extends BaseTheme = RegisteredTheme>(): T {
  return useContext(ThemeContext) as T
}
