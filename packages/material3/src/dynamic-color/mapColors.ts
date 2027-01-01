import type { SystemColors } from './types'

// A record, not an array: the compiler then rejects a missing role and an
// unknown one.
const SYSTEM_ROLES: Record<keyof SystemColors, true> = {
  primary: true,
  onPrimary: true,
  primaryContainer: true,
  onPrimaryContainer: true,
  primaryFixed: true,
  onPrimaryFixed: true,
  primaryFixedDim: true,
  onPrimaryFixedVariant: true,
  secondary: true,
  onSecondary: true,
  secondaryContainer: true,
  onSecondaryContainer: true,
  secondaryFixed: true,
  onSecondaryFixed: true,
  secondaryFixedDim: true,
  onSecondaryFixedVariant: true,
  tertiary: true,
  onTertiary: true,
  tertiaryContainer: true,
  onTertiaryContainer: true,
  tertiaryFixed: true,
  onTertiaryFixed: true,
  tertiaryFixedDim: true,
  onTertiaryFixedVariant: true,
  error: true,
  onError: true,
  errorContainer: true,
  onErrorContainer: true,
  background: true,
  onBackground: true,
  surface: true,
  surfaceDim: true,
  surfaceBright: true,
  surfaceContainerLowest: true,
  surfaceContainerLow: true,
  surfaceContainer: true,
  surfaceContainerHigh: true,
  surfaceContainerHighest: true,
  onSurface: true,
  surfaceVariant: true,
  onSurfaceVariant: true,
  outline: true,
  outlineVariant: true,
  surfaceTint: true,
  scrim: true,
  inverseSurface: true,
  inverseOnSurface: true,
  inversePrimary: true,
}

export const SYSTEM_ROLE_NAMES = Object.keys(
  SYSTEM_ROLES,
) as (keyof SystemColors)[]

const RGBA_HEX = /^#[0-9a-f]{8}$/i

/**
 * Turns one palette of the native module, with `#RRGGBBAA` values, into theme
 * colors. An opaque color loses its `FF`, so it has the `#RRGGBB` form of the
 * built-in themes. Returns `null` when a role is missing or isn't such a
 * value, so a palette that this package can't read never gets into a theme.
 */
export function mapColors(palette: unknown): SystemColors | null {
  if (typeof palette !== 'object' || palette === null) return null
  const source = palette as Record<string, unknown>
  const colors = {} as SystemColors
  for (const role of SYSTEM_ROLE_NAMES) {
    const value = source[role]
    if (typeof value !== 'string' || !RGBA_HEX.test(value)) return null
    colors[role] = /ff$/i.test(value) ? value.slice(0, 7) : value
  }
  return colors
}
