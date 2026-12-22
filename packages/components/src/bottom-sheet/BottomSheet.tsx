import {
  Motion,
  Presence,
  useAnimator,
  useInterpolatedStyle,
  useMotionValue,
  useShouldReduceMotion,
} from '@rootnative/inertia'
import { Animated } from '@rootnative/inertia/reanimated'
import { useTouchDrag } from '@rootnative/inertia/touch'
import type {
  TouchReleaseInfo,
  TouchReleaseResult,
} from '@rootnative/inertia/touch'
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { AccessibilityActionEvent, LayoutChangeEvent } from 'react-native'
import { Platform, Pressable, View } from 'react-native'
import { SafeAreaInsetsContext } from 'react-native-safe-area-context'
import { webOutlineReset } from '../internal/focusOutline'
import { animatedBoxNone, pointerEvents } from '../internal/pointerEvents'
import type { ViewInstance } from '../internal/rn-types'
import { useBackHandlerDismiss } from '../internal/useBackHandlerDismiss'
import { useFocusTrap } from '../internal/useFocusTrap'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { PORTAL_LAYERS } from '../portal/layers'
import { Portal } from '../portal/Portal'
import { SafeAreaView } from '../safe-area'
import type { Edge } from '../safe-area'
import { pickSnapTarget, resolveSnapHeights } from './geometry'
import { OVERDRAG_COVER_HEIGHT, createBottomSheetStyles } from './styles'
import type { BottomSheetProps } from './types'
import { useKeyboardTop } from './useKeyboardTop'

// RN-Web forwards `onKeyDown` on View to the underlying DOM element, but the
// upstream `ViewProps` type doesn't include it. Same local augmentation as
// Slider's `PressableProps` one.
declare module 'react-native' {
  interface ViewProps {
    onKeyDown?: (event: { nativeEvent: { key?: string } }) => void
  }
}

/**
 * Rubber-band coefficient for drags past the tallest snap point (and, on a
 * non-dismissable sheet, below the lowest one).
 */
const OVERDRAG_ELASTIC = 0.3

const ACCESSIBILITY_ACTION_EXPAND = 'increment'
const ACCESSIBILITY_ACTION_COLLAPSE = 'decrement'
const ACCESSIBILITY_ACTION_DISMISS = 'escape'

function clampIndex(index: number, length: number): number {
  return Math.max(0, Math.min(index, length - 1))
}

export function BottomSheet({
  visible,
  onDismiss,
  children,
  variant = 'modal',
  snapPoints,
  snapIndex,
  defaultSnapIndex = 0,
  onSnapIndexChange,
  dismissable = true,
  showDragHandle = true,
  insetBottom = true,
  containerColor,
  hostName,
  style,
  scrimStyle,
  scrimAccessibilityLabel = 'Close sheet',
  dragHandleAccessibilityLabel = 'Drag handle',
  testID,
  ...rest
}: BottomSheetProps) {
  const theme = useMaterialTheme()
  const styles = useMemo(
    () => createBottomSheetStyles(theme, containerColor),
    [theme, containerColor],
  )
  const animate = useAnimator()
  const shouldReduceMotion = useShouldReduceMotion()
  const isModal = variant === 'modal'

  const layerRef = useRef<ViewInstance | null>(null)
  const [layerHeight, setLayerHeight] = useState<number | null>(null)
  const [layerTop, setLayerTop] = useState<number | null>(null)
  const [sheetHeight, setSheetHeight] = useState<number | null>(null)
  // The context, not `useSafeAreaInsets()`, which throws without a provider.
  const safeArea = useContext(SafeAreaInsetsContext)
  // The sheet stops below the status bar: only the part of the top inset that
  // overlaps the layer is taken off, so a named host below an app bar keeps
  // its whole height. Until the layer reports its position, assume the root
  // host, which starts at the top of the root view.
  const topOverlap = Math.max(0, (safeArea?.top ?? 0) - (layerTop ?? 0))
  // The sheet lays out above the on-screen keyboard, as if the window had
  // resized for it. A window that does resize ends the layer above the
  // keyboard, so the overlap is 0 there and the sheet doesn't move twice.
  const keyboardTop = useKeyboardTop(visible)
  const keyboardOverlap =
    keyboardTop === null || layerHeight === null
      ? 0
      : Math.max(0, (layerTop ?? 0) + layerHeight - keyboardTop)
  const availableHeight =
    layerHeight === null
      ? null
      : Math.max(0, layerHeight - topOverlap - keyboardOverlap)

  // Keyed on the points' values, not the array's identity — an inline
  // `snapPoints={['50%']}` literal must not re-resolve (and re-settle the
  // sheet) on every parent render.
  const snapPointsKey = snapPoints?.join('\0')
  // Visible heights ascending; `null` while a percentage snap can't resolve
  // because the layer is unmeasured.
  const snapHeights = useMemo(() => {
    if (snapPoints && snapPoints.length > 0) {
      return resolveSnapHeights(snapPoints, availableHeight)
    }
    return sheetHeight !== null ? [sheetHeight] : null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapPointsKey, availableHeight, sheetHeight])

  // With explicit snap points the surface is sized to the tallest one;
  // without them it sizes to content, capped at the space below the inset.
  const fixedHeight =
    snapPoints && snapPoints.length > 0 && snapHeights !== null
      ? snapHeights[snapHeights.length - 1]
      : null

  // Snap offsets parallel to `snapHeights` — px of downward translation from
  // fully visible. Index i is the i-th smallest snap.
  const offsets = useMemo(() => {
    if (snapHeights === null || sheetHeight === null) return null
    return snapHeights.map((h) => Math.max(0, sheetHeight - h))
  }, [snapHeights, sheetHeight])

  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.max(0, snapIndex ?? defaultSnapIndex),
  )
  const currentIndexRef = useRef(currentIndex)

  // Release decisions and keyboard handlers read the latest geometry through
  // refs so the PanResponder is never rebuilt mid-gesture (Slider precedent:
  // RN's gesture system holds state on the responder instance).
  const geometryRef = useRef<{
    offsets: number[]
    hiddenOffset: number
    dismissable: boolean
  } | null>(null)
  const onDismissRef = useRef(onDismiss)
  const onSnapIndexChangeRef = useRef(onSnapIndexChange)
  const reduceMotionRef = useRef(shouldReduceMotion)
  const springRef = useRef(theme.motion.springDefaultSpatial)

  // Written after commit rather than during render. Every one of these refs is
  // read only from the PanResponder built below, and a responder callback can
  // only run from a touch — which is always after the commit that produced the
  // value it reads. Assigning during render is what `react-hooks/refs` (React
  // Compiler) forbids, and under a future concurrent re-render it would also
  // let a render that never commits leave its value behind.
  useEffect(() => {
    geometryRef.current =
      offsets !== null && sheetHeight !== null
        ? { offsets, hiddenOffset: sheetHeight, dismissable }
        : null
    onDismissRef.current = onDismiss
    onSnapIndexChangeRef.current = onSnapIndexChange
    reduceMotionRef.current = shouldReduceMotion
    springRef.current = theme.motion.springDefaultSpatial
  })

  const settleAtIndex = useCallback((index: number) => {
    if (index === currentIndexRef.current) return
    currentIndexRef.current = index
    setCurrentIndex(index)
    onSnapIndexChangeRef.current?.(index)
  }, [])

  const onRelease = useCallback(
    (info: TouchReleaseInfo): TouchReleaseResult | void => {
      const geometry = geometryRef.current
      if (geometry === null) return
      const anchor =
        geometry.offsets[
          clampIndex(currentIndexRef.current, geometry.offsets.length)
        ]
      const target = pickSnapTarget({
        position: info.y,
        velocity: info.velocity.y,
        anchor,
        offsets: geometry.offsets,
        hiddenOffset: geometry.hiddenOffset,
        dismissable: geometry.dismissable,
      })

      const index = geometry.offsets.findIndex(
        (offset) => Math.abs(offset - target) < 0.5,
      )
      if (index === -1) {
        // Settling at the hidden offset is the dismissal — the sheet slides
        // out under this release animation while `visible` flips off.
        onDismissRef.current()
      } else {
        settleAtIndex(index)
      }

      // The release spring reuses the theme's default-spatial params plus the
      // gesture's velocity. `useTouchDrag` is deliberately reduced-motion
      // unaware (collapsing a spring mid-drag strands gesture values), so the
      // settle is gated here instead.
      if (reduceMotionRef.current) {
        return { y: { type: 'no-animation', to: target } }
      }
      return {
        y: {
          type: 'spring',
          ...springRef.current,
          to: target,
          velocity: info.velocity.y,
        },
      }
    },
    [settleAtIndex],
  )

  // `offsets` is parallel to the ascending `snapHeights`, so the tallest
  // snap's offset (the smallest) sits at the END of the array and the lowest
  // snap's (the largest) at the start.
  const tallestOffset =
    offsets !== null ? offsets[offsets.length - 1] : undefined
  const lowestOffset = offsets !== null ? offsets[0] : undefined
  const dragConstraints = useMemo(
    () => ({
      top: tallestOffset ?? 0,
      bottom: dismissable ? (sheetHeight ?? undefined) : lowestOffset,
    }),
    [tallestOffset, lowestOffset, dismissable, sheetHeight],
  )

  const drag = useTouchDrag({
    axis: 'y',
    constraints: dragConstraints,
    elastic: OVERDRAG_ELASTIC,
    onRelease,
  })
  const { dragY, isDragging } = drag

  const isControlled = snapIndex !== undefined
  const open = visible

  // The surface shows only when the enter has placed it. Its opacity is a
  // shared value, as `dragY` is, so both change in the same UI frame. With the
  // opacity in React state, a commit could paint the surface for a frame at
  // the snap of the last open, before `dragY` moved.
  const revealed = useMotionValue(0)
  const revealStyle = useInterpolatedStyle(revealed, { opacity: [0, 1] })

  // The surface takes no touch until the enter. Computed during render, so
  // the first frame of an open takes none.
  const [entered, setEntered] = useState(false)
  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) setEntered(false)
  }
  const enteredRef = useRef(false)
  useEffect(() => {
    if (!open) enteredRef.current = false
  }, [open])

  // Enter: jump to fully hidden, then spring to the opening snap. Runs once
  // per open, as soon as the surface (and, for percentage snaps, the layer)
  // has been measured.
  useEffect(() => {
    if (!open || enteredRef.current) return
    if (offsets === null || sheetHeight === null) return
    if (!isControlled) {
      // The snap of the last open stays in the ref. Start again at the
      // default, and report it, so a consumer that mirrors the index doesn't
      // keep the old one.
      settleAtIndex(clampIndex(defaultSnapIndex, offsets.length))
    }
    const index = clampIndex(
      isControlled ? snapIndex : currentIndexRef.current,
      offsets.length,
    )
    currentIndexRef.current = index
    setCurrentIndex(index)
    dragY.value = sheetHeight
    animate(dragY, offsets[index], 'spring-default-spatial')
    revealed.value = 1
    enteredRef.current = true
    setEntered(true)
  }, [
    open,
    offsets,
    sheetHeight,
    isControlled,
    snapIndex,
    defaultSnapIndex,
    settleAtIndex,
    animate,
    dragY,
    revealed,
  ])

  // Re-settle when the geometry moves under an open sheet (content resize,
  // rotation, snap-point change) or the controlled `snapIndex` changes.
  useEffect(() => {
    if (!open || !enteredRef.current || offsets === null) return
    if (isDragging.value) return
    const index = clampIndex(
      isControlled ? snapIndex : currentIndexRef.current,
      offsets.length,
    )
    if (index !== currentIndexRef.current) {
      currentIndexRef.current = index
      setCurrentIndex(index)
    }
    animate(dragY, offsets[index], 'spring-default-spatial')
  }, [open, offsets, isControlled, snapIndex, animate, dragY, isDragging])

  // Web keyboard containment, modal variant only — a standard sheet lets
  // touches and tab stops through to the content behind it by design, so
  // trapping focus there would be wrong. Arrow keys stay with the drag
  // handle's own snap navigation rather than moving between tab stops.
  // Entry focuses the sheet itself, not the drag handle: Safari takes a
  // script focus after a tap as visible, so the handle showed a ring that the
  // user never asked for. Tab reaches the handle next.
  const surfaceRef = useFocusTrap({
    active: open && isModal,
    onEscape: dismissable ? onDismiss : undefined,
    focusSurface: true,
  })
  // `revealed` outlives the surface, which unmounts after each exit. Hide the
  // surface when it unmounts, so that the next open starts hidden. A surface
  // that mounts again while the sheet is open (a new host, or the extra ref
  // call of StrictMode) gets no enter, so it shows at once.
  const setSurfaceRef = useCallback(
    (node: unknown) => {
      surfaceRef(node)
      revealed.value = node !== null && enteredRef.current ? 1 : 0
    },
    [surfaceRef, revealed],
  )

  useBackHandlerDismiss(open && isModal && dismissable, onDismiss)

  const onLayerLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height
    setLayerHeight((current) => (current === height ? current : height))
    const onTop = (y: number) => {
      // A view measured mid-layout reports NaN on Android. Another layout
      // follows once it settles.
      if (Number.isNaN(y)) return
      setLayerTop((current) => (current === y ? current : y))
    }
    // The safe area and the keyboard frame start at the top of the root view,
    // and so does the `pageY` of `measure`. Android's `measureInWindow` starts
    // below the status bar while React Native's edge-to-edge flag is off, as
    // in Expo Go. The web keeps `measureInWindow`, because its `pageY`
    // includes the scroll of the document.
    const layer = layerRef.current
    if (Platform.OS === 'web') {
      layer?.measureInWindow((_x, y) => onTop(y))
    } else {
      layer?.measure((_x, _y, _width, _height, _pageX, pageY) => onTop(pageY))
    }
  }, [])
  const onSurfaceLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height
    setSheetHeight((current) => (current === height ? current : height))
  }, [])

  // Snap navigation for assistive tech and the web keyboard. The drag handle
  // announces as adjustable: increment expands, decrement collapses, escape
  // dismisses.
  const snapCount = offsets?.length ?? 1
  const moveSnap = useCallback(
    (delta: number) => {
      const geometry = geometryRef.current
      if (geometry === null) return
      const next = clampIndex(
        currentIndexRef.current + delta,
        geometry.offsets.length,
      )
      settleAtIndex(next)
      animate(dragY, geometry.offsets[next], 'spring-default-spatial')
    },
    [settleAtIndex, animate, dragY],
  )

  const accessibilityActions = useMemo(() => {
    const actions: { name: string; label: string }[] = []
    if (snapCount > 1) {
      actions.push(
        { name: ACCESSIBILITY_ACTION_EXPAND, label: 'Expand' },
        { name: ACCESSIBILITY_ACTION_COLLAPSE, label: 'Collapse' },
      )
    }
    if (dismissable) {
      actions.push({ name: ACCESSIBILITY_ACTION_DISMISS, label: 'Dismiss' })
    }
    return actions
  }, [snapCount, dismissable])

  const onAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      switch (event.nativeEvent.actionName) {
        case ACCESSIBILITY_ACTION_EXPAND:
          moveSnap(1)
          break
        case ACCESSIBILITY_ACTION_COLLAPSE:
          moveSnap(-1)
          break
        case ACCESSIBILITY_ACTION_DISMISS:
          if (dismissable) onDismiss()
          break
      }
    },
    [moveSnap, dismissable, onDismiss],
  )

  // Web only: arrow keys move between snaps, Escape dismisses. Native
  // ignores the prop.
  const onHandleKeyDown = useCallback(
    (event: { nativeEvent: { key?: string } }) => {
      switch (event.nativeEvent.key) {
        case 'ArrowUp':
          moveSnap(1)
          break
        case 'ArrowDown':
          moveSnap(-1)
          break
        case 'Escape':
          if (dismissable) onDismiss()
          break
      }
    },
    [moveSnap, dismissable, onDismiss],
  )

  const heightStyle = useMemo(() => {
    if (fixedHeight !== null) return { height: fixedHeight }
    return availableHeight !== null ? { maxHeight: availableHeight } : null
  }, [fixedHeight, availableHeight])

  // Exit slides the wrapper down by the sheet's own height, which covers the
  // remaining travel from any snap, plus its lift above the keyboard. The
  // keyboard often hides during the exit, but the lift stays: the sheet stops
  // listening to the keyboard when it closes. The fallbacks only matter if a
  // sheet is closed before it was ever measured.
  const exitDistance = (sheetHeight ?? layerHeight ?? 1000) + keyboardOverlap

  // The keyboard covers the system bar at the bottom, so the sheet takes no
  // bottom inset while it shows.
  const isAboveKeyboard = keyboardOverlap > 0
  const safeAreaEdges = useMemo<Edge[]>(
    () => (insetBottom && !isAboveKeyboard ? ['bottom'] : []),
    [insetBottom, isAboveKeyboard],
  )
  const keyboardLayerStyle = useMemo(
    () => (isAboveKeyboard ? { bottom: keyboardOverlap } : null),
    [isAboveKeyboard, keyboardOverlap],
  )
  const keyboardCoverStyle = useMemo(
    () =>
      isAboveKeyboard
        ? { height: OVERDRAG_COVER_HEIGHT + keyboardOverlap }
        : null,
    [isAboveKeyboard, keyboardOverlap],
  )

  return (
    <Portal priority={PORTAL_LAYERS.sheet} hostName={hostName}>
      <View
        ref={layerRef}
        style={[styles.layer, pointerEvents.boxNone]}
        onLayout={onLayerLayout}
      >
        <Presence>
          {open && isModal ? (
            <Motion.View
              key="scrim"
              testID={testID === undefined ? undefined : `${testID}-scrim`}
              style={[styles.scrim, scrimStyle]}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition="spring-fast-effects"
            >
              <Pressable
                style={styles.scrimPressArea}
                onPress={dismissable ? onDismiss : undefined}
                disabled={!dismissable}
                accessibilityLabel={scrimAccessibilityLabel}
                role="button"
                importantForAccessibility={
                  dismissable ? 'yes' : 'no-hide-descendants'
                }
              />
            </Motion.View>
          ) : null}

          {open ? (
            <Motion.View
              key="sheet"
              // No handle of its own: this layer only animates on the way out.
              // The entrance is the spring on `dragY` below, which lands on the
              // surface that already carries the consumer's `testID`.
              style={[styles.sheetLayer, keyboardLayerStyle, animatedBoxNone]}
              initial={{ translateY: 0 }}
              animate={{ translateY: 0 }}
              exit={{ translateY: exitDistance }}
              transition="spring-default-spatial"
            >
              <Animated.View
                {...rest}
                ref={setSurfaceRef}
                testID={testID}
                style={[
                  styles.surface,
                  heightStyle,
                  drag.animatedStyle,
                  revealStyle,
                  // The sheet takes focus only so a screen reader reads it,
                  // so it draws no ring. Its controls keep theirs.
                  webOutlineReset,
                  style,
                  // Invisible until the enter, so it must not swallow touches
                  // during that frame either.
                  entered ? pointerEvents.auto : pointerEvents.none,
                ]}
                onLayout={onSurfaceLayout}
                role={isModal ? 'dialog' : undefined}
                aria-modal={isModal || undefined}
                accessibilityViewIsModal={isModal}
              >
                <View style={[styles.overdragCover, keyboardCoverStyle]} />
                {showDragHandle ? (
                  <View
                    {...drag.panHandlers}
                    style={styles.dragHandleArea}
                    focusable
                    accessibilityRole="adjustable"
                    accessibilityLabel={dragHandleAccessibilityLabel}
                    // `aria-*` alongside `accessibilityValue`:
                    // react-native-web 0.21 reads only the ARIA spelling,
                    // while RN's View merges the two for native.
                    aria-valuemin={0}
                    aria-valuemax={snapCount - 1}
                    aria-valuenow={clampIndex(currentIndex, snapCount)}
                    accessibilityValue={{
                      min: 0,
                      max: snapCount - 1,
                      now: clampIndex(currentIndex, snapCount),
                    }}
                    accessibilityActions={accessibilityActions}
                    onAccessibilityAction={onAccessibilityAction}
                    onKeyDown={onHandleKeyDown}
                  >
                    <View style={styles.dragHandle} />
                  </View>
                ) : null}
                <SafeAreaView edges={safeAreaEdges} style={styles.content}>
                  {children}
                </SafeAreaView>
              </Animated.View>
            </Motion.View>
          ) : null}
        </Presence>
      </View>
    </Portal>
  )
}
