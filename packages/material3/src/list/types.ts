import type { ReactNode } from 'react'
import type {
  StyleProp,
  TextProps,
  TextStyle,
  ViewProps,
  ViewStyle,
} from 'react-native'
import type { DividerProps } from '../divider'

/**
 * - `standard`: the items join, with no fill and no corners.
 * - `segmented`: each item is a rounded block of its own, with a small gap
 *   between the items.
 */
export type ListVariant = 'standard' | 'segmented'

export interface ListProps extends ViewProps {
  /**
   * Content rendered inside the list container. In a segmented list each
   * child is one row, except `ListDivider`, `Divider` and `List.Headline`. A
   * fragment and an array count as their children. Put a row with a layout of
   * its own in `List.ItemContainer`.
   */
  children: ReactNode
  /**
   * `segmented` draws each item as a rounded block of its own, with a small
   * gap between the items. The outer corners of the first and the last item
   * are larger.
   * @default 'standard'
   */
  variant?: ListVariant
  /**
   * The container color of each item in the list. The `containerColor` of an
   * item wins. The default is no fill for `standard`, and `surfaceContainer`
   * for `segmented`.
   */
  containerColor?: string
  /**
   * Section headline in `titleSmall` and `onSurfaceVariant`, above the items.
   * It has the same start and end padding as `ListItem`. Omit it for a list
   * with no title. For a `FlatList`, put `List.Headline` in its
   * `ListHeaderComponent` instead.
   */
  headline?: string
  /**
   * The outline level of the headline on web, where it renders as `<hN>`.
   * Native has no heading levels and ignores it.
   * @default 2
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  /** Style applied to the headline `Text`. */
  headlineStyle?: StyleProp<TextStyle>
  style?: StyleProp<ViewStyle>
}

/**
 * The section headline of a `List` as its own component, for a list that
 * `List` does not wrap. A `FlatList` inside `List` gets no bounded height,
 * so a long list puts `List.Headline` in `ListHeaderComponent`.
 */
export interface ListHeadlineProps extends Omit<
  TextProps,
  'children' | 'style'
> {
  /** The headline text. */
  children: ReactNode
  /**
   * The outline level of the headline on web, where it renders as `<hN>`.
   * Native has no heading levels and ignores it.
   * @default 2
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  style?: StyleProp<TextStyle>
}

/** The place of an item in a segmented list. An only item is `single`. */
export type ListItemPosition = 'first' | 'middle' | 'last' | 'single'

/** Number of text lines the item displays, used to determine minimum height. */
export type ListItemLines = 1 | 2 | 3

/**
 * The props of `ListItem`, except `selected` and `checked`. Those two are in
 * `ListItemChoiceProps`, so this stays an interface that a wrapper can extend.
 */
export interface ListItemProps extends ViewProps {
  /** Primary text displayed on the list item. */
  headlineText: string
  /** Secondary text displayed below the headline. */
  supportingText?: string
  /** Text displayed above the headline (e.g. category label). */
  overlineText?: string
  /** Short text displayed at the trailing edge (e.g. "100+", timestamp). */
  trailingSupportingText?: string
  /** Content rendered before the text block (icon, avatar, image, checkbox). */
  leadingContent?: ReactNode
  /** Content rendered after the text block (icon, switch, checkbox). */
  trailingContent?: ReactNode
  /**
   * The look of the item. The default is the variant of its `List`, or
   * `standard` outside a `List`. Set it in a `FlatList`, together with
   * `position`.
   */
  variant?: ListVariant
  /**
   * The place of the item in a segmented list, which sets its corners. A
   * segmented `List` gives it to each row. Set it in a `FlatList`, with
   * `getListItemPosition`. The default outside a `List` is `single`. A
   * standard item ignores it.
   */
  position?: ListItemPosition
  /** When provided, the item becomes interactive (Pressable). Omit to render as a plain View. */
  onPress?: () => void
  /**
   * Disables the press interaction and reduces opacity. Only effective when `onPress` is provided.
   * @default false
   */
  disabled?: boolean
  /**
   * Override the container (background) color. It wins over the
   * `containerColor` of the `List`, and it also replaces the container of a
   * selected or checked item.
   * State-layer colors (hover, press) are derived automatically.
   */
  containerColor?: string
  /**
   * Override the headline text color. Overline, supporting, and
   * trailing-supporting text keep their MD3 muted variants (`onSurfaceVariant`)
   * — those are intentionally distinct from the primary content color. On a
   * selected or checked item, they are `onSecondaryContainer`.
   */
  contentColor?: string
  /**
   * Maximum number of lines for supportingText before truncating.
   * `0` removes the limit. A value above 1, or `0`, changes the item to the
   * three-line template.
   * @default 1
   */
  supportingTextNumberOfLines?: number
  /**
   * Maximum number of lines for `headlineText` before truncating. `0`
   * removes the limit. The item grows to fit the lines. Unlike
   * `supportingTextNumberOfLines`, a value above 1 does not change the item
   * to the three-line template.
   * @default 1
   */
  headlineNumberOfLines?: number
  /**
   * Maximum number of lines for `overlineText` before truncating. `0`
   * removes the limit. The item grows to fit the lines. Unlike
   * `supportingTextNumberOfLines`, a value above 1 does not change the item
   * to the three-line template.
   * @default 1
   */
  overlineNumberOfLines?: number
  style?: StyleProp<ViewStyle>
}

/**
 * `selected` and `checked` are two kinds of choice, so an item takes one or
 * the other. Each is controlled only: change it in `onPress`.
 */
export type ListItemChoiceProps =
  | {
      /**
       * Makes the item one choice of a single-choice list, such as a
       * ringtone. `true` draws the MD3 selected item: `secondaryContainer`
       * with `onSecondaryContainer` content and 16dp corners. With
       * `onPress`, the item has the `radio` role and `aria-checked`. Set it
       * on every item of the list, `false` on the others.
       */
      selected?: boolean
      checked?: never
    }
  | {
      /**
       * Makes the item one choice of a list with many choices. `true` draws
       * the same selected item as `selected`. With `onPress`, the item has
       * the `checkbox` role and `aria-checked`. A `role` on the item wins,
       * such as `switch`.
       */
      checked?: boolean
      selected?: never
    }

/**
 * The surface of a list row, for content that `ListItem` can't lay out, such
 * as a `Slider` with a title. It draws the fill and the corners of a row at
 * rest, and it has no padding and no press.
 */
export interface ListItemContainerProps extends ViewProps {
  /** The content of the row. It sets its own padding. */
  children?: ReactNode
  /**
   * The look of the row. The default is the variant of its `List`, or
   * `standard` outside a `List`. Set it in a `FlatList`, together with
   * `position`.
   */
  variant?: ListVariant
  /**
   * The place of the row in a segmented list, which sets its corners. A
   * segmented `List` gives it to each row. Set it in a `FlatList`, with
   * `getListItemPosition`. The default outside a `List` is `single`. A
   * standard row ignores it.
   */
  position?: ListItemPosition
  /** The fill of the row. It wins over the `containerColor` of the `List`. */
  containerColor?: string
  /**
   * Style applied to the row. The row doesn't clip its content: add
   * `overflow: 'hidden'` for an image that reaches the corners.
   */
  style?: StyleProp<ViewStyle>
}

/**
 * Alias of `DividerProps`. `ListDivider` is a thin wrapper around the
 * standalone `Divider` component.
 */
export type ListDividerProps = DividerProps
