import { useIconResolver } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/core'
import { useShadow } from '@rootnative/inertia'
import { Animated } from '@rootnative/inertia/reanimated'
import { renderIcon, resolveLogicalKey } from '@rootnative/utils'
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
import { resolveLogicalCornerKey } from '../internal/resolveLogicalCornerKey'
import { getDefaultHitSlop } from '../internal/touchTarget'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { useFocusRingStyle, useStateLayer } from '../internal/useStateLayer'
import {
  SPLIT_BUTTON_FOCUS_RING_OFFSET,
  SPLIT_BUTTON_FOCUS_RING_WIDTH,
  cornerStyle,
  createStyles,
  getPartCornerRadii,
  getSplitButtonSizeTokens,
  iconGapStyle,
  partInsetStyle,
  type SplitButtonPart,
} from './styles'
import type {
  SplitButtonProps,
  SplitButtonSize,
  SplitButtonVariant,
} from './types'

export function SplitButton({
  children,
  style,
  variant = 'filled',
  size = 'small',
  leadingIcon,
  iconSize,
  trailingIcon = 'chevron-down',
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
    <View {...props} style={[styles.root, style]}>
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
        onPress={handleTrailingPress}
      >
        <View aria-hidden style={[styles.icon, trailingIconBox]}>
          {renderIcon(
            trailingIcon,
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
  onPress?: PressableProps['onPress']
  onLongPress?: PressableProps['onLongPress']
  children: ReactNode
}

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
  onPress,
  onLongPress,
  children,
}: SplitButtonPartViewProps) {
  const {
    style: stateLayerStyle,
    handlers,
    states,
  } = useStateLayer({
    rest: colors.backgroundColor,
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
  const topStartKey = resolveLogicalCornerKey('borderTopStartRadius')
  const topEndKey = resolveLogicalCornerKey('borderTopEndRadius')
  const bottomStartKey = resolveLogicalCornerKey('borderBottomStartRadius')
  const bottomEndKey = resolveLogicalCornerKey('borderBottomEndRadius')

  const inset = useMemo(
    () => partInsetStyle(variant, size, part, paddingStartKey, paddingEndKey),
    [variant, size, part, paddingStartKey, paddingEndKey],
  )

  const isExpanded = Boolean(expanded)
  const { corners, ringCorners } = useMemo(() => {
    const radii = getPartCornerRadii(theme, size, part, isExpanded)
    const keys = {
      topStart: topStartKey,
      topEnd: topEndKey,
      bottomStart: bottomStartKey,
      bottomEnd: bottomEndKey,
    }
    const ringOutset = focusRingOutset(
      SPLIT_BUTTON_FOCUS_RING_OFFSET + SPLIT_BUTTON_FOCUS_RING_WIDTH,
    )
    return {
      corners: cornerStyle(radii, keys),
      ringCorners: cornerStyle(radii, keys, ringOutset),
    }
  }, [
    theme,
    size,
    part,
    isExpanded,
    topStartKey,
    topEndKey,
    bottomStartKey,
    bottomEndKey,
  ])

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

  const expandedState: { 'aria-expanded'?: boolean } =
    expanded === undefined ? {} : { 'aria-expanded': expanded }

  const containerStyle: (ViewStyle | undefined)[] = [
    styles.container,
    part === 'leading' ? styles.leadingContainer : undefined,
    inset,
    corners,
  ]

  return (
    <View style={styles.part}>
      <Animated.View
        style={[
          styles.focusRing,
          ringCorners,
          focusRingOpacity,
          pointerEvents.none,
        ]}
      />
      {showElevationLayer ? (
        <Animated.View
          style={[
            styles.elevationLayer,
            corners,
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
        {...(disabled ? undefined : handlers)}
        style={[
          containerStyle,
          webOutlineReset,
          // The state-layer style owns backgroundColor, also while disabled:
          // a view keeps the last value that an animated style wrote.
          stateLayerStyle,
          disabled ? styles.disabledContainer : undefined,
        ]}
      >
        {children}
      </AnimatedPressable>
    </View>
  )
}
