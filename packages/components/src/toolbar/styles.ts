import type { MaterialTheme } from '@rootnative/core'
import { elevationStyle } from '@rootnative/utils'
import { StyleSheet } from 'react-native'
import type { ToolbarColorStyle } from './types'

/**
 * MD3 floating toolbar metrics.
 * Source: androidx.compose.material3 `FloatingToolbarTokens` (41.1.19) —
 * `HorizontalContainerHeight` and `VerticalContainerWidth = 64.dp`,
 * `ContainerLeadingSpace` and
 * `ContainerTrailingSpace = 8.dp` on all four sides, `ContainerBetweenSpace =
 * 4.dp`, `ContainerShape = CornerFull`, `ContainerElevation = Level3`. The
 * Compose code still draws level 0 and no gap, with a `TODO` to read the
 * tokens. The library follows the tokens.
 */
export const FLOATING_TOOLBAR_SIZE = 64
export const FLOATING_TOOLBAR_PADDING = 8
export const FLOATING_TOOLBAR_GAP = 4

/**
 * The MD3 distance from a floating toolbar to the screen edge:
 * `HorizontalContainerExternalSpace = 16.dp` and
 * `VerticalContainerExternalSpace = 24.dp`. Hide on scroll moves the toolbar
 * by this distance, beyond its own size.
 */
export const FLOATING_TOOLBAR_SCREEN_OFFSET = 16
export const FLOATING_TOOLBAR_VERTICAL_SCREEN_OFFSET = 24

/**
 * MD3 docked toolbar metrics.
 * Source: androidx.compose.material3 `DockedToolbarTokens` (41.1.19) and
 * `BottomAppBarDefaults` — `ContainerHeight = 64.dp`, `ContainerLeadingSpace`
 * and `ContainerTrailingSpace = 16.dp`, `ContainerMinSpacing = 4.dp`,
 * `ContainerMaxSpacing = 32.dp` (the fixed arrangement),
 * `ContainerShape = CornerNone`, and `ContainerElevation = 0.dp`.
 */
export const DOCKED_TOOLBAR_HEIGHT = 64
export const DOCKED_TOOLBAR_PADDING = 16
export const DOCKED_TOOLBAR_MIN_GAP = 4
export const DOCKED_TOOLBAR_FIXED_GAP = 32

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
    floating: {
      alignItems: 'center',
      alignSelf: 'flex-start',
      padding: FLOATING_TOOLBAR_PADDING,
      gap: FLOATING_TOOLBAR_GAP,
      borderRadius: theme.shape.cornerFull,
      backgroundColor: containerColor,
      ...elevationStyle(theme.elevation.level3),
    },
    floatingHorizontal: {
      flexDirection: 'row',
      minHeight: FLOATING_TOOLBAR_SIZE,
    },
    floatingVertical: {
      flexDirection: 'column',
      minWidth: FLOATING_TOOLBAR_SIZE,
    },
    docked: {
      alignSelf: 'stretch',
      backgroundColor: containerColor,
    },
    // In `space-between`, the gap is the smallest space between two items.
    dockedRow: {
      height: DOCKED_TOOLBAR_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: DOCKED_TOOLBAR_PADDING,
      gap: DOCKED_TOOLBAR_MIN_GAP,
    },
    dockedRowFixed: {
      justifyContent: 'center',
      gap: DOCKED_TOOLBAR_FIXED_GAP,
    },
    // With leading or trailing content, each slot carries its own gap, so a
    // closed slot leaves none.
    floatingWithSlots: {
      gap: 0,
    },
    middleHorizontal: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: FLOATING_TOOLBAR_GAP,
    },
    middleVertical: {
      flexDirection: 'column',
      alignItems: 'center',
      gap: FLOATING_TOOLBAR_GAP,
    },
  })
}

/** The leading and trailing slots of a floating toolbar. */
export const slotStyles = StyleSheet.create({
  clip: {
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  contentHorizontal: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: FLOATING_TOOLBAR_GAP,
  },
  contentVertical: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'column',
    alignItems: 'center',
    gap: FLOATING_TOOLBAR_GAP,
  },
  shown: {
    display: 'flex',
  },
  // Off the screen-reader tree, out of the tab order, and out of reach of a
  // touch once the slot is closed.
  hidden: {
    display: 'none',
  },
  spacer: {
    width: 0,
    height: 0,
  },
})
