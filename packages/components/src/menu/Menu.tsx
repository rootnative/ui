import { Motion, Presence } from '@rootnative/inertia'
import {
  cloneElement,
  isValidElement,
  useCallback,
  useMemo,
  useState,
} from 'react'
import type { ReactElement } from 'react'
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native'
import { Pressable, ScrollView, View } from 'react-native'
import { pointerEvents } from '../internal/pointerEvents'
import { useAnchorPosition } from '../internal/useAnchorPosition'
import { useBackHandlerDismiss } from '../internal/useBackHandlerDismiss'
import { useFocusTrap } from '../internal/useFocusTrap'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { warnOnce } from '../internal/warnOnce'
import { PORTAL_LAYERS } from '../portal/layers'
import { Portal } from '../portal/Portal'
import { physicalLeftStyle } from '../safe-area'
import { MenuContext } from './context'
import type { MenuContextValue } from './context'
import { MenuGroup } from './MenuGroup'
import { MenuItem } from './MenuItem'
import { placeGroups } from './placeGroups'
import { createMenuStyles } from './styles'
import type { MenuProps } from './types'

/**
 * MD3 scales a menu in from 80% at the corner nearest its anchor. The same
 * values double as the pre-measurement state: the surface has to be laid out
 * before its size is known, so it mounts hidden and animates in once
 * `useAnchorPosition` resolves a position for it.
 */
const HIDDEN = { opacity: 0, scale: 0.8 }
const SHOWN = { opacity: 1, scale: 1 }

/**
 * What the trigger is cloned with. `aria-haspopup` is web-only — RN's types
 * don't declare it and native has no equivalent — but react-native-web
 * forwards it to the DOM, which is where it matters: without it a screen
 * reader announces the trigger as a plain button and never says it opens a
 * menu. `aria-expanded` RN *does* map, into `accessibilityState.expanded`.
 */
interface AnchorPressProps {
  onPress?: (event: GestureResponderEvent) => void
  'aria-expanded'?: boolean
  'aria-haspopup'?: 'menu'
}

export function Menu({
  anchor,
  children,
  variant = 'baseline',
  colorStyle,
  visible,
  onDismiss,
  side = 'bottom',
  align = 'start',
  offset = 0,
  screenMargin,
  maxHeight,
  containerColor,
  hostName,
  style,
  anchorStyle,
  dismissAccessibilityLabel = 'Close menu',
  testID,
  ...rest
}: MenuProps) {
  const theme = useMaterialTheme()
  const layout =
    variant === 'vertical'
      ? placeGroups(children)
      : { stacked: false, content: children }
  // The type rejects `colorStyle` on a baseline menu. A JS caller gets no type
  // error, so the menu ignores it and warns.
  if (variant !== 'vertical' && colorStyle !== undefined) {
    warnOnce(
      'menu-color-style-baseline',
      '[@rootnative/components] <Menu colorStyle> works in a vertical menu ' +
        'only. A baseline menu keeps its own colors.',
    )
  }
  const resolvedColorStyle =
    variant === 'vertical' ? (colorStyle ?? 'standard') : 'standard'

  // A menu of groups has room for the group shadows above and below them in
  // the scroll view. While the groups scroll, that room would show items past
  // the menu box, over the anchor, so it goes. The two heights compare the
  // same way with or without the room, so the switch can't flip back.
  const [contentHeight, setContentHeight] = useState(0)
  const [viewportHeight, setViewportHeight] = useState(0)
  const scrolls = layout.stacked && contentHeight > viewportHeight + 0.5
  const onContentSizeChange = useCallback(
    (_width: number, height: number) => setContentHeight(height),
    [],
  )
  const onListLayout = useCallback(
    (event: LayoutChangeEvent) =>
      setViewportHeight(event.nativeEvent.layout.height),
    [],
  )

  const styles = useMemo(
    () =>
      createMenuStyles(
        theme,
        containerColor,
        variant,
        resolvedColorStyle,
        layout.stacked,
        scrolls,
      ),
    [
      theme,
      containerColor,
      variant,
      resolvedColorStyle,
      layout.stacked,
      scrolls,
    ],
  )

  const isControlled = visible !== undefined
  const [selfVisible, setSelfVisible] = useState(false)
  const open = isControlled ? visible : selfVisible

  const dismiss = useCallback(() => {
    if (!isControlled) setSelfVisible(false)
    onDismiss?.()
  }, [isControlled, onDismiss])

  const { anchorRef, layerRef, measure, onOverlayLayout, position } =
    useAnchorPosition({
      active: open,
      side,
      align,
      offset,
      screenMargin,
      maxHeight,
    })

  const contextValue = useMemo<MenuContextValue>(
    () => ({
      dismiss,
      variant,
      colorStyle: resolvedColorStyle,
      containerColor,
    }),
    [dismiss, variant, resolvedColorStyle, containerColor],
  )

  // Web keyboard containment. Arrow keys move between items because that is
  // what `role="menu"` promises; Escape closes. No-op on native, where the
  // hardware-back handler below and `accessibilityViewIsModal` on the surface
  // cover the same ground.
  const surfaceRef = useFocusTrap({
    active: open,
    onEscape: dismiss,
    arrowNavigation: true,
  })

  if (!isControlled && !isValidElement(anchor)) {
    warnOnce(
      'menu-uncontrolled-invalid-anchor',
      '[@rootnative/components] <Menu> opens itself when `visible` is omitted, ' +
        'which needs a single element accepting `onPress` as its `anchor`. ' +
        'Pass `visible` + `onDismiss` to drive visibility yourself instead.',
    )
  }

  // Self-managing mode hooks the trigger's press rather than wrapping it in a
  // second Pressable, which would double up the state layer it already draws.
  // The popup semantics are cloned in either mode — a controlled menu's
  // trigger has to announce itself the same way an uncontrolled one does.
  const trigger = useMemo(() => {
    if (!isValidElement(anchor)) return anchor
    const element = anchor as ReactElement<AnchorPressProps>
    return cloneElement(element, {
      'aria-haspopup': 'menu',
      'aria-expanded': open,
      onPress: isControlled
        ? element.props.onPress
        : (event: GestureResponderEvent) => {
            element.props.onPress?.(event)
            setSelfVisible(true)
          },
    })
  }, [anchor, isControlled, open])

  useBackHandlerDismiss(open, dismiss)

  // The height cap lands on the surface, which is the view being positioned —
  // see the note on `styles.list` for why capping the ScrollView alone lets the
  // surface run off screen.
  const positionStyle = useMemo(
    () =>
      position === null
        ? null
        : {
            top: position.top,
            ...physicalLeftStyle(position.left),
            maxHeight: position.maxHeight,
            transformOrigin: position.transformOrigin,
          },
    [position],
  )

  return (
    <>
      <View
        ref={anchorRef}
        style={anchorStyle}
        collapsable={false}
        onLayout={measure}
      >
        {trigger}
      </View>

      <Portal priority={PORTAL_LAYERS.menu} hostName={hostName}>
        <MenuContext.Provider value={contextValue}>
          <View
            ref={layerRef}
            style={[styles.layer, pointerEvents.boxNone]}
            collapsable={false}
            onLayout={measure}
          >
            {/*
              Mounted only while open, so the exit animation does not keep
              swallowing presses on its way out. MD3 menus have no scrim, so
              this region is transparent — it exists to catch outside presses
              and to give screen readers a way out.
            */}
            {open ? (
              <Pressable
                style={styles.dismissRegion}
                onPress={dismiss}
                accessibilityLabel={dismissAccessibilityLabel}
                role="button"
              />
            ) : null}

            <Presence>
              {open ? (
                <Motion.View
                  key="surface"
                  {...rest}
                  ref={surfaceRef}
                  testID={testID}
                  role="menu"
                  // Deliberately *not* `accessibilityViewIsModal`. It reads
                  // like the missing half of the focus trap, but marking the
                  // surface modal takes its siblings out of the accessibility
                  // tree — and the dismiss region above is a sibling, so the
                  // one exit a screen-reader user has would disappear with it.
                  // Containing the screen reader on native needs the portal
                  // host to own the flag, not the surface.
                  style={[styles.surface, positionStyle, style]}
                  initial={HIDDEN}
                  animate={position === null ? HIDDEN : SHOWN}
                  exit={HIDDEN}
                  transition="spring-fast-spatial"
                  onLayout={onOverlayLayout}
                >
                  <ScrollView
                    style={styles.list}
                    contentContainerStyle={styles.listContent}
                    bounces={false}
                    onContentSizeChange={
                      layout.stacked ? onContentSizeChange : undefined
                    }
                    onLayout={layout.stacked ? onListLayout : undefined}
                  >
                    {layout.content}
                  </ScrollView>
                </Motion.View>
              ) : null}
            </Presence>
          </View>
        </MenuContext.Provider>
      </Portal>
    </>
  )
}

Menu.Item = MenuItem
Menu.Group = MenuGroup
