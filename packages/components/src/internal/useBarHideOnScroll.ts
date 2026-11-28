import {
  useAnimator,
  useHideOnScroll,
  useInterpolatedStyle,
  useMotionValue,
} from '@rootnative/inertia'
import type { InterpolatedStyleMap, SharedValue } from '@rootnative/inertia'
import { useCallback } from 'react'
import { useScreenReaderEnabled } from './useScreenReaderEnabled'

/** The one transform that hides a bar: a translate on one axis. */
export type BarHideTranslate = Pick<
  InterpolatedStyleMap,
  'translateX' | 'translateY'
>

/**
 * The MD3 hide-on-scroll motion of a bar. The bar moves by `translate` while
 * the content scrolls down by `distance`, and comes back while it scrolls up.
 * With no `scrollOffset`, the bar stays and `hideStyle` is `null`. While a
 * screen reader is on (iOS and Android), the bar stays in place. `show`
 * brings a hidden bar back, for focus on a control in it.
 */
export function useBarHideOnScroll(
  scrollOffset: SharedValue<number> | undefined,
  distance: number,
  translate: BarHideTranslate,
) {
  const hidesOnScroll = scrollOffset != null
  const screenReaderEnabled = useScreenReaderEnabled(hidesOnScroll)
  const restOffset = useMotionValue(0)
  const source =
    scrollOffset && !screenReaderEnabled ? scrollOffset : restOffset
  const hidden = useHideOnScroll(source, { distance: Math.max(1, distance) })
  const hideStyle = useInterpolatedStyle(hidden, translate)
  const animate = useAnimator()

  const show = useCallback(() => {
    if (hidesOnScroll) {
      animate(hidden, 0, 'spring-default-spatial')
    }
  }, [animate, hidden, hidesOnScroll])

  return { hideStyle: hidesOnScroll ? hideStyle : null, show }
}
