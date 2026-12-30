import type { MaterialTheme } from '@rootnative/core/material'
import { elevationStyle } from '@rootnative/utils'
import { StyleSheet } from 'react-native'

/**
 * MD3 navigation bar metrics.
 * Source: androidx.compose.material3 NavigationBarTokens /
 * NavigationBarVerticalItemTokens + NavigationBar.kt —
 * `ContainerColor = surfaceContainer`, `ContainerElevation = Level2`,
 * `TallContainerHeight = 80.dp` (what compose's `NavigationBar` uses;
 * `ContainerHeight = 64.dp` is the Expressive short bar, a 1.x variant),
 * `ActiveIndicatorWidth = 56.dp`, `ActiveIndicatorHeight = 32.dp`,
 * `ItemActiveIndicatorShape = CornerFull`,
 * `ItemActiveIndicatorColor = secondaryContainer`,
 * `ItemActiveIconColor = onSecondaryContainer`,
 * `ItemActiveLabelTextColor = secondary`,
 * `ItemInactiveIconColor / ItemInactiveLabelTextColor = onSurfaceVariant`,
 * `LabelTextFont = LabelMedium`, `IconSize = 24.dp`,
 * `NavigationBarIndicatorToLabelPadding = 4.dp`,
 * `NavigationBarItemHorizontalPadding = 8.dp`, `ItemBetweenSpace = 0.dp`.
 *
 * The 1.0 plan pinned the pre-Expressive anatomy — a 64dp-wide indicator and
 * an `onSurface` active label. The current androidx tokens are
 * Expressive-updated (56dp pill, `secondary` label), and Expressive wins per
 * the audit convention.
 */

/**
 * The height of the navigation bar in dp, without the bottom inset. Pass it to
 * `useSnackbarOffset` where you render the bar, so a snackbar shows above the
 * bar and not on it: `useSnackbarOffset(NAVIGATION_BAR_HEIGHT)`.
 */
export const NAVIGATION_BAR_HEIGHT = 80
export const NAV_ITEM_ICON_SIZE = 24
export const NAV_INDICATOR_WIDTH = 56
export const NAV_INDICATOR_HEIGHT = 32
export const NAV_INDICATOR_LABEL_GAP = 4
export const NAV_ITEM_HORIZONTAL_PADDING = 8

/**
 * The largest text scale of a destination label. A label is one line in an
 * equal part of the bar, or in the 80dp of a rail, so at a larger scale most
 * labels end in "…". 1.3 is Android's "Largest" text size, close to the
 * largest standard text size of iOS. Above it, the label keeps this size.
 */
export const NAV_LABEL_MAX_FONT_SCALE = 1.3

/**
 * MD3 navigation rail item metrics, for the same `NavigationItem` placed in a
 * rail. Source: androidx.compose.material3 NavigationRailTokens +
 * NavigationRail.kt — `ContainerWidth = 80.dp` (also the item width),
 * `NavigationRailItemHeight = 56.dp` (the item's minimum height),
 * `NoLabelActiveIndicatorHeight = 56.dp` (the indicator size when labels are
 * hidden), `NavigationRailItemVerticalPadding = 4.dp` (under the label).
 * The indicator, icon, and label tokens are the ones above.
 *
 * Compose places a labelled item's indicator at its top edge, so a
 * `labelMedium` label gives 32 + 4 + 16 + 4 = 56dp, and an item with no
 * label is its 56dp indicator. Padding at both ends made the items 60dp and
 * 64dp, and a phone in landscape lost a destination to the bottom inset.
 */
export const NAV_RAIL_ITEM_WIDTH = 80
export const NAV_RAIL_ITEM_HEIGHT = 56
export const NAV_RAIL_ITEM_VERTICAL_PADDING = 4
export const NAV_RAIL_NO_LABEL_INDICATOR_SIZE = 56

/** Where a `NavigationItem` sits: the horizontal bar or the vertical rail. */
export type NavigationItemPlacement = 'bar' | 'rail'

/** Focus-ring geometry, matching the rest of the library. */
const FOCUS_RING_OFFSET = 2
const FOCUS_RING_WIDTH = 3

export interface NavigationBarColors {
  /** Inactive icon + label. */
  content: string
  /** Active icon. */
  selectedIcon: string
  /** Active label. */
  selectedLabel: string
  /** Active indicator pill. */
  indicator: string
}

export function getNavigationBarColors(
  theme: MaterialTheme,
  contentColor?: string,
  selectedContentColor?: string,
  indicatorColor?: string,
): NavigationBarColors {
  return {
    content: contentColor ?? theme.colors.onSurfaceVariant,
    selectedIcon: selectedContentColor ?? theme.colors.onSecondaryContainer,
    selectedLabel: selectedContentColor ?? theme.colors.secondary,
    indicator: indicatorColor ?? theme.colors.secondaryContainer,
  }
}

export function createNavigationBarStyles(
  theme: MaterialTheme,
  containerColor?: string,
) {
  return StyleSheet.create({
    root: {
      backgroundColor: containerColor ?? theme.colors.surfaceContainer,
      ...elevationStyle(theme.elevation.level2),
    },
    row: {
      flexDirection: 'row',
      alignItems: 'stretch',
      height: NAVIGATION_BAR_HEIGHT,
    },
  })
}

export function createNavigationItemStyles(
  theme: MaterialTheme,
  selected: boolean,
  colors: NavigationBarColors,
  placement: NavigationItemPlacement = 'bar',
  labelVisible = true,
) {
  const inRail = placement === 'rail'
  // A rail with no labels grows the indicator to a 56dp circle
  // (`NoLabelActiveIndicatorHeight`); the bar keeps its 56×32 pill in every
  // label mode.
  const indicatorHeight =
    inRail && !labelVisible
      ? NAV_RAIL_NO_LABEL_INDICATOR_SIZE
      : NAV_INDICATOR_HEIGHT

  return StyleSheet.create({
    // In the bar, `ItemBetweenSpace` is 0: destinations split the row equally
    // and meet edge to edge, so the whole 80dp band is pressable. In the rail
    // each destination is an 80dp-wide block, 56dp tall, with its padding
    // under the label only.
    container: inRail
      ? {
          width: NAV_RAIL_ITEM_WIDTH,
          minHeight: NAV_RAIL_ITEM_HEIGHT,
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: labelVisible ? NAV_RAIL_ITEM_VERTICAL_PADDING : 0,
        }
      : {
          flexGrow: 1,
          flexShrink: 1,
          flexBasis: 0,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: NAV_ITEM_HORIZONTAL_PADDING,
        },
    interactiveContainer: {
      cursor: 'pointer',
    },
    disabledContainer: {
      cursor: 'auto',
    },
    content: {
      alignItems: 'center',
      gap: NAV_INDICATOR_LABEL_GAP,
    },
    disabledContent: {
      opacity: theme.stateLayer.disabledOpacity,
    },
    // The pill is laid out at full indicator size whether or not the
    // destination is active — the indicator and state layer paint inside it,
    // so activation never shifts the icon.
    pill: {
      width: NAV_INDICATOR_WIDTH,
      height: indicatorHeight,
      borderRadius: theme.shape.cornerFull,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // Width and `left` animate from NavigationItem, so only the vertical
    // insets are static.
    indicator: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      borderRadius: theme.shape.cornerFull,
      backgroundColor: colors.indicator,
    },
    stateLayer: {
      ...StyleSheet.absoluteFill,
      borderRadius: theme.shape.cornerFull,
    },
    label: {
      ...theme.typography.labelMedium,
      color: selected ? colors.selectedLabel : colors.content,
      textAlign: 'center',
    },
    focusRing: {
      position: 'absolute',
      top: -FOCUS_RING_OFFSET,
      left: -FOCUS_RING_OFFSET,
      right: -FOCUS_RING_OFFSET,
      bottom: -FOCUS_RING_OFFSET,
      borderWidth: FOCUS_RING_WIDTH,
      borderColor: theme.colors.secondary,
      borderRadius: theme.shape.cornerFull,
    },
  })
}
