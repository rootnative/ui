import { useIconResolver } from '@rootnative/core'
import {
  useAnimation,
  useInterpolatedStyle,
  useNamedTransitions,
  useTransform,
  useValueChange,
} from '@rootnative/inertia'
import type {
  NamedTransitions,
  TransitionConfig,
  TransitionInput,
  TransitionName,
} from '@rootnative/inertia'
import { Animated } from '@rootnative/inertia/reanimated'
import { renderIcon, resolveLogicalKey } from '@rootnative/utils'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import type { LayoutChangeEvent } from 'react-native'
import { AnimatedPressable } from '../internal/AnimatedPressable'
import { composeHandlers } from '../internal/composeHandlers'
import { webOutlineReset } from '../internal/focusOutline'
import { pointerEvents } from '../internal/pointerEvents'
import type { PressableKeyDownEvent } from '../internal/pressableKeyDown'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { useStateLayer } from '../internal/useStateLayer'
import { useFABMenuItemContext } from './context'
import {
  FAB_MENU_ITEM_ICON_SIZE,
  FAB_MENU_STAGGER_INTERVAL,
  createStyles,
} from './styles'
import type { FABMenuItemProps } from './types'

/** The fade below which a closing item leaves the layout. */
const HIDDEN_BELOW = 0.01

/**
 * The theme transition of `name`, started `delay` milliseconds late. An app
 * that maps the name to a transition of its own keeps it, with the delay.
 */
function delayed(
  named: NamedTransitions,
  name: TransitionName,
  delay: number,
): TransitionInput {
  const config = named[name]
  if (!config) return name
  return { ...config, delay } as TransitionConfig
}

export function FABMenuItem({
  icon,
  label,
  onPress,
  containerColor,
  contentColor,
  labelStyle,
  style,
  accessibilityLabel,
  onKeyDown,
  ...rest
}: FABMenuItemProps) {
  const menu = useFABMenuItemContext()
  const {
    open,
    index,
    count,
    align,
    colors,
    close,
    reportLastHidden,
    onKeyDown: menuKeyDown,
  } = menu
  const theme = useMaterialTheme()
  const iconResolver = useIconResolver()
  const styles = useMemo(() => createStyles(theme), [theme])

  // The item next to the FAB opens first and closes last, as in Compose.
  const step = open ? count - 1 - index : index
  const delay = step * FAB_MENU_STAGGER_INTERVAL
  const named = useNamedTransitions()
  const widthTransition = useMemo(
    () => delayed(named, 'spring-fast-spatial', delay),
    [named, delay],
  )
  const fadeTransition = useMemo(
    () => delayed(named, 'spring-fast-effects', delay),
    [named, delay],
  )
  const reveal = useAnimation(open ? 1 : 0, widthTransition)
  const fade = useAnimation(open ? 1 : 0, fadeTransition)

  // A closed item leaves the layout, and the screen-reader tree, once it
  // has faded out.
  const faded = useTransform(() => {
    'worklet'
    return fade.value <= HIDDEN_BELOW ? 1 : 0
  })
  const [hidden, setHidden] = useState(!open)
  useValueChange(faded, (current) => setHidden(current === 1))
  const shown = open || !hidden
  const isLast = index === count - 1
  useEffect(() => {
    if (isLast) reportLastHidden(!shown)
  }, [isLast, shown, reportLastHidden])

  // The item grows from the edge of `align`, with its content at its own
  // width on a track: Compose clips the content the same way.
  const [contentWidth, setContentWidth] = useState(0)
  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout
    // Content that has not laid out yet reports 0. The last width stays.
    if (width > 0) setContentWidth(width)
  }, [])
  const widthStyle = useInterpolatedStyle(reveal, {
    width: [0, contentWidth],
  })
  const fadeStyle = useInterpolatedStyle(fade, { opacity: [0, 1] })
  // Resolved on each render, for a runtime change of the document `dir` on
  // the web.
  const anchorKey = resolveLogicalKey(align)
  const trackStyle = useMemo(
    () => [
      styles.itemTrack,
      align === 'end' ? styles.itemTrackEnd : styles.itemTrackStart,
      { [anchorKey]: 0 },
    ],
    [styles, align, anchorKey],
  )

  const resolvedContentColor = contentColor ?? colors.onItem
  const {
    style: stateLayerStyle,
    handlers,
    focusRingStyle,
  } = useStateLayer({
    rest: colors.item,
    content: resolvedContentColor,
    containerColor,
  })
  const labelTextStyle = useMemo(
    () => [styles.itemLabel, { color: resolvedContentColor }, labelStyle],
    [styles.itemLabel, resolvedContentColor, labelStyle],
  )

  const handlePress = useCallback(() => {
    onPress?.()
    close()
  }, [onPress, close])
  const handleKeyDown = useCallback(
    (event: PressableKeyDownEvent) => {
      onKeyDown?.(event)
      menuKeyDown(event)
    },
    [onKeyDown, menuKeyDown],
  )

  return (
    <Animated.View style={[fadeStyle, shown ? null : styles.hidden]}>
      <Animated.View
        style={[styles.itemRing, focusRingStyle, pointerEvents.none]}
      />
      <AnimatedPressable
        {...rest}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        onPress={handlePress}
        onKeyDown={handleKeyDown}
        {...composeHandlers(handlers, rest)}
        style={[
          styles.item,
          webOutlineReset,
          widthStyle,
          // The state layer owns `backgroundColor`.
          stateLayerStyle,
          style,
        ]}
      >
        <View style={trackStyle}>
          <View style={styles.itemContent} onLayout={handleLayout}>
            <View aria-hidden>
              {renderIcon(
                icon,
                { size: FAB_MENU_ITEM_ICON_SIZE, color: resolvedContentColor },
                iconResolver,
              )}
            </View>
            <Text style={labelTextStyle}>{label}</Text>
          </View>
        </View>
      </AnimatedPressable>
    </Animated.View>
  )
}
