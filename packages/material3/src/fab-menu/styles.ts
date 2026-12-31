import type { MaterialTheme } from '@rootnative/core/material'
import { elevationStyle } from '@rootnative/utils'
import { StyleSheet } from 'react-native'
import {
  FAB_FOCUS_RING_OFFSET,
  FAB_FOCUS_RING_WIDTH,
  FAB_ICON_SIZES,
  FAB_SIZES,
  fabCorner,
} from '../fab/styles'
import { focusRingBox, focusRingOutset } from '../internal/focusRing'
import type { FABMenuSize, FABMenuVariant } from './types'

// androidx.compose.material3 `FabMenuBaselineTokens` (41.1.19) and the
// constants of `FloatingActionButtonMenu.kt`.

/** The close button: `CloseButtonContainerHeight` and `CloseButtonIconSize`. */
export const FAB_MENU_CLOSE_SIZE = 56
export const FAB_MENU_CLOSE_ICON_SIZE = 20
/** `CloseButtonBetweenSpace`: from the lowest item to the close button. */
export const FAB_MENU_CLOSE_GAP = 8
/** `ItemContainerHeight`, also the minimum width of an item. */
export const FAB_MENU_ITEM_HEIGHT = 56
/** `ItemBetweenSpace`. */
export const FAB_MENU_ITEM_GAP = 4
/** `ItemLeadingSpace` and `ItemTrailingSpace`. */
export const FAB_MENU_ITEM_PADDING = 24
export const FAB_MENU_ITEM_ICON_SIZE = 24
/** `ItemIconLabelSpace`. */
export const FAB_MENU_ITEM_ICON_GAP = 8

/**
 * Milliseconds between two items. Compose staggers the items with a
 * `SlowEffects` spring on the count of visible items, which shows six items
 * in about 140ms. A steady step of 25ms keeps that pace.
 */
export const FAB_MENU_STAGGER_INTERVAL = 25

/**
 * The inner track of an item is this wide, so the item content lays out at
 * its own width while the item around it is narrower.
 */
const ITEM_TRACK_WIDTH = 2048

export interface FABMenuColors {
  /** The FAB while the menu is closed, and its icon. */
  fab: string
  onFab: string
  /** The close button while the menu is open, and its icon. */
  close: string
  onClose: string
  /** `FabMenu*ContainerTokens`: the item container, its icon and label. */
  item: string
  onItem: string
}

export function fabMenuColors(
  theme: MaterialTheme,
  variant: FABMenuVariant,
): FABMenuColors {
  const { colors } = theme
  if (variant === 'secondary') {
    return {
      fab: colors.secondaryContainer,
      onFab: colors.onSecondaryContainer,
      close: colors.secondary,
      onClose: colors.onSecondary,
      item: colors.secondaryContainer,
      onItem: colors.onSecondaryContainer,
    }
  }
  if (variant === 'tertiary') {
    return {
      fab: colors.tertiaryContainer,
      onFab: colors.onTertiaryContainer,
      close: colors.tertiary,
      onClose: colors.onTertiary,
      item: colors.tertiaryContainer,
      onItem: colors.onTertiaryContainer,
    }
  }
  return {
    fab: colors.primaryContainer,
    onFab: colors.onPrimaryContainer,
    close: colors.primary,
    onClose: colors.onPrimary,
    item: colors.primaryContainer,
    onItem: colors.onPrimaryContainer,
  }
}

/** The FAB of a closed menu: the FAB of the same size. */
export function fabMenuToggleMetrics(theme: MaterialTheme, size: FABMenuSize) {
  return {
    side: FAB_SIZES[size],
    icon: FAB_ICON_SIZES[size],
    corner: fabCorner(theme, size),
  }
}

export const FAB_MENU_RING_OUTSET = focusRingOutset(FAB_FOCUS_RING_OFFSET)

export function createStyles(theme: MaterialTheme) {
  const label = theme.typography.titleMedium

  return StyleSheet.create({
    // The FAB comes first in the tree and shows at the bottom, so the focus
    // order and a screen reader go from the FAB to the items, top to bottom,
    // as in Compose.
    root: {
      flexDirection: 'column-reverse',
    },
    alignStart: {
      alignItems: 'flex-start',
    },
    alignEnd: {
      alignItems: 'flex-end',
    },
    items: {
      gap: FAB_MENU_ITEM_GAP,
      paddingBottom: FAB_MENU_CLOSE_GAP,
    },
    hidden: {
      display: 'none',
    },
    // The FAB keeps its place while it shrinks to the close button, which
    // stays at the top corner on the side of `align`.
    toggleBox: {
      justifyContent: 'flex-start',
    },
    toggleFrame: {
      overflow: 'visible',
    },
    // Carries the color and the shadow, behind the button: a clipped view's
    // own shadow is clipped away on iOS. The static level-3 shadow is the rest
    // baseline that `useShadow` then owns, as on the FAB.
    carrier: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      ...elevationStyle(theme.elevation.level3),
    },
    toggle: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      overflow: 'hidden',
      cursor: 'pointer',
    },
    iconLayer: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    focusRing: focusRingBox(
      FAB_FOCUS_RING_OFFSET,
      FAB_FOCUS_RING_WIDTH,
      theme.colors.secondary,
    ),
    itemRing: {
      ...focusRingBox(
        FAB_FOCUS_RING_OFFSET,
        FAB_FOCUS_RING_WIDTH,
        theme.colors.secondary,
      ),
      borderRadius: theme.shape.cornerFull,
    },
    item: {
      height: FAB_MENU_ITEM_HEIGHT,
      borderRadius: theme.shape.cornerFull,
      overflow: 'hidden',
      cursor: 'pointer',
    },
    itemTrack: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      width: ITEM_TRACK_WIDTH,
      flexDirection: 'row',
      alignItems: 'center',
    },
    itemTrackStart: {
      justifyContent: 'flex-start',
    },
    itemTrackEnd: {
      justifyContent: 'flex-end',
    },
    itemContent: {
      flexDirection: 'row',
      alignItems: 'center',
      height: FAB_MENU_ITEM_HEIGHT,
      minWidth: FAB_MENU_ITEM_HEIGHT,
      paddingHorizontal: FAB_MENU_ITEM_PADDING,
      gap: FAB_MENU_ITEM_ICON_GAP,
    },
    itemLabel: {
      fontFamily: label.fontFamily,
      fontSize: label.fontSize,
      lineHeight: label.lineHeight,
      fontWeight: label.fontWeight,
      letterSpacing: label.letterSpacing,
    },
  })
}
