import { useIconResolver } from '@rootnative/core'
import { useInterpolatedStyle, useShadow } from '@rootnative/inertia'
import type { SharedValue } from '@rootnative/inertia'
import { Animated } from '@rootnative/inertia/reanimated'
import { alphaColor, renderIcon } from '@rootnative/utils'
import { useMemo } from 'react'
import { elevationShadowConfig } from '../elevation-shadow'
import { AnimatedPressable } from '../internal/AnimatedPressable'
import { webOutlineReset } from '../internal/focusOutline'
import { focusRingOutset } from '../internal/focusRing'
import { pointerEvents } from '../internal/pointerEvents'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { useStateLayer } from '../internal/useStateLayer'
import {
  TOOLBAR_FAB_COLLAPSED_CORNER_RATIO,
  TOOLBAR_FAB_COLLAPSED_ICON_SIZE,
  TOOLBAR_FAB_COLLAPSED_SIZE,
  TOOLBAR_FAB_FOCUS_RING_OFFSET,
  TOOLBAR_FAB_ICON_SIZE,
  TOOLBAR_FAB_SIZE,
  createFabStyles,
} from './styles'
import type { ToolbarFab } from './types'

interface ToolbarFabButtonProps {
  fab: ToolbarFab
  /** 0 while the toolbar is expanded (56dp), 1 while it is collapsed (80dp). */
  grow: SharedValue<number>
  containerColor: string
  contentColor: string
  testID?: string
}

/**
 * The FAB of a floating toolbar. Its size, corner, icon and elevation follow
 * `grow` to the token values, so it can't be the library's `FAB`, whose size
 * is fixed.
 */
export function ToolbarFabButton({
  fab,
  grow,
  containerColor,
  contentColor,
  testID,
}: ToolbarFabButtonProps) {
  const theme = useMaterialTheme()
  const iconResolver = useIconResolver()
  const styles = useMemo(() => createFabStyles(theme), [theme])
  const disabled = Boolean(fab.disabled)
  // MD3 disabled treatment: a 12% onSurface container, a 38% onSurface icon.
  const disabledContainerColor = alphaColor(
    theme.colors.onSurface,
    theme.stateLayer.disabledContainerOpacity,
  )
  const iconColor = disabled
    ? alphaColor(theme.colors.onSurface, theme.stateLayer.disabledOpacity)
    : contentColor

  const {
    style: stateLayerStyle,
    handlers,
    focusRingStyle,
  } = useStateLayer({
    rest: containerColor,
    content: contentColor,
    disabled,
    disabledContainerColor,
  })

  const corner = theme.shape.cornerLarge
  const collapsedCorner = corner * TOOLBAR_FAB_COLLAPSED_CORNER_RATIO
  const ringOutset = focusRingOutset(TOOLBAR_FAB_FOCUS_RING_OFFSET)
  const frameStyle = useInterpolatedStyle(grow, {
    width: [TOOLBAR_FAB_SIZE, TOOLBAR_FAB_COLLAPSED_SIZE],
    height: [TOOLBAR_FAB_SIZE, TOOLBAR_FAB_COLLAPSED_SIZE],
  })
  const cornerStyle = useInterpolatedStyle(grow, {
    borderRadius: [corner, collapsedCorner],
  })
  const ringCornerStyle = useInterpolatedStyle(grow, {
    borderRadius: [corner + ringOutset, collapsedCorner + ringOutset],
  })
  // The icon renders at its collapsed size and scales down while expanded:
  // a glyph drawn smaller stays sharp, where one scaled up would not.
  const iconStyle = useInterpolatedStyle(grow, {
    scale: [TOOLBAR_FAB_ICON_SIZE / TOOLBAR_FAB_COLLAPSED_ICON_SIZE, 1],
  })

  const expandedShadow = useMemo(
    () => elevationShadowConfig(theme.elevation.level1),
    [theme.elevation.level1],
  )
  const collapsedShadow = useMemo(
    () => elevationShadowConfig(theme.elevation.level2),
    [theme.elevation.level2],
  )
  const shadowStyle = useShadow({
    from: expandedShadow,
    to: collapsedShadow,
    progress: grow,
  })
  const carrierColorStyle = useMemo(
    () => ({ backgroundColor: containerColor }),
    [containerColor],
  )
  const disabledStyle = disabled
    ? [{ backgroundColor: disabledContainerColor }, styles.disabled]
    : null

  return (
    <Animated.View testID={testID} style={[styles.frame, frameStyle]}>
      <Animated.View
        style={[
          styles.focusRing,
          ringCornerStyle,
          focusRingStyle,
          pointerEvents.none,
        ]}
      />
      {disabled ? null : (
        <Animated.View
          style={[
            styles.carrier,
            carrierColorStyle,
            cornerStyle,
            shadowStyle,
            pointerEvents.none,
          ]}
        />
      )}
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={fab.accessibilityLabel}
        aria-disabled={disabled}
        disabled={disabled}
        onPress={fab.onPress}
        {...(disabled ? undefined : handlers)}
        style={[
          styles.button,
          webOutlineReset,
          cornerStyle,
          // The state layer owns `backgroundColor`, also while disabled:
          // removing an animated style leaves its last value on the view.
          stateLayerStyle,
          disabledStyle,
        ]}
      >
        <Animated.View aria-hidden style={iconStyle}>
          {renderIcon(
            fab.icon,
            { size: TOOLBAR_FAB_COLLAPSED_ICON_SIZE, color: iconColor },
            iconResolver,
          )}
        </Animated.View>
      </AnimatedPressable>
    </Animated.View>
  )
}
