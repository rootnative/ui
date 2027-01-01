import type { SharedValue } from '@rootnative/inertia'
import type { ReactNode } from 'react'
import type { StyleProp, TextStyle, ViewProps, ViewStyle } from 'react-native'
import type { IconButtonProps } from '../icon-button'

/** Size/layout variant of the AppBar. */
export type AppBarVariant = 'small' | 'center-aligned' | 'medium' | 'large'

/**
 * Icon of the built-in navigation button.
 *
 * - `'back'` — a back arrow (a chevron on iOS), labelled "Go back"
 * - `'close'` — a cross for a modal or a full-screen dialog, labelled "Close"
 */
export type AppBarNavigationIcon = 'back' | 'close'

/**
 * Color scheme that determines the default container and content colors.
 *
 * - `'surface'` — `surface` / `onSurface` (default, elevated uses `surfaceContainer`)
 * - `'surfaceContainerLowest'` — `surfaceContainerLowest` / `onSurface`
 * - `'surfaceContainerLow'` — `surfaceContainerLow` / `onSurface`
 * - `'surfaceContainer'` — `surfaceContainer` / `onSurface`
 * - `'surfaceContainerHigh'` — `surfaceContainerHigh` / `onSurface`
 * - `'surfaceContainerHighest'` — `surfaceContainerHighest` / `onSurface`
 * - `'primary'` — `primary` / `onPrimary`
 * - `'primaryContainer'` — `primaryContainer` / `onPrimaryContainer`
 */
export type AppBarColorScheme =
  | 'surface'
  | 'surfaceContainerLowest'
  | 'surfaceContainerLow'
  | 'surfaceContainer'
  | 'surfaceContainerHigh'
  | 'surfaceContainerHighest'
  | 'primary'
  | 'primaryContainer'

interface AppBarActionBase {
  /** Accessibility label for screen readers (required). */
  accessibilityLabel: string
  /** Called when the action is pressed. */
  onPress?: () => void
  /**
   * Disables the action.
   * @default false
   */
  disabled?: boolean
}

/** An icon-button action in the AppBar trailing slot. */
export interface AppBarIconAction extends AppBarActionBase {
  /**
   * Icon to render. Accepts the same forms as `IconButton.icon` — a string
   * name (resolved via the theme's `iconResolver`, for example
   * `mdiResolver`), a pre-rendered element, or a render function.
   */
  icon: IconButtonProps['icon']
  /**
   * Text of the plain tooltip that a hover, a keyboard focus or a long press
   * shows. Pass `false` for no tooltip. The bar adds the tooltip only inside a
   * `PortalHost`.
   * @default accessibilityLabel
   */
  tooltip?: string | false
  label?: never
}

/** A text-button action (e.g. "Save", "Done") in the AppBar trailing slot. */
export interface AppBarTextAction extends AppBarActionBase {
  /** Text label rendered inside a `Button` with `variant="text"`. */
  label: string
  icon?: never
  tooltip?: never
}

/**
 * A single action item rendered in the AppBar trailing slot. Provide either
 * `icon` (renders an `IconButton`) or `label` (renders a text button).
 */
export type AppBarAction = AppBarIconAction | AppBarTextAction

interface AppBarCommonProps extends Omit<ViewProps, 'children'> {
  /** Title text displayed in the bar. */
  title: string
  /**
   * One line of supporting text under the title. Its type role follows the
   * variant: `labelMedium` on `'small'` and `'center-aligned'`, `labelLarge`
   * on `'medium'`, and `titleMedium` on `'large'`. Its color is
   * `onSurfaceVariant`, or the scheme's content color on the `'primary'` and
   * `'primaryContainer'` schemes.
   *
   * At a large text size, each variant caps the title and subtitle at 1.45x,
   * so both lines fit the 64dp of a small or collapsed bar. A `'medium'` bar
   * grows by 24dp and a `'large'` bar by 32dp. A bar that collapses with
   * `scrollOffset` takes the subtitle to `labelMedium` with the title.
   */
  subtitle?: string
  /**
   * Layout variant. At a large text size, a `'medium'` or `'large'` bar grows
   * past its MD3 height, so its title stays under the icons of the top row.
   * @default 'small'
   */
  variant?: AppBarVariant
  /**
   * Color scheme that determines the default container and content colors.
   * `containerColor` and `contentColor` props override these defaults. The
   * trailing icons take `onSurfaceVariant` on the surface schemes, as the MD3
   * tokens give them, and the content color on `'primary'` and
   * `'primaryContainer'`.
   * @default 'surface'
   */
  colorScheme?: AppBarColorScheme
  /**
   * When `true`, renders the navigation button in the leading slot. Its icon
   * is set by `navigationIcon`. Inside a `PortalHost`, the button shows its
   * label as a plain tooltip.
   * @default false
   */
  canGoBack?: boolean
  /**
   * Icon of the navigation button that `canGoBack` renders. Use `'close'` for
   * a modal. The accessibility label follows the icon: "Go back" or "Close".
   * @default 'back'
   */
  navigationIcon?: AppBarNavigationIcon
  /** Called when the auto-rendered navigation button is pressed. */
  onBackPress?: () => void
  /**
   * Name of the `PortalHost` that receives the tooltips of the navigation
   * button and of the icon actions. The default is the root host. On iOS a
   * `transparentModal` route covers the root host, so a bar in one passes
   * the name of a host inside the modal.
   */
  tooltipHostName?: string
  /**
   * When `true`, pads the bar by the top safe-area inset. Inside a
   * `SafeAreaProvider` the inset comes from context, so it is correct on the
   * first paint of a modal route. Without a provider the bar falls back to the
   * native `SafeAreaView`, and on web it applies no inset.
   * @default false
   */
  insetTop?: boolean
  /**
   * When `true`, pads the bar by the left and right safe-area insets, and
   * inside a `Layout` that pads the sides pulls the background back through
   * that padding. In landscape the bar stays full-bleed and the title and the
   * actions stay clear of the notch; in portrait both insets are 0. Set it to
   * `false` for a bar nested inside content, where the pulled-out background
   * would show beyond its container. Set it to `'start'` or `'end'` for a bar
   * that touches one screen edge only: a bar beside a `NavigationRail` takes
   * `'end'`, so its background doesn't cover the rail. Start and end follow
   * the layout direction.
   * @default true
   */
  insetSides?: boolean | 'start' | 'end'
  /**
   * When `true`, applies the MD3 on-scroll tonal shift: the container color
   * animates from its resting color to its elevated color (`surface` →
   * `surfaceContainer` for the default `'surface'` color scheme). No shadow
   * is added. Only the `'surface'` scheme defines a distinct elevated color;
   * other schemes keep the same container color. Toggle this from your
   * scroll handler when content scrolls under the bar. When `scrollOffset`
   * is provided on a `'medium'`/`'large'` bar, the tonal shift is driven
   * from the scroll position automatically and this prop only forces the
   * elevated color on.
   * @default false
   */
  elevated?: boolean
  /**
   * Vertical scroll offset (in px) of the content scrolling under the bar,
   * as a Reanimated shared value. Pass `scrollY` from
   * `@rootnative/inertia`'s `useScroll()` and give the matching `onScroll`
   * to your scroll view:
   *
   * ```tsx
   * // `Motion` and `useScroll` both come from the inertia package root.
   * // There is no `@rootnative/inertia/motion` subpath.
   * import { Motion, useScroll } from '@rootnative/inertia'
   *
   * const { scrollY, onScroll } = useScroll()
   * <AppBar variant="large" title="Title" scrollOffset={scrollY} />
   * <Motion.ScrollView onScroll={onScroll} scrollEventThrottle={16}>
   * ```
   *
   * Drives the MD3 collapse-on-scroll behavior of the `'medium'` and
   * `'large'` variants: the container collapses to the small (64dp) form
   * and the title interpolates to `titleLarge` as the user scrolls, with
   * the on-scroll tonal shift riding the same progress. Ignored by the
   * `'small'` and `'center-aligned'` variants.
   */
  scrollOffset?: SharedValue<number>
  /**
   * Custom leading content. When provided, overrides `canGoBack` and
   * `navigationIcon`. A standard `IconButton` in the slot takes the title
   * color; other content reads it with `useAppBarContentColor()`.
   */
  leading?: ReactNode
  /**
   * Override the container (background) color.
   * Applied to both normal and elevated states.
   */
  containerColor?: string
  /**
   * Override the content (title and icon) color. It replaces the icon color
   * of both slots, so it also reaches each standard `IconButton` in `leading`
   * and `trailing`. The subtitle keeps its own color; set it with
   * `subtitleStyle`.
   */
  contentColor?: string
  /** Additional style applied to the title text. */
  titleStyle?: StyleProp<TextStyle>
  /** Additional style applied to the subtitle text. */
  subtitleStyle?: StyleProp<TextStyle>
  /**
   * The outline level of the title. The bar title is the page heading, so the
   * web renders it as `<h1>`. Pass `2` when a heading above the bar is the
   * page heading.
   * @default 1
   */
  titleLevel?: 1 | 2 | 3 | 4 | 5 | 6
  /** Custom style applied to the root container. */
  style?: StyleProp<ViewStyle>
}

/**
 * Trailing slot of the AppBar. `trailing` and `actions` both fill the same
 * space, so they are mutually exclusive: only one can render, and accepting
 * both meant the unused prop became dead code with no error, no warning, and a
 * screen that looked correct.
 *
 * Use `actions` for the MD3 default — a row of icon or text buttons. Use
 * `trailing` when the slot needs something `actions` cannot build, such as a
 * `Menu` anchor.
 */
type AppBarTrailingProps =
  | {
      /**
       * Array of actions rendered in the trailing slot. Each entry is either an
       * icon action (`{ icon }`) or a text action (`{ label }`, e.g. "Save").
       */
      actions?: AppBarAction[]
      trailing?: never
    }
  | {
      actions?: never
      /**
       * Custom trailing content. Use this instead of `actions` when the slot
       * needs a component `actions` cannot build, such as a `Menu` anchor. A
       * standard `IconButton` in the slot takes the trailing icon color (see
       * `colorScheme`); other content reads it with `useAppBarContentColor()`.
       */
      trailing: ReactNode
    }

/**
 * Props of the AppBar. `trailing` and `actions` fill the same slot and are
 * mutually exclusive — see `AppBarTrailingProps`.
 */
export type AppBarProps = AppBarCommonProps & AppBarTrailingProps
