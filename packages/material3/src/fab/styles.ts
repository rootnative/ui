import type { MaterialTheme } from '@rootnative/core/material'
import { alphaColor, elevationStyle } from '@rootnative/utils'
import { StyleSheet } from 'react-native'
import type { ViewStyle } from 'react-native'
import { focusRingBox, focusRingOutset } from '../internal/focusRing'
import type { FABSize, FABVariant } from './types'

export const FAB_FOCUS_RING_OFFSET = 2
export const FAB_FOCUS_RING_WIDTH = 3

/**
 * Container height in dp for each FAB size, per MD3. Exported because a FAB is
 * the usual reason to raise `SnackbarProvider`'s `bottomOffset`, and a consumer
 * computing that clearance should read the real number rather than hard-code
 * one that silently goes stale when a size changes. See `snackbarOffsetForFAB`.
 *
 * `extended` is the height of an extended FAB at `small` and `baseline`. A
 * `medium` or `large` extended FAB is as tall as the FAB of that size.
 */
export const FAB_SIZES = {
  small: 40,
  baseline: 56,
  medium: 80,
  large: 96,
  extended: 56,
} as const

/** Icon size in dp for each FAB size. */
export const FAB_ICON_SIZES = {
  small: 24,
  baseline: 24,
  medium: 28,
  large: 36,
  extended: 24,
} as const

/**
 * The corner of the 80dp FAB is `CornerLargeIncreased`, 20dp, which the
 * theme has no key for: 1.25 × `cornerLarge`, so it follows the roundness,
 * as the toolbar FAB does.
 */
const MEDIUM_CORNER_RATIO = 1.25

/** The corner radius of a FAB, and of an extended FAB, of each size. */
export function fabCorner(theme: MaterialTheme, size: FABSize): number {
  if (size === 'small') return theme.shape.cornerMedium
  if (size === 'medium') return theme.shape.cornerLarge * MEDIUM_CORNER_RATIO
  if (size === 'large') return theme.shape.cornerExtraLarge
  return theme.shape.cornerLarge
}

/** The extended FAB sizes. A `small` extended FAB is the `baseline` one. */
export type ExtendedFABSize = 'baseline' | 'medium' | 'large'

/** The layout of an extended FAB of one size. */
export interface ExtendedLayout {
  height: number
  icon: number
  corner: number
  typography: MaterialTheme['typography']['labelLarge']
  /** Padding on the icon side. */
  start: number
  /** Padding on the label side. */
  end: number
  /** The space between the icon and the label. */
  gap: number
  /** The side padding of a FAB with no icon. */
  textOnly: number
  minWidth: number
}

/**
 * `baseline` is the M3 extended FAB: 16dp on the icon side, 20dp on the text
 * side, 12dp between them, 80dp at least. `medium` and `large` are from
 * androidx.compose.material3 `ExtendedFabMediumTokens` and
 * `ExtendedFabLargeTokens` (41.1.19): 80dp high with a 28dp icon,
 * `titleLarge`, 26dp sides and a 12dp gap; 96dp high with a 36dp icon,
 * `headlineSmall`, 28dp sides and a 16dp gap. Compose gives both a minimum
 * width of their height.
 */
export function extendedLayout(
  theme: MaterialTheme,
  size: ExtendedFABSize,
): ExtendedLayout {
  if (size === 'medium') {
    return {
      height: FAB_SIZES.medium,
      icon: FAB_ICON_SIZES.medium,
      corner: fabCorner(theme, 'medium'),
      typography: theme.typography.titleLarge,
      start: 26,
      end: 26,
      gap: 12,
      textOnly: 26,
      minWidth: FAB_SIZES.medium,
    }
  }
  if (size === 'large') {
    return {
      height: FAB_SIZES.large,
      icon: FAB_ICON_SIZES.large,
      corner: fabCorner(theme, 'large'),
      typography: theme.typography.headlineSmall,
      start: 28,
      end: 28,
      gap: 16,
      textOnly: 28,
      minWidth: FAB_SIZES.large,
    }
  }
  return {
    height: FAB_SIZES.extended,
    icon: FAB_ICON_SIZES.extended,
    corner: fabCorner(theme, 'baseline'),
    typography: theme.typography.labelLarge,
    start: theme.spacing.md,
    end: 20,
    gap: theme.spacing.sm + theme.spacing.xs,
    textOnly: 20,
    minWidth: 80,
  }
}

/**
 * The minimum width of the label slot: what the open FAB needs beyond the
 * collapsed one to reach its own minimum width.
 */
function labelSlotMinWidth(layout: ExtendedLayout): number {
  return Math.max(0, layout.minWidth - 2 * layout.start - layout.icon)
}

/**
 * The inner track of the label slot is this wide, so the label lays out at
 * its own width while the clip around it is narrower.
 */
const LABEL_TRACK_WIDTH = 2048

export interface FABColors {
  backgroundColor: string
  contentColor: string
  disabledBackgroundColor: string
  disabledContentColor: string
}

function getVariantColors(
  theme: MaterialTheme,
  variant: FABVariant,
): { backgroundColor: string; contentColor: string } {
  if (variant === 'secondary') {
    return {
      backgroundColor: theme.colors.secondaryContainer,
      contentColor: theme.colors.onSecondaryContainer,
    }
  }

  if (variant === 'tertiary') {
    return {
      backgroundColor: theme.colors.tertiaryContainer,
      contentColor: theme.colors.onTertiaryContainer,
    }
  }

  if (variant === 'surface') {
    return {
      backgroundColor: theme.colors.surfaceContainerHigh,
      contentColor: theme.colors.primary,
    }
  }

  return {
    backgroundColor: theme.colors.primaryContainer,
    contentColor: theme.colors.onPrimaryContainer,
  }
}

export function getResolvedFABColors(
  theme: MaterialTheme,
  variant: FABVariant,
  containerColorOverride?: string,
  contentColorOverride?: string,
): FABColors {
  const variantColors = getVariantColors(theme, variant)
  const backgroundColor =
    containerColorOverride ?? variantColors.backgroundColor
  const contentColor = contentColorOverride ?? variantColors.contentColor

  return {
    backgroundColor,
    contentColor,
    // Per MD3: DisabledContainerOpacity = 0.12, DisabledContentOpacity = 0.38
    disabledBackgroundColor: alphaColor(
      theme.colors.onSurface,
      theme.stateLayer.disabledContainerOpacity,
    ),
    disabledContentColor: alphaColor(
      theme.colors.onSurface,
      theme.stateLayer.disabledOpacity,
    ),
  }
}

export function getFABSizeStyle(
  styles: ReturnType<typeof createStyles>,
  size: FABSize,
) {
  if (size === 'small') return styles.sizeSmall
  if (size === 'medium') return styles.sizeMedium
  if (size === 'large') return styles.sizeLarge
  return styles.sizeBaseline
}

export function getFABIconPixelSize(size: FABSize): number {
  return FAB_ICON_SIZES[size]
}

export function createStyles(theme: MaterialTheme) {
  const elevationLevel3 = elevationStyle(theme.elevation.level3)

  return StyleSheet.create({
    wrapper: {
      alignItems: 'flex-start' as const,
    },
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
    },
    // Absolutely-positioned shadow carrier behind the container: `useShadow`
    // interpolates it from level 3 (rest) → level 4 (hover) per MD3. It is a
    // separate node rather than the container itself because the container
    // clips, and a clipped view's own shadow is clipped away on iOS. The
    // background color is applied dynamically in the component (it depends on
    // the resolved container color); the static level-3 shadow is the rest
    // baseline the animated style then owns.
    elevationLayer: {
      position: 'absolute' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      ...elevationLevel3,
    },
    sizeSmall: {
      width: FAB_SIZES.small,
      height: FAB_SIZES.small,
      borderRadius: fabCorner(theme, 'small'),
    },
    sizeBaseline: {
      width: FAB_SIZES.baseline,
      height: FAB_SIZES.baseline,
      borderRadius: fabCorner(theme, 'baseline'),
    },
    sizeMedium: {
      width: FAB_SIZES.medium,
      height: FAB_SIZES.medium,
      borderRadius: fabCorner(theme, 'medium'),
    },
    sizeLarge: {
      width: FAB_SIZES.large,
      height: FAB_SIZES.large,
      borderRadius: fabCorner(theme, 'large'),
    },
    labelClip: {
      alignSelf: 'stretch',
      overflow: 'hidden',
    },
    labelTrack: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      width: LABEL_TRACK_WIDTH,
      flexDirection: 'row',
      alignItems: 'center',
    },
    disabled: {
      cursor: 'auto',
    },
    focusRing: focusRingBox(
      FAB_FOCUS_RING_OFFSET,
      FAB_FOCUS_RING_WIDTH,
      theme.colors.secondary,
    ),
  })
}

/** The corner of the shadow carrier and of the focus ring around it. */
export function cornerStyles(corner: number) {
  return StyleSheet.create({
    elevationLayer: { borderRadius: corner },
    focusRing: {
      borderRadius: corner + focusRingOutset(FAB_FOCUS_RING_OFFSET),
    },
  })
}

/**
 * The styles of an extended FAB of one size.
 *
 * `collapsible` is the container while the FAB collapses, stays collapsed, or
 * expands, as the Compose `ExtendedFloatingActionButton(expanded)` does: the
 * FAB of the same height, with the icon centred. The gap, the label and the
 * rest of the label-side padding ride in one slot that a clip shrinks toward
 * the icon. The slot has a minimum width, so a fully open slot gives the same
 * width as the plain extended layout.
 */
export function createExtendedStyles(layout: ExtendedLayout) {
  const { typography } = layout
  return StyleSheet.create({
    extended: {
      flexDirection: 'row',
      height: layout.height,
      minWidth: layout.minWidth,
      paddingHorizontal: layout.textOnly,
      borderRadius: layout.corner,
    },
    collapsible: {
      paddingHorizontal: layout.start,
      minWidth: layout.height,
    },
    labelSlot: {
      flexDirection: 'row',
      alignItems: 'center',
      minWidth: labelSlotMinWidth(layout),
    },
    labelGap: {
      width: layout.gap,
    },
    labelEnd: {
      width: Math.max(0, layout.end - layout.start),
    },
    label: {
      fontFamily: typography.fontFamily,
      fontSize: typography.fontSize,
      lineHeight: typography.lineHeight,
      fontWeight: typography.fontWeight,
      letterSpacing: typography.letterSpacing,
    },
  })
}

// The one-sided styles take style keys that the caller resolves against the
// layout direction on each render. react-native-web resolves a logical key,
// such as `paddingStart`, as LTR under `<html dir="rtl">`, also in a
// `StyleSheet.create` style.

/**
 * The side padding of an extended FAB with an icon: `start` on the icon
 * side, `end` on the text side. A `StyleSheet` style, as before, so a
 * consumer `style` keeps its precedence on the web: react-native-web puts an
 * inline key above each of its classes.
 */
export function extendedIconInsetStyle(
  layout: ExtendedLayout,
  startKey: string,
  endKey: string,
): ViewStyle {
  return StyleSheet.create({
    inset: { [startKey]: layout.start, [endKey]: layout.end },
  }).inset
}

/**
 * The open width of the label slot of a collapsible extended FAB, from the
 * width of its label. It matches the `labelSlot` style.
 */
export function extendedLabelSlotWidth(
  layout: ExtendedLayout,
  labelWidth: number,
): number {
  return Math.max(
    labelSlotMinWidth(layout),
    layout.gap + labelWidth + Math.max(0, layout.end - layout.start),
  )
}

/** The gap between the icon and the label of an extended FAB. */
export function extendedIconGapStyle(
  layout: ExtendedLayout,
  labelSideKey: string,
): ViewStyle {
  return { [labelSideKey]: layout.gap }
}
