import { useIconResolver } from '@rootnative/core'
import {
  useInterpolatedStyle,
  useShadow,
  useTransform,
  useValueChange,
} from '@rootnative/inertia'
import { Animated } from '@rootnative/inertia/reanimated'
import { renderIcon, resolveLogicalKey } from '@rootnative/utils'
import { useCallback, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import type { LayoutChangeEvent } from 'react-native'
import { elevationShadowConfig } from '../elevation-shadow'
import { AnimatedPressable } from '../internal/AnimatedPressable'
import { composeHandlers } from '../internal/composeHandlers'
import { webOutlineReset } from '../internal/focusOutline'
import { pointerEvents } from '../internal/pointerEvents'
import { splitLayoutStyle } from '../internal/splitLayoutStyle'
import { useBooleanProgress } from '../internal/useBooleanProgress'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { useStateLayer } from '../internal/useStateLayer'
import {
  cornerStyles,
  createExtendedStyles,
  createStyles,
  extendedIconGapStyle,
  extendedIconInsetStyle,
  extendedLabelSlotWidth,
  extendedLayout,
  fabCorner,
  getFABIconPixelSize,
  getFABSizeStyle,
  getResolvedFABColors,
} from './styles'
import type { FABProps, FABSize } from './types'

/**
 * The width progress at which a collapsible extended FAB goes back to the
 * plain layout. The spring overshoots by less than 0.2% of the slot.
 */
const FULLY_OPEN = 0.999

export function FAB({
  icon,
  label,
  expanded = true,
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
  const requestedSize: FABSize = sizeProp ?? 'baseline'
  // An extended FAB has no 40dp form: `small` is the 56dp one.
  const size: FABSize =
    isExtended && requestedSize === 'small' ? 'baseline' : requestedSize
  // MD3 minimum 48dp touch target — small FAB (40dp) needs 4dp hit slop.
  const resolvedHitSlop = hitSlop ?? (size === 'small' ? 4 : undefined)

  const theme = useMaterialTheme()
  const iconResolver = useIconResolver()
  const styles = useMemo(() => createStyles(theme), [theme])
  const layout = useMemo(
    () => extendedLayout(theme, size === 'small' ? 'baseline' : size),
    [theme, size],
  )
  const extendedStyles = useMemo(() => createExtendedStyles(layout), [layout])
  const corners = useMemo(
    () => cornerStyles(fabCorner(theme, size)),
    [theme, size],
  )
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
    () => extendedIconInsetStyle(layout, paddingStartKey, paddingEndKey),
    [layout, paddingStartKey, paddingEndKey],
  )
  const extendedIconGap = useMemo(
    () => extendedIconGapStyle(layout, marginEndKey),
    [layout, marginEndKey],
  )

  // An extended FAB with an icon can collapse to the icon. At rest and open
  // it keeps the plain layout: no clip, no measure needed for the first
  // frame, and a consumer padding or minWidth applies as before. While it
  // collapses, stays collapsed or expands, the label rides in a clipped slot.
  const collapsible = isExtended && icon != null
  const open = !collapsible || expanded
  const slotProgress = useBooleanProgress(open, 'spring-fast-spatial')
  const labelFade = useBooleanProgress(open, 'spring-fast-effects')
  const fullyOpen = useTransform(() => {
    'worklet'
    return slotProgress.value >= FULLY_OPEN ? 1 : 0
  })
  const [restsOpen, setRestsOpen] = useState(open)
  useValueChange(fullyOpen, (current) => setRestsOpen(current === 1))
  const clipped = collapsible && !(open && restsOpen)

  const [slotWidth, setSlotWidth] = useState(0)
  const handleLabelLayout = useCallback(
    (event: LayoutChangeEvent) => {
      setSlotWidth(
        extendedLabelSlotWidth(layout, event.nativeEvent.layout.width),
      )
    },
    [layout],
  )
  const handleSlotLayout = useCallback((event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout
    // A slot that has not laid out yet reports 0. The last width stays.
    if (width > 0) setSlotWidth(width)
  }, [])
  const slotClipStyle = useInterpolatedStyle(slotProgress, {
    width: [0, slotWidth],
  })
  const labelFadeStyle = useInterpolatedStyle(labelFade, { opacity: [0, 1] })
  // The track holds the label at the start edge of the slot, so the clip
  // cuts it from the end, toward the icon. The key is resolved on each
  // render for a runtime change of the document `dir` on the web.
  const trackStartKey = resolveLogicalKey('start')
  const trackAnchor = useMemo(() => ({ [trackStartKey]: 0 }), [trackStartKey])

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
    () => [
      extendedStyles.label,
      { color: resolvedContentColor },
      labelStyleOverride,
    ],
    [extendedStyles.label, resolvedContentColor, labelStyleOverride],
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
            corners.focusRing,
            animatedFocusRingStyle,
            pointerEvents.none,
          ]}
        />
        {showElevationLayer ? (
          <Animated.View
            style={[
              styles.elevationLayer,
              corners.elevationLayer,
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
              ? [
                  extendedStyles.extended,
                  clipped
                    ? extendedStyles.collapsible
                    : icon
                      ? extendedIconInset
                      : undefined,
                ]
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
            <View
              aria-hidden
              style={isExtended && !clipped ? extendedIconGap : undefined}
            >
              {renderIcon(
                icon,
                { size: iconPixelSize, color: resolvedContentColor },
                iconResolver,
              )}
            </View>
          ) : null}
          {isExtended && clipped ? (
            <Animated.View
              style={[styles.labelClip, slotClipStyle, labelFadeStyle]}
            >
              <View style={[styles.labelTrack, trackAnchor]}>
                <View
                  style={extendedStyles.labelSlot}
                  onLayout={handleSlotLayout}
                >
                  <View style={extendedStyles.labelGap} />
                  <Text style={labelTextStyle}>{label}</Text>
                  <View style={extendedStyles.labelEnd} />
                </View>
              </View>
            </Animated.View>
          ) : null}
          {isExtended && !clipped ? (
            <Text
              style={labelTextStyle}
              onLayout={collapsible ? handleLabelLayout : undefined}
            >
              {label}
            </Text>
          ) : null}
        </AnimatedPressable>
      </View>
    </View>
  )
}
