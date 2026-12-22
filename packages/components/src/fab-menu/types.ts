import type { IconSource } from '@rootnative/utils'
import type { ReactNode } from 'react'
import type {
  PressableProps,
  StyleProp,
  TextStyle,
  ViewProps,
  ViewStyle,
} from 'react-native'

/**
 * Size of the FAB that opens the menu, per MD3: `baseline` 56dp, `medium`
 * 80dp, `large` 96dp. Open, it is always the 56dp close button.
 */
export type FABMenuSize = 'baseline' | 'medium' | 'large'

/**
 * Color set of the menu. `primary`: the FAB is `primaryContainer`, the close
 * button `primary`, the items `primaryContainer`. `secondary` and `tertiary`
 * take the same roles of their own color.
 */
export type FABMenuVariant = 'primary' | 'secondary' | 'tertiary'

/** The edge that the items and the close button line up with. */
export type FABMenuAlign = 'start' | 'end'

export interface FABMenuProps extends Omit<ViewProps, 'children' | 'style'> {
  /** Icon of the FAB while the menu is closed. */
  icon: IconSource
  /**
   * Icon of the close button while the menu is open.
   * @default 'close'
   */
  closeIcon?: IconSource
  /**
   * Accessible name of the FAB that opens and closes the menu, for example
   * "Actions". The FAB also reports whether the menu is open.
   */
  accessibilityLabel: string
  /** Controlled open state. Pass it with `onOpenChange`. */
  open?: boolean
  /**
   * The open state of an uncontrolled menu on mount.
   * @default false
   */
  defaultOpen?: boolean
  /**
   * Called with the next open state when the FAB is pressed, when an item is
   * pressed (the menu closes), on Escape on the web, and on the Android back
   * button while the menu is open.
   */
  onOpenChange?: (open: boolean) => void
  /**
   * Size of the FAB while the menu is closed.
   * @default 'baseline'
   */
  size?: FABMenuSize
  /**
   * Color set of the FAB, the close button and the items.
   * @default 'primary'
   */
  variant?: FABMenuVariant
  /**
   * The edge that the items and the close button line up with. Place the
   * menu at the same edge of the screen.
   * @default 'end'
   */
  align?: FABMenuAlign
  /**
   * Container color of the FAB and of the close button. With it, the color
   * stays the same while the menu opens. State-layer colors are derived.
   */
  containerColor?: string
  /** Icon color of the FAB and of the close button. */
  contentColor?: string
  /**
   * Style of the menu. Place it with `position`, the insets and the margins,
   * for example at the bottom end of the screen.
   */
  style?: StyleProp<ViewStyle>
  /**
   * The `FABMenu.Item` elements, top to bottom. MD3 shows up to six. They
   * count when they are direct children, in an array, or in a fragment.
   */
  children?: ReactNode
}

export interface FABMenuItemProps extends Omit<
  PressableProps,
  'children' | 'onPress' | 'style' | 'accessibilityLabel' | 'disabled'
> {
  /** Icon in front of the label. */
  icon: IconSource
  /** The label, also the accessible name unless `accessibilityLabel` is set. */
  label: string
  /** Called on press. Then the menu closes. */
  onPress?: () => void
  /**
   * Override the container color of the item. State-layer colors are
   * derived.
   */
  containerColor?: string
  /** Override the color of the icon and the label. */
  contentColor?: string
  /** Text-specific overrides on the label. Doesn't affect the icon. */
  labelStyle?: StyleProp<TextStyle>
  /**
   * Style of the item. Static form only: the item animates its width and
   * its background.
   */
  style?: StyleProp<ViewStyle>
  /** Accessible name. Defaults to `label`. */
  accessibilityLabel?: string
}
