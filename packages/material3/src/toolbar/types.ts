import type { IconSource } from '@rootnative/core'
import type { SharedValue } from '@rootnative/inertia'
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
 * The screen edge a floating toolbar leaves by while the content scrolls
 * down. `'start'` and `'end'` follow the layout direction.
 */
export type ToolbarHideEdge = 'bottom' | 'top' | 'start' | 'end'

/**
 * How a docked toolbar spaces its items. `'space-between'` puts the first
 * item at the start, the last at the end, and the others evenly between.
 * `'fixed'` centres the items with 32dp between them.
 */
export type ToolbarArrangement = 'space-between' | 'fixed'

interface ToolbarCommonProps extends ViewProps {
  /**
   * The content of the toolbar, in one row or one column: icon buttons,
   * buttons, or a text field. With `leading` or `trailing`, it is the middle
   * content, which always shows. A `'standard'` `IconButton` takes the
   * toolbar colors with no prop, also as a selected toggle. Other content
   * reads the icon color with `useAppBarContentColor()`.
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
  /**
   * Vertical scroll offset (in px) of the content behind the toolbar, as a
   * Reanimated shared value. Pass `scrollY` from `@rootnative/inertia`'s
   * `useScroll()` and give the matching `onScroll` to your scroll view.
   *
   * Drives the MD3 hide-on-scroll behavior: the toolbar moves out of view
   * while the content scrolls down, and comes back while the content scrolls
   * up. A docked toolbar moves down by its own height. A floating toolbar
   * leaves by `hideEdge`. The toolbar moves and the content does not, so
   * place the toolbar over the content.
   * While a screen reader is on (iOS and Android), the toolbar stays in
   * place. On web, focus on a control in the toolbar brings it back.
   */
  scrollOffset?: SharedValue<number>
  /** Style applied to the toolbar container. */
  style?: StyleProp<ViewStyle>
}

/**
 * The FAB beside a floating toolbar. The toolbar draws it at 56dp, and at
 * 80dp while the toolbar is collapsed, in the FAB colors of its color style.
 */
export interface ToolbarFab {
  /**
   * Icon of the FAB. Accepts a string name (resolved via the theme's
   * `iconResolver`, for example `mdiResolver`), a pre-rendered element, or a
   * render function that receives `{ size, color }`.
   */
  icon: IconSource
  /** Accessible name for screen readers (required). */
  accessibilityLabel: string
  /** Called when the FAB is pressed. */
  onPress?: () => void
  /**
   * Disables the FAB.
   * @default false
   */
  disabled?: boolean
}

/**
 * Where the FAB sits beside a floating toolbar, on the axis of the toolbar.
 * `'start'` is before it: at the start, or at the top when vertical.
 * `'end'` is after it: at the end, or at the bottom when vertical.
 */
export type ToolbarFabPosition = 'start' | 'end'

interface FloatingToolbarCommonProps {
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
  /**
   * The screen edge the toolbar leaves by on scroll, with `scrollOffset`. It
   * moves by its own size, the MD3 distance to the edge (16dp, or 24dp when
   * vertical) and the safe-area inset of that edge. Place it that far from
   * the edge, or a strip stays in view.
   * @default 'bottom', or 'end' when vertical
   */
  hideEdge?: ToolbarHideEdge
  /**
   * Whether the toolbar is expanded. Without a FAB, it decides whether
   * `leading` and `trailing` show; the middle content always shows. With a
   * FAB, it decides whether the toolbar shows at all: collapsed, only the FAB
   * stays, at 80dp. A change animates with the MD3 fast spatial spring.
   * While a screen reader is on (iOS and Android), the toolbar stays
   * expanded, so no control goes out of reach.
   * @default true
   */
  expanded?: boolean
  arrangement?: never
  insetBottom?: never
  insetSides?: never
}

/**
 * The props of each toolbar type. The docked-only props are a type error on
 * a floating toolbar, and the floating-only props are a type error on a
 * docked one. On a floating toolbar, `fab` and the two slots (`leading`,
 * `trailing`) are a type error together.
 */
type ToolbarVariantProps =
  | (FloatingToolbarCommonProps &
      (
        | {
            /**
             * Content before the middle content: at the start when
             * horizontal, at the top when vertical. It shows only while
             * `expanded` is `true`.
             */
            leading?: ReactNode
            /**
             * Content after the middle content: at the end when horizontal,
             * at the bottom when vertical. It shows only while `expanded` is
             * `true`.
             */
            trailing?: ReactNode
            fab?: never
            fabPosition?: never
          }
        | {
            leading?: never
            trailing?: never
            /**
             * A FAB beside the toolbar, 8dp away. While the toolbar is
             * expanded, the FAB is 56dp; collapsed, the toolbar closes and the
             * FAB grows to 80dp.
             */
            // Optional on purpose: two forms share `variant: 'floating'`, and
            // TypeScript checks a `variant` typed as a union against both.
            // A required `fab` would reject `<Toolbar variant={v}>`.
            fab?: ToolbarFab
            /**
             * Where the FAB sits.
             * @default 'end'
             */
            fabPosition?: ToolbarFabPosition
          }
      ))
  | {
      /** The MD3 toolbar type. */
      variant: 'docked'
      orientation?: never
      hideEdge?: never
      leading?: never
      trailing?: never
      expanded?: never
      fab?: never
      fabPosition?: never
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
 * floating-only props (`orientation`, `hideEdge`, `leading`, `trailing`,
 * `expanded`, `fab` and `fabPosition`) are a type error on a docked one. On a
 * floating toolbar, `fab` with `leading` or `trailing` is a type error — see
 * `ToolbarVariantProps`.
 */
export type ToolbarProps = ToolbarCommonProps & ToolbarVariantProps
