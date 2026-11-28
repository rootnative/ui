import type { ReactNode } from 'react'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'

/**
 * MD3 color style of the toolbar. `'standard'` draws on `surfaceContainer`.
 * `'vibrant'` draws on `primaryContainer`, for more emphasis.
 */
export type ToolbarColorStyle = 'standard' | 'vibrant'

/** Props of the Toolbar. */
export interface ToolbarProps extends ViewProps {
  /**
   * The content of the toolbar, in one row: icon buttons, buttons, or a text
   * field. A `'standard'` `IconButton` takes the toolbar colors with no prop,
   * also as a selected toggle. Other content reads the icon color with
   * `useAppBarContentColor()`.
   */
  children?: ReactNode
  /**
   * The MD3 color style.
   * @default 'standard'
   */
  colorStyle?: ToolbarColorStyle
  /**
   * Override the toolbar background.
   * @default surfaceContainer, or primaryContainer when vibrant
   */
  containerColor?: string
  /**
   * Override the icon color of the content. It reaches each `'standard'`
   * `IconButton` that isn't selected. A selected toggle keeps the selected
   * colors of the color style.
   * @default onSurfaceVariant, or onPrimaryContainer when vibrant
   */
  contentColor?: string
  /** Style applied to the toolbar container. */
  style?: StyleProp<ViewStyle>
}
