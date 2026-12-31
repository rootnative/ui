import type { MaterialTheme } from '@rootnative/core/material'
import { alphaColor } from '@rootnative/utils'
import { StyleSheet } from 'react-native'
import { focusRingBox } from '../internal/focusRing'
import type { ExpressiveSize } from '../internal/size'
import type {
  IconButtonShape,
  IconButtonVariant,
  IconButtonWidth,
} from './types'

export const ICON_BUTTON_FOCUS_RING_OFFSET = 2
export const ICON_BUTTON_FOCUS_RING_WIDTH = 3

type ShapeCorner = Exclude<keyof MaterialTheme['shape'], 'roundness'>

/**
 * Per-size Expressive geometry (androidx `*IconButtonTokens.kt`). `height`
 * is the container height (and the `uniform` width); `narrow`/`wide` are the
 * alternate container widths; `iconSize` is the glyph size; `outlineWidth`
 * is the outlined-variant border. The three corners name a `theme.shape`
 * token: `squareCorner` is the resting corner of the `'square'` shape,
 * `pressedCorner` the press morph target, and `selectedCorner` the resting
 * corner a *round* toggle adopts when selected (the square selected state
 * inverts to a pill — handled in the component).
 */
export interface IconButtonSizeTokens {
  height: number
  narrow: number
  uniform: number
  wide: number
  iconSize: number
  outlineWidth: number
  squareCorner: ShapeCorner
  pressedCorner: ShapeCorner
  selectedCorner: ShapeCorner
}

const ICON_BUTTON_SIZE_TOKENS: Record<ExpressiveSize, IconButtonSizeTokens> = {
  extraSmall: {
    height: 32,
    narrow: 28,
    uniform: 32,
    wide: 40,
    iconSize: 20,
    outlineWidth: 1,
    squareCorner: 'cornerMedium',
    pressedCorner: 'cornerSmall',
    selectedCorner: 'cornerMedium',
  },
  small: {
    height: 40,
    narrow: 32,
    uniform: 40,
    wide: 52,
    iconSize: 24,
    outlineWidth: 1,
    squareCorner: 'cornerMedium',
    pressedCorner: 'cornerSmall',
    selectedCorner: 'cornerMedium',
  },
  medium: {
    height: 56,
    narrow: 48,
    uniform: 56,
    wide: 72,
    iconSize: 24,
    outlineWidth: 1,
    squareCorner: 'cornerLarge',
    pressedCorner: 'cornerMedium',
    selectedCorner: 'cornerLarge',
  },
  large: {
    height: 96,
    narrow: 64,
    uniform: 96,
    wide: 128,
    iconSize: 32,
    outlineWidth: 2,
    squareCorner: 'cornerExtraLarge',
    pressedCorner: 'cornerLarge',
    selectedCorner: 'cornerExtraLarge',
  },
  extraLarge: {
    height: 136,
    narrow: 104,
    uniform: 136,
    wide: 184,
    iconSize: 40,
    outlineWidth: 3,
    squareCorner: 'cornerExtraLarge',
    pressedCorner: 'cornerLarge',
    selectedCorner: 'cornerExtraLarge',
  },
}

export function getIconButtonSizeTokens(
  size: ExpressiveSize,
): IconButtonSizeTokens {
  return ICON_BUTTON_SIZE_TOKENS[size]
}

export function getIconButtonWidth(
  size: ExpressiveSize,
  width: IconButtonWidth,
): number {
  return ICON_BUTTON_SIZE_TOKENS[size][width]
}

/**
 * Resting and pressed corner radii for the shape morph, in dp, accounting
 * for the toggle-selected shape inversion. `'round'` rests as a pill
 * (min(height,width)/2) unless selected, when it adopts the theme corner
 * that `selectedCorner` names (squarer). `'square'` rests at the
 * `squareCorner` corner unless selected, when it inverts to a pill. Both
 * morph toward the `pressedCorner` corner. A theme corner above the pill
 * radius stops at the pill, so the morph never runs in the range that the
 * renderer clamps.
 */
export function getIconButtonMorphRadii(
  theme: MaterialTheme,
  size: ExpressiveSize,
  shape: IconButtonShape,
  width: IconButtonWidth,
  selected: boolean,
): { rest: number; pressed: number } {
  const tokens = ICON_BUTTON_SIZE_TOKENS[size]
  const pill = Math.min(tokens.height, tokens[width]) / 2
  const corner = (token: ShapeCorner) => Math.min(theme.shape[token], pill)
  let rest: number
  if (shape === 'round') {
    rest = selected ? corner(tokens.selectedCorner) : pill
  } else {
    rest = selected ? pill : corner(tokens.squareCorner)
  }
  return { rest, pressed: corner(tokens.pressedCorner) }
}

export interface IconButtonColors {
  backgroundColor: string
  borderColor: string
  borderWidth: number
  disabledBackgroundColor: string
  disabledBorderColor: string
}

export function getIconButtonColors(
  theme: MaterialTheme,
  variant: IconButtonVariant,
  isToggle: boolean,
  selected: boolean,
  toolbarSelectedContainer?: string,
): IconButtonColors {
  // Per MD3: DisabledContainerOpacity = 0.12
  const disabledContainerColor = alphaColor(
    theme.colors.onSurface,
    theme.stateLayer.disabledContainerOpacity,
  )
  const disabledOutlineColor = alphaColor(
    theme.colors.onSurface,
    theme.stateLayer.disabledContainerOpacity,
  )
  const toggleUnselectedBg = theme.colors.surfaceContainerHighest

  let baseBg: string
  let borderColor: string = 'transparent'
  let borderWidth = 0
  let disabledBg = disabledContainerColor
  let disabledBorderColor = disabledContainerColor

  if (variant === 'filled') {
    if (isToggle && !selected) {
      baseBg = toggleUnselectedBg
    } else {
      baseBg = theme.colors.primary
    }
    borderColor = baseBg
  } else if (variant === 'tonal') {
    if (isToggle && !selected) {
      baseBg = toggleUnselectedBg
    } else {
      baseBg = theme.colors.secondaryContainer
    }
    borderColor = baseBg
  } else if (variant === 'outlined') {
    if (isToggle && selected) {
      baseBg = theme.colors.inverseSurface
      borderColor = baseBg
      borderWidth = 0
    } else {
      baseBg = 'transparent'
      // Expressive token (androidx `OutlinedIconButtonTokens.OutlineColor`).
      borderColor = theme.colors.outlineVariant
      borderWidth = 1
      disabledBg = 'transparent'
      disabledBorderColor = disabledOutlineColor
    }
  } else {
    // standard. In a `Toolbar`, a selected toggle fills with the
    // `SelectedButtonContainerColor` of the toolbar tokens.
    baseBg =
      isToggle && selected && toolbarSelectedContainer
        ? toolbarSelectedContainer
        : 'transparent'
    disabledBg = 'transparent'
    disabledBorderColor = 'transparent'
  }

  return {
    backgroundColor: baseBg,
    borderColor,
    borderWidth,
    disabledBackgroundColor: disabledBg,
    disabledBorderColor,
  }
}

export function applyContainerColorOverride(
  theme: MaterialTheme,
  colors: IconButtonColors,
  containerColor: string,
): IconButtonColors {
  return {
    ...colors,
    backgroundColor: containerColor,
    borderColor: containerColor,
    borderWidth: 0,
  }
}

export function createStyles(theme: MaterialTheme) {
  return StyleSheet.create({
    wrapper: {
      alignItems: 'flex-start' as const,
    },
    container: {
      // width/height/borderRadius are applied per size/width/shape in the
      // component (the morph and the width prop both need runtime values).
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
    },
    disabled: {
      cursor: 'auto',
    },
    // borderRadius applied per size in the component.
    focusRing: focusRingBox(
      ICON_BUTTON_FOCUS_RING_OFFSET,
      ICON_BUTTON_FOCUS_RING_WIDTH,
      theme.colors.secondary,
    ),
  })
}
