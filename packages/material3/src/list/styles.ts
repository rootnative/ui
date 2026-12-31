import type { MaterialTheme } from '@rootnative/core/material'
import { StyleSheet } from 'react-native'
import type { ViewStyle } from 'react-native'
import type { ListItemLines, ListItemPosition, ListVariant } from './types'

const ITEM_PADDING_VERTICAL = 12

/**
 * The gap between two items of a segmented list, in dp. `List` adds it. Use it
 * for the separator of a `FlatList`.
 */
export const SEGMENTED_LIST_GAP = 2
const SEGMENTED_PADDING_VERTICAL = 10
const SEGMENTED_CONTENT_GAP = 12

export const LIST_ITEM_FOCUS_RING_INSET = 2
export const LIST_ITEM_FOCUS_RING_WIDTH = 3

const MIN_HEIGHT: Record<ListItemLines, number> = {
  1: 56,
  2: 72,
  3: 88,
}

export function createListStyles(theme: MaterialTheme) {
  return StyleSheet.create({
    container: {
      paddingVertical: theme.spacing.sm,
    },
    segments: {
      gap: SEGMENTED_LIST_GAP,
    },
    headline: {
      ...theme.typography.titleSmall,
      color: theme.colors.onSurfaceVariant,
      paddingVertical: theme.spacing.sm,
    },
  })
}

/** Top and bottom corner radius of a segmented item at rest. */
export function restCorners(theme: MaterialTheme, position: ListItemPosition) {
  const inner = theme.shape.cornerExtraSmall
  const outer = theme.shape.cornerLarge
  return {
    top: position === 'first' || position === 'single' ? outer : inner,
    bottom: position === 'last' || position === 'single' ? outer : inner,
  }
}

/** A spring can pass its end value, and a radius below 0 is not valid. */
export function cornerStyle(top: number, bottom: number) {
  'worklet'
  return {
    borderTopLeftRadius: Math.max(0, top),
    borderTopRightRadius: Math.max(0, top),
    borderBottomLeftRadius: Math.max(0, bottom),
    borderBottomRightRadius: Math.max(0, bottom),
  }
}

/**
 * The fill of an item at rest. The list color is not an override, so a
 * disabled item keeps the color of its neighbors.
 */
export function restContainerColor(
  theme: MaterialTheme,
  variant: ListVariant,
  listContainerColor: string | undefined,
): string {
  return (
    listContainerColor ??
    (variant === 'segmented' ? theme.colors.surfaceContainer : 'transparent')
  )
}

interface ListItemContainerStyleOptions {
  variant: ListVariant
  position: ListItemPosition
  containerColor: string
}

export function createListItemContainerStyles(
  theme: MaterialTheme,
  { variant, position, containerColor }: ListItemContainerStyleOptions,
) {
  const corners =
    variant === 'segmented' ? restCorners(theme, position) : undefined
  return StyleSheet.create({
    container: {
      backgroundColor: containerColor,
      ...(corners && cornerStyle(corners.top, corners.bottom)),
    },
  })
}

export interface ListItemColors {
  /** The container at rest, with no `containerColor` on the item. */
  container: string
  headline: string
  /** The overline, the supporting text and the trailing supporting text. */
  secondary: string
  /** The color that the state layers derive from. */
  stateLayer: string
  /** The default color of an `Icon` in the item. `undefined` sets none. */
  icon: string | undefined
}

interface ListItemColorOptions {
  variant: ListVariant
  isSelected: boolean
  isDisabled: boolean
  listContainerColor: string | undefined
}

/**
 * A disabled selected item takes the colors of any other disabled item, as the
 * MD3 list tokens do.
 */
export function resolveListItemColors(
  theme: MaterialTheme,
  { variant, isSelected, isDisabled, listContainerColor }: ListItemColorOptions,
): ListItemColors {
  const { colors } = theme
  const isSegmented = variant === 'segmented'
  if (isSelected && !isDisabled) {
    const content = colors.onSecondaryContainer
    return {
      container: colors.secondaryContainer,
      headline: content,
      secondary: content,
      stateLayer: content,
      icon: content,
    }
  }
  const secondary =
    isSegmented && isDisabled ? colors.onSurface : colors.onSurfaceVariant
  return {
    container: restContainerColor(theme, variant, listContainerColor),
    headline: colors.onSurface,
    secondary,
    stateLayer: colors.onSurface,
    icon: isSegmented ? secondary : undefined,
  }
}

interface ListItemStyleOptions {
  lines: ListItemLines
  variant: ListVariant
  position: ListItemPosition
  isSelected: boolean
  colors: ListItemColors
  containerColor: string | undefined
  contentColor: string | undefined
}

export function createListItemStyles(
  theme: MaterialTheme,
  {
    lines,
    variant,
    position,
    isSelected,
    colors,
    containerColor,
    contentColor,
  }: ListItemStyleOptions,
) {
  const isSegmented = variant === 'segmented'
  const alignItems = lines === 3 ? 'flex-start' : 'center'
  const selectedCorner = theme.shape.cornerLarge
  const corners = isSelected
    ? { top: selectedCorner, bottom: selectedCorner }
    : isSegmented
      ? restCorners(theme, position)
      : undefined

  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems,
      minHeight: MIN_HEIGHT[lines],
      // `sideInsetStyle` gives the side padding.
      paddingVertical: isSegmented
        ? SEGMENTED_PADDING_VERTICAL
        : ITEM_PADDING_VERTICAL,
      backgroundColor: containerColor ?? colors.container,
      ...(corners && cornerStyle(corners.top, corners.bottom)),
    },
    interactiveContainer: {
      cursor: 'pointer',
    },
    disabledContainer: {
      cursor: 'auto',
    },
    focusRing: {
      position: 'absolute' as const,
      top: LIST_ITEM_FOCUS_RING_INSET,
      left: LIST_ITEM_FOCUS_RING_INSET,
      right: LIST_ITEM_FOCUS_RING_INSET,
      bottom: LIST_ITEM_FOCUS_RING_INSET,
      borderWidth: LIST_ITEM_FOCUS_RING_WIDTH,
      borderColor: theme.colors.secondary,
      borderRadius: isSelected
        ? Math.max(0, selectedCorner - LIST_ITEM_FOCUS_RING_INSET)
        : theme.shape.cornerExtraSmall,
    },
    disabledContentWrapper: {
      flexDirection: 'row',
      flex: 1,
      alignItems,
      opacity: theme.stateLayer.disabledOpacity,
    },
    textBlock: {
      flex: 1,
    },
    overlineText: {
      ...theme.typography.labelSmall,
      color: colors.secondary,
    },
    headlineText: {
      ...theme.typography.bodyLarge,
      color: contentColor ?? colors.headline,
    },
    supportingText: {
      ...theme.typography.bodyMedium,
      color: colors.secondary,
    },
    trailingBlock: {
      alignItems: 'flex-end',
    },
    trailingSupportingText: {
      ...theme.typography.labelSmall,
      color: colors.secondary,
    },
  })
}

// The one-sided styles take style keys that the caller resolves against the
// layout direction on each render. react-native-web resolves a logical key,
// such as `paddingStart`, as LTR under `<html dir="rtl">`, also in a
// `StyleSheet.create` style.

/**
 * The side padding of a headline and of an item. MD3 list item padding: 16dp
 * leading, 24dp trailing, or 16dp for a segmented item. A `StyleSheet` style,
 * as before, so a consumer `style` keeps its precedence on the web:
 * react-native-web puts an inline key above each of its classes.
 */
export function sideInsetStyle(
  theme: MaterialTheme,
  startKey: string,
  endKey: string,
  variant: ListVariant = 'standard',
): ViewStyle {
  const { md, lg } = theme.spacing
  return StyleSheet.create({
    inset: { [startKey]: md, [endKey]: variant === 'segmented' ? md : lg },
  }).inset
}

/**
 * The gap between the text and the leading or trailing content: 16dp, or 12dp
 * in a segmented item.
 */
export function contentGapStyle(
  theme: MaterialTheme,
  textSideKey: string,
  variant: ListVariant,
): ViewStyle {
  const isSegmented = variant === 'segmented'
  return {
    [textSideKey]: isSegmented ? SEGMENTED_CONTENT_GAP : theme.spacing.md,
  }
}
