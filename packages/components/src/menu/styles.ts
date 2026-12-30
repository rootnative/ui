import type { MaterialTheme } from '@rootnative/core/material'
import { elevationStyle } from '@rootnative/utils'
import { StyleSheet } from 'react-native'
import type { ViewStyle } from 'react-native'
import type { MenuColorStyle, MenuVariant } from './types'

/**
 * MD3 menu metrics.
 * Source: androidx.compose.material3.MenuKt + MenuTokens —
 * `DropdownMenuItemDefaultMinWidth = 112.dp`,
 * `DropdownMenuItemDefaultMaxWidth = 280.dp`,
 * `DropdownMenuVerticalPadding = 8.dp`,
 * `DropdownMenuItemHorizontalPadding = 12.dp`,
 * `MenuListItemContainerHeight = 48.dp`,
 * `MenuTokens.ContainerShape = CornerExtraSmall` (4dp),
 * `MenuTokens.ContainerColor = surfaceContainer`,
 * `MenuTokens.ContainerElevation = Level2`,
 * `MenuTokens.ListItemLabelTextFont = LabelLarge`,
 * `MenuTokens.ListItemLabelTextColor = onSurface`,
 * `MenuTokens.ListItemLeadingIconColor = onSurfaceVariant`,
 * `MenuTokens.ListItemTrailingIconColor = onSurfaceVariant`.
 */
export const MENU_MIN_WIDTH = 112
export const MENU_MAX_WIDTH = 280
export const MENU_VERTICAL_PADDING = 8
export const MENU_ITEM_HORIZONTAL_PADDING = 12
export const MENU_ITEM_HEIGHT = 48
export const MENU_ITEM_ICON_SIZE = 24

/**
 * MD3 Expressive vertical menu metrics.
 * Source: androidx.compose.material3 `SegmentedMenuTokens` 24.1.2, with
 * `MenuDefaults` and `Menu.kt` —
 * `ContainerShape = CornerLarge`, `GroupContainerColor = SurfaceContainerLow`,
 * `DropdownMenuGroupVerticalPadding = 2.dp`,
 * `DropdownMenuSelectableItemPadding = 4.dp` (the item inset),
 * `Item = 44.dp`, `ItemLeadingSpace = ItemTrailingSpace = 16.dp` from the
 * group edge (the inset plus 12), `ItemTopSpace = ItemBottomSpace = 8.dp`,
 * `ItemBetweenSpace = 12.dp`, `ItemLabelTextFont = BodyLarge`,
 * `ItemTrailingSupportingTextFont = LabelSmall`,
 * `ItemLeadingIconSize = ItemTrailingIconSize = 20.dp`,
 * `ItemShape = CornerExtraSmall`, `ItemSelectedShape = CornerMedium`, and
 * `CornerMedium` outer corners on the first and the last item
 * (`MenuDefaults.leadingItemShape`, `trailingItemShape`).
 * With supporting text: `ItemSupportingTextFont = BodyMedium`, and the item
 * inset is 2.dp more at the top and the bottom
 * (`DropdownMenuSelectableItemWithSupportTexPadding`).
 *
 * Where the Compose code still differs from the tokens (each place is marked
 * "TODO replace with token"), these values follow the tokens.
 */
export const VERTICAL_MENU_VERTICAL_PADDING = 2
export const VERTICAL_MENU_ITEM_INSET = 4
export const VERTICAL_MENU_ITEM_HEIGHT = 44
export const VERTICAL_MENU_ITEM_HORIZONTAL_PADDING = 12
export const VERTICAL_MENU_ITEM_VERTICAL_PADDING = 8
export const VERTICAL_MENU_ITEM_GAP = 12
export const VERTICAL_MENU_ITEM_ICON_SIZE = 20
export const VERTICAL_MENU_SUPPORTING_TEXT_INSET = 2

/**
 * MD3 Expressive menu groups.
 * Source: androidx.compose.material3 `MenuDefaults` and `Menu.kt` —
 * `GroupSpacing = SegmentedMenuTokens.SegmentedGap = 2.dp`,
 * `leadingGroupShape` = `CornerLarge` top and `CornerSmall` bottom,
 * `middleGroupShape = SegmentedMenuTokens.GroupShape = CornerSmall`,
 * `trailingGroupShape` = `CornerSmall` top and `CornerLarge` bottom,
 * `DropdownMenuGroupLabel`: `labelLarge` (the Compose code, no token yet),
 * `DropdownMenuGroupDefaultMinHeight = 32.dp`,
 * `DropdownMenuGroupLabelHorizontalPadding` = 12.dp start and 4.dp end.
 */
export const VERTICAL_MENU_GROUP_GAP = 2
export const VERTICAL_MENU_GROUP_LABEL_MIN_HEIGHT = 32
export const VERTICAL_MENU_GROUP_LABEL_PADDING_START = 12
export const VERTICAL_MENU_GROUP_LABEL_PADDING_END = 4

export interface VerticalMenuPalette {
  /** A group surface, or the menu surface of one group. */
  container: string
  /** The group label. */
  label: string
  /**
   * The content of an item, or `undefined` for the standard pair: `onSurface`
   * for the label and `onSurfaceVariant` for the icons and the trailing text.
   */
  content: string | undefined
  /** The content color of a disabled item, which the item dims to 38%. */
  disabledContent: string
  selectedContainer: string
  selectedContent: string
}

/**
 * The colors of a vertical menu.
 * Source: androidx.compose.material3 `StandardMenuTokens` and
 * `VibrantMenuTokens` 2.0 — `ContainerColor`, `ItemLabelTextColor`,
 * `ItemLeadingIconColor`, `ItemTrailingSupportingTextColor`,
 * `ItemDisabledLabelTextColor`, `ItemSelectedContainerColor` and
 * `ItemSelectedLabelTextColor`. The group label takes the content color of
 * its surface (`contentColorFor` in `DropdownMenuGroup`).
 *
 * `VibrantMenuTokens` has no disabled selected container. A disabled selected
 * item takes the selected colors at 38%, the same as the standard tokens.
 */
export function verticalMenuPalette(
  theme: MaterialTheme,
  colorStyle: MenuColorStyle,
): VerticalMenuPalette {
  const { colors } = theme
  if (colorStyle === 'vibrant') {
    return {
      container: colors.tertiaryContainer,
      label: colors.onTertiaryContainer,
      content: colors.onTertiaryContainer,
      disabledContent: colors.onTertiaryContainer,
      selectedContainer: colors.tertiary,
      selectedContent: colors.onTertiary,
    }
  }
  return {
    container: colors.surfaceContainerLow,
    label: colors.onSurface,
    content: undefined,
    disabledContent: colors.onSurface,
    selectedContainer: colors.tertiaryContainer,
    selectedContent: colors.onTertiaryContainer,
  }
}

export const ITEM_FOCUS_RING_INSET = 2
const ITEM_FOCUS_RING_WIDTH = 3

/**
 * A scroll view clips what it holds, the shadow of each group too. In a menu
 * of groups, the groups sit this far inside the scroll view, and the scroll
 * view reaches this far past the menu box. So the shadows fit, and the
 * groups stay where the menu box is.
 */
export function groupShadowRoom(theme: MaterialTheme) {
  const { shadowRadius, shadowOffset } = theme.elevation.level2
  return shadowRadius + Math.abs(shadowOffset.height)
}

/**
 * `stacked` is a vertical menu of two or more groups. Its surface is a clear
 * column, and each group draws its own surface. `scrolls` is a stacked menu
 * whose groups are taller than the menu: it keeps the shadow room at the
 * sides only.
 */
export function createMenuStyles(
  theme: MaterialTheme,
  containerColor: string | undefined,
  variant: MenuVariant,
  colorStyle: MenuColorStyle,
  stacked: boolean,
  scrolls: boolean,
) {
  const isVertical = variant === 'vertical'
  const corner = isVertical
    ? theme.shape.cornerLarge
    : theme.shape.cornerExtraSmall
  const defaultContainerColor = isVertical
    ? verticalMenuPalette(theme, colorStyle).container
    : theme.colors.surfaceContainer
  const room = groupShadowRoom(theme)
  return StyleSheet.create({
    // Absolute-fills the portal layer, giving the anchor-relative surface a
    // coordinate space and the dismiss region something to cover.
    layer: {
      ...StyleSheet.absoluteFill,
    },
    // MD3 menus have no scrim — this is a transparent press target, not a dim.
    dismissRegion: {
      ...StyleSheet.absoluteFill,
    },
    surface: stacked
      ? {
          position: 'absolute',
          minWidth: MENU_MIN_WIDTH,
          maxWidth: MENU_MAX_WIDTH,
        }
      : {
          position: 'absolute',
          minWidth: MENU_MIN_WIDTH,
          maxWidth: MENU_MAX_WIDTH,
          borderRadius: corner,
          backgroundColor: containerColor ?? defaultContainerColor,
          ...elevationStyle(theme.elevation.level2),
        },
    // `flexShrink` is what makes the height cap work. The cap sits on the
    // surface, not here: a ScrollView reports its content height to its parent,
    // so a cap applied only to the ScrollView leaves the surface free to grow to
    // the full content height and run off screen. With the surface bounded, the
    // ScrollView shrinks into it and its content overflows into a real scroll.
    //
    // The rounding is repeated here, and the clip lives here rather than on the
    // surface: a first/last item's state layer would otherwise paint square over
    // the surface's corners, and `overflow: 'hidden'` on the surface would clip
    // the iOS elevation shadow that sits on the same view.
    list: stacked
      ? {
          flexShrink: 1,
          marginHorizontal: -room,
          marginVertical: scrolls ? 0 : -room,
        }
      : {
          flexShrink: 1,
          borderRadius: corner,
          overflow: 'hidden',
        },
    // MD3's 8dp block padding scrolls with the items, so the surface carries
    // none of it and the list's maxHeight is the whole vertical budget.
    listContent: stacked
      ? {
          paddingHorizontal: room,
          paddingVertical: scrolls ? 0 : room,
          gap: VERTICAL_MENU_GROUP_GAP,
        }
      : {
          paddingVertical: isVertical
            ? VERTICAL_MENU_VERTICAL_PADDING
            : MENU_VERTICAL_PADDING,
        },
  })
}

function corners(top: number, bottom: number) {
  return {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
  }
}

export function createMenuGroupStyles(
  theme: MaterialTheme,
  containerColor: string | undefined,
  colorStyle: MenuColorStyle,
) {
  const large = theme.shape.cornerLarge
  const small = theme.shape.cornerSmall
  const palette = verticalMenuPalette(theme, colorStyle)
  return StyleSheet.create({
    // A group surface doesn't clip: its items keep inside the corners with
    // their own shapes, and a clip would take the iOS shadow away.
    surface: {
      backgroundColor: containerColor ?? palette.container,
      paddingVertical: VERTICAL_MENU_VERTICAL_PADDING,
      ...elevationStyle(theme.elevation.level2),
    },
    first: corners(large, small),
    middle: corners(small, small),
    last: corners(small, large),
    single: corners(large, large),
    // A row, as the item content is: react-native-web gives a text
    // `dir="auto"`, so a text that fills the width aligns by its own script,
    // not by the page. In a row it is as wide as its content, at the start.
    // The side padding is in `MenuGroup`, through `resolveLogicalKey`.
    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: VERTICAL_MENU_GROUP_LABEL_MIN_HEIGHT,
    },
    label: {
      ...theme.typography.labelLarge,
      color: palette.label,
      flexShrink: 1,
    },
  })
}

export function createMenuItemStyles(
  theme: MaterialTheme,
  contentColor: string | undefined,
  variant: MenuVariant,
) {
  const isVertical = variant === 'vertical'
  return StyleSheet.create({
    // No `flexGrow` in an item. React Native's default layout conformance
    // keeps a legacy Yoga rule: a `flexGrow` child grows a row that is as
    // wide as its content to all the width it can get, so every menu opened
    // at its 280dp maximum. The item is a column, so the content row
    // stretches to the menu width only after the menu has its width, and the
    // trailing content takes the free space with an auto start margin.
    // The vertical item sits 4dp in from each side of the menu, so its own
    // minimum width is the menu minimum less the two insets.
    container: isVertical
      ? {
          justifyContent: 'center',
          minHeight: VERTICAL_MENU_ITEM_HEIGHT,
          minWidth: MENU_MIN_WIDTH - 2 * VERTICAL_MENU_ITEM_INSET,
          marginHorizontal: VERTICAL_MENU_ITEM_INSET,
          paddingHorizontal: VERTICAL_MENU_ITEM_HORIZONTAL_PADDING,
          paddingVertical: VERTICAL_MENU_ITEM_VERTICAL_PADDING,
        }
      : {
          justifyContent: 'center',
          minHeight: MENU_ITEM_HEIGHT,
          minWidth: MENU_MIN_WIDTH,
          paddingHorizontal: MENU_ITEM_HORIZONTAL_PADDING,
        },
    withSupportingText: {
      marginVertical: VERTICAL_MENU_SUPPORTING_TEXT_INSET,
    },
    interactiveContainer: {
      cursor: 'pointer',
    },
    disabledContainer: {
      cursor: 'auto',
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: isVertical ? VERTICAL_MENU_ITEM_GAP : MENU_ITEM_HORIZONTAL_PADDING,
    },
    // Label and both icons dim together — MD3's disabled treatment, never
    // derived from `containerColor` / `contentColor`.
    disabledContent: {
      opacity: theme.stateLayer.disabledOpacity,
    },
    label: {
      ...(isVertical
        ? theme.typography.bodyLarge
        : theme.typography.labelLarge),
      color: contentColor ?? theme.colors.onSurface,
      flexShrink: 1,
    },
    trailingText: {
      ...(isVertical
        ? theme.typography.labelSmall
        : theme.typography.labelLarge),
      color: contentColor ?? theme.colors.onSurfaceVariant,
    },
    // The label and the supporting text. It shrinks in the row so the
    // supporting text wraps inside the menu width; it doesn't grow (see
    // `container`).
    labelColumn: {
      flexShrink: 1,
    },
    supportingText: {
      ...theme.typography.bodyMedium,
      color: contentColor ?? theme.colors.onSurfaceVariant,
    },
    // The slot of a selected icon that grows in. It clips the icon while it
    // is narrower than the icon. `flex-start` keeps the icon at its own
    // width: a stretched child would take the narrow width of the slot.
    growingIconSlot: {
      overflow: 'hidden',
      alignItems: 'flex-start',
    },
    focusRing: {
      position: 'absolute',
      top: ITEM_FOCUS_RING_INSET,
      left: ITEM_FOCUS_RING_INSET,
      right: ITEM_FOCUS_RING_INSET,
      bottom: ITEM_FOCUS_RING_INSET,
      borderWidth: ITEM_FOCUS_RING_WIDTH,
      borderColor: theme.colors.secondary,
      borderRadius: theme.shape.cornerExtraSmall,
    },
  })
}

/**
 * Pushes the trailing text, or the trailing icon with no text, to the end of
 * the row. The caller resolves the key against the layout direction on each
 * render: react-native-web resolves a logical key, such as `marginStart`, as
 * LTR under `<html dir="rtl">`, also in a `StyleSheet.create` style.
 */
export function trailingStartStyle(marginStartKey: string): ViewStyle {
  return { [marginStartKey]: 'auto' }
}
