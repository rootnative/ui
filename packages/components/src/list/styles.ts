import type { MaterialTheme } from '@rootnative/core'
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

interface ListItemStyleOptions {
  lines: ListItemLines
  variant: ListVariant
  position: ListItemPosition
  containerColor: string
  contentColor: string | undefined
}

export function createListItemStyles(
  theme: MaterialTheme,
  {
    lines,
    variant,
    position,
    containerColor,
    contentColor,
  }: ListItemStyleOptions,
) {
  const isSegmented = variant === 'segmented'
  const corners = restCorners(theme, position)
  const headlineColor = contentColor ?? theme.colors.onSurface

  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: lines === 3 ? 'flex-start' : 'center',
      minHeight: MIN_HEIGHT[lines],
      // `sideInsetStyle` gives the side padding.
      paddingVertical: isSegmented
        ? SEGMENTED_PADDING_VERTICAL
        : ITEM_PADDING_VERTICAL,
      backgroundColor: containerColor,
      ...(isSegmented ? cornerStyle(corners.top, corners.bottom) : undefined),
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
      borderRadius: theme.shape.cornerExtraSmall,
    },
    disabledContentWrapper: {
      flexDirection: 'row',
      flex: 1,
      opacity: theme.stateLayer.disabledOpacity,
    },
    textBlock: {
      flex: 1,
    },
    overlineText: {
      ...theme.typography.labelSmall,
      color: theme.colors.onSurfaceVariant,
    },
    headlineText: {
      ...theme.typography.bodyLarge,
      color: headlineColor,
    },
    supportingText: {
      ...theme.typography.bodyMedium,
      color: theme.colors.onSurfaceVariant,
    },
    trailingBlock: {
      alignItems: 'flex-end',
    },
    trailingSupportingText: {
      ...theme.typography.labelSmall,
      color: theme.colors.onSurfaceVariant,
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
