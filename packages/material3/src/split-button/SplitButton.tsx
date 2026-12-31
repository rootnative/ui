import { useIconResolver } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/core/material'
import { useShadow } from '@rootnative/inertia'
import {
  Animated,
  interpolate,
  useAnimatedStyle,
} from '@rootnative/inertia/reanimated'
import {
  alphaColor,
  blendColor,
  isRTLDirection,
  renderIcon,
  resolveLogicalKey,
  webKeepsPhysicalSides,
} from '@rootnative/utils'
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Text, View, type PressableProps, type ViewStyle } from 'react-native'
import {
  getButtonSizeTokens,
  getResolvedButtonColors,
  type VariantColors,
} from '../button/styles'
import { elevationShadowConfig } from '../elevation-shadow'
import { AnimatedPressable } from '../internal/AnimatedPressable'
import { webOutlineReset } from '../internal/focusOutline'
import { focusRingOutset } from '../internal/focusRing'
import { pointerEvents } from '../internal/pointerEvents'
import { getDefaultHitSlop } from '../internal/touchTarget'
import { useBooleanProgress } from '../internal/useBooleanProgress'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { composePressHandlers, usePressMorph } from '../internal/usePressMorph'
import { useFocusRingStyle, useStateLayer } from '../internal/useStateLayer'
import {
  SPLIT_BUTTON_FOCUS_RING_OFFSET,
  SPLIT_BUTTON_FOCUS_RING_WIDTH,
  OPTICAL_CENTER_COEFFICIENT,
  createStyles,
  getSplitButtonMorphRadii,
  getSplitButtonSizeTokens,
  iconGapStyle,
  partCornerStyle,
  partInsetStyle,
  type SplitButtonPart,
} from './styles'
import type {
  SplitButtonProps,
  SplitButtonSize,
  SplitButtonVariant,
} from './types'

const DEFAULT_TRAILING_ICON = 'chevron-down'

function SplitButtonPartView({
  part,
  theme,
  variant,
  size,
  colors,
  styles,
  disabled,
  accessibilityLabel,
  expanded,
  hasPopup,
  turnsWhenExpanded = false,
  onPress,
  onLongPress,
  children,
}: SplitButtonPartViewProps) {
  const isLeading = part === 'leading'
  const isExpanded = Boolean(expanded)

  // Compose draws the content color over an expanded trailing button at the
  // pressed opacity. The hover and press layers then derive from that color.
  const restColor = useMemo(() => {
    if (!isExpanded) return colors.backgroundColor
    const opacity = theme.stateLayer.pressedOpacity
    return colors.backgroundColor === 'transparent'
      ? alphaColor(colors.textColor, opacity)
      : blendColor(colors.backgroundColor, colors.textColor, opacity)
  }, [isExpanded, colors, theme.stateLayer.pressedOpacity])

  const {
    style: stateLayerStyle,
    handlers,
    states,
  } = useStateLayer({
    rest: restColor,
    content: colors.textColor,
    disabled,
    disabledContainerColor: disabled
      ? colors.disabledBackgroundColor
      : undefined,
  })
  const focusRingOpacity = useFocusRingStyle(states.focusVisible)

  // Keys resolved on each render, not in a memo, so the one-sided styles
  // follow a runtime change of the document `dir` on the web.
  const paddingStartKey = resolveLogicalKey('paddingStart')
  const paddingEndKey = resolveLogicalKey('paddingEnd')
  const inset = useMemo(
    () => partInsetStyle(variant, size, part, paddingStartKey, paddingEndKey),
    [variant, size, part, paddingStartKey, paddingEndKey],
  )

  // The shape morphs run on the spring with no bounce that Compose uses for
  // buttons. A press wins over the expanded shape, as in Compose
  // `shapeByInteraction`.
  const { pill, inner, innerPressed } = useMemo(
    () => getSplitButtonMorphRadii(theme, size),
    [theme, size],
  )
  const morph = usePressMorph({
    rest: inner,
    pressed: innerPressed,
    transition: 'spring-default-effects',
    disabled,
  })
  const pressProgress = morph.progress
  const expandedProgress = useBooleanProgress(
    isExpanded,
    'spring-default-effects',
  )
  const composedHandlers = useMemo(
    () => composePressHandlers(handlers, morph.handlers),
    [handlers, morph.handlers],
  )

  // Read on each render, so the corners follow a runtime change of the
  // document `dir`. An animated style writes physical keys, and only
  // react-native-web under an RTL document needs the mirror by hand.
  const startIsLeft = !webKeepsPhysicalSides()
  const ringOutset = focusRingOutset(
    SPLIT_BUTTON_FOCUS_RING_OFFSET + SPLIT_BUTTON_FOCUS_RING_WIDTH,
  )
  const restInner = isExpanded ? pill : inner
  const restCorners = isLeading
    ? partCornerStyle(pill, inner, startIsLeft)
    : partCornerStyle(restInner, pill, startIsLeft)
  const restRingCorners = isLeading
    ? partCornerStyle(pill, inner, startIsLeft, ringOutset)
    : partCornerStyle(restInner, pill, startIsLeft, ringOutset)

  const animatedCorners = useAnimatedStyle(() => {
    'worklet'
    const innerAtRest = isLeading
      ? inner
      : interpolate(expandedProgress.value, [0, 1], [inner, pill])
    const innerNow = interpolate(
      pressProgress.value,
      [0, 1],
      [innerAtRest, innerPressed],
    )
    const left = isLeading === startIsLeft ? pill : innerNow
    const right = isLeading === startIsLeft ? innerNow : pill
    return {
      borderTopLeftRadius: left,
      borderBottomLeftRadius: left,
      borderTopRightRadius: right,
      borderBottomRightRadius: right,
    }
  })
  const animatedRingCorners = useAnimatedStyle(() => {
    'worklet'
    const innerAtRest = isLeading
      ? inner
      : interpolate(expandedProgress.value, [0, 1], [inner, pill])
    const innerNow = interpolate(
      pressProgress.value,
      [0, 1],
      [innerAtRest, innerPressed],
    )
    const left = (isLeading === startIsLeft ? pill : innerNow) + ringOutset
    const right = (isLeading === startIsLeft ? innerNow : pill) + ringOutset
    return {
      borderTopLeftRadius: left,
      borderBottomLeftRadius: left,
      borderTopRightRadius: right,
      borderBottomRightRadius: right,
    }
  })

  // Optical centring of the trailing icon (Compose
  // `horizontalCenterOptically`): it moves toward the squarer side by a
  // share of the corner difference, at most by the padding. `translateX` is
  // physical, so RTL turns the sign.
  const maxOpticalOffset = getSplitButtonSizeTokens(size).trailingPadding
  const directionSign = isRTLDirection() ? -1 : 1
  const animatedContent = useAnimatedStyle(() => {
    'worklet'
    const innerAtRest = interpolate(
      expandedProgress.value,
      [0, 1],
      [inner, pill],
    )
    const start = interpolate(
      pressProgress.value,
      [0, 1],
      [innerAtRest, innerPressed],
    )
    const offset = Math.max(
      -maxOpticalOffset,
      Math.min(maxOpticalOffset, OPTICAL_CENTER_COEFFICIENT * (start - pill)),
    )
    const turn = turnsWhenExpanded
      ? interpolate(expandedProgress.value, [0, 1], [0, 180])
      : 0
    return {
      transform: [
        { translateX: offset * directionSign },
        { rotate: `${turn}deg` },
      ],
    }
  })

  // MD3 raises an elevated button from level 1 to 2 on hover, and a filled
  // or tonal one from level 0 to 1, as `Button` does. Outlined stays flat.
  const isElevated = variant === 'elevated'
  const showElevationLayer = variant !== 'outlined' && !disabled
  const restLevel = isElevated ? theme.elevation.level1 : theme.elevation.level0
  const hoverLevel = isElevated
    ? theme.elevation.level2
    : theme.elevation.level1
  const restShadow = useMemo(
    () => elevationShadowConfig(restLevel),
    [restLevel],
  )
  const hoveredShadow = useMemo(
    () => elevationShadowConfig(hoverLevel),
    [hoverLevel],
  )
  const elevationShadowStyle = useShadow({
    from: restShadow,
    to: hoveredShadow,
    progress: states.hovered,
  })

  // Vertical only. The two buttons sit 2dp apart, so a horizontal slop would
  // cover the other button.
  const hitSlop = useMemo(() => {
    const vertical = getDefaultHitSlop(getButtonSizeTokens(size).height)
    return { top: vertical, bottom: vertical, left: 0, right: 0 }
  }, [size])

  const expandedState: {
    'aria-expanded'?: boolean
    'aria-haspopup'?: 'menu'
  } =
    expanded === undefined
      ? {}
      : { 'aria-expanded': expanded, 'aria-haspopup': hasPopup }

  const containerStyle: (ViewStyle | undefined)[] = [
    styles.container,
    isLeading ? styles.leadingContainer : undefined,
    inset,
    restCorners,
  ]

  return (
    <View style={styles.part}>
      <Animated.View
        style={[
          styles.focusRing,
          restRingCorners,
          animatedRingCorners,
          focusRingOpacity,
          pointerEvents.none,
        ]}
      />
      {showElevationLayer ? (
        <Animated.View
          style={[
            styles.elevationLayer,
            restCorners,
            animatedCorners,
            elevationShadowStyle,
            pointerEvents.none,
          ]}
        />
      ) : null}
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        aria-disabled={disabled}
        {...expandedState}
        hitSlop={hitSlop}
        disabled={disabled}
        onPress={onPress}
        onLongPress={onLongPress}
        {...(disabled ? undefined : composedHandlers)}
        style={[
          containerStyle,
          webOutlineReset,
          // The state-layer style owns backgroundColor, also while disabled:
          // a view keeps the last value that an animated style wrote.
          stateLayerStyle,
          animatedCorners,
          disabled ? styles.disabledContainer : undefined,
        ]}
      >
        {isLeading ? (
          children
        ) : (
          <Animated.View style={animatedContent}>{children}</Animated.View>
        )}
      </AnimatedPressable>
    </View>
  )
}

export function SplitButton({
  children,
  style,
  variant = 'filled',
  size = 'small',
  leadingIcon,
  iconSize,
  trailingIcon,
  onPress,
  onLongPress,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  accessibilityLabel,
  trailingAccessibilityLabel,
  disabled = false,
  containerColor,
  contentColor,
  labelStyle: labelStyleOverride,
  ...props
}: SplitButtonProps) {
  const isDisabled = Boolean(disabled)
  const theme = useMaterialTheme()

  // A `Menu` clones its anchor with the popup semantics. They belong to the
  // trailing button, which opens the menu, not to the row. React Native's
  // types don't declare `aria-haspopup`.
  const { 'aria-haspopup': hasPopup, ...rowProps } = props as typeof props & {
    'aria-haspopup'?: 'menu'
  }
  const iconResolver = useIconResolver()

  const isControlled = expanded !== undefined
  const [selfExpanded, setSelfExpanded] = useState(defaultExpanded)
  const isExpanded = isControlled ? expanded : selfExpanded
  const handleTrailingPress = useCallback(() => {
    const next = !isExpanded
    if (!isControlled) setSelfExpanded(next)
    onExpandedChange?.(next)
  }, [isExpanded, isControlled, onExpandedChange])

  const colors = useMemo(
    () =>
      getResolvedButtonColors(
        theme,
        variant,
        undefined,
        containerColor,
        contentColor,
      ),
    [theme, variant, containerColor, contentColor],
  )
  const styles = useMemo(
    () => createStyles(theme, variant, size, colors),
    [theme, variant, size, colors],
  )

  // Resolved on each render, not in a memo, so the gap follows a runtime
  // change of the document `dir` on the web.
  const marginEndKey = resolveLogicalKey('marginEnd')
  const leadingIconGap = useMemo(
    () => iconGapStyle(marginEndKey),
    [marginEndKey],
  )

  const iconColor = isDisabled ? colors.disabledTextColor : colors.textColor
  const leadingIconSize = iconSize ?? getButtonSizeTokens(size).iconSize
  const trailingIconSize = getSplitButtonSizeTokens(size).trailingIconSize
  const leadingIconBox = { width: leadingIconSize, height: leadingIconSize }
  const trailingIconBox = { width: trailingIconSize, height: trailingIconSize }
  const hasLabel = children !== undefined && children !== ''

  const computedLabelStyle = useMemo(
    () => [
      styles.label,
      isDisabled ? styles.disabledLabel : undefined,
      labelStyleOverride,
    ],
    [isDisabled, styles.disabledLabel, styles.label, labelStyleOverride],
  )

  return (
    <View {...rowProps} aria-expanded={undefined} style={[styles.root, style]}>
      <SplitButtonPartView
        part="leading"
        theme={theme}
        variant={variant}
        size={size}
        colors={colors}
        styles={styles}
        disabled={isDisabled}
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onLongPress={onLongPress}
      >
        {leadingIcon ? (
          <View
            aria-hidden
            style={[
              styles.icon,
              hasLabel ? leadingIconGap : undefined,
              leadingIconBox,
            ]}
          >
            {renderIcon(
              leadingIcon,
              { size: leadingIconSize, color: iconColor },
              iconResolver,
            )}
          </View>
        ) : null}
        {hasLabel ? <Text style={computedLabelStyle}>{children}</Text> : null}
      </SplitButtonPartView>
      <SplitButtonPartView
        part="trailing"
        theme={theme}
        variant={variant}
        size={size}
        colors={colors}
        styles={styles}
        disabled={isDisabled}
        accessibilityLabel={trailingAccessibilityLabel}
        expanded={isExpanded}
        hasPopup={hasPopup}
        turnsWhenExpanded={trailingIcon === undefined}
        onPress={handleTrailingPress}
      >
        <View aria-hidden style={[styles.icon, trailingIconBox]}>
          {renderIcon(
            trailingIcon ?? DEFAULT_TRAILING_ICON,
            { size: trailingIconSize, color: iconColor },
            iconResolver,
          )}
        </View>
      </SplitButtonPartView>
    </View>
  )
}

interface SplitButtonPartViewProps {
  part: SplitButtonPart
  theme: MaterialTheme
  variant: SplitButtonVariant
  size: SplitButtonSize
  colors: VariantColors
  styles: ReturnType<typeof createStyles>
  disabled: boolean
  accessibilityLabel: string | undefined
  /** Only the trailing button has this state. */
  expanded?: boolean
  hasPopup?: 'menu'
  /** The content turns 180° while expanded: only the default chevron. */
  turnsWhenExpanded?: boolean
  onPress?: PressableProps['onPress']
  onLongPress?: PressableProps['onLongPress']
  children: ReactNode
}
