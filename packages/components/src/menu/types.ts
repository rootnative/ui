import type { IconSource } from '@rootnative/utils'
import type { ReactNode } from 'react'
import type { StyleProp, TextStyle, ViewProps, ViewStyle } from 'react-native'

/** Side of the anchor the menu opens on when it fits there. */
export type MenuSide = 'top' | 'bottom'

/**
 * Cross-axis alignment against the anchor, in logical terms — `'start'` is the
 * anchor's left edge in LTR and its right edge in RTL.
 */
export type MenuAlign = 'start' | 'center' | 'end'

/**
 * The MD3 menu style. `'baseline'` is the original MD3 menu. `'vertical'` is
 * the MD3 Expressive menu.
 */
export type MenuVariant = 'baseline' | 'vertical'

/**
 * The colors of a vertical menu. `'standard'` is on the surface colors.
 * `'vibrant'` is on the tertiary colors, for more emphasis.
 */
export type MenuColorStyle = 'standard' | 'vibrant'

interface MenuCommonProps extends ViewProps {
  /**
   * The trigger. Rendered where the `<Menu>` sits in the tree, wrapped in a
   * measuring `View`.
   *
   * When `visible` is omitted the menu manages its own open state, and it needs
   * to hook the trigger's press: pass a single element that accepts `onPress`
   * (any Root Native pressable does). The element's own `onPress` still fires.
   */
  anchor: ReactNode
  /**
   * `Menu.Item`s, `Divider`s, or arbitrary content. A vertical menu also takes
   * `Menu.Group`s.
   */
  children?: ReactNode
  /**
   * Controlled visibility. Omit to let the menu open itself on an anchor press
   * and close itself on an outside press, an item press, or Android back.
   */
  visible?: boolean
  /**
   * Called when the menu closes — outside press, item press, or Android back.
   * Required to close a controlled menu; optional otherwise.
   */
  onDismiss?: () => void
  /**
   * Side of the anchor the menu prefers. It flips to the other side when it
   * does not fit and that side is roomier.
   * @default 'bottom'
   */
  side?: MenuSide
  /**
   * Cross-axis alignment against the anchor.
   * @default 'start'
   */
  align?: MenuAlign
  /**
   * Gap between the anchor edge and the menu, in dp.
   * @default 0
   */
  offset?: number
  /**
   * Minimum distance the menu keeps from every screen edge, in dp. The edges
   * are inside the safe-area insets, so the menu stays off the system bars.
   * @default 8
   */
  screenMargin?: number
  /**
   * Cap the menu's height in dp, scrolling past it. Only ever makes the menu
   * shorter: the space available on the resolved side still wins, since a menu
   * taller than that would put items where they cannot be seen. Reach for it
   * when a long menu *could* fill the screen but shouldn't — 30 items with room
   * for all of them is a wall of text, and `maxHeight={280}` reads better.
   */
  maxHeight?: number
  /**
   * Override the container (surface) color. The default is `surfaceContainer`,
   * or in the vertical variant `surfaceContainerLow` (`tertiaryContainer` when
   * vibrant). In a vertical menu of two or more groups, it colors each group.
   */
  containerColor?: string
  /**
   * Name of the `PortalHost` to render into. Defaults to the root host, which
   * is what puts the menu above every other layer.
   */
  hostName?: string
  /**
   * Style applied to the menu surface. In a vertical menu of two or more
   * groups, the surface is a clear column, and each group draws its own.
   */
  style?: StyleProp<ViewStyle>
  /** Style applied to the `View` wrapping the anchor. */
  anchorStyle?: StyleProp<ViewStyle>
  /**
   * Screen-reader label for the full-screen region that closes the menu on an
   * outside press.
   * @default 'Close menu'
   */
  dismissAccessibilityLabel?: string
  /** Test id applied to the menu surface. */
  testID?: string
}

/**
 * `colorStyle` belongs to the vertical menu, so the type rejects it on a
 * baseline menu.
 */
export type MenuProps = MenuCommonProps &
  (
    | {
        /**
         * The MD3 menu style. `'baseline'` has a 4dp corner, and its items
         * span the full width. `'vertical'`, the MD3 Expressive menu, has a
         * 16dp corner, and its items sit 4dp in from the edge with their own
         * rounded corners. In a vertical menu, the place of a `Menu.Item`
         * sets its corners, and the place of a `Menu.Group` sets the corners
         * of its surface. The menu sees an item or a group that is a direct
         * child, in an array, or in a fragment. An item inside another
         * component of yours takes the middle shape.
         * @default 'baseline'
         */
        variant?: 'baseline'
        colorStyle?: never
      }
    | {
        /**
         * The MD3 menu style. `'vertical'` is the MD3 Expressive menu.
         * @default 'baseline'
         */
        variant: 'vertical'
        /**
         * The colors of the vertical menu. `'standard'` puts the groups on
         * `surfaceContainerLow`, and a selected item on `tertiaryContainer`.
         * `'vibrant'` puts the groups on `tertiaryContainer`, with
         * `onTertiaryContainer` content, and a selected item on `tertiary`.
         * @default 'standard'
         */
        colorStyle?: MenuColorStyle
      }
  )

export interface MenuGroupProps extends ViewProps {
  /**
   * The group label, in `labelLarge`, above the items. A screen reader hears
   * it as the name of the group.
   */
  label?: string
  /** The `Menu.Item`s of the group, `Divider`s, or arbitrary content. */
  children?: ReactNode
  /**
   * Style applied to the group. In a menu of two or more groups, that is the
   * group surface.
   */
  style?: StyleProp<ViewStyle>
  /** Test id applied to the group. */
  testID?: string
}

interface MenuItemCommonProps {
  /** Item text. */
  label: string
  /**
   * Leading icon at 24dp, or 20dp in a vertical menu. Accepts a string name
   * (resolved via the theme's `iconResolver`), a pre-rendered element, or a
   * render function.
   */
  leadingIcon?: IconSource
  /**
   * Trailing icon at 24dp, or 20dp in a vertical menu. Mutually exclusive with
   * `trailingText` in practice.
   */
  trailingIcon?: IconSource
  /** Trailing text — a keyboard shortcut or a short status. */
  trailingText?: string
  /**
   * Supporting text under the label, in `bodyMedium`. It wraps when it is
   * longer than the menu is wide. Vertical menu only: a baseline menu ignores
   * it and warns in development.
   */
  supportingText?: string
  /**
   * Leading icon at 20dp while the item is selected or checked. With a
   * `leadingIcon`, it replaces that icon while the item is selected. With no
   * `leadingIcon`, it grows in and fades in on selection, and the label moves
   * to make room. Vertical menu only: a baseline menu ignores it and warns in
   * development.
   */
  selectedLeadingIcon?: IconSource
  /** Called when the item is pressed. */
  onPress?: () => void
  /**
   * Whether pressing the item closes the menu. Set `false` for an item that
   * toggles something and should stay open.
   * @default true
   */
  closeOnPress?: boolean
  /** Greys the item out at 38% and stops it responding. */
  disabled?: boolean
  /**
   * Override the item's container background. Hover/press/focus state-layer
   * colors are derived from it automatically. It also replaces the container
   * of a selected or checked item.
   */
  containerColor?: string
  /**
   * Override every piece of content the item renders — label, both icons, and
   * trailing text — and the state-layer colors derived from it. Defaults are
   * `onSurface` for the label and `onSurfaceVariant` for the rest, or
   * `onTertiaryContainer` for all of it in a vibrant menu. On a selected or
   * checked item, all of it is `onSecondaryContainer`, or
   * `onTertiaryContainer` in a vertical menu (`onTertiary` when vibrant).
   */
  contentColor?: string
  /** Style applied to the label `Text` only — does not affect the icons. */
  labelStyle?: StyleProp<TextStyle>
  /**
   * Style applied to the item container. Static form only — the function form
   * `(state) => style` is not supported because the item drives its background
   * through Reanimated. Use `containerColor` / `contentColor` instead.
   */
  style?: StyleProp<ViewStyle>
  /** Test id applied to the item container. */
  testID?: string
}

/**
 * `selected` and `checked` are two kinds of choice, so an item takes one or
 * the other. Each is controlled only: the items unmount when the menu closes,
 * so state kept in an item would reset on the next open.
 */
export type MenuItemProps = MenuItemCommonProps &
  (
    | {
        /**
         * Makes the item one choice of a single-choice group, such as a sort
         * order. `true` draws the MD3 selected item: `secondaryContainer`, or
         * in a vertical menu `tertiaryContainer` (`tertiary` when vibrant)
         * with 12dp corners. A screen
         * reader hears the state through `aria-checked`, and the web
         * renders `role="menuitemradio"`. Set it on every item of the group,
         * `false` on the others.
         */
        selected?: boolean
        checked?: never
      }
    | {
        /**
         * Makes the item an on/off setting, such as "Show hidden files".
         * `true` draws the same selected item as `selected`. A screen reader
         * hears the state through `aria-checked`, and the web renders
         * `role="menuitemcheckbox"`. Flip it in `onPress`.
         */
        checked?: boolean
        selected?: never
      }
  )
