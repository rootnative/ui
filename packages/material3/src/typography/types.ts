import type { Colors, Typography } from '@rootnative/core/material'

/**
 * Material Design 3 type scale role.
 *
 * Derived from the theme's `Typography` map, not hand-listed — the two used to
 * drift, and the 15 `*Emphasized` styles were unreachable through the `variant`
 * prop while existing at runtime. A token added to the theme is a variant here
 * with no second edit.
 */
export type TypographyVariant = keyof Typography

/**
 * The color of a `Typography`: an MD3 color role of the theme, such as
 * `'onSurfaceVariant'`, or any color string, such as `'#6750A4'`.
 *
 * A role name follows the theme, so the text changes color with a light or
 * dark theme. `(string & {})` keeps the role names in the editor's
 * suggestions and still takes any string.
 */
export type TypographyColor = keyof Colors | (string & {})
