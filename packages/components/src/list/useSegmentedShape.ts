import { useGesture } from '@rootnative/inertia'
import type { UseGestureHandlers } from '@rootnative/inertia'
import {
  useAnimatedStyle,
  useDerivedValue,
} from '@rootnative/inertia/reanimated'
import { useEffect } from 'react'
import { useBooleanProgress } from '../internal/useBooleanProgress'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { LIST_ITEM_FOCUS_RING_INSET, cornerStyle, restCorners } from './styles'
import type { ListItemPosition } from './types'

const SHAPE_TRANSITIONS = {
  hovered: 'spring-fast-spatial',
  focusVisible: 'spring-fast-spatial',
  pressed: 'spring-fast-spatial',
} as const

function toward(corner: number, target: number, progress: number): number {
  'worklet'
  return corner + (target - corner) * progress
}

export interface SegmentedShape {
  /** The corners of the item. */
  style: ReturnType<typeof useAnimatedStyle>
  /** The corners of the focus ring, which is inside the item. */
  ringStyle: ReturnType<typeof useAnimatedStyle>
  /** Attach them together with the handlers of the state layer. */
  handlers: UseGestureHandlers
}

/**
 * The corners of a segmented item, by state. The order is pressed, selected,
 * focus, hover, rest: the first that applies sets all four corners. The shape
 * has gesture values of its own, because it moves on a spatial spring and the
 * state layer colors don't.
 */
export function useSegmentedShape(
  position: ListItemPosition,
  isSelected: boolean,
  disabled: boolean,
): SegmentedShape {
  const theme = useMaterialTheme()
  const { hovered, focusVisible, pressed, handlers } =
    useGesture(SHAPE_TRANSITIONS)
  const selected = useBooleanProgress(isSelected, 'spring-fast-spatial')

  // An item that becomes disabled gets no release, so its layers go back to
  // rest here. If not, it shows them again when it is enabled.
  useEffect(() => {
    if (!disabled) return
    hovered.value = 0
    focusVisible.value = 0
    pressed.value = 0
  }, [disabled, hovered, focusVisible, pressed])

  const { top, bottom } = restCorners(theme, position)
  const hoveredCorner = theme.shape.cornerMedium
  const activeCorner = theme.shape.cornerLarge

  const corners = useDerivedValue(() => {
    'worklet'
    const cornerFrom = (rest: number) => {
      const hover = toward(rest, hoveredCorner, hovered.value)
      const focus = toward(hover, activeCorner, focusVisible.value)
      const select = toward(focus, activeCorner, selected.value)
      return toward(select, activeCorner, pressed.value)
    }
    return { top: cornerFrom(top), bottom: cornerFrom(bottom) }
  })
  const style = useAnimatedStyle(() => {
    'worklet'
    return cornerStyle(corners.value.top, corners.value.bottom)
  })
  const ringStyle = useAnimatedStyle(() => {
    'worklet'
    return cornerStyle(
      corners.value.top - LIST_ITEM_FOCUS_RING_INSET,
      corners.value.bottom - LIST_ITEM_FOCUS_RING_INSET,
    )
  })

  return { style, ringStyle, handlers }
}
