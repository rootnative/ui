import type { Colors } from '@rootnative/core/material'

/**
 * The Material Design 3 color roles that Android gives. Android has no
 * `shadow` role, so that role stays as your theme sets it.
 */
export type SystemColors = Omit<Colors, 'shadow'>

/** The system colors for the light and for the dark color scheme. */
export interface SystemColorPair {
  light: SystemColors
  dark: SystemColors
}
