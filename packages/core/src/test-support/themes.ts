import type { BaseTheme } from '../theme/types'

/** A theme of no design system. The colors differ in each theme. */
function theme(primary: string, surface: string): BaseTheme {
  return { colors: { primary, surface }, typography: {} }
}

export const lightTheme = theme('#112233', '#FAFAFA')
export const darkTheme = theme('#AABBCC', '#0A0A0A')

/** For a nested provider, next to the pair above. */
export const nestedLightTheme = theme('#1E3A8A', '#F0F4FF')
export const nestedDarkTheme = theme('#B6C4FF', '#10131C')
