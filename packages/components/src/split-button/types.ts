import type { IconSource } from '@rootnative/utils'
import type {
  PressableProps,
  StyleProp,
  TextStyle,
  ViewProps,
  ViewStyle,
} from 'react-native'

/**
 * Visual style variant of the split button. Each one takes the colors of the
 * same `Button` variant. Material Design 3 has no text split button.
 */
export type SplitButtonVariant = 'filled' | 'tonal' | 'elevated' | 'outlined'

/**
 * MD3 Expressive split button size. Drives the height, the padding, the icon
 * sizes, the inner corners, and the label typography.
 */
export type SplitButtonSize =
  | 'extraSmall'
  | 'small'
  | 'medium'
  | 'large'
  | 'extraLarge'

export interface SplitButtonProps extends Omit<
  ViewProps,
  'children' | 'style'
> {
  /**
   * Text label of the leading button. Omit it for an icon-only leading
   * button, and then pass `accessibilityLabel`.
   */
  children?: string
  /**
   * Visual variant of both buttons.
   * @default 'filled'
   */
  variant?: SplitButtonVariant
  /**
   * MD3 Expressive size of both buttons: 32, 40, 56, 96 or 136 dp tall.
   * @default 'small'
   */
  size?: SplitButtonSize
  /**
   * Icon of the leading button, before the label. Accepts a string name
   * (resolved via the theme's `iconResolver`, for example `mdiResolver`), a
   * pre-rendered element, or a render function that receives
   * `{ size, color }`.
   */
  leadingIcon?: IconSource
  /**
   * Size of the leading icon in dp. Defaults to the icon size of the `size`
   * (20 for `extraSmall` and `small`, 24 for `medium`, 32 for `large`, 40 for
   * `extraLarge`). The trailing icon keeps the size of its token.
   */
  iconSize?: number
  /**
   * Icon of the trailing button. Accepts the same forms as `leadingIcon`.
   * The default chevron turns 180° while `expanded` is true. An icon that
   * you pass doesn't turn.
   * @default 'chevron-down'
   */
  trailingIcon?: IconSource
  /** Called when the leading button is pressed. */
  onPress?: PressableProps['onPress']
  /** Called when the leading button is long-pressed. */
  onLongPress?: PressableProps['onLongPress']
  /**
   * Controls the trailing button: `true` while the menu that it opens is
   * visible. The trailing button then becomes fully round. Pair it with
   * `onExpandedChange`, or use `defaultExpanded` for an uncontrolled button.
   */
  expanded?: boolean
  /**
   * Initial state of an uncontrolled trailing button: it flips its own state
   * on press and reports it through `onExpandedChange`.
   * @default false
   */
  defaultExpanded?: boolean
  /** Called with the next state when the trailing button is pressed. */
  onExpandedChange?: (expanded: boolean) => void
  /**
   * Accessibility label of the leading button. Defaults to the label text.
   */
  accessibilityLabel?: string
  /**
   * Accessibility label of the trailing button, which has no text. Say what
   * the menu holds, for example "More save options".
   */
  trailingAccessibilityLabel: string
  /**
   * Disables both buttons.
   * @default false
   */
  disabled?: boolean
  /**
   * Override the container (background) color of both buttons.
   * State-layer colors (hover, press) are derived automatically.
   */
  containerColor?: string
  /**
   * Override the content (label and icon) color of both buttons.
   * State-layer colors are derived automatically when no containerColor is set.
   */
  contentColor?: string
  /** Additional style applied to the label text. */
  labelStyle?: StyleProp<TextStyle>
  /** Style applied to the row that holds the two buttons. */
  style?: StyleProp<ViewStyle>
}
