import { useInterpolatedStyle } from '@rootnative/inertia'
import type { SharedValue } from '@rootnative/inertia'
import { Animated } from '@rootnative/inertia/reanimated'
import { resolveLogicalKey } from '@rootnative/utils'
import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { LayoutChangeEvent, ViewStyle } from 'react-native'
import { slotStyles as styles } from './styles'

interface ExpandSlotProps {
  progress: SharedValue<number>
  vertical: boolean
  side: 'leading' | 'trailing'
  visible: boolean
  /** The toolbar's `testID`. The slot derives `<testID>-<side>` from it. */
  toolbarTestID?: string
  children: ReactNode
}

/**
 * The leading or trailing content of a floating toolbar. A clip grows from
 * the outer edge of the slot over the content, as Compose's
 * `expandHorizontally` and `expandVertically` do, with no fade. The content
 * keeps its own size, so it lays out once and only the clip moves.
 */
export function ExpandSlot({
  progress,
  vertical,
  side,
  visible,
  toolbarTestID,
  children,
}: ExpandSlotProps) {
  const testID = toolbarTestID ? `${toolbarTestID}-${side}` : undefined
  const [size, setSize] = useState(0)
  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout
      const next = vertical ? height : width
      // A hidden slot reports 0. The last size stays for the next reveal.
      if (next > 0) {
        setSize(next)
      }
    },
    [vertical],
  )
  const clipStyle = useInterpolatedStyle(
    progress,
    vertical ? { height: [0, size] } : { width: [0, size] },
  )

  // The key is resolved on each render, so the anchor follows a runtime
  // change of the document `dir` on the web.
  const anchorKey = vertical
    ? side === 'leading'
      ? 'top'
      : 'bottom'
    : resolveLogicalKey(side === 'leading' ? 'start' : 'end')
  // The track holds the content at its own size; see `SLOT_TRACK_SIZE`.
  const trackStyle = useMemo(
    (): ViewStyle[] => [
      vertical ? styles.trackVertical : styles.trackHorizontal,
      side === 'leading' ? styles.trackStart : styles.trackEnd,
      { [anchorKey]: 0 },
    ],
    [vertical, side, anchorKey],
  )
  const contentStyle = useMemo(
    (): ViewStyle[] => [
      vertical ? styles.contentVertical : styles.contentHorizontal,
      visible ? styles.shown : styles.hidden,
    ],
    [vertical, visible],
  )

  // The spacer adds one gap between the slot and the middle content, and the
  // measured size includes it, so the gap opens and closes with the slot.
  const spacer = <View style={styles.spacer} />

  return (
    <Animated.View testID={testID} style={[styles.clip, clipStyle]}>
      <View style={trackStyle}>
        <View
          testID={testID ? `${testID}-content` : undefined}
          style={contentStyle}
          onLayout={handleLayout}
        >
          {side === 'trailing' ? spacer : null}
          {children}
          {side === 'leading' ? spacer : null}
        </View>
      </View>
    </Animated.View>
  )
}
