import type { IconSource } from '@rootnative/utils'
import type { Ref } from 'react'
import type { StyleProp, TextInputProps, TextStyle } from 'react-native'
import type { TextInputInstance } from '../internal/rn-types'

/** Visual container style for the text field. */
export type TextFieldVariant = 'filled' | 'outlined'

export interface TextFieldProps extends Omit<
  TextInputProps,
  'placeholderTextColor' | 'editable'
> {
  /** Floating label text. Animates above the input when focused or filled. */
  label?: string
  /**
   * Container style.
   * @default 'filled'
   */
  variant?: TextFieldVariant
  /** Helper text displayed below the field. Hidden when `error` or `errorText` is active. */
  supportingText?: string
  /** Error message. When provided, implicitly sets `error` to `true` and replaces `supportingText`. */
  errorText?: string
  /**
   * When `true`, renders the field in error state with error colors.
   * @default false
   */
  error?: boolean
  /**
   * Disables text input and reduces opacity.
   * @default false
   */
  disabled?: boolean
  /**
   * Icon rendered at the start of the field. Accepts a string name (resolved
   * via the theme's `iconResolver`, for example `mdiResolver`),
   * a pre-rendered element, or a render function that receives `{ size, color }`.
   */
  leadingIcon?: IconSource
  /**
   * Icon rendered at the end of the field. Same accepted forms as `leadingIcon`.
   */
  trailingIcon?: IconSource
  /** Called when the trailing icon is pressed. */
  onTrailingIconPress?: () => void
  /**
   * Accessibility label announced by screen readers for the trailing icon
   * pressable (e.g. "Show password").
   */
  trailingIconAccessibilityLabel?: string
  /**
   * Shows a `{length}/{maxLength}` character counter at the end of the
   * supporting-text row. Only rendered when `maxLength` is set — without a
   * `maxLength` the counter is always hidden.
   * @default true (when `maxLength` is set)
   */
  showCharacterCounter?: boolean
  /**
   * Override the container (background) color.
   * Disabled state still uses the standard disabled appearance.
   */
  containerColor?: string
  /**
   * Override the content (input text and icon) color.
   * Error and disabled states take precedence.
   */
  contentColor?: string
  /** Additional style applied to the text input element. */
  inputStyle?: StyleProp<TextStyle>
  /**
   * Ref to the inner `TextInput`, for imperative `focus()`, `blur()` and
   * `setSelection()` calls. The field keeps its own press-to-focus.
   */
  ref?: Ref<TextInputInstance>
}
