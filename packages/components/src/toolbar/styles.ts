import type { MaterialTheme } from '@rootnative/core'
import { elevationStyle } from '@rootnative/utils'
import { StyleSheet } from 'react-native'
import type { ToolbarColorStyle } from './types'

/**
 * MD3 floating toolbar metrics.
 * Source: androidx.compose.material3 `FloatingToolbarTokens` (41.1.19) —
 * `HorizontalContainerHeight = 64.dp`, `ContainerLeadingSpace` and
 * `ContainerTrailingSpace = 8.dp` on all four sides, `ContainerBetweenSpace =
 * 4.dp`, `ContainerShape = CornerFull`, `ContainerElevation = Level3`. The
 * Compose code still draws level 0 and no gap, with a `TODO` to read the
 * tokens. The library follows the tokens.
 */
export const FLOATING_TOOLBAR_SIZE = 64
export const FLOATING_TOOLBAR_PADDING = 8
export const FLOATING_TOOLBAR_GAP = 4

/** The colors of one MD3 toolbar color style. */
export interface ToolbarColors {
  container: string
  content: string
  selectedContainer: string
  selectedContent: string
}

/**
 * Source: androidx.compose.material3 `StandardToolbarTokens` and
 * `VibrantToolbarTokens` (41.1.19): `ContainerColor`, `IconColor`,
 * `SelectedButtonContainerColor` and `SelectedIconColor`.
 */
export function getToolbarColors(
  theme: MaterialTheme,
  colorStyle: ToolbarColorStyle,
): ToolbarColors {
  if (colorStyle === 'vibrant') {
    return {
      container: theme.colors.primaryContainer,
      content: theme.colors.onPrimaryContainer,
      selectedContainer: theme.colors.surfaceContainer,
      selectedContent: theme.colors.onSurface,
    }
  }

  return {
    container: theme.colors.surfaceContainer,
    content: theme.colors.onSurfaceVariant,
    selectedContainer: theme.colors.secondaryContainer,
    selectedContent: theme.colors.onSecondaryContainer,
  }
}

export function createStyles(theme: MaterialTheme, containerColor: string) {
  return StyleSheet.create({
    // The pill doesn't clip: the padding keeps the content inside it, and a
    // clip would cut the shadow on iOS.
    root: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      minHeight: FLOATING_TOOLBAR_SIZE,
      padding: FLOATING_TOOLBAR_PADDING,
      gap: FLOATING_TOOLBAR_GAP,
      borderRadius: theme.shape.cornerFull,
      backgroundColor: containerColor,
      ...elevationStyle(theme.elevation.level3),
    },
  })
}
