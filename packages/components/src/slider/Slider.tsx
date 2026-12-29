import { useIconResolver } from '@rootnative/core'
import { useAnimator, useMotionValue } from '@rootnative/inertia'
import {
  isFocusVisible,
  isRTLDirection,
  renderIcon,
  webKeepsPhysicalSides,
} from '@rootnative/utils'
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import type {
  AccessibilityActionEvent,
  GestureResponderEvent,
  LayoutChangeEvent,
  NativeSyntheticEvent,
  PressableProps,
  TargetedEvent,
} from 'react-native'
import { PanResponder, Pressable, View } from 'react-native'
// Sanctioned escape hatch: the slider's focus/label progress is routed
// imperatively between two thumbs from one Pressable (`keyboardThumb`), a
// shape inertia's gesture hooks don't express. `useAnimator` drives the raw
// motion values with the theme's registered named transition ('state-focus'),
// resolving it through `<MotionConfig>` and honouring reduced motion. The slot worklets (`./slots`) hand these values to
// `useAnimatedStyle` directly.
import { webOutlineReset } from '../internal/focusOutline'
import { pointerEvents } from '../internal/pointerEvents'
import type { PressableKeyDownEvent } from '../internal/pressableKeyDown'
import { useBooleanProgress } from '../internal/useBooleanProgress'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import {
  clamp,
  computeSegments,
  defaultFormat,
  snapToStep,
  type ThumbId,
  valueAtStep,
} from './geometry'
import {
  FocusRingSlot,
  SegmentSlot,
  StopIndicatorSlot,
  ThumbSlot,
  TickSlot,
  ValueLabelSlot,
} from './slots'
import {
  SLIDER_THUMB_WIDTH,
  SLIDER_TOUCH_HEIGHT,
  SLIDER_TRACK_CORNER_INNER,
  SLIDER_TRACK_CORNER_OUTER,
  createStyles,
} from './styles'
import type { SliderProps, SliderValue } from './types'

const ICON_SIZE = 18

// MD3 expressive motion.
//   - Size/translate transitions ride the theme's fast-spatial spring
//     (slight overshoot, ~0.85 damping ratio) — the same token Switch uses
//     for its thumb morph.
//   - Opacity transitions use `theme.motion` duration tokens (short3/short4)
//     on the standard cubic-bezier curve per the M3 motion spec.

const ACCESSIBILITY_ACTIONS = [
  { name: 'increment' as const },
  { name: 'decrement' as const },
]

interface ThumbValue {
  min: number
  max: number
  now: number
  text: string
}

// `aria-*` alongside `accessibilityValue`: react-native-web 0.21 reads only
// the ARIA spelling, while RN merges the two for native.
function ariaValueOf(value: ThumbValue) {
  return {
    'aria-valuemin': value.min,
    'aria-valuemax': value.max,
    'aria-valuenow': value.now,
    'aria-valuetext': value.text,
  }
}

export function Slider({
  value: controlledValue,
  defaultValue,
  onValueChange,
  onSlidingComplete,
  minimumValue = 0,
  maximumValue = 1,
  step = 0,
  centered = false,
  showTickMarks,
  showValueLabel = true,
  formatValueLabel,
  startIcon,
  endIcon,
  containerColor,
  contentColor,
  inactiveTrackColor,
  disabled = false,
  style,
  accessibilityLabel,
  startThumbAccessibilityLabel = 'Minimum',
  endThumbAccessibilityLabel = 'Maximum',
  ...rest
}: SliderProps) {
  const theme = useMaterialTheme()
  const iconResolver = useIconResolver()
  const styles = useMemo(
    () => createStyles(theme, containerColor, contentColor, inactiveTrackColor),
    [theme, containerColor, contentColor, inactiveTrackColor],
  )

  // Imperative writer for the focus/label progress values. Resolves the
  // registered names below through the nearest `<MotionConfig>` and applies
  // the reduced-motion downgrade — the two things a bare `resolveTransition`
  // write in an event handler silently gets wrong. The timing policy lives in
  // the theme (label/focus → 'state-focus' short4), so there are no
  // per-component motion configs to keep in sync.
  const animate = useAnimator()

  const isRange = Array.isArray(controlledValue) || Array.isArray(defaultValue)
  const isDisabled = Boolean(disabled)
  // Not `I18nManager.isRTL`: that reports LTR forever on web, where RNW ships
  // it as a stub. `isRTLDirection` reads the browser's real direction there.
  const isRTL = isRTLDirection()

  const initialValue = useMemo<SliderValue>(() => {
    if (defaultValue !== undefined) return defaultValue
    if (controlledValue !== undefined) return controlledValue
    return isRange
      ? ([minimumValue, maximumValue] as [number, number])
      : minimumValue
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [internalValue, setInternalValue] = useState<SliderValue>(initialValue)
  const value = controlledValue ?? internalValue

  // `commitValue` writes the next value here before the parent renders, so two
  // quick moves report a step once. A parent that rejects the change leaves
  // `value` as it was, so the count runs the effect that puts it back.
  const valueRef = useRef<SliderValue>(value)
  const [reportCount, countReport] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    valueRef.current = value
  }, [value, reportCount])

  const [trackWidth, setTrackWidth] = useState(0)
  const trackWidthRef = useRef(0)
  const onTrackLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width
    trackWidthRef.current = w
    setTrackWidth(w)
  }, [])

  const [activeThumb, setActiveThumb] = useState<ThumbId | null>(null)
  const activeThumbRef = useRef<ThumbId | null>(null)

  const [labelWidths, setLabelWidths] = useState<{ low: number; high: number }>(
    { low: 0, high: 0 },
  )
  const onLowLabelLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width
    setLabelWidths((s) => (s.low === w ? s : { ...s, low: w }))
  }, [])
  const onHighLabelLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width
    setLabelWidths((s) => (s.high === w ? s : { ...s, high: w }))
  }, [])

  const range = Math.max(maximumValue - minimumValue, 1e-9)

  // MD3: at min/max the thumb's REST shape should be flush with the track
  // edge, not overhanging it. Inset the value-to-pixel mapping by the rest
  // half-width on both sides so a thumb at min has its left edge at x=0.
  // The press-state narrowing (4 → 2 dp) shrinks on-center, so it never
  // extends past the track edges.
  const THUMB_INSET = SLIDER_THUMB_WIDTH / 2

  // Slots position with `left`. React Native swaps `left` to `start` in RTL
  // (`I18nManager.doLeftAndRightSwapInRTL`), so on native the platform
  // mirrors the rendered position and mirroring it here as well put the fill
  // back on the left. A web runtime that swaps does the same. Only
  // react-native-web keeps `left` physical, so only there does this file
  // mirror. The segments follow the same rule: `computeSegments` puts the
  // active side after the thumb only where this file mirrors. Gesture
  // coordinates are physical on all of them, so `positionToValue` always
  // mirrors.
  const mirrorRenderedPosition = webKeepsPhysicalSides()
  const valueToPosition = useCallback(
    (v: number) => {
      const ratio = (v - minimumValue) / range
      const usable = Math.max(0, trackWidth - 2 * THUMB_INSET)
      const px = THUMB_INSET + ratio * usable
      return mirrorRenderedPosition ? trackWidth - px : px
    },
    [THUMB_INSET, minimumValue, range, trackWidth, mirrorRenderedPosition],
  )

  const positionToValue = useCallback(
    (px: number) => {
      const w = trackWidthRef.current || 1
      const adjusted = isRTL ? w - px : px
      const usable = Math.max(1, w - 2 * THUMB_INSET)
      const ratio = clamp((adjusted - THUMB_INSET) / usable, 0, 1)
      const raw = minimumValue + ratio * range
      return clamp(
        snapToStep(raw, step, minimumValue),
        minimumValue,
        maximumValue,
      )
    },
    [THUMB_INSET, minimumValue, maximumValue, range, step, isRTL],
  )

  const commitValue = useCallback(
    (next: SliderValue, complete: boolean) => {
      const prev = valueRef.current
      const changed = Array.isArray(prev)
        ? !Array.isArray(next) || prev[0] !== next[0] || prev[1] !== next[1]
        : prev !== next

      if (changed) {
        if (controlledValue === undefined) {
          setInternalValue(next)
        } else {
          countReport()
        }
        valueRef.current = next
        onValueChange?.(next)
      }
      if (complete) onSlidingComplete?.(next)
    },
    [controlledValue, onValueChange, onSlidingComplete],
  )

  // Stash the latest commit / position-mapping callbacks behind refs so the
  // PanResponder isn't rebuilt mid-gesture when a parent re-renders with a new
  // `onValueChange` identity (common when consumers pass inline arrows). RN's
  // gesture system holds state on the responder instance — recreating it
  // mid-gesture can drop subsequent move events.
  const positionToValueRef = useRef(positionToValue)
  useEffect(() => {
    positionToValueRef.current = positionToValue
  }, [positionToValue])
  const commitRef = useRef(commitValue)
  useEffect(() => {
    commitRef.current = commitValue
  }, [commitValue])

  const handleTouch = useCallback((locationX: number, complete: boolean) => {
    const v = positionToValueRef.current(locationX)
    const current = valueRef.current

    if (Array.isArray(current)) {
      const [low, high] = current
      let which = activeThumbRef.current
      if (!which) {
        which = Math.abs(v - low) <= Math.abs(v - high) ? 'low' : 'high'
        activeThumbRef.current = which
        setActiveThumb(which)
      }
      const next: [number, number] =
        which === 'low' ? [Math.min(v, high), high] : [low, Math.max(v, low)]
      commitRef.current(next, complete)
    } else {
      if (!activeThumbRef.current) {
        activeThumbRef.current = 'low'
        setActiveThumb('low')
      }
      commitRef.current(v, complete)
    }
  }, [])

  // The refs below are read inside responder callbacks, which only run from a
  // touch — long after commit. The compiler sees them nested in a `useMemo`
  // factory, treats that as render, and flags every one. Restructuring the
  // responder to satisfy it would mean rebuilding it on every render, which is
  // what the memo exists to prevent.
  /* eslint-disable react-hooks/refs */
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !isDisabled,
        onStartShouldSetPanResponderCapture: () => !isDisabled,
        onMoveShouldSetPanResponder: () => !isDisabled,
        onMoveShouldSetPanResponderCapture: () => !isDisabled,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e: GestureResponderEvent) => {
          handleTouch(e.nativeEvent.locationX, false)
        },
        onPanResponderMove: (e: GestureResponderEvent) => {
          handleTouch(e.nativeEvent.locationX, false)
        },
        onPanResponderRelease: (e: GestureResponderEvent) => {
          handleTouch(e.nativeEvent.locationX, true)
          activeThumbRef.current = null
          setActiveThumb(null)
        },
        onPanResponderTerminate: () => {
          activeThumbRef.current = null
          setActiveThumb(null)
        },
      }),
    [isDisabled, handleTouch],
  )
  /* eslint-enable react-hooks/refs */

  const arrValue = Array.isArray(value) ? value : null
  const lowValue = arrValue ? arrValue[0] : (value as number)
  const highValue = arrValue ? arrValue[1] : (value as number)

  // Thumb pixel positions in render-space (LTR coordinates inside the track).
  const lowPos = valueToPosition(lowValue)
  const highPos = valueToPosition(highValue)
  const centerPos = trackWidth / 2

  // The thumb that the focus ring and a key on the track wrapper act on. It
  // defaults to 'low', and it follows the thumb that was dragged or focused
  // last. In range mode each thumb is also its own control with its own keys,
  // and the wrapper takes keys only after a click on the track, which
  // focuses it.
  const [keyboardThumb, setKeyboardThumb] = useState<ThumbId>('low')
  const [focusVisible, setFocusVisible] = useState(false)
  const ringThumb = focusVisible && !isDisabled ? keyboardThumb : null

  // Press progress per thumb (0 → 1) lives on the UI thread so the thumb's
  // 4 → 2 dp narrowing can run in lockstep with the surrounding segments and
  // stop indicators that depend on the same value. MD3 narrows the handle on
  // a visible focus too, so the ring's thumb counts as pressed.
  const lowPressed = useBooleanProgress(
    activeThumb === 'low' || ringThumb === 'low',
    'spring-fast-spatial',
  )
  const highPressed = useBooleanProgress(
    activeThumb === 'high' || ringThumb === 'high',
    'spring-fast-spatial',
  )
  const lowFocused = useMotionValue(0)
  const highFocused = useMotionValue(0)
  const lowLabelOpacity = useMotionValue(0)
  const highLabelOpacity = useMotionValue(0)

  // In-flight springs/timings are cancelled automatically when the component
  // unmounts — `useSpring`/`useMotionValue` own their shared values and
  // register the `cancelAnimation` teardown themselves (inertia 0.0.2), so no
  // hand-written unmount effect is needed even when the slider unmounts
  // mid-drag (route transition, orientation change).

  useEffect(() => {
    // Mirrors the thumb the pan gesture last touched so the keyboard acts on
    // the same one. Terminal: `keyboardThumb` drives no effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (activeThumb) setKeyboardThumb(activeThumb)
  }, [activeThumb])

  // Tick marks (discrete only). `showTickMarks` defaults to true when step>0.
  const ticksEnabled = showTickMarks ?? (Boolean(step) && step > 0)

  // Track segment specs. Geometry is rest-time only; the worklet adds press
  // shifts based on shared values. Segment KIND/COUNT still depends on JS
  // state (value, centered, range) because corners and stop placement change
  // with configuration — but pixel positions interpolate on the UI thread.
  // Stop indicators are suppressed when ticks are visible: the first/last
  // tick already mark the track ends, and per MD3 the two are mutually
  // exclusive.
  const segments = useMemo(
    () =>
      computeSegments({
        trackWidth,
        lowPos,
        highPos,
        centerPos,
        isRange: arrValue !== null,
        centered,
        isRTL: mirrorRenderedPosition,
        showStopIndicators: !ticksEnabled,
        outerCorner: SLIDER_TRACK_CORNER_OUTER,
        innerCorner: SLIDER_TRACK_CORNER_INNER,
      }),
    [
      arrValue,
      centered,
      centerPos,
      highPos,
      lowPos,
      mirrorRenderedPosition,
      ticksEnabled,
      trackWidth,
    ],
  )
  const tickValues = useMemo(() => {
    if (!ticksEnabled || !step || step <= 0) return [] as number[]
    const lastIndex = Math.round((maximumValue - minimumValue) / step)
    return Array.from({ length: lastIndex + 1 }, (_, i) =>
      Math.min(valueAtStep(i, step, minimumValue), maximumValue),
    )
  }, [ticksEnabled, step, minimumValue, maximumValue])

  const isTickActive = useCallback(
    (tickV: number) => {
      if (arrValue) {
        return (
          tickV >= Math.min(lowValue, highValue) &&
          tickV <= Math.max(lowValue, highValue)
        )
      }
      if (centered) {
        const mid = (minimumValue + maximumValue) / 2
        return (
          (tickV >= mid && tickV <= lowValue) ||
          (tickV <= mid && tickV >= lowValue)
        )
      }
      return tickV <= lowValue
    },
    [arrValue, lowValue, highValue, centered, minimumValue, maximumValue],
  )

  const formatLabel =
    formatValueLabel ?? ((v: number) => defaultFormat(v, step, minimumValue))

  const labelMode = showValueLabel
  const showLowLabel =
    !isDisabled &&
    (labelMode === 'always' || (labelMode === true && activeThumb === 'low'))
  const showHighLabel =
    !isDisabled &&
    arrValue !== null &&
    (labelMode === 'always' || (labelMode === true && activeThumb === 'high'))

  useEffect(() => {
    animate(lowLabelOpacity, showLowLabel ? 1 : 0, 'state-focus')
  }, [showLowLabel, lowLabelOpacity, animate])

  useEffect(() => {
    animate(highLabelOpacity, showHighLabel ? 1 : 0, 'state-focus')
  }, [showHighLabel, highLabelOpacity, animate])

  // Focus ring routing: only the keyboardThumb shows the ring
  // (single-thumb mode → always 'low'; range mode → most-recent thumb).
  useEffect(() => {
    animate(lowFocused, ringThumb === 'low' ? 1 : 0, 'state-focus')
    animate(highFocused, ringThumb === 'high' ? 1 : 0, 'state-focus')
  }, [ringThumb, lowFocused, highFocused, animate])

  // Keyboard / a11y action step. For continuous sliders, MD3 spec calls for
  // ~1 % of the range per arrow tap; for discrete sliders, one step.
  const keyStep = step > 0 ? step : range / 100

  const adjustValue = useCallback(
    (delta: number, thumb: ThumbId) => {
      const current = valueRef.current
      if (Array.isArray(current)) {
        const [low, high] = current
        if (thumb === 'low') {
          const next = clamp(
            snapToStep(low + delta, step, minimumValue),
            minimumValue,
            maximumValue,
          )
          commitValue([Math.min(next, high), high], true)
        } else {
          const next = clamp(
            snapToStep(high + delta, step, minimumValue),
            minimumValue,
            maximumValue,
          )
          commitValue([low, Math.max(next, low)], true)
        }
      } else {
        const next = clamp(
          snapToStep((current as number) + delta, step, minimumValue),
          minimumValue,
          maximumValue,
        )
        commitValue(next, true)
      }
    },
    [commitValue, maximumValue, minimumValue, step],
  )

  const handleFocus = useCallback(
    (thumb: ThumbId, event: NativeSyntheticEvent<TargetedEvent>) => {
      if (isDisabled) return
      setKeyboardThumb(thumb)
      if (isFocusVisible(event)) setFocusVisible(true)
    },
    [isDisabled],
  )

  const handleBlur = useCallback(() => setFocusVisible(false), [])

  const handleAccessibilityAction = useCallback(
    (thumb: ThumbId, e: AccessibilityActionEvent) => {
      if (isDisabled) return
      // "Increment" means a larger value in every writing direction. Only
      // the arrow keys below follow the layout direction.
      if (e.nativeEvent.actionName === 'increment') {
        adjustValue(keyStep, thumb)
      } else if (e.nativeEvent.actionName === 'decrement') {
        adjustValue(-keyStep, thumb)
      }
    },
    [adjustValue, isDisabled, keyStep],
  )

  // Web keyboard support. RN web forwards onKeyDown on Pressable to the
  // underlying DOM element; native platforms ignore it (a11y actions cover
  // VoiceOver/TalkBack adjustments). A handled key is claimed with
  // `preventDefault`, or the browser also scrolls the page on End, Home,
  // Page Up/Down and the arrows.
  const handleKeyDown = useCallback(
    (thumb: ThumbId, e: PressableKeyDownEvent) => {
      if (isDisabled) return
      const key = e.nativeEvent.key
      if (!key) return
      const bigStep = Math.max(keyStep * 10, range / 10)
      let handled = true
      switch (key) {
        case 'ArrowRight':
          adjustValue(isRTL ? -keyStep : keyStep, thumb)
          break
        case 'ArrowLeft':
          adjustValue(isRTL ? keyStep : -keyStep, thumb)
          break
        case 'ArrowUp':
          adjustValue(keyStep, thumb)
          break
        case 'ArrowDown':
          adjustValue(-keyStep, thumb)
          break
        case 'PageUp':
          adjustValue(bigStep, thumb)
          break
        case 'PageDown':
          adjustValue(-bigStep, thumb)
          break
        case 'Home':
          commitValue(
            arrValue
              ? thumb === 'low'
                ? [minimumValue, arrValue[1]]
                : [arrValue[0], Math.max(minimumValue, arrValue[0])]
              : minimumValue,
            true,
          )
          break
        case 'End':
          commitValue(
            arrValue
              ? thumb === 'low'
                ? [Math.min(maximumValue, arrValue[1]), arrValue[1]]
                : [arrValue[0], maximumValue]
              : maximumValue,
            true,
          )
          break
        default:
          handled = false
      }
      if (handled) e.preventDefault?.()
    },
    [
      adjustValue,
      arrValue,
      commitValue,
      isDisabled,
      isRTL,
      keyStep,
      maximumValue,
      minimumValue,
      range,
    ],
  )

  // A key on a thumb control bubbles up to the wrapper too. The thumb has
  // handled it already.
  const handleWrapperKeyDown = useCallback(
    (e: PressableKeyDownEvent) => {
      if (e.target !== e.currentTarget) return
      handleKeyDown(keyboardThumb, e)
    },
    [handleKeyDown, keyboardThumb],
  )

  // Not rounded: a 0 to 1 slider at 0.4 reported `now: 0`, which a screen
  // reader turns into "0 percent".
  const valueOf = (now: number, min: number, max: number): ThumbValue => ({
    min,
    max,
    now,
    text: formatLabel(now),
  })

  // In range mode each thumb is its own control, so the wrapper is not one.
  // On iOS an accessible wrapper hides its children from VoiceOver, and on
  // the web the wrapper leaves the tab order.
  const singleValue = valueOf(lowValue, minimumValue, maximumValue)
  const wrapperAccessibility: PressableProps = arrValue
    ? { accessible: false, tabIndex: -1 }
    : {
        accessibilityRole: 'adjustable',
        accessibilityLabel,
        'aria-disabled': isDisabled,
        ...ariaValueOf(singleValue),
        accessibilityValue: singleValue,
        accessibilityActions: ACCESSIBILITY_ACTIONS,
        onAccessibilityAction: (e) => handleAccessibilityAction('low', e),
      }

  // Each thumb stops at the other one, so its range ends there, as in the
  // WAI-ARIA multi-thumb slider pattern.
  const thumbLabel = (part: string) =>
    accessibilityLabel ? `${accessibilityLabel}, ${part}` : part
  const thumbControls = arrValue
    ? [
        {
          id: 'low' as const,
          label: thumbLabel(startThumbAccessibilityLabel),
          value: valueOf(lowValue, minimumValue, highValue),
          position: { left: lowPos - SLIDER_TOUCH_HEIGHT / 2 },
        },
        {
          id: 'high' as const,
          label: thumbLabel(endThumbAccessibilityLabel),
          value: valueOf(highValue, lowValue, maximumValue),
          position: { left: highPos - SLIDER_TOUCH_HEIGHT / 2 },
        },
      ]
    : []

  return (
    <View {...rest} style={[styles.root, style]}>
      {startIcon ? (
        <View aria-hidden style={styles.decoration}>
          {renderIcon(
            startIcon,
            {
              size: ICON_SIZE,
              color: isDisabled
                ? styles.disabledThumb.backgroundColor
                : styles.decorationIconColor.color,
            },
            iconResolver,
          )}
        </View>
      ) : null}

      <Pressable
        {...wrapperAccessibility}
        onFocus={(e) => handleFocus(keyboardThumb, e)}
        onBlur={handleBlur}
        // Web only: arrow / Page / Home / End handling. Native ignores the
        // prop because RN's Pressable doesn't dispatch onKeyDown there.
        onKeyDown={handleWrapperKeyDown}
        disabled={isDisabled}
        style={[styles.pressableWrapper, webOutlineReset]}
      >
        <View
          {...panResponder.panHandlers}
          onLayout={onTrackLayout}
          style={styles.trackArea}
        >
          {segments.map((seg, i) => {
            const baseStyle =
              seg.kind === 'active'
                ? styles.activeSegment
                : styles.inactiveSegment
            const disabledStyle = isDisabled
              ? seg.kind === 'active'
                ? styles.disabledActiveSegment
                : styles.disabledInactiveSegment
              : undefined
            return (
              <Fragment key={`seg-${i}`}>
                <SegmentSlot
                  segment={seg}
                  lowPressed={lowPressed}
                  highPressed={highPressed}
                  baseStyle={baseStyle}
                  kindStyle={baseStyle}
                  disabledStyle={disabledStyle}
                />
                {seg.stopAt ? (
                  <StopIndicatorSlot
                    segment={seg}
                    lowPressed={lowPressed}
                    highPressed={highPressed}
                    baseStyle={styles.stopIndicator}
                    kindStyle={
                      seg.kind === 'active'
                        ? styles.stopOnActive
                        : styles.stopOnInactive
                    }
                    disabledStyle={isDisabled ? styles.disabledTick : undefined}
                  />
                ) : null}
              </Fragment>
            )
          })}

          {tickValues.map((tickV, i) => {
            const cx = valueToPosition(tickV)
            const active = isTickActive(tickV)
            return (
              <TickSlot
                key={`tick-${i}`}
                cx={cx}
                lowPos={lowPos}
                highPos={highPos}
                hasHigh={arrValue !== null}
                lowPressed={lowPressed}
                highPressed={highPressed}
                baseStyle={active ? styles.tickActive : styles.tickInactive}
                disabledStyle={isDisabled ? styles.disabledTick : undefined}
              />
            )
          })}

          {!isDisabled ? (
            <FocusRingSlot
              centerX={lowPos}
              focused={lowFocused}
              baseStyle={styles.focusRing}
            />
          ) : null}
          {!isDisabled && arrValue ? (
            <FocusRingSlot
              centerX={highPos}
              focused={highFocused}
              baseStyle={styles.focusRing}
            />
          ) : null}

          <ThumbSlot
            thumbId="low"
            centerX={lowPos}
            pressed={lowPressed}
            baseStyle={styles.thumb}
            disabledStyle={isDisabled ? styles.disabledThumb : undefined}
          />
          {arrValue ? (
            <ThumbSlot
              thumbId="high"
              centerX={highPos}
              pressed={highPressed}
              baseStyle={styles.thumb}
              disabledStyle={isDisabled ? styles.disabledThumb : undefined}
            />
          ) : null}

          {labelMode !== false ? (
            <ValueLabelSlot
              centerX={lowPos}
              labelWidth={labelWidths.low}
              opacity={lowLabelOpacity}
              onLayout={onLowLabelLayout}
              baseStyle={styles.valueLabel}
              textStyle={styles.valueLabelText}
              text={formatLabel(lowValue)}
            />
          ) : null}
          {labelMode !== false && arrValue ? (
            <ValueLabelSlot
              centerX={highPos}
              labelWidth={labelWidths.high}
              opacity={highLabelOpacity}
              onLayout={onHighLabelLayout}
              baseStyle={styles.valueLabel}
              textStyle={styles.valueLabelText}
              text={formatLabel(highValue)}
            />
          ) : null}

          {thumbControls.map((control) => (
            <Pressable
              key={control.id}
              accessibilityRole="adjustable"
              accessibilityLabel={control.label}
              aria-disabled={isDisabled}
              {...ariaValueOf(control.value)}
              accessibilityValue={control.value}
              accessibilityActions={ACCESSIBILITY_ACTIONS}
              onAccessibilityAction={(e) =>
                handleAccessibilityAction(control.id, e)
              }
              onFocus={(e) => handleFocus(control.id, e)}
              onBlur={handleBlur}
              onKeyDown={(e) => handleKeyDown(control.id, e)}
              disabled={isDisabled}
              // The track takes every touch: it reads the position of a drag
              // relative to itself.
              style={[
                styles.thumbControl,
                control.position,
                webOutlineReset,
                pointerEvents.none,
              ]}
            />
          ))}
        </View>
      </Pressable>

      {endIcon ? (
        <View aria-hidden style={styles.decoration}>
          {renderIcon(
            endIcon,
            {
              size: ICON_SIZE,
              color: isDisabled
                ? styles.disabledThumb.backgroundColor
                : styles.decorationIconColor.color,
            },
            iconResolver,
          )}
        </View>
      ) : null}
    </View>
  )
}
