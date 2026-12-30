import type { MaterialTheme } from '@rootnative/core/material'
import { elevationStyle } from '@rootnative/utils'
import { StyleSheet } from 'react-native'
import { focusRingBox } from '../internal/focusRing'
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
 * The FAB beside a floating toolbar.
 * Source: androidx.compose.material3 `FloatingToolbarFabTokens` (41.1.19) —
 * `ContainerWidth = 56.dp` with `IconSize = 24.dp`, `ContainerShape =
 * CornerLarge` and `ContainerElevation = Level1` while the toolbar is
 * expanded; `MediumContainerWidth = 80.dp` with `MediumIconSize = 28.dp`,
 * `MediumContainerShape = CornerLargeIncreased` (20, which the theme has no
 * key for: 1.25 × `cornerLarge`, so it follows the roundness) and
 * `MediumContainerElevation = Level2` while it is collapsed;
 * `BetweenSpace = 8.dp` to the toolbar. The toolbar elevation with a FAB is
 * level 1 expanded and level 0 collapsed, from
 * `FloatingToolbarDefaults.Container*ElevationWithFab` (no token).
 */
export const TOOLBAR_FAB_SIZE = 56
export const TOOLBAR_FAB_COLLAPSED_SIZE = 80
export const TOOLBAR_FAB_ICON_SIZE = 24
export const TOOLBAR_FAB_COLLAPSED_ICON_SIZE = 28
export const TOOLBAR_FAB_COLLAPSED_CORNER_RATIO = 1.25
export const TOOLBAR_FAB_GAP = 8
export const TOOLBAR_FAB_FOCUS_RING_OFFSET = 2
export const TOOLBAR_FAB_FOCUS_RING_WIDTH = 3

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
  fabContainer: string
  fabContent: string
}

/**
 * Source: androidx.compose.material3 `StandardToolbarTokens` and
 * `VibrantToolbarTokens` (41.1.19): `ContainerColor`, `IconColor`,
 * `SelectedButtonContainerColor` and `SelectedIconColor`; and
 * `FloatingToolbarFabTokens` for the FAB: `StandardContainerColor`,
 * `StandardIconColor`, `VibrantContainerColor` and `VibrantIconColor`. The
 * Compose code draws the standard FAB on `primaryContainer`; the library
 * follows the tokens.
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
      fabContainer: theme.colors.tertiaryContainer,
      fabContent: theme.colors.onTertiaryContainer,
    }
  }

  return {
    container: theme.colors.surfaceContainer,
    content: theme.colors.onSurfaceVariant,
    selectedContainer: theme.colors.secondaryContainer,
    selectedContent: theme.colors.onSecondaryContainer,
    fabContainer: theme.colors.secondaryContainer,
    fabContent: theme.colors.onSecondaryContainer,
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
    // With a FAB, the root draws no surface: the pill and the FAB each draw
    // their own. The root keeps the size of the collapsed FAB, so a collapse
    // moves nothing around it.
    fabGroup: {
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: TOOLBAR_FAB_GAP,
    },
    fabGroupHorizontal: {
      flexDirection: 'row',
      minHeight: TOOLBAR_FAB_COLLAPSED_SIZE,
    },
    fabGroupVertical: {
      flexDirection: 'column',
      minWidth: TOOLBAR_FAB_COLLAPSED_SIZE,
    },
    pillSlotHorizontal: {
      height: FLOATING_TOOLBAR_SIZE,
    },
    pillSlotVertical: {
      width: FLOATING_TOOLBAR_SIZE,
    },
    pillHorizontal: {
      position: 'absolute',
      top: 0,
      bottom: 0,
    },
    pillVertical: {
      position: 'absolute',
      left: 0,
      right: 0,
    },
    // The carrier draws the surface and the shadow, unclipped, because a
    // clipped view loses its own shadow on iOS. The clip above it hides the
    // content while the pill closes.
    pillCarrier: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: theme.shape.cornerFull,
      backgroundColor: containerColor,
    },
    pillClip: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: theme.shape.cornerFull,
      overflow: 'hidden',
    },
    pillContentHorizontal: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: FLOATING_TOOLBAR_PADDING,
      gap: FLOATING_TOOLBAR_GAP,
    },
    pillContentVertical: {
      flexDirection: 'column',
      alignItems: 'center',
      paddingVertical: FLOATING_TOOLBAR_PADDING,
      gap: FLOATING_TOOLBAR_GAP,
    },
    // The FAB slot keeps the 56dp of the expanded FAB on the axis of the
    // toolbar. The FAB grows past it toward the toolbar as it closes.
    fabSlotHorizontal: {
      width: TOOLBAR_FAB_SIZE,
      height: TOOLBAR_FAB_COLLAPSED_SIZE,
      justifyContent: 'center',
    },
    fabSlotVertical: {
      width: TOOLBAR_FAB_COLLAPSED_SIZE,
      height: TOOLBAR_FAB_SIZE,
      alignItems: 'center',
    },
  })
}

/** The FAB beside a floating toolbar. */
export function createFabStyles(theme: MaterialTheme) {
  return StyleSheet.create({
    frame: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    carrier: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
    button: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
    },
    disabled: {
      cursor: 'auto',
    },
    focusRing: focusRingBox(
      TOOLBAR_FAB_FOCUS_RING_OFFSET,
      TOOLBAR_FAB_FOCUS_RING_WIDTH,
      theme.colors.secondary,
    ),
  })
}

/**
 * The length of the track that holds the content of a closing part: a slot,
 * or the toolbar beside a FAB. On native, Yoga limits an absolute view with
 * one inset to the width of its parent, so content placed straight in a
 * closing clip measured narrower as the clip closed, and the part kept that
 * size. The content sits in a long, empty track instead and keeps its own
 * size. The clip hides the rest of the track.
 */
export const SLOT_TRACK_SIZE = 2048

/** The leading and trailing slots of a floating toolbar. */
export const slotStyles = StyleSheet.create({
  clip: {
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  trackHorizontal: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: SLOT_TRACK_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
  },
  trackVertical: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: SLOT_TRACK_SIZE,
    flexDirection: 'column',
    alignItems: 'center',
  },
  trackStart: {
    justifyContent: 'flex-start',
  },
  trackEnd: {
    justifyContent: 'flex-end',
  },
  contentHorizontal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: FLOATING_TOOLBAR_GAP,
  },
  contentVertical: {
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
