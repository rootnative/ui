import type { ReactNode } from 'react'
import type { StyleProp, ViewProps, ViewStyle } from 'react-native'

/**
 * MD3 toolbar type. `'floating'` is a pill that floats over the content.
 * `'docked'` is a full-width bar at the bottom edge, which MD3 now
 * recommends in place of the bottom app bar.
 */
export type ToolbarVariant = 'floating' | 'docked'

/**
 * MD3 color style of the toolbar. `'standard'` draws on `surfaceContainer`.
 * `'vibrant'` draws on `primaryContainer`, for more emphasis.
 */
export type ToolbarColorStyle = 'standard' | 'vibrant'

/**
 * The direction of a floating toolbar. `'horizontal'` lays the items out in
 * a row, 64dp tall. `'vertical'` lays them out in a column, 64dp wide.
 */
export type ToolbarOrientation = 'horizontal' | 'vertical'

/**
 * How a docked toolbar spaces its items. `'space-between'` puts the first
 * item at the start, the last at the end, and the others evenly between.
 * `'fixed'` centres the items with 32dp between them.
 */
export type ToolbarArrangement = 'space-between' | 'fixed'

interface ToolbarCommonProps extends ViewProps {
  /**
   * The content of the toolbar, in one row or one column: icon buttons,
   * buttons, or a text field. A `'standard'` `IconButton` takes the toolbar colors with no prop,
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

/**
 * The props of each toolbar type. The docked-only props are a type error on
 * a floating toolbar, and `orientation` is a type error on a docked one.
 */
type ToolbarVariantProps =
  | {
      /**
       * The MD3 toolbar type.
       * @default 'floating'
       */
      variant?: 'floating'
      /**
       * The direction of the toolbar.
       * @default 'horizontal'
       */
      orientation?: ToolbarOrientation
      arrangement?: never
      insetBottom?: never
      insetSides?: never
    }
  | {
      /** The MD3 toolbar type. */
      variant: 'docked'
      orientation?: never
      /**
       * How the items are spaced.
       * @default 'space-between'
       */
      arrangement?: ToolbarArrangement
      /**
       * When `true`, adds the bottom safe-area inset below the 64dp row, so
       * the toolbar clears the home indicator. Leave it off when an ancestor
       * (for example `Layout` with a `bottom` edge) already handles it.
       * @default false
       */
      insetBottom?: boolean
      /**
       * When `true`, pads the row by the left and right safe-area insets,
       * and inside a `Layout` that pads the sides pulls the background back
       * through that padding. In landscape the toolbar stays full-bleed and
       * its items stay clear of the notch. Set it to `false` for a toolbar
       * nested inside content.
       * @default true
       */
      insetSides?: boolean
    }

/**
 * Props of the Toolbar. The docked-only props (`arrangement`, `insetBottom`
 * and `insetSides`) are a type error on a floating toolbar, and the
 * floating-only `orientation` is a type error on a docked one — see
 * `ToolbarVariantProps`.
 */
export type ToolbarProps = ToolbarCommonProps & ToolbarVariantProps
