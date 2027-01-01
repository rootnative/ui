import { useIconResolver } from '@rootnative/core'
import {
  Animated,
  interpolate,
  useAnimatedStyle,
} from '@rootnative/inertia/reanimated'
import { alphaColor, renderIcon } from '@rootnative/utils'
import { useCallback, useContext, useMemo, useState } from 'react'
import { View } from 'react-native'
import { AnimatedPressable } from '../internal/AnimatedPressable'
import { composeHandlers } from '../internal/composeHandlers'
import { webOutlineReset } from '../internal/focusOutline'
import { focusRingOutset } from '../internal/focusRing'
import { pointerEvents } from '../internal/pointerEvents'
import { pressedState } from '../internal/pressedState'
import { splitLayoutStyle } from '../internal/splitLayoutStyle'
import { getDefaultHitSlop } from '../internal/touchTarget'
import { useBooleanProgress } from '../internal/useBooleanProgress'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { composePressHandlers, usePressMorph } from '../internal/usePressMorph'
import { useStateLayer } from '../internal/useStateLayer'
import {
  AppBarContentColorContext,
  ToolbarSelectedColorsContext,
} from './context'
import type { ToolbarSelectedColors } from './context'
import {
  ICON_BUTTON_FOCUS_RING_OFFSET,
  ICON_BUTTON_FOCUS_RING_WIDTH,
  applyContainerColorOverride,
  createStyles,
  getIconButtonColors,
  getIconButtonMorphRadii,
  getIconButtonSizeTokens,
  getIconButtonWidth,
} from './styles'
import type { IconButtonProps, IconButtonVariant } from './types'

// In an `AppBar` slot or a `Toolbar`, a standard button takes the bar's
// content color where it would take `onSurfaceVariant`, as Compose's
// `LocalContentColor` does. A selected toggle keeps `primary`, except in a
// `Toolbar`, which gives it the selected colors of the toolbar tokens.
function getIconColor(
  variant: IconButtonVariant,
  theme: ReturnType<typeof useMaterialTheme>,
  isToggle: boolean,
  selected: boolean,
  barContentColor: string | undefined,
  toolbarSelected: ToolbarSelectedColors | undefined,
): string {
  if (isToggle) {
    if (variant === 'filled') {
      return selected ? theme.colors.onPrimary : theme.colors.primary
    }

    if (variant === 'tonal') {
      return selected
        ? theme.colors.onSecondaryContainer
        : theme.colors.onSurfaceVariant
    }

    if (variant === 'outlined') {
      return selected
        ? theme.colors.inverseOnSurface
        : theme.colors.onSurfaceVariant
    }

    return selected
      ? (toolbarSelected?.content ?? theme.colors.primary)
      : (barContentColor ?? theme.colors.onSurfaceVariant)
  }

  if (variant === 'filled') {
    return theme.colors.onPrimary
  }

  if (variant === 'tonal') {
    return theme.colors.onSecondaryContainer
  }

  if (variant === 'standard') {
    return barContentColor ?? theme.colors.onSurfaceVariant
  }

  return theme.colors.onSurfaceVariant
}

export function IconButton({
  icon,
  selectedIcon,
  iconColor,
  contentColor,
  containerColor,
  style,
  onPress,
  disabled = false,
  variant = 'filled',
  selected,
  defaultSelected,
  onSelectedChange,
  size = 'small',
  width = 'uniform',
  shape = 'round',
  hitSlop,
  accessibilityLabel,
  ...props
}: IconButtonProps) {
  const theme = useMaterialTheme()
  const iconResolver = useIconResolver()
  const barContentColor = useContext(AppBarContentColorContext)
  const toolbarSelected = useContext(ToolbarSelectedColorsContext)
  const styles = useMemo(() => createStyles(theme), [theme])
  const sizeTokens = getIconButtonSizeTokens(size)

  const isDisabled = Boolean(disabled)
  // Controlled and uncontrolled, the same idiom as Checkbox and Switch.
  const isControlledToggle = selected !== undefined
  const isToggle = isControlledToggle || defaultSelected !== undefined
  const [selfSelected, setSelfSelected] = useState(Boolean(defaultSelected))
  const isSelected = isControlledToggle ? Boolean(selected) : selfSelected
  const handlePress = useCallback(() => {
    if (isToggle) {
      const next = !isSelected
      if (!isControlledToggle) setSelfSelected(next)
      onSelectedChange?.(next)
    }
    onPress?.()
  }, [isToggle, isSelected, isControlledToggle, onSelectedChange, onPress])
  const defaultIconColor = getIconColor(
    variant,
    theme,
    isToggle,
    isSelected,
    barContentColor,
    toolbarSelected,
  )
  // Disabled always renders 38% onSurface — contentColor/iconColor never
  // override the MD3 disabled treatment.
  const resolvedIconColor = isDisabled
    ? alphaColor(theme.colors.onSurface, theme.stateLayer.disabledOpacity)
    : (contentColor ?? iconColor ?? defaultIconColor)
  const displayIcon =
    isToggle && isSelected && selectedIcon ? selectedIcon : icon
  const iconPixelSize = sizeTokens.iconSize
  const containerWidth = getIconButtonWidth(size, width)

  // Per axis, because the container is not square: `narrow` at `extraSmall`
  // is 28dp wide and 32dp tall, so one shared value taken from the height
  // would leave the width at 44dp — still under the 48dp floor. Collapses to
  // a plain number when both axes agree, which is the common `uniform` case.
  // Read off the token object before the memo rather than inside it. Reading
  // `sizeTokens.height` in the body makes the React Compiler infer the whole
  // `sizeTokens` object as the dependency while the declared list says only
  // `.height` — a mismatch that makes it skip optimizing this component
  // entirely (`react-hooks/preserve-manual-memoization`). A local const makes
  // the inferred and declared dependencies the same thing.
  const tokenHeight = sizeTokens.height
  const defaultHitSlop = useMemo(() => {
    const vertical = getDefaultHitSlop(tokenHeight)
    const horizontal = getDefaultHitSlop(containerWidth)
    if (vertical === horizontal) return vertical
    return {
      top: vertical,
      bottom: vertical,
      left: horizontal,
      right: horizontal,
    }
    // `containerWidth` is a plain local const and is never mutated, but the
    // compiler cannot prove that through `getIconButtonWidth`, so it declines
    // to optimize the component. Advisory only — `ui` does not run the React
    // Compiler in its build — and the memo itself is correct.
    // eslint-disable-next-line react-hooks/preserve-manual-memoization
  }, [tokenHeight, containerWidth])
  // ARIA props rather than `accessibilityState`: react-native-web 0.21 no
  // longer reads the nested state object, so it was silently dropping every
  // state on web. RN normalizes `aria-*` back into `accessibilityState` for
  // native, so this spelling serves both platforms.
  const ariaState = isToggle
    ? { 'aria-disabled': isDisabled, ...pressedState(isSelected) }
    : { 'aria-disabled': isDisabled }

  const colors = useMemo(() => {
    const base = getIconButtonColors(
      theme,
      variant,
      isToggle,
      isSelected,
      toolbarSelected?.container,
    )
    if (!containerColor) return base
    return applyContainerColorOverride(theme, base, containerColor)
  }, [theme, variant, isToggle, isSelected, toolbarSelected, containerColor])

  // State-layer crossfade (rest → focus → hover → press, press wins) with
  // keyboard-only focus gating, driven by the shared MD3 state-layer hook.
  // The overlay color the layers derive from matches styles.ts: the
  // default icon color (the variant/toggle color, or the bar color in an
  // `AppBar` slot) — or the resolved icon color when a containerColor
  // override re-derives the layers (per the override contract).
  const layerContent = containerColor ? resolvedIconColor : defaultIconColor
  const {
    style: stateLayerStyle,
    handlers,
    states,
  } = useStateLayer({
    rest: colors.backgroundColor,
    content: layerContent,
    disabled: isDisabled,
    disabledContainerColor: colors.disabledBackgroundColor,
  })

  // Expressive shape morphs, both on the bounce-free effects spring Compose
  // uses for icon buttons: press squashes toward cornerSmall (pressed wins),
  // and a selected toggle inverts the shape (round → squarer, square → pill)
  // to signal its state. Rest radii come from the size/width/shape tokens
  // for both the unselected and selected states; the selected progress
  // interpolates between them and the press morph squashes on top.
  const unselectedRest = getIconButtonMorphRadii(
    theme,
    size,
    shape,
    width,
    false,
  ).rest
  const { rest: selectedRest, pressed: pressedRadius } =
    getIconButtonMorphRadii(theme, size, shape, width, true)
  const morph = usePressMorph({
    rest: unselectedRest,
    pressed: pressedRadius,
    transition: 'spring-default-effects',
    disabled: isDisabled,
  })
  const morphProgress = morph.progress
  const selectedProgress = useBooleanProgress(
    isToggle && isSelected,
    'spring-default-effects',
  )

  const composedHandlers = useMemo(
    () => composePressHandlers(handlers, morph.handlers),
    [handlers, morph.handlers],
  )

  const animatedRadiusStyle = useAnimatedStyle(() => {
    'worklet'
    const rest = interpolate(
      selectedProgress.value,
      [0, 1],
      [unselectedRest, selectedRest],
    )
    return {
      borderRadius: interpolate(
        morphProgress.value,
        [0, 1],
        [rest, pressedRadius],
      ),
    }
  })

  // Interop escape hatch: the focus ring derives its opacity from the same
  // keyboard-focus progress the state layer runs on, and its radius follows
  // the shape morphs (offset outward) so it keeps hugging the container.
  const ringOutset = focusRingOutset(
    ICON_BUTTON_FOCUS_RING_OFFSET + ICON_BUTTON_FOCUS_RING_WIDTH,
  )
  const animatedFocusRingStyle = useAnimatedStyle(() => {
    'worklet'
    const rest = interpolate(
      selectedProgress.value,
      [0, 1],
      [unselectedRest, selectedRest],
    )
    return {
      opacity: states.focusVisible.value,
      borderRadius:
        interpolate(morphProgress.value, [0, 1], [rest, pressedRadius]) +
        ringOutset,
    }
  })

  const disabledOverride = isDisabled
    ? {
        backgroundColor: colors.disabledBackgroundColor,
        borderColor: colors.disabledBorderColor,
      }
    : undefined

  // Container dimensions from the size/width tokens, plus the outlined-variant
  // border (size-specific width: 1/1/1/2/3 dp). Dynamic, so it can't live in
  // createStyles.
  const sizeStyle = {
    width: containerWidth,
    height: sizeTokens.height,
    borderColor: colors.borderColor,
    borderWidth:
      variant === 'outlined' ? sizeTokens.outlineWidth : colors.borderWidth,
  }

  const {
    outer: layoutStyle,
    frame: frameStyle,
    inner: containerStyle,
  } = useMemo(
    () => splitLayoutStyle(typeof style === 'function' ? undefined : style),
    [style],
  )

  return (
    <Animated.View style={[styles.wrapper, layoutStyle]}>
      <View style={frameStyle}>
        <Animated.View
          style={[styles.focusRing, animatedFocusRingStyle, pointerEvents.none]}
        />
        <AnimatedPressable
          {...props}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          {...ariaState}
          disabled={isDisabled}
          hitSlop={hitSlop ?? defaultHitSlop}
          onPress={handlePress}
          {...(isDisabled
            ? undefined
            : composeHandlers(composedHandlers, props))}
          style={[
            styles.container,
            webOutlineReset,
            sizeStyle,
            // The gesture-layer style owns backgroundColor, also while
            // disabled: removing an animated style leaves its last value on
            // the view. The radius morph stays applied while disabled — a
            // selected toggle keeps its squarer resting shape (the press
            // progress is pinned to rest).
            animatedRadiusStyle,
            stateLayerStyle,
            disabledOverride,
            isDisabled ? styles.disabled : undefined,
            // Function-form `style` is intentionally dropped on animated
            // components — wrapping the whole `style` array in a function would
            // hide the animated container style from Reanimated's prop diff and
            // break the state-layer transitions. Use `containerColor` /
            // `contentColor` for state-aware styling instead.
            containerStyle,
          ]}
        >
          <View aria-hidden>
            {renderIcon(
              displayIcon,
              { size: iconPixelSize, color: resolvedIconColor },
              iconResolver,
            )}
          </View>
        </AnimatedPressable>
      </View>
    </Animated.View>
  )
}
