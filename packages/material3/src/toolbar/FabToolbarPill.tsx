import { useInterpolatedStyle, useShadow } from '@rootnative/inertia'
import type { SharedValue } from '@rootnative/inertia'
import { Animated } from '@rootnative/inertia/reanimated'
import { resolveLogicalKey } from '@rootnative/utils'
import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { LayoutChangeEvent, ViewStyle } from 'react-native'
import { elevationShadowConfig } from '../elevation-shadow'
import { pointerEvents } from '../internal/pointerEvents'
import { resolveAnimatedInsetKey } from '../internal/resolveAnimatedInsetKey'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { slotStyles } from './styles'
import type { createStyles } from './styles'

interface FabToolbarPillProps {
  /** 1 while the toolbar is expanded, 0 while it is collapsed. */
  progress: SharedValue<number>
  vertical: boolean
  fabAtStart: boolean
  visible: boolean
  styles: ReturnType<typeof createStyles>
  testID?: string
  children: ReactNode
}

/**
 * The toolbar beside a FAB. Its slot keeps the full size, so the FAB never
 * moves, and the pill inside it closes toward the FAB. The content stays in
 * place under the clip, anchored at the FAB side.
 */
export function FabToolbarPill({
  progress,
  vertical,
  fabAtStart,
  visible,
  styles,
  testID,
  children,
}: FabToolbarPillProps) {
  const theme = useMaterialTheme()
  const [size, setSize] = useState(0)
  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout
      const next = vertical ? height : width
      // A hidden pill reports 0. The last size stays for the next reveal.
      if (next > 0) {
        setSize(next)
      }
    },
    [vertical],
  )
  const sizeStyle = useInterpolatedStyle(
    progress,
    vertical ? { height: [0, size] } : { width: [0, size] },
  )
  const collapsedShadow = useMemo(
    () => elevationShadowConfig(theme.elevation.level0),
    [theme.elevation.level0],
  )
  const expandedShadow = useMemo(
    () => elevationShadowConfig(theme.elevation.level1),
    [theme.elevation.level1],
  )
  const shadowStyle = useShadow({
    from: collapsedShadow,
    to: expandedShadow,
    progress,
  })

  // The keys are resolved on each render, so they follow a runtime change of
  // the document `dir` on the web. The pill is an animated node, which takes
  // a physical key on the web; the content is not.
  const pillAnchor = vertical
    ? fabAtStart
      ? 'top'
      : 'bottom'
    : resolveAnimatedInsetKey(fabAtStart ? 'start' : 'end')
  const contentAnchor = vertical
    ? pillAnchor
    : resolveLogicalKey(fabAtStart ? 'start' : 'end')
  // The content lays out once before it hides, so the slot knows its size.
  const shown = visible || size === 0

  const slotStyle = useMemo(
    (): ViewStyle[] => [
      vertical ? styles.pillSlotVertical : styles.pillSlotHorizontal,
      vertical ? { height: size } : { width: size },
    ],
    [vertical, size, styles.pillSlotVertical, styles.pillSlotHorizontal],
  )
  const pillStyle = useMemo(
    (): ViewStyle[] => [
      vertical ? styles.pillVertical : styles.pillHorizontal,
      { [pillAnchor]: 0 },
    ],
    [vertical, pillAnchor, styles.pillVertical, styles.pillHorizontal],
  )
  // The track holds the content at its own size; see `SLOT_TRACK_SIZE`.
  const trackStyle = useMemo(
    (): ViewStyle[] => [
      vertical ? slotStyles.trackVertical : slotStyles.trackHorizontal,
      fabAtStart ? slotStyles.trackStart : slotStyles.trackEnd,
      { [contentAnchor]: 0 },
    ],
    [vertical, fabAtStart, contentAnchor],
  )
  const contentStyle = useMemo(
    (): ViewStyle[] => [
      vertical ? styles.pillContentVertical : styles.pillContentHorizontal,
      shown ? slotStyles.shown : slotStyles.hidden,
    ],
    [shown, vertical, styles.pillContentVertical, styles.pillContentHorizontal],
  )

  return (
    <View style={slotStyle}>
      <Animated.View testID={testID} style={[pillStyle, sizeStyle]}>
        <Animated.View
          style={[styles.pillCarrier, shadowStyle, pointerEvents.none]}
        />
        <View style={styles.pillClip}>
          <View style={trackStyle}>
            <View
              testID={testID ? `${testID}-content` : undefined}
              style={contentStyle}
              onLayout={handleLayout}
            >
              {children}
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  )
}
