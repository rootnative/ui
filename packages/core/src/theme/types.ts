/**
 * Base theme interface that all design systems must implement: color roles
 * and typography roles, with any role names. Extend this to create a custom
 * design system theme, and add token groups of your own on the theme root.
 *
 * It has no Material Design group. `shape`, `spacing`, `stateLayer`,
 * `elevation` and `motion` belong to `MaterialTheme` of
 * `@rootnative/material3/theme`. The components of that package read the MD3
 * roles and groups, so they need such a theme.
 *
 * @example
 * interface MyTheme extends BaseTheme {
 *   colors: { brand: string; background: string; text: string }
 *   typography: { heading: TypographyToken; body: TypographyToken }
 *   radius: { card: number; control: number }
 * }
 */
export interface BaseTheme {
  colors: Record<string, string>
  typography: Record<string, TypographyToken>
  [key: string]: unknown
}

export type FontWeight =
  | 'normal'
  | 'bold'
  | '100'
  | '200'
  | '300'
  | '400'
  | '500'
  | '600'
  | '700'
  | '800'
  | '900'

export interface TypographyToken {
  fontFamily: string
  fontSize: number
  fontWeight: FontWeight
  lineHeight: number
  letterSpacing: number
}
