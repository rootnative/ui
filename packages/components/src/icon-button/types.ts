import type { IconSource } from '@rootnative/utils'
import type { PressableProps, StyleProp, ViewStyle } from 'react-native'

/** Visual fill style of the icon button. */
export type IconButtonVariant = 'filled' | 'tonal' | 'outlined' | 'standard'

/**
 * MD3 Expressive icon-button size. Drives container height, icon size, and
 * the widths available to the `width` prop. `'small'` (40 dp) is the
 * default.
 */
export type IconButtonSize =
  | 'extraSmall'
  | 'small'
  | 'medium'
  | 'large'
  | 'extraLarge'

/**
 * MD3 Expressive icon-button width variant. `'narrow'`/`'wide'` trade
 * horizontal padding around the icon; `'uniform'` (default) makes the
 * container square at the size's height.
 */
export type IconButtonWidth = 'narrow' | 'uniform' | 'wide'

/**
 * Container shape. `'round'` rests as a pill/circle; `'square'` rests at a
 * `theme.shape` corner that depends on the size. Both morph squarer on
 * press. For toggle buttons the selected state inverts the shape (round →
 * squarer, square → pill) per MD3 Expressive.
 */
export type IconButtonShape = 'round' | 'square'

export interface IconButtonProps extends Omit<
  PressableProps,
  'children' | 'onPress' | 'style' | 'accessibilityLabel'
> {
  /**
   * Icon to display. Accepts a string name (resolved via the theme's
   * `iconResolver`, for example `mdiResolver`), a pre-rendered
   * element, or a render function that receives `{ size, color }`.
   */
  icon: IconSource
  /** Icon to display when `selected` is `true` (toggle mode). */
  selectedIcon?: IconSource
  /**
   * Overrides the automatic icon color derived from the variant and state. In
   * the `leading` or `trailing` slot of an `AppBar`, the automatic color of a
   * `'standard'` button is the icon color of that slot, and its hover and
   * press layers derive from that color. A selected toggle keeps `primary`.
   * In a `Toolbar`, a `'standard'` button takes the toolbar color, and a
   * selected toggle takes the selected container and icon colors of the
   * toolbar.
   */
  iconColor?: string
  /**
   * Override the content (icon) color.
   * Takes precedence over `iconColor` when both are provided.
   */
  contentColor?: string
  /**
   * Override the container (background) color.
   * State-layer colors (hover, press) are derived automatically.
   */
  containerColor?: string
  /**
   * Style for the component. The keys that place or size it in its parent —
   * `alignSelf`, `flex`, `flexGrow`, `flexShrink`, `flexBasis`, `width`, the
   * margins, `position`, the insets and `zIndex` — go to the outer wrapper,
   * so the focus ring and the shadow move with it. `minWidth` and `maxWidth`
   * go with a `width`; alone, they style the container. The wrapper sets no
   * `alignSelf`, so the parent's `alignItems` places the component. In a
   * parent that stretches its children, the component keeps its own width at
   * the start edge. Every other key styles the container. Static form only — the function form `(state) => style` is
   * not supported because the component drives its container background
   * through Reanimated. Use `containerColor` / `contentColor` for
   * state-aware styling.
   */
  style?: StyleProp<ViewStyle>
  /** Called when the button is pressed. */
  onPress?: () => void
  /**
   * Disables the button.
   * @default false
   */
  disabled?: boolean
  /**
   * Visual style variant.
   * @default 'filled'
   */
  variant?: IconButtonVariant
  /**
   * Enables toggle mode and controls it. The button changes appearance based
   * on the selected/unselected state. Pair with `onSelectedChange`, or use
   * `defaultSelected` for an uncontrolled toggle.
   */
  selected?: boolean
  /**
   * Enables toggle mode without controlling it: the button flips its own
   * state on press and reports it through `onSelectedChange`.
   */
  defaultSelected?: boolean
  /** Called with the next state when a toggle button is pressed. */
  onSelectedChange?: (selected: boolean) => void
  /**
   * MD3 Expressive size — one of `'extraSmall' | 'small' | 'medium' |
   * 'large' | 'extraLarge'`. Sets container height and icon size.
   * @default 'small'
   */
  size?: IconButtonSize
  /**
   * Width variant. `'uniform'` is a square container; `'narrow'`/`'wide'`
   * adjust horizontal padding around the icon.
   * @default 'uniform'
   */
  width?: IconButtonWidth
  /**
   * Container shape. `'round'` is a pill/circle; `'square'` rests at the
   * theme corner of the size: `cornerMedium` at `extraSmall` and `small`,
   * `cornerLarge` at `medium`, and `cornerExtraLarge` at `large` and
   * `extraLarge`. Toggle buttons invert the shape when selected.
   * @default 'round'
   */
  shape?: IconButtonShape
  /** Required — icon-only buttons must have a label for screen readers. */
  accessibilityLabel: string
}
