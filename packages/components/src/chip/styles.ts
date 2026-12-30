import type { MaterialTheme } from '@rootnative/core/material'
import { alphaColor, elevationStyle } from '@rootnative/utils'
import { StyleSheet } from 'react-native'
import type { ViewStyle } from 'react-native'
import { focusRingBox, focusRingOutset } from '../internal/focusRing'
import type { ChipVariant } from './types'

export const CHIP_FOCUS_RING_OFFSET = 2
export const CHIP_FOCUS_RING_WIDTH = 3

export const CHIP_HEIGHT = 32

/**
 * Resting corner radius of a selected filter chip. MD3 Expressive draws it as
 * a pill, and at the default roundness `cornerLarge` (16dp) is exactly half
 * the chip height, so the pill is read from that token rather than from the
 * `cornerFull` sentinel — `applyRoundness` never scales the sentinel, so a
 * theme with `roundness: 0` would still get a pill and could not express a
 * square selected chip. The cap keeps a rounder theme at a true pill.
 */
export function getChipSelectedRadius(theme: MaterialTheme): number {
  return Math.min(theme.shape.cornerLarge, CHIP_HEIGHT / 2)
}

/**
 * Resting corner radius per MD3 Expressive: selectable chips (filter/input)
 * sit at `cornerMedium` and morph from there (pill when selected, squarer
 * while pressed); assist/suggestion chips keep the static `cornerSmall`
 * baseline shape.
 */
export function getChipRestRadius(
  theme: MaterialTheme,
  variant: ChipVariant,
): number {
  return variant === 'filter' || variant === 'input'
    ? theme.shape.cornerMedium
    : theme.shape.cornerSmall
}

export interface VariantColors {
  backgroundColor: string
  textColor: string
  borderColor: string
  borderWidth: number
  disabledBackgroundColor: string
  disabledTextColor: string
  disabledBorderColor: string
}

function getVariantColors(
  theme: MaterialTheme,
  variant: ChipVariant,
  elevated: boolean,
  selected: boolean,
): VariantColors {
  const disabledContainerColor = alphaColor(
    theme.colors.onSurface,
    theme.stateLayer.disabledContainerOpacity,
  )
  const disabledLabelColor = alphaColor(
    theme.colors.onSurface,
    theme.stateLayer.disabledOpacity,
  )
  const disabledOutlineColor = alphaColor(
    theme.colors.onSurface,
    theme.stateLayer.disabledContainerOpacity,
  )

  // Filter chip — selected state
  if (variant === 'filter' && selected) {
    return {
      backgroundColor: theme.colors.secondaryContainer,
      textColor: theme.colors.onSecondaryContainer,
      borderColor: 'transparent',
      borderWidth: 0,
      disabledBackgroundColor: disabledContainerColor,
      disabledTextColor: disabledLabelColor,
      disabledBorderColor: 'transparent',
    }
  }

  // Elevated variants (assist, filter unselected, suggestion)
  // Input variant ignores elevated — always outlined
  if (elevated && variant !== 'input') {
    const textColor =
      variant === 'assist'
        ? theme.colors.onSurface
        : theme.colors.onSurfaceVariant
    return {
      backgroundColor: theme.colors.surfaceContainerLow,
      textColor,
      borderColor: 'transparent',
      borderWidth: 0,
      disabledBackgroundColor: disabledContainerColor,
      disabledTextColor: disabledLabelColor,
      disabledBorderColor: 'transparent',
    }
  }

  // Flat (outlined) variants — MD3 specifies a transparent container with a
  // 1dp outline, so state layers are alpha overlays instead of blends. The
  // disabled container also stays transparent (only the outline dims to 12%
  // onSurface); the 12% disabled container fill applies to elevated /
  // selected chips only.
  const textColor =
    variant === 'assist'
      ? theme.colors.onSurface
      : theme.colors.onSurfaceVariant

  return {
    backgroundColor: 'transparent',
    textColor,
    borderColor: theme.colors.outlineVariant,
    borderWidth: 1,
    disabledBackgroundColor: 'transparent',
    disabledTextColor: disabledLabelColor,
    disabledBorderColor: disabledOutlineColor,
  }
}

function applyColorOverrides(
  theme: MaterialTheme,
  colors: VariantColors,
  containerColor?: string,
  contentColor?: string,
): VariantColors {
  if (!containerColor && !contentColor) return colors

  const result = { ...colors }

  if (contentColor) {
    result.textColor = contentColor
  }

  if (containerColor) {
    result.backgroundColor = containerColor
    result.borderColor = containerColor
  }

  return result
}

export function getResolvedChipColors(
  theme: MaterialTheme,
  variant: ChipVariant,
  elevated: boolean,
  selected: boolean,
  containerColor?: string,
  contentColor?: string,
): VariantColors {
  return applyColorOverrides(
    theme,
    getVariantColors(theme, variant, elevated, selected),
    containerColor,
    contentColor,
  )
}

export function createStyles(
  theme: MaterialTheme,
  variant: ChipVariant,
  elevated: boolean,
  selected: boolean,
  containerColor?: string,
  contentColor?: string,
) {
  const colors = getResolvedChipColors(
    theme,
    variant,
    elevated,
    selected,
    containerColor,
    contentColor,
  )
  const labelStyle = theme.typography.labelLarge
  const elevationLevel0 = elevationStyle(theme.elevation.level0)
  const elevationLevel1 = elevationStyle(theme.elevation.level1)
  const restRadius = getChipRestRadius(theme, variant)
  const focusRingRadius = restRadius + focusRingOutset(CHIP_FOCUS_RING_OFFSET)

  return StyleSheet.create({
    wrapper: {
      alignItems: 'flex-start' as const,
    },
    container: {
      alignItems: 'center',
      flexDirection: 'row',
      height: CHIP_HEIGHT,
      borderRadius: restRadius,
      borderColor: colors.borderColor,
      borderWidth: colors.borderWidth,
      cursor: 'pointer',
      ...elevationLevel0,
    },
    disabledContainer: {
      backgroundColor: colors.disabledBackgroundColor,
      borderColor: colors.disabledBorderColor,
      cursor: 'auto',
      ...elevationLevel0,
    },
    // A chip with no action has no state layer, so the rest colour that the
    // layer gives an interactive chip goes here.
    staticContainer: {
      backgroundColor: colors.backgroundColor,
      cursor: 'auto',
    },
    // Absolutely-positioned shadow carrier behind the container: `useShadow`
    // interpolates it from level 1 (rest) → level 2 (hover) per MD3 while the
    // selection and press morphs drive its radius, so the shadow keeps the
    // container's shape. It has to be a separate node — the container sets
    // `overflow: 'hidden'`, and a clipped view's own shadow is clipped away on
    // iOS (see Card.tsx). The static level-1 shadow is the rest baseline the
    // animated style then owns.
    elevationLayer: {
      position: 'absolute' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: restRadius,
      backgroundColor: colors.backgroundColor,
      ...elevationLevel1,
    },
    focusRing: {
      ...focusRingBox(
        CHIP_FOCUS_RING_OFFSET,
        CHIP_FOCUS_RING_WIDTH,
        theme.colors.secondary,
      ),
      borderRadius: focusRingRadius,
    },
    // MD3 gives a chip one line of label. The chip is 32dp high, so a second
    // line is cut. A label that does not fit shrinks and ends with an
    // ellipsis.
    label: {
      flexShrink: 1,
      fontFamily: labelStyle.fontFamily,
      fontSize: labelStyle.fontSize,
      lineHeight: labelStyle.lineHeight,
      fontWeight: labelStyle.fontWeight,
      letterSpacing: labelStyle.letterSpacing,
      color: colors.textColor,
    },
    disabledLabel: {
      color: colors.disabledTextColor,
    },
    // `contentGapStyle` adds the gap to the label.
    avatar: {
      width: 24,
      height: 24,
      borderRadius: 12,
      overflow: 'hidden' as const,
    },
    // 24dp circular tap target with state layer (MD3 chip close affordance).
    // Rendered as a SIBLING of the chip's Pressable, absolutely positioned
    // over the space `closeSpacer` reserves in the row — nesting it inside
    // the chip would render <button> inside <button> on web (invalid DOM).
    // Position mirrors the flex layout: trailing padding is 8 when a close
    // target is shown, and the 24dp circle centers in the 32dp chip height.
    // `closeButtonPositionStyle` gives the 8dp from the end edge.
    closeButton: {
      position: 'absolute' as const,
      top: 4,
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
    },
    disabledCloseButton: {
      cursor: 'auto',
    },
    // In-flow placeholder that keeps the chip's width identical to the old
    // nested layout (close icon width + its 8dp leading margin).
    closeSpacer: {
      width: 24,
      height: 24,
    },
  })
}

// The one-sided styles take style keys that the caller resolves against the
// layout direction on each render. react-native-web resolves a logical key,
// such as `paddingStart`, as LTR under `<html dir="rtl">`, also in a
// `StyleSheet.create` style.

/**
 * The side padding of the container: 8dp on a side with an icon, an avatar or
 * a close target, 16dp otherwise. A `StyleSheet` style, as before, so a
 * consumer `style` keeps its precedence on the web: react-native-web puts an
 * inline key above each of its classes.
 */
export function containerInsetStyle(
  startKey: string,
  endKey: string,
  hasLeadingContent: boolean,
  hasTrailingContent: boolean,
): ViewStyle {
  return StyleSheet.create({
    inset: {
      [startKey]: hasLeadingContent ? 8 : 16,
      [endKey]: hasTrailingContent ? 8 : 16,
    },
  }).inset
}

/** The 8dp gap between the label and the content beside it. */
export function contentGapStyle(
  theme: MaterialTheme,
  labelSideKey: string,
): ViewStyle {
  return { [labelSideKey]: theme.spacing.sm }
}

/** The close target sits 8dp from the end edge, in the trailing padding. */
export function closeButtonPositionStyle(endKey: string): ViewStyle {
  return { [endKey]: 8 }
}
