import { useIconResolver } from '@rootnative/core'
import { useShadow } from '@rootnative/inertia'
import { Animated } from '@rootnative/inertia/reanimated'
import { renderIcon, resolveLogicalKey } from '@rootnative/utils'
import { useMemo } from 'react'
import { Text, View } from 'react-native'
import { elevationShadowConfig } from '../elevation-shadow'
import { AnimatedPressable } from '../internal/AnimatedPressable'
import { composeHandlers } from '../internal/composeHandlers'
import { webOutlineReset } from '../internal/focusOutline'
import { pointerEvents } from '../internal/pointerEvents'
import { splitLayoutStyle } from '../internal/splitLayoutStyle'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { useStateLayer } from '../internal/useStateLayer'
import { warnDeprecatedOnce } from '../internal/warnOnce'
import {
  createStyles,
  extendedIconGapStyle,
  extendedIconInsetStyle,
  getFABIconPixelSize,
  getFABSizeStyle,
  getResolvedFABColors,
} from './styles'
import type { FABProps, FABSize } from './types'

function getFocusRingSizeStyle(
  styles: ReturnType<typeof createStyles>,
  size: FABSize,
  isExtended: boolean,
) {
  if (isExtended) return styles.focusRingBaseline
  if (size === 'small') return styles.focusRingSmall
  if (size === 'large') return styles.focusRingLarge
  return styles.focusRingBaseline
}

function getElevationLayerRadiusStyle(
  styles: ReturnType<typeof createStyles>,
  size: FABSize,
  isExtended: boolean,
) {
  if (isExtended) return styles.elevationLayerRadiusBaseline
  if (size === 'small') return styles.elevationLayerRadiusSmall
  if (size === 'large') return styles.elevationLayerRadiusLarge
  return styles.elevationLayerRadiusBaseline
}

export function FAB({
  icon,
  label,
  variant = 'primary',
  size: sizeProp,
  containerColor,
  contentColor,
  labelStyle: labelStyleOverride,
  style,
  onPress,
  disabled = false,
  elevated = true,
  accessibilityLabel,
  hitSlop,
  ...rest
}: FABProps) {
  const isExtended = typeof label === 'string'
  if (sizeProp === 'medium') {
    warnDeprecatedOnce(
      'fab-size-medium',
      'FAB: size="medium" changes from 56dp to 80dp in 0.2.0, to match the ' +
        'MD3 Medium FAB. Pass size="baseline" to keep 56dp.',
    )
  }
  const size: FABSize = isExtended ? 'baseline' : (sizeProp ?? 'baseline')
  // MD3 minimum 48dp touch target — small FAB (40dp) needs 4dp hit slop.
  const resolvedHitSlop =
    hitSlop ?? (size === 'small' && !isExtended ? 4 : undefined)

  const theme = useMaterialTheme()
  const iconResolver = useIconResolver()
  const styles = useMemo(() => createStyles(theme), [theme])
  const isDisabled = Boolean(disabled)

  const colors = useMemo(
    () => getResolvedFABColors(theme, variant, containerColor, contentColor),
    [theme, variant, containerColor, contentColor],
  )

  // Keys resolved on each render, not in a memo, so the one-sided styles
  // follow a runtime change of the document `dir` on the web.
  const paddingStartKey = resolveLogicalKey('paddingStart')
  const paddingEndKey = resolveLogicalKey('paddingEnd')
  const marginEndKey = resolveLogicalKey('marginEnd')
  const extendedIconInset = useMemo(
    () => extendedIconInsetStyle(theme, paddingStartKey, paddingEndKey),
    [theme, paddingStartKey, paddingEndKey],
  )
  const extendedIconGap = useMemo(
    () => extendedIconGapStyle(theme, marginEndKey),
    [theme, marginEndKey],
  )

  const resolvedContentColor = isDisabled
    ? colors.disabledContentColor
    : colors.contentColor
  const iconPixelSize = getFABIconPixelSize(size)

  // State-layer crossfade (rest → focus → hover → press, press wins) with
  // keyboard-only focus gating, driven by the shared MD3 state-layer hook.
  // `colors` already folds in the containerColor/contentColor overrides, and
  // layers always derive from the resolved content color over the resolved
  // background (FAB containers are never transparent).
  const {
    style: stateLayerStyle,
    handlers,
    states,
    focusRingStyle: animatedFocusRingStyle,
  } = useStateLayer({
    rest: colors.backgroundColor,
    content: colors.contentColor,
    disabled: isDisabled,
    disabledContainerColor: colors.disabledBackgroundColor,
  })

  const showElevationLayer = elevated && !isDisabled

  // Elevation moves level 3 (rest) → level 4 (hover) per MD3 as one
  // interpolated shadow on a single unclipped carrier View behind the
  // container, driven by the gesture layer's hover progress. See Card.tsx for
  // why the shadow rides its own node.
  const restShadow = useMemo(
    () => elevationShadowConfig(theme.elevation.level3),
    [theme.elevation.level3],
  )
  const hoveredShadow = useMemo(
    () => elevationShadowConfig(theme.elevation.level4),
    [theme.elevation.level4],
  )
  const elevationShadowStyle = useShadow({
    from: restShadow,
    to: hoveredShadow,
    progress: states.hovered,
  })

  const elevationLayerColorStyle = useMemo(
    () => ({ backgroundColor: colors.backgroundColor }),
    [colors.backgroundColor],
  )

  const labelTextStyle = useMemo(
    () => [styles.label, { color: resolvedContentColor }, labelStyleOverride],
    [styles.label, resolvedContentColor, labelStyleOverride],
  )

  const disabledOverride = isDisabled
    ? { backgroundColor: colors.disabledBackgroundColor }
    : undefined

  const {
    outer: layoutStyle,
    frame: frameStyle,
    inner: containerStyle,
  } = useMemo(
    () => splitLayoutStyle(typeof style === 'function' ? undefined : style),
    [style],
  )

  return (
    <View style={[styles.wrapper, layoutStyle]}>
      <View style={frameStyle}>
        <Animated.View
          style={[
            styles.focusRing,
            getFocusRingSizeStyle(styles, size, isExtended),
            animatedFocusRingStyle,
            pointerEvents.none,
          ]}
        />
        {showElevationLayer ? (
          <Animated.View
            style={[
              styles.elevationLayer,
              getElevationLayerRadiusStyle(styles, size, isExtended),
              elevationLayerColorStyle,
              elevationShadowStyle,
              pointerEvents.none,
            ]}
          />
        ) : null}
        <AnimatedPressable
          {...rest}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? label}
          aria-disabled={isDisabled}
          disabled={isDisabled}
          hitSlop={resolvedHitSlop}
          onPress={onPress}
          {...(isDisabled ? undefined : composeHandlers(handlers, rest))}
          style={[
            styles.container,
            webOutlineReset,
            isExtended
              ? [styles.extended, icon ? extendedIconInset : undefined]
              : getFABSizeStyle(styles, size),
            // The gesture-layer style owns backgroundColor, also while
            // disabled: removing an animated style leaves its last value on
            // the view.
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
          {icon ? (
            <View aria-hidden style={isExtended ? extendedIconGap : undefined}>
              {renderIcon(
                icon,
                { size: iconPixelSize, color: resolvedContentColor },
                iconResolver,
              )}
            </View>
          ) : null}
          {isExtended ? <Text style={labelTextStyle}>{label}</Text> : null}
        </AnimatedPressable>
      </View>
    </View>
  )
}
