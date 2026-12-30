import type { TypographyToken } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/core/material'
import { elevationStyle } from '@rootnative/utils'
import { StyleSheet } from 'react-native'
import type { ViewStyle } from 'react-native'
import { getButtonSizeTokens, type VariantColors } from '../button/styles'
import { focusRingBox } from '../internal/focusRing'
import type { ExpressiveSize } from '../internal/size'
import type { SplitButtonVariant } from './types'

export const SPLIT_BUTTON_FOCUS_RING_OFFSET = 2
export const SPLIT_BUTTON_FOCUS_RING_WIDTH = 3

/** `SplitButtonSmallTokens.BetweenSpace`, the same at each size. */
const BETWEEN_SPACE = 2

/** `SplitButtonDefaults.LeadingButtonMinWidth` / `TrailingButtonMinWidth`. */
const PART_MIN_WIDTH = 48

/** `ButtonDefaults.IconSpacing`. */
const ICON_GAP = 8

type ShapeCorner = Exclude<keyof MaterialTheme['shape'], 'roundness'>

/**
 * MD3 `CornerValueLargeIncreased` is 20dp. The theme has no such token, so
 * it is 1.25 times `cornerLarge`, as in the toolbar FAB.
 */
const LARGE_INCREASED_RATIO = 1.25

/**
 * Per-size geometry (androidx `SplitButton<Size>Tokens.kt`, version
 * 41.1.19). The paddings and the icon size are absolute dp. `innerCorner`
 * names the `theme.shape` token of the two corners that face the other
 * button, and `innerPressedCorner` their token during a press. The height,
 * the leading icon size, the label typography and the outline width are the
 * `Button` tokens of the size.
 */
export interface SplitButtonSizeTokens {
  leadingPaddingStart: number
  leadingPaddingEnd: number
  trailingPadding: number
  trailingIconSize: number
  innerCorner: ShapeCorner
  innerPressedCorner: ShapeCorner | 'largeIncreased'
}

const SPLIT_BUTTON_SIZE_TOKENS: Record<ExpressiveSize, SplitButtonSizeTokens> =
  {
    extraSmall: {
      leadingPaddingStart: 12,
      leadingPaddingEnd: 10,
      trailingPadding: 13,
      trailingIconSize: 22,
      innerCorner: 'cornerExtraSmall',
      innerPressedCorner: 'cornerSmall',
    },
    small: {
      leadingPaddingStart: 16,
      leadingPaddingEnd: 12,
      trailingPadding: 13,
      trailingIconSize: 22,
      innerCorner: 'cornerExtraSmall',
      innerPressedCorner: 'cornerMedium',
    },
    medium: {
      leadingPaddingStart: 24,
      leadingPaddingEnd: 24,
      trailingPadding: 15,
      trailingIconSize: 26,
      innerCorner: 'cornerExtraSmall',
      innerPressedCorner: 'cornerMedium',
    },
    large: {
      leadingPaddingStart: 48,
      leadingPaddingEnd: 48,
      trailingPadding: 29,
      trailingIconSize: 38,
      innerCorner: 'cornerSmall',
      innerPressedCorner: 'largeIncreased',
    },
    extraLarge: {
      leadingPaddingStart: 64,
      leadingPaddingEnd: 64,
      trailingPadding: 43,
      trailingIconSize: 50,
      innerCorner: 'cornerMedium',
      innerPressedCorner: 'largeIncreased',
    },
  }

export function getSplitButtonSizeTokens(
  size: ExpressiveSize,
): SplitButtonSizeTokens {
  return SPLIT_BUTTON_SIZE_TOKENS[size]
}

export type SplitButtonPart = 'leading' | 'trailing'

/**
 * Compose `CenterOpticallyCoefficient`: the share of the difference between
 * the start corners and the end corners that the trailing icon moves by.
 */
export const OPTICAL_CENTER_COEFFICIENT = 0.11

/** The corner radii that the shape morphs run between, in dp. */
export interface SplitButtonMorphRadii {
  /** The outer corners, and all four of an expanded trailing button. */
  pill: number
  /** The corners that face the other button, at rest. */
  inner: number
  /** The same corners while the button is pressed. */
  innerPressed: number
}

/**
 * The pill is half the container height, never the `cornerFull` sentinel,
 * so a morph has a real distance to travel. A theme corner above the pill
 * stops at the pill, for the same reason.
 */
export function getSplitButtonMorphRadii(
  theme: MaterialTheme,
  size: ExpressiveSize,
): SplitButtonMorphRadii {
  const tokens = SPLIT_BUTTON_SIZE_TOKENS[size]
  const pill = getButtonSizeTokens(size).height / 2
  const pressed =
    tokens.innerPressedCorner === 'largeIncreased'
      ? theme.shape.cornerLarge * LARGE_INCREASED_RATIO
      : theme.shape[tokens.innerPressedCorner]
  return {
    pill,
    inner: Math.min(theme.shape[tokens.innerCorner], pill),
    innerPressed: Math.min(pressed, pill),
  }
}

/**
 * The four corners of one button, in physical keys. `startIsLeft` is false
 * only where the caller mirrors by hand: react-native-web under an RTL
 * document. React Native, and a web runtime that swaps left and right, move
 * a left corner to the right side in RTL. `outset` is what a focus ring adds
 * to the corner of its control.
 */
export function partCornerStyle(
  start: number,
  end: number,
  startIsLeft: boolean,
  outset = 0,
): ViewStyle {
  const left = (startIsLeft ? start : end) + outset
  const right = (startIsLeft ? end : start) + outset
  return {
    borderTopLeftRadius: left,
    borderBottomLeftRadius: left,
    borderTopRightRadius: right,
    borderBottomRightRadius: right,
  }
}

/** The size-specific outline of the outlined variant; 0 for the others. */
export function getPartBorderWidth(
  variant: SplitButtonVariant,
  size: ExpressiveSize,
): number {
  return variant === 'outlined' ? getButtonSizeTokens(size).outlineWidth : 0
}

/**
 * The side padding of one button, less the border width: MD3 draws the
 * outline inside the token container, and React Native puts the border
 * outside the padding.
 */
export function partInsetStyle(
  variant: SplitButtonVariant,
  size: ExpressiveSize,
  part: SplitButtonPart,
  startKey: string,
  endKey: string,
): ViewStyle {
  const tokens = SPLIT_BUTTON_SIZE_TOKENS[size]
  const borderWidth = getPartBorderWidth(variant, size)
  const start =
    part === 'leading' ? tokens.leadingPaddingStart : tokens.trailingPadding
  const end =
    part === 'leading' ? tokens.leadingPaddingEnd : tokens.trailingPadding
  return { [startKey]: start - borderWidth, [endKey]: end - borderWidth }
}

/** The gap between the leading icon and the label, on the icon. */
export function iconGapStyle(labelSideKey: string): ViewStyle {
  return { [labelSideKey]: ICON_GAP }
}

export function createStyles(
  theme: MaterialTheme,
  variant: SplitButtonVariant,
  size: ExpressiveSize,
  colors: VariantColors,
) {
  const buttonTokens = getButtonSizeTokens(size)
  const labelStyle: TypographyToken = theme.typography[buttonTokens.labelRole]
  const borderWidth = getPartBorderWidth(variant, size)

  return StyleSheet.create({
    // A row stretches its children, so the two buttons keep one height when
    // the label wraps.
    root: {
      flexDirection: 'row',
      gap: BETWEEN_SPACE,
    },
    // No `alignSelf`: in a column that stretches the row, the two buttons
    // stay at the start edge.
    part: {
      flexDirection: 'column',
    },
    container: {
      flexGrow: 1,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      minWidth: PART_MIN_WIDTH,
      minHeight: buttonTokens.height,
      borderColor: colors.borderColor,
      borderWidth,
      cursor: 'pointer',
      ...elevationStyle(theme.elevation.level0),
    },
    leadingContainer: {
      paddingVertical: buttonTokens.paddingVertical - borderWidth,
    },
    disabledContainer: {
      backgroundColor: colors.disabledBackgroundColor,
      borderColor: colors.disabledBorderColor,
      cursor: 'auto',
    },
    // The shadow carrier behind each button. See Card.tsx for why the shadow
    // has its own node.
    elevationLayer: {
      position: 'absolute' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.backgroundColor,
      ...elevationStyle(theme.elevation.level1),
    },
    focusRing: focusRingBox(
      SPLIT_BUTTON_FOCUS_RING_OFFSET,
      SPLIT_BUTTON_FOCUS_RING_WIDTH,
      theme.colors.secondary,
    ),
    label: {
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
    // A box of the icon size: on the web, a glyph from an icon font can be
    // 1 px taller than its font size, and the button grew with it.
    icon: {
      alignItems: 'center',
      justifyContent: 'center',
    },
  })
}
