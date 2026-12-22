import type { MaterialTheme } from '@rootnative/core'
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
 * `extended` is the label form, which is always 56dp and ignores `size`.
 * `medium` is 56dp, the same as `baseline`. In 0.2.0 it becomes 80dp, so
 * read `baseline` for the 56dp FAB.
 */
export const FAB_SIZES = {
  small: 40,
  baseline: 56,
  medium: 56,
  large: 96,
  extended: 56,
} as const

/** Icon size in dp for each FAB size. `large` is the only one that differs. */
export const FAB_ICON_SIZES = {
  small: 24,
  baseline: 24,
  medium: 24,
  large: 36,
  extended: 24,
} as const

/** The text-side padding and the minimum width of an extended FAB, per MD3. */
const EXTENDED_TEXT_PADDING = 20
const EXTENDED_MIN_WIDTH = 80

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
  if (size === 'large') return styles.sizeLarge
  return styles.sizeBaseline
}

export function getFABIconPixelSize(size: FABSize): number {
  return FAB_ICON_SIZES[size]
}

export function createStyles(theme: MaterialTheme) {
  const ringOutset = focusRingOutset(FAB_FOCUS_RING_OFFSET)
  const elevationLevel3 = elevationStyle(theme.elevation.level3)
  const labelStyle = theme.typography.labelLarge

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
    elevationLayerRadiusSmall: {
      borderRadius: theme.shape.cornerMedium,
    },
    elevationLayerRadiusBaseline: {
      borderRadius: theme.shape.cornerLarge,
    },
    elevationLayerRadiusLarge: {
      borderRadius: theme.shape.cornerExtraLarge,
    },
    sizeSmall: {
      width: FAB_SIZES.small,
      height: FAB_SIZES.small,
      borderRadius: theme.shape.cornerMedium,
    },
    sizeBaseline: {
      width: FAB_SIZES.baseline,
      height: FAB_SIZES.baseline,
      borderRadius: theme.shape.cornerLarge,
    },
    sizeLarge: {
      width: FAB_SIZES.large,
      height: FAB_SIZES.large,
      borderRadius: theme.shape.cornerExtraLarge,
    },
    extended: {
      flexDirection: 'row',
      height: FAB_SIZES.extended,
      minWidth: EXTENDED_MIN_WIDTH,
      // MD3 spec: 20dp horizontal padding (no token in theme.spacing).
      paddingHorizontal: EXTENDED_TEXT_PADDING,
      borderRadius: theme.shape.cornerLarge,
    },
    // While an extended FAB collapses, stays collapsed, or expands, as the
    // Compose `ExtendedFloatingActionButton(expanded)` does. The container is
    // the 56dp FAB with the icon centred. The 12dp gap, the label and the
    // last 4dp of the 20dp end padding ride in one slot that a clip shrinks
    // toward the icon. The slot is at least 24dp wide, so a fully open slot
    // gives the same width as the plain extended layout, 80dp at least.
    extendedCollapsible: {
      paddingHorizontal: theme.spacing.md,
      minWidth: FAB_SIZES.baseline,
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
    labelSlot: {
      flexDirection: 'row',
      alignItems: 'center',
      minWidth: Math.max(
        0,
        EXTENDED_MIN_WIDTH - 2 * theme.spacing.md - FAB_ICON_SIZES.extended,
      ),
    },
    labelGap: {
      width: theme.spacing.sm + theme.spacing.xs,
    },
    labelEnd: {
      width: Math.max(0, EXTENDED_TEXT_PADDING - theme.spacing.md),
    },
    label: {
      fontFamily: labelStyle.fontFamily,
      fontSize: labelStyle.fontSize,
      lineHeight: labelStyle.lineHeight,
      fontWeight: labelStyle.fontWeight,
      letterSpacing: labelStyle.letterSpacing,
    },
    disabled: {
      cursor: 'auto',
    },
    focusRing: focusRingBox(
      FAB_FOCUS_RING_OFFSET,
      FAB_FOCUS_RING_WIDTH,
      theme.colors.secondary,
    ),
    focusRingSmall: {
      borderRadius: theme.shape.cornerMedium + ringOutset,
    },
    focusRingBaseline: {
      borderRadius: theme.shape.cornerLarge + ringOutset,
    },
    focusRingLarge: {
      borderRadius: theme.shape.cornerExtraLarge + ringOutset,
    },
  })
}

// The one-sided styles take style keys that the caller resolves against the
// layout direction on each render. react-native-web resolves a logical key,
// such as `paddingStart`, as LTR under `<html dir="rtl">`, also in a
// `StyleSheet.create` style.

/**
 * The side padding of an extended FAB with an icon. MD3 spec: 16dp on the
 * icon side, 20dp on the text side. A `StyleSheet` style, as before, so a
 * consumer `style` keeps its precedence on the web: react-native-web puts an
 * inline key above each of its classes.
 */
export function extendedIconInsetStyle(
  theme: MaterialTheme,
  startKey: string,
  endKey: string,
): ViewStyle {
  return StyleSheet.create({
    inset: { [startKey]: theme.spacing.md, [endKey]: EXTENDED_TEXT_PADDING },
  }).inset
}

/**
 * The open width of the label slot of a collapsible extended FAB, from the
 * width of its label. It matches the `labelSlot` style.
 */
export function extendedLabelSlotWidth(
  theme: MaterialTheme,
  labelWidth: number,
): number {
  return Math.max(
    EXTENDED_MIN_WIDTH - 2 * theme.spacing.md - FAB_ICON_SIZES.extended,
    theme.spacing.sm +
      theme.spacing.xs +
      labelWidth +
      Math.max(0, EXTENDED_TEXT_PADDING - theme.spacing.md),
  )
}

/** The 12dp gap between the icon and the label of an extended FAB. */
export function extendedIconGapStyle(
  theme: MaterialTheme,
  labelSideKey: string,
): ViewStyle {
  return { [labelSideKey]: theme.spacing.sm + theme.spacing.xs }
}
