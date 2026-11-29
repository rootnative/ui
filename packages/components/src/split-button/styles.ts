import type { MaterialTheme, TypographyToken } from '@rootnative/core'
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
 * Per-size geometry (androidx `SplitButton<Size>Tokens.kt`, version
 * 41.1.19). The paddings and the icon size are absolute dp. `innerCorner`
 * names the `theme.shape` token of the two corners that face the other
 * button. The height, the leading icon size, the label typography and the
 * outline width are the `Button` tokens of the size.
 */
export interface SplitButtonSizeTokens {
  leadingPaddingStart: number
  leadingPaddingEnd: number
  trailingPadding: number
  trailingIconSize: number
  innerCorner: ShapeCorner
}

const SPLIT_BUTTON_SIZE_TOKENS: Record<ExpressiveSize, SplitButtonSizeTokens> =
  {
    extraSmall: {
      leadingPaddingStart: 12,
      leadingPaddingEnd: 10,
      trailingPadding: 13,
      trailingIconSize: 22,
      innerCorner: 'cornerExtraSmall',
    },
    small: {
      leadingPaddingStart: 16,
      leadingPaddingEnd: 12,
      trailingPadding: 13,
      trailingIconSize: 22,
      innerCorner: 'cornerExtraSmall',
    },
    medium: {
      leadingPaddingStart: 24,
      leadingPaddingEnd: 24,
      trailingPadding: 15,
      trailingIconSize: 26,
      innerCorner: 'cornerExtraSmall',
    },
    large: {
      leadingPaddingStart: 48,
      leadingPaddingEnd: 48,
      trailingPadding: 29,
      trailingIconSize: 38,
      innerCorner: 'cornerSmall',
    },
    extraLarge: {
      leadingPaddingStart: 64,
      leadingPaddingEnd: 64,
      trailingPadding: 43,
      trailingIconSize: 50,
      innerCorner: 'cornerMedium',
    },
  }

export function getSplitButtonSizeTokens(
  size: ExpressiveSize,
): SplitButtonSizeTokens {
  return SPLIT_BUTTON_SIZE_TOKENS[size]
}

export type SplitButtonPart = 'leading' | 'trailing'

/** The radius of the two start corners and of the two end corners, in dp. */
export interface PartCornerRadii {
  start: number
  end: number
}

/**
 * The corners of one button. The two outer corners are a pill: half the
 * container height, never the `cornerFull` sentinel, so a later morph has a
 * real distance to travel. The two inner corners take the size token, and an
 * expanded trailing button is a pill on all four (Compose
 * `TrailingCheckedShape`).
 */
export function getPartCornerRadii(
  theme: MaterialTheme,
  size: ExpressiveSize,
  part: SplitButtonPart,
  expanded: boolean,
): PartCornerRadii {
  const pill = getButtonSizeTokens(size).height / 2
  const inner = Math.min(
    theme.shape[SPLIT_BUTTON_SIZE_TOKENS[size].innerCorner],
    pill,
  )
  if (part === 'leading') return { start: pill, end: inner }
  return { start: expanded ? pill : inner, end: pill }
}

/** The four corner style keys, resolved against the layout direction. */
export interface CornerKeys {
  topStart: string
  topEnd: string
  bottomStart: string
  bottomEnd: string
}

/** `outset` is what a focus ring adds to the corner of its control. */
export function cornerStyle(
  radii: PartCornerRadii,
  keys: CornerKeys,
  outset = 0,
): ViewStyle {
  return {
    [keys.topStart]: radii.start + outset,
    [keys.bottomStart]: radii.start + outset,
    [keys.topEnd]: radii.end + outset,
    [keys.bottomEnd]: radii.end + outset,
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
