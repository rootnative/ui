import { useIconResolver } from '@rootnative/core'
import { useInterpolatedStyle, useShadow } from '@rootnative/inertia'
import { Animated } from '@rootnative/inertia/reanimated'
import { renderIcon } from '@rootnative/utils'
import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ReactElement, ReactNode } from 'react'
import { Platform, View } from 'react-native'
import { elevationShadowConfig } from '../elevation-shadow'
import { AnimatedPressable } from '../internal/AnimatedPressable'
import { webOutlineReset } from '../internal/focusOutline'
import { pointerEvents } from '../internal/pointerEvents'
import type { PressableKeyDownEvent } from '../internal/pressableKeyDown'
import type { ViewInstance } from '../internal/rn-types'
import { useBackHandlerDismiss } from '../internal/useBackHandlerDismiss'
import { useBooleanProgress } from '../internal/useBooleanProgress'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { useStateLayer } from '../internal/useStateLayer'
import { FABMenuItemContext } from './context'
import type { FABMenuItemContextValue } from './context'
import { FABMenuItem } from './FABMenuItem'
import {
  FAB_MENU_CLOSE_ICON_SIZE,
  FAB_MENU_CLOSE_SIZE,
  FAB_MENU_RING_OUTSET,
  createStyles,
  fabMenuColors,
  fabMenuToggleMetrics,
} from './styles'
import type { FABMenuProps } from './types'

/** The close button is a circle. */
const CLOSE_CORNER = FAB_MENU_CLOSE_SIZE / 2

/** The icons swap at the middle of the morph, as in the Compose sample. */
const SWAP_INPUT = [0, 0.49, 0.51, 1] as const

function isItem(node: ReactNode): node is ReactElement {
  return isValidElement(node) && node.type === FABMenuItem
}

/**
 * `Children.toArray` opens the arrays that `.map` returns, but not a
 * fragment. Each node from inside a fragment gets the fragment key as a
 * prefix, so two fragments can't give the same key twice.
 */
function flatten(children: ReactNode, prefix = ''): ReactNode[] {
  return Children.toArray(children).flatMap((node) => {
    if (!isValidElement(node)) return [node]
    const key = `${prefix}${node.key ?? ''}`
    if (node.type === Fragment) {
      const { children: inner } = node.props as { children?: ReactNode }
      return flatten(inner, key)
    }
    return [prefix ? cloneElement(node, { key }) : node]
  })
}

export function FABMenu({
  icon,
  closeIcon = 'close',
  accessibilityLabel,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  size = 'baseline',
  variant = 'primary',
  align = 'end',
  containerColor,
  contentColor,
  style,
  children,
  ...rest
}: FABMenuProps) {
  const theme = useMaterialTheme()
  const iconResolver = useIconResolver()
  const styles = useMemo(() => createStyles(theme), [theme])
  const colors = useMemo(() => fabMenuColors(theme, variant), [theme, variant])
  const metrics = useMemo(
    () => fabMenuToggleMetrics(theme, size),
    [theme, size],
  )

  const isControlled = openProp !== undefined
  const [selfOpen, setSelfOpen] = useState(defaultOpen)
  const open = isControlled ? openProp : selfOpen
  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setSelfOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange],
  )

  // The shared animated Pressable takes no ref, so its box finds the FAB. An
  // id can't: after a static export, the DOM keeps the `useId` value of the
  // server, and the browser can compute another one.
  const toggleBoxRef = useRef<ViewInstance>(null)
  const close = useCallback(() => {
    setOpen(false)
    // The item that held the focus leaves the tree, so the focus goes back
    // to the FAB rather than to the document.
    if (Platform.OS === 'web') {
      const box = toggleBoxRef.current as unknown as HTMLElement | null
      box?.querySelector<HTMLElement>('[role="button"]')?.focus()
    }
  }, [setOpen])
  const handleKeyDown = useCallback(
    (event: PressableKeyDownEvent) => {
      if (!open || event.nativeEvent.key !== 'Escape') return
      event.preventDefault?.()
      event.stopPropagation?.()
      close()
    },
    [open, close],
  )
  useBackHandlerDismiss(open, close)

  // The FAB morphs into the close button: its size, its corner, its color
  // and its icon, on one spring, as the Compose `ToggleFloatingActionButton`.
  const progress = useBooleanProgress(open, 'spring-fast-spatial')
  const frameStyle = useInterpolatedStyle(progress, {
    width: [metrics.side, FAB_MENU_CLOSE_SIZE],
    height: [metrics.side, FAB_MENU_CLOSE_SIZE],
  })
  const cornerStyle = useInterpolatedStyle(progress, {
    borderRadius: [metrics.corner, CLOSE_CORNER],
  })
  const ringCornerStyle = useInterpolatedStyle(progress, {
    borderRadius: [
      metrics.corner + FAB_MENU_RING_OUTSET,
      CLOSE_CORNER + FAB_MENU_RING_OUTSET,
    ],
  })
  const colorStyle = useInterpolatedStyle(progress, {
    backgroundColor: [
      containerColor ?? colors.fab,
      containerColor ?? colors.close,
    ],
  })
  // Both icons render at the FAB icon size and scale down to the 20dp close
  // icon: a glyph drawn larger and scaled down stays sharp.
  const iconScaleStyle = useInterpolatedStyle(progress, {
    scale: [1, FAB_MENU_CLOSE_ICON_SIZE / metrics.icon],
  })
  const fabIconStyle = useInterpolatedStyle(
    progress,
    { opacity: [1, 1, 0, 0] },
    { inputRange: SWAP_INPUT },
  )
  const closeIconStyle = useInterpolatedStyle(
    progress,
    { opacity: [0, 0, 1, 1] },
    { inputRange: SWAP_INPUT },
  )
  const boxStyle = useMemo(
    () => ({ width: metrics.side, height: metrics.side }),
    [metrics.side],
  )

  // The carrier holds the color, so the button's state layer is a
  // translucent overlay on whatever color the morph has reached.
  const toggleContentColor =
    contentColor ?? (open ? colors.onClose : colors.onFab)
  const {
    style: stateLayerStyle,
    handlers,
    states,
    focusRingStyle,
  } = useStateLayer({ rest: 'transparent', content: toggleContentColor })

  // Level 3 at rest, level 4 on hover, as the FAB.
  const restShadow = useMemo(
    () => elevationShadowConfig(theme.elevation.level3),
    [theme.elevation.level3],
  )
  const hoveredShadow = useMemo(
    () => elevationShadowConfig(theme.elevation.level4),
    [theme.elevation.level4],
  )
  const shadowStyle = useShadow({
    from: restShadow,
    to: hoveredShadow,
    progress: states.hovered,
  })

  const handleToggle = useCallback(() => setOpen(!open), [setOpen, open])

  const [itemsHidden, setItemsHidden] = useState(!open)
  const nodes = useMemo(() => flatten(children), [children])
  const count = nodes.filter(isItem).length
  const shared = useMemo(
    () => ({
      open,
      close,
      onKeyDown: handleKeyDown,
      colors,
      align,
      reportLastHidden: setItemsHidden,
    }),
    [open, close, handleKeyDown, colors, align],
  )
  let itemIndex = -1
  const placed = nodes.map((node) => {
    if (!isItem(node)) return node
    itemIndex += 1
    const value: FABMenuItemContextValue = {
      ...shared,
      index: itemIndex,
      count,
    }
    return (
      <FABMenuItemContext.Provider key={node.key} value={value}>
        {node}
      </FABMenuItemContext.Provider>
    )
  })

  const alignStyle = align === 'end' ? styles.alignEnd : styles.alignStart

  return (
    <View
      {...rest}
      onAccessibilityEscape={open ? close : rest.onAccessibilityEscape}
      style={[styles.root, alignStyle, style]}
    >
      <View ref={toggleBoxRef} style={[styles.toggleBox, alignStyle, boxStyle]}>
        <Animated.View style={[styles.toggleFrame, frameStyle]}>
          <Animated.View
            style={[
              styles.focusRing,
              ringCornerStyle,
              focusRingStyle,
              pointerEvents.none,
            ]}
          />
          <Animated.View
            style={[
              styles.carrier,
              cornerStyle,
              colorStyle,
              shadowStyle,
              pointerEvents.none,
            ]}
          />
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            aria-expanded={open}
            onPress={handleToggle}
            onKeyDown={handleKeyDown}
            {...handlers}
            style={[
              styles.toggle,
              webOutlineReset,
              cornerStyle,
              stateLayerStyle,
            ]}
          >
            <Animated.View aria-hidden style={[styles.iconLayer, fabIconStyle]}>
              <Animated.View style={iconScaleStyle}>
                {renderIcon(
                  icon,
                  {
                    size: metrics.icon,
                    color: contentColor ?? colors.onFab,
                  },
                  iconResolver,
                )}
              </Animated.View>
            </Animated.View>
            <Animated.View
              aria-hidden
              style={[styles.iconLayer, closeIconStyle]}
            >
              <Animated.View style={iconScaleStyle}>
                {renderIcon(
                  closeIcon,
                  {
                    size: metrics.icon,
                    color: contentColor ?? colors.onClose,
                  },
                  iconResolver,
                )}
              </Animated.View>
            </Animated.View>
          </AnimatedPressable>
        </Animated.View>
      </View>
      {count > 0 ? (
        <View
          style={[
            styles.items,
            alignStyle,
            open || !itemsHidden ? null : styles.hidden,
          ]}
        >
          {placed}
        </View>
      ) : null}
    </View>
  )
}

FABMenu.Item = FABMenuItem
